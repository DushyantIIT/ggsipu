import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEMOS = [
  { username: "superadmin", email: "superadmin@ggsipu.example.com", fullName: "GGSIPU Demo Superadmin", role: "admin", super: true, passwordEnv: "GGSIPU_DEMO_SUPERADMIN_PASSWORD" },
  { username: "deptadmin", email: "deptadmin@ggsipu.example.com", fullName: "GGSIPU Demo Department Admin", role: "admin", super: false, passwordEnv: "GGSIPU_DEMO_DEPTADMIN_PASSWORD" },
  { username: "faculty.demo", email: "faculty.demo@ggsipu.example.com", fullName: "GGSIPU Demo Faculty", role: "faculty", super: false, passwordEnv: "GGSIPU_DEMO_FACULTY_PASSWORD" },
  { username: "04121661723", email: "student.demo@ggsipu.example.com", fullName: "GGSIPU Demo Student", role: "student", super: false, enrollment: "04121661723", passwordEnv: "GGSIPU_DEMO_STUDENT_PASSWORD" },
] as const;

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  const expected = process.env.GGSIPU_DEMO_BOOTSTRAP_SECRET;
  const supplied = request.headers.get("x-ggsipu-bootstrap-secret") ?? "";
  if (!expected || !supplied || !safeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const department = process.env.GGSIPU_DEMO_DEPARTMENT?.trim();
  if (!url || !serviceKey || !department) {
    return NextResponse.json({ error: "Missing server configuration: Supabase service key or demo department." }, { status: 503 });
  }

  const missingPasswords = DEMOS.filter((item) => !process.env[item.passwordEnv]).map((item) => item.passwordEnv);
  if (missingPasswords.length) {
    return NextResponse.json({ error: "Missing demo password environment variables.", missing: missingPasswords }, { status: 503 });
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const created: string[] = [];
  const unchanged: string[] = [];

  for (const demo of DEMOS) {
    const password = process.env[demo.passwordEnv]!;
    const { data: listed, error: listError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) return NextResponse.json({ error: "Could not inspect Auth users." }, { status: 502 });

    let authUser = listed.users.find((item) => item.email?.toLowerCase() === demo.email);
    const authWasCreated = !authUser;
    if (!authUser) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: demo.email,
        password,
        email_confirm: true,
        user_metadata: { display_name: demo.fullName },
      });
      if (error || !data.user) {
        return NextResponse.json({ error: `Auth provisioning failed for ${demo.username}.`, detail: error?.message }, { status: 502 });
      }
      authUser = data.user;
    }

    const { data: existingProfile, error: profileReadError } = await supabase
      .from("users").select("id,supabase_uid,username,email")
      .eq("email", demo.email).maybeSingle();
    if (profileReadError) return NextResponse.json({ error: `Could not inspect profile for ${demo.username}.` }, { status: 502 });
    if (existingProfile && existingProfile.supabase_uid && existingProfile.supabase_uid !== authUser.id) {
      return NextResponse.json({ error: `Profile identity conflict for ${demo.username}; no profile was overwritten.` }, { status: 409 });
    }

    const profile = {
      supabase_uid: authUser.id,
      username: demo.username,
      full_name: demo.fullName,
      email: demo.email,
      role: demo.role,
      department: demo.super ? "University Administration" : department,
      enrollment_no: "enrollment" in demo ? demo.enrollment : null,
      is_super_admin: demo.super,
      status: "approved",
      is_active: true,
      email_verified: true,
      approved_at: new Date().toISOString(),
    };
    const write = existingProfile
      ? await supabase.from("users").update(profile).eq("id", existingProfile.id)
      : await supabase.from("users").insert(profile);
    if (write.error) {
      return NextResponse.json({ error: `Profile provisioning failed for ${demo.username}.`, detail: write.error.message }, { status: 502 });
    }
    (authWasCreated ? created : unchanged).push(demo.username);
  }

  return NextResponse.json({
    success: true,
    createdOrVerified: DEMOS.map(({ username }) => username),
    note: "This endpoint is for one-time demo bootstrap. Remove GGSIPU_DEMO_BOOTSTRAP_SECRET from deployment environment immediately after use.",
  });
}
