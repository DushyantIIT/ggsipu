import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { UserAccessManager } from "./UserAccessManager";
import { BulkMailSender } from "./BulkMailSender";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase.from("users")
    .select("id,full_name,role,status,is_active,is_super_admin,department")
    .eq("supabase_uid", user.id).maybeSingle();

  if (!profile || profile.role !== "admin" || profile.is_super_admin || profile.status !== "approved" || !profile.is_active || !profile.department) {
    redirect("/portal");
  }

  const { data: users, error } = await supabase.from("users")
    .select("id,full_name,email,role,status,is_active,department,enrollment_no,programme,batch,semester,section,designation,created_at,supabase_uid")
    .eq("department", profile.department)
    .order("created_at", { ascending: false }).limit(500);

  return <main className="admin-page">
    <header className="admin-header">
      <Link href="/portal" className="admin-back"><ArrowLeft size={16}/> Portal</Link>
      <div><span className="section-kicker">GGSIPU · DEPARTMENT ADMINISTRATION</span><h1>Department <em>admin</em></h1><p>Manage portal accounts and academic access for {profile.department}.</p></div>
      <span className="admin-secure"><ShieldCheck size={16}/> Department-scoped access</span>
    </header>
    <div className="admin-stats">
      <div><small>Department accounts</small><strong>{users?.length ?? 0}</strong></div>
      <div><small>Pending approvals</small><strong>{users?.filter((item) => item.status === "pending").length ?? 0}</strong></div>
      <div><small>Students</small><strong>{users?.filter((item) => item.role === "student").length ?? 0}</strong></div>
      <div><small>Faculty</small><strong>{users?.filter((item) => item.role === "faculty").length ?? 0}</strong></div>
    </div>
    {error ? <p className="admin-error">Department accounts could not be loaded. Check your department access.</p> :
      <UserAccessManager users={users ?? []} currentProfileId={Number(profile.id)} forcedDepartment={profile.department}/>
      <BulkMailSender />}
    <footer className="portal-footer">Department administrators can manage only accounts assigned to their own department. University-wide settings are managed by UITS.</footer>
  </main>;
}
