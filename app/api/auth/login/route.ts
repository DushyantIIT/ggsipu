import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LoginRole = "Student" | "Faculty" | "Admin";

export async function POST(request: Request) {
  let body: { role?: LoginRole; identifier?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid sign-in request." }, { status: 400 });
  }

  const role = body.role;
  const identifier = body.identifier?.trim();
  const password = body.password;
  if (!role || !["Student", "Faculty", "Admin"].includes(role) || !identifier || !password) {
    return NextResponse.json({ error: "Enter your login ID and password." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    return NextResponse.json({ error: "University authentication is not configured. Contact the system administrator." }, { status: 503 });
  }

  let email = identifier;
  if (role === "Student") {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      return NextResponse.json({ error: "Student sign-in is not configured yet. Contact the system administrator." }, { status: 503 });
    }
    const admin = createSupabaseClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: profile, error } = await admin
      .from("users")
      .select("email")
      .eq("enrollment_no", identifier)
      .eq("role", "student")
      .eq("status", "approved")
      .eq("is_active", true)
      .maybeSingle();
    if (error) return NextResponse.json({ error: "Unable to verify the student record right now." }, { status: 503 });
    if (!profile?.email) return NextResponse.json({ error: "Invalid enrollment number or password." }, { status: 401 });
    email = profile.email;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    return NextResponse.json({ error: "Enter your university email address." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) {
    return NextResponse.json({ error: "Invalid login details. Check your credentials and try again." }, { status: 401 });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "Sign-in could not be verified. Please try again." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role,status,is_active,is_super_admin")
    .eq("supabase_uid", user.id)
    .maybeSingle();

  const expectedRole = role === "Student" ? "student" : role === "Faculty" ? "faculty" : "admin";
  if (profileError || !profile || profile.role !== expectedRole || profile.status !== "approved" || !profile.is_active) {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "This account is not approved for the selected login category." }, { status: 403 });
  }

  return NextResponse.json({ success: true, redirectTo: "/portal" });
}
