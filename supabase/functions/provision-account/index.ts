import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "https://ggsipu-rho.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, value => alphabet[value % alphabet.length]).join("") + "aA7!";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user: caller }, error: authError } = await callerClient.auth.getUser();
  if (authError || !caller) return json({ error: "Invalid session" }, 401);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: actor } = await admin.from("users")
    .select("id,role,is_super_admin,department,status,is_active")
    .eq("supabase_uid", caller.id).maybeSingle();

  if (!actor || actor.role !== "admin" || actor.status !== "approved" || !actor.is_active) {
    return json({ error: "Approved administrator access required" }, 403);
  }

  let profileId: number;
  try {
    const body = await req.json();
    profileId = Number(body.profileId);
    if (!Number.isSafeInteger(profileId) || profileId <= 0) throw new Error();
  } catch {
    return json({ error: "A valid profileId is required" }, 400);
  }

  const { data: profile, error: profileError } = await admin.from("users")
    .select("id,full_name,email,role,department,supabase_uid,status,is_active")
    .eq("id", profileId).maybeSingle();

  if (profileError || !profile) return json({ error: "University profile not found" }, 404);
  if (profile.supabase_uid) return json({ error: "This profile already has a login account" }, 409);
  if (profile.role === "admin" && !actor.is_super_admin) return json({ error: "Only Superadmin can provision department administrators" }, 403);
  if (!actor.is_super_admin && profile.department !== actor.department) return json({ error: "You can provision accounts only for your department" }, 403);
  if (!["student", "faculty", "cr", "admin"].includes(profile.role)) return json({ error: "Unsupported account role" }, 400);

  const password = temporaryPassword();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: profile.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: profile.full_name, university_profile_id: profile.id },
  });

  if (createError || !created.user) return json({ error: createError?.message ?? "Could not create authentication account" }, 400);

  const { error: linkError } = await admin.from("users").update({
    supabase_uid: created.user.id,
    must_change_password: true,
    email_verified: true,
  }).eq("id", profile.id);

  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ error: "Could not link the login account to the university profile" }, 500);
  }

  return json({
    success: true,
    temporaryPassword: password,
    loginId: profile.role === "student" ? profile.email : profile.email,
    role: profile.role,
    note: "Show this password once. Share it with the account holder through a private channel.",
  });
});
