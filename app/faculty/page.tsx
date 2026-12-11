import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, CalendarDays, FileText, GraduationCap, LogOut, Megaphone, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PortalActions } from "@/app/portal/PortalActions";
import { AttendanceWorkspace } from "@/app/portal/AttendanceWorkspace";

export const dynamic = "force-dynamic";
function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function FacultyPortal() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("users").select("id,full_name,email,role,department,designation,status,is_active").eq("supabase_uid", user.id).maybeSingle();
  if (!profile || profile.role !== "faculty" || profile.status !== "approved" || !profile.is_active) redirect("/portal");

  const [timetable, sessions, assignments, materials, announcements] = await Promise.all([
    supabase.from("timetable_slots").select("id,subject,day_of_week,start_time,end_time,room,programme,course,batch,semester,section,department,faculty_id").eq("faculty_id", profile.id).order("day_of_week").order("start_time").limit(100),
    supabase.from("attendance_sessions").select("id,date,opened_at,closed_at,is_open,slot_id,slot:timetable_slots(subject,day_of_week,room),records:attendance_records(id,review_status)").order("opened_at", { ascending: false }).limit(30),
    supabase.from("assignments").select("id,title,description,subject,due_date,programme,batch,posted_at").eq("is_active", true).order("posted_at", { ascending: false }).limit(20),
    supabase.from("study_materials").select("id,title,description,subject,programme,batch,file_name,file_url,uploaded_by,size,created_by").eq("is_active", true).order("uploaded_at", { ascending: false }).limit(20),
    supabase.from("announcements").select("id,title,body,target,priority,ts").order("ts", { ascending: false }).limit(8),
  ]);
  const slots = timetable.data ?? [];
  const classCount = new Set(slots.map(slot => [slot.programme,slot.batch,slot.semester,slot.section].join("|"))).size;

  return <main className="portal-page">
    <header className="portal-topbar"><Link href="/" className="portal-brand"><span className="portal-brand-seal"><GraduationCap size={22}/></span><span><strong>GGSIPU</strong><small>Faculty Portal</small></span></Link><form action="/auth/signout" method="post"><button className="signout-button"><LogOut size={16}/> Sign out</button></form></header>
    <div className="portal-shell">
      <section className="portal-welcome"><div><div className="section-kicker">FACULTY DIGITAL WORKSPACE</div><h1>Welcome, <em>{profile.full_name.split(" ")[0]}</em>.</h1><p>Manage teaching, attendance, coursework and academic communication.</p></div><div className="portal-role"><ShieldCheck size={16}/> Faculty</div></section>
      <section className="profile-strip"><div><span>NAME</span><strong>{profile.full_name}</strong></div><div><span>DESIGNATION</span><strong>{profile.designation || "Faculty"}</strong></div><div><span>DEPARTMENT / SCHOOL</span><strong>{profile.department || "—"}</strong></div><div><span>ASSIGNED CLASSES</span><strong>{classCount}</strong></div></section>
      <section className="stat-grid"><article className="stat-card"><div className="stat-icon"><CalendarDays size={18}/></div><span>Teaching slots</span><strong>{slots.length}</strong><small>Assigned timetable classes</small></article><article className="stat-card"><div className="stat-icon"><Users size={18}/></div><span>Attendance sessions</span><strong>{sessions.data?.length ?? 0}</strong><small>Recent class registers</small></article><article className="stat-card"><div className="stat-icon"><FileText size={18}/></div><span>Assignments</span><strong>{assignments.data?.length ?? 0}</strong><small>Published coursework</small></article><article className="stat-card"><div className="stat-icon"><BookOpen size={18}/></div><span>Study resources</span><strong>{materials.data?.length ?? 0}</strong><small>Learning library</small></article></section>
      <div className="portal-columns">
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">YOUR TEACHING SCHEDULE</div><h2><CalendarDays size={22}/> Assigned timetable</h2></div></div>{slots.length?<div className="table-wrap"><table className="portal-table"><thead><tr><th>Day / Time</th><th>Class / Subject</th><th>Room</th></tr></thead><tbody>{slots.map(slot=><tr key={slot.id}><td><strong>{slot.day_of_week}</strong><small>{slot.start_time}–{slot.end_time}</small></td><td>{slot.subject}<small>{[slot.programme,slot.course,slot.batch,slot.semester ? "Semester " + slot.semester : null,slot.section].filter(Boolean).join(" · ")}</small></td><td>{slot.room || "—"}</td></tr>)}</tbody></table></div>:<p className="empty-state">No timetable slots are assigned to your faculty profile yet. Contact your department administrator.</p>}</section>
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">UNIVERSITY COMMUNICATION</div><h2><Megaphone size={22}/> Announcements</h2></div></div>{announcements.data?.length?<div className="notice-list">{announcements.data.map(item=><article className="notice-item" key={item.id}><div className={item.priority==="urgent"?"notice-priority urgent":item.priority==="important"?"notice-priority important":"notice-priority"}>{item.priority || "normal"}</div><div><h3>{item.title}</h3><p>{item.body || "No additional details."}</p><small>{dateLabel(item.ts)} · {item.target}</small></div></article>)}</div>:<p className="empty-state">No announcements are available.</p>}</section>
      </div>
      <AttendanceWorkspace role="faculty" slots={slots} sessions={sessions.data ?? []}/>
      <PortalActions profileId={Number(profile.id)} userId={user.id} role="faculty" fullName={profile.full_name}/>
      <footer className="portal-footer">GGSIPU Faculty Portal · Teaching access is limited to university-approved faculty accounts.</footer>
    </div>
  </main>;
}
