import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2, ShieldCheck, Users, Activity, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { UserAccessManager } from "@/app/admin/UserAccessManager";
import { AdminManager } from "@/app/admin/AdminManager";
import { EmailSettings } from "./EmailSettings";
import { EmailCenter } from "./EmailCenter";
import { BulkMailSender } from "@/app/admin/BulkMailSender";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/super-admin");

  const { data: profile } = await supabase.from("users")
    .select("id,full_name,role,is_super_admin,status,is_active")
    .eq("supabase_uid", user.id).maybeSingle();

  if (!profile || profile.role !== "admin" || !profile.is_super_admin || profile.status !== "approved" || !profile.is_active) {
    redirect("/portal");
  }

  const [usersResult, newsResult, eventsResult, facultyResult] = await Promise.all([
    supabase.from("users").select("id,full_name,email,role,status,is_active,department,enrollment_no,programme,batch,semester,section,designation,created_at,supabase_uid,is_super_admin").order("created_at", { ascending: false }).limit(1000),
    supabase.from("news_items").select("id,title,excerpt,tag,published,published_date").order("published_date", { ascending: false }).limit(50),
    supabase.from("events").select("id,name,description,event_date,event_time,venue,category,is_featured").order("event_date", { ascending: true }).limit(50),
    supabase.from("faculty_directory").select("id,name,designation,department,specialisation,email,is_active,sort_order").order("sort_order").order("name").limit(100),
  ]);
  const users = usersResult.data ?? [];
  const departments = new Set(users.map((item) => item.department).filter(Boolean));
  const pending = users.filter((item) => item.status === "pending").length;
  const admins = users.filter((item) => item.role === "admin" && !item.is_super_admin).length;

  return <main className="admin-page">
    <header className="admin-header">
      <Link href="/portal" className="admin-back"><ArrowLeft size={16}/> Portal</Link>
      <div><span className="section-kicker">GGSIPU · UNIVERSITY IT SERVICES</span><h1>UITS <em>Super Admin</em></h1><p>University-wide identity, department administration and platform oversight.</p></div>
      <span className="admin-secure"><ShieldCheck size={16}/> Super Admin</span>
    </header>
    <div className="admin-stats">
      <div><small>Total accounts</small><strong>{users.length}</strong></div>
      <div><small>Departments / schools</small><strong>{departments.size}</strong></div>
      <div><small>Department admins</small><strong>{admins}</strong></div>
      <div><small>Pending approvals</small><strong>{pending}</strong></div>
    </div>
    <section className="account-management">
      <div className="account-heading"><div><span className="section-kicker">UITS CONTROL CENTRE</span><h2>University-wide administration</h2><p>Manage all university accounts and approve or suspend department administrators.</p></div></div>
      <div className="admin-stats">
        <div><small>Active accounts</small><strong>{users.filter((item) => item.is_active && item.status === "approved").length}</strong></div>
        <div><small>Students</small><strong>{users.filter((item) => item.role === "student").length}</strong></div>
        <div><small>Faculty</small><strong>{users.filter((item) => item.role === "faculty").length}</strong></div>
        <div><small>Department admins</small><strong>{admins}</strong></div>
      </div>
    </section>
    <UserAccessManager users={users as any} currentProfileId={Number(profile.id)} allowAdminCreation/>
    <EmailSettings />
    <EmailCenter />
    <BulkMailSender />
    <AdminManager news={newsResult.data ?? []} events={eventsResult.data ?? []} faculty={facultyResult.data ?? []}/>
    <footer className="portal-footer">UITS Super Admin · All changes are subject to university account permissions and database access policies.</footer>
  </main>;
}
