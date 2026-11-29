import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AdminManager } from "./AdminManager";
import { UserAccessManager } from "./UserAccessManager";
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

  const [newsResult, eventsResult, facultyResult, usersResult] = await Promise.all([
    supabase.from("news_items").select("id,title,excerpt,tag,published,published_date").order("published_date", { ascending: false }).limit(50),
    supabase.from("events").select("id,name,description,event_date,event_time,venue,category,is_featured").order("event_date", { ascending: true }).limit(50),
    supabase.from("faculty_directory").select("id,name,designation,department,specialisation,email,is_active,sort_order").order("sort_order").order("name").limit(100),
    supabase.from("users").select("id,full_name,email,role,status,is_active,department,enrollment_no,programme,batch,semester,section,designation,created_at,supabase_uid").eq("department", profile.department).order("created_at", { ascending: false }).limit(500),
  ]);

  return <main className="admin-page">
    <header className="admin-header">
      <Link href="/portal" className="admin-back"><ArrowLeft size={16}/> Portal</Link>
      <div><span className="section-kicker">GGSIPU · DEPARTMENT ADMINISTRATION</span><h1>Department <em>admin</em></h1><p>Manage portal accounts and academic access for {profile.department}.</p></div>
      <span className="admin-secure"><ShieldCheck size={16}/> Department-scoped access</span>
    </header>
    <div className="admin-stats">
      <div><small>News items</small><strong>{newsResult.data?.length ?? 0}</strong></div>
      <div><small>Events</small><strong>{eventsResult.data?.length ?? 0}</strong></div>
      <div><small>Faculty profiles</small><strong>{facultyResult.data?.length ?? 0}</strong></div>
      <div><small>Portal accounts</small><strong>{usersResult.data?.length ?? 0}</strong></div>
    </div>
    <UserAccessManager users={usersResult.data ?? []} currentProfileId={Number(profile.id)}/>
    <AdminManager news={newsResult.data ?? []} events={eventsResult.data ?? []} faculty={facultyResult.data ?? []}/>
  </main>;
}
