import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AdminManager } from "./AdminManager";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase.from("users")
    .select("id,full_name,role,status,is_active")
    .eq("supabase_uid", user.id).maybeSingle();

  if (!profile || profile.role !== "admin" || profile.status !== "approved" || !profile.is_active) {
    redirect("/portal");
  }

  const [newsResult, eventsResult, facultyResult, usersResult] = await Promise.all([
    supabase.from("news_items").select("id,title,excerpt,tag,published,published_date").order("published_date", { ascending: false }).limit(50),
    supabase.from("events").select("id,name,description,event_date,event_time,venue,category,is_featured").order("event_date", { ascending: true }).limit(50),
    supabase.from("faculty_directory").select("id,name,designation,department,specialisation,email,is_active,sort_order").order("sort_order").order("name").limit(100),
    supabase.from("users").select("id,role,status,is_active"),
  ]);

  return <main className="admin-page">
    <header className="admin-header">
      <Link href="/portal" className="admin-back"><ArrowLeft size={16}/> Portal</Link>
      <div><span className="section-kicker">GGSIPU DIGITAL CAMPUS</span><h1>University <em>administration</em></h1><p>Manage public university updates and directory content.</p></div>
      <span className="admin-secure"><ShieldCheck size={16}/> Admin access</span>
    </header>
    <div className="admin-stats">
      <div><small>News items</small><strong>{newsResult.data?.length ?? 0}</strong></div>
      <div><small>Events</small><strong>{eventsResult.data?.length ?? 0}</strong></div>
      <div><small>Faculty profiles</small><strong>{facultyResult.data?.length ?? 0}</strong></div>
      <div><small>Portal accounts</small><strong>{usersResult.data?.length ?? 0}</strong></div>
    </div>
    <AdminManager news={newsResult.data ?? []} events={eventsResult.data ?? []} faculty={facultyResult.data ?? []}/>
  </main>;
}
