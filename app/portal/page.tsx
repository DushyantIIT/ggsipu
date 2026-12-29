import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PortalRouter() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: profile } = await supabase.from("users")
    .select("role,is_super_admin,status,is_active,must_change_password")
    .eq("supabase_uid", user.id)
    .maybeSingle();

  if (!profile || profile.status !== "approved" || !profile.is_active) {
    await supabase.auth.signOut();
    redirect("/");
  }

  if (profile.role === "admin") redirect(profile.is_super_admin ? "/super-admin" : "/admin");
  if (profile.role === "faculty") redirect("/faculty");
  if (profile.role === "student" || profile.role === "cr") redirect("/student");
  redirect("/");
}
