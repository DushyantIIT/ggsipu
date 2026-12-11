import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, CalendarDays, Clock3, FileText, GraduationCap, LogOut, Megaphone, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AttendanceWorkspace } from "@/app/portal/AttendanceWorkspace";

export const dynamic = "force-dynamic";
function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function StudentPortal() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("users").select("id,full_name,email,role,enrollment_no,department,programme,batch,semester,section,status,is_active").eq("supabase_uid", user.id).maybeSingle();
  if (!profile || !["student", "cr"].includes(profile.role) || profile.status !== "approved" || !profile.is_active) redirect("/portal");

  const [timetable, assignments, materialsResult, attendanceResult, sessions, announcements] = await Promise.all([
    supabase.from("timetable_slots").select("id,subject,day_of_week,start_time,end_time,room,programme,course,batch,semester,section,department").eq("department", profile.department).eq("programme", profile.programme).eq("batch", profile.batch).eq("semester", profile.semester).order("day_of_week").order("start_time").limit(40),
    supabase.from("assignments").select("id,title,description,subject,due_date,programme,batch,posted_at").eq("is_active", true).order("due_date").limit(20),
    supabase.from("study_materials").select("id,title,description,subject,programme,batch,file_name,file_url,uploaded_by,size").eq("is_active", true).order("uploaded_at", { ascending: false }).limit(20),
    supabase.from("attendance_records").select("id,status,marked_at,session_id").eq("student_id", profile.id).order("marked_at", { ascending: false }).limit(50),
    supabase.from("attendance_sessions").select("id,date,opened_at,session_cap,slot:timetable_slots(subject,day_of_week,room)").eq("is_open", true).order("opened_at", { ascending: false }).limit(20),
    supabase.from("announcements").select("id,title,body,target,priority,ts").order("ts", { ascending: false }).limit(8),
  ]);
  const materials = await Promise.all((materialsResult.data ?? []).map(async item => {
    if (!item.file_url) return { ...item, downloadUrl: null };
    if (item.file_url.startsWith("http")) return { ...item, downloadUrl: item.file_url };
    const { data } = await supabase.storage.from("study-materials").createSignedUrl(item.file_url, 3600);
    return { ...item, downloadUrl: data?.signedUrl ?? null };
  }));
  const records = attendanceResult.data ?? [];
  const present = records.filter(record => record.status === "present").length;
  const percent = records.length ? Math.round(present / records.length * 100) : null;

  return <main className="portal-page">
    <header className="portal-topbar"><Link href="/" className="portal-brand"><span className="portal-brand-seal"><GraduationCap size={22}/></span><span><strong>GGSIPU</strong><small>Student Portal</small></span></Link><form action="/auth/signout" method="post"><button className="signout-button"><LogOut size={16}/> Sign out</button></form></header>
    <div className="portal-shell">
      <section className="portal-welcome"><div><div className="section-kicker">STUDENT DIGITAL CAMPUS</div><h1>Welcome, <em>{profile.full_name.split(" ")[0]}</em>.</h1><p>Your classes, coursework, attendance and university updates.</p></div><div className="portal-role"><ShieldCheck size={16}/> Student</div></section>
      <section className="profile-strip"><div><span>NAME</span><strong>{profile.full_name}</strong></div><div><span>ENROLMENT NUMBER</span><strong>{profile.enrollment_no || "—"}</strong></div><div><span>PROGRAMME / SCHOOL</span><strong>{[profile.programme,profile.department].filter(Boolean).join(" · ") || "—"}</strong></div><div><span>SEMESTER / SECTION</span><strong>{[profile.semester,profile.section].filter(Boolean).join(" · ") || "—"}</strong></div></section>
      <section className="stat-grid"><article className="stat-card"><div className="stat-icon"><CalendarDays size={18}/></div><span>Attendance records</span><strong>{records.length}</strong><small>Recorded sessions</small></article><article className="stat-card"><div className="stat-icon"><ShieldCheck size={18}/></div><span>Attendance rate</span><strong>{percent === null ? "—" : percent + "%"}</strong><small>Based on recorded sessions</small></article><article className="stat-card"><div className="stat-icon"><FileText size={18}/></div><span>Assignments</span><strong>{assignments.data?.length ?? 0}</strong><small>Published coursework</small></article><article className="stat-card"><div className="stat-icon"><BookOpen size={18}/></div><span>Study materials</span><strong>{materials.length}</strong><small>Available resources</small></article></section>
      <div className="portal-columns">
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">UNIVERSITY COMMUNICATION</div><h2><Megaphone size={22}/> Announcements</h2></div></div>{announcements.data?.length ? <div className="notice-list">{announcements.data.map(item=><article className="notice-item" key={item.id}><div className={item.priority==="urgent"?"notice-priority urgent":item.priority==="important"?"notice-priority important":"notice-priority"}>{item.priority || "normal"}</div><div><h3>{item.title}</h3><p>{item.body || "No additional details."}</p><small>{dateLabel(item.ts)} · {item.target}</small></div></article>)}</div>:<p className="empty-state">No announcements are available.</p>}</section>
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">YOUR ACADEMIC SCHEDULE</div><h2><CalendarDays size={22}/> Timetable</h2></div></div>{timetable.data?.length?<div className="table-wrap"><table className="portal-table"><thead><tr><th>Day / Time</th><th>Subject</th><th>Room</th></tr></thead><tbody>{timetable.data.map(slot=><tr key={slot.id}><td><strong>{slot.day_of_week}</strong><small>{slot.start_time}–{slot.end_time}</small></td><td>{slot.subject}<small>{slot.course || "Course"} · Semester {slot.semester}</small></td><td>{slot.room || "—"}</td></tr>)}</tbody></table></div>:<p className="empty-state">Your timetable will appear here once published.</p>}</section>
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">COURSEWORK</div><h2><FileText size={22}/> Assignments</h2></div></div>{assignments.data?.length?<div className="resource-list">{assignments.data.map(item=><article className="resource-item" key={item.id}><div className="resource-icon"><FileText size={18}/></div><div className="resource-main"><strong>{item.title}</strong><span>{item.subject || "Coursework"} · Due {dateLabel(item.due_date)}</span>{item.description&&<p>{item.description}</p>}</div></article>)}</div>:<p className="empty-state">No assignments have been published.</p>}</section>
        <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">LEARNING LIBRARY</div><h2><BookOpen size={22}/> Study materials</h2></div></div>{materials.length?<div className="resource-list">{materials.map(item=><article className="resource-item" key={item.id}><div className="resource-icon"><BookOpen size={18}/></div><div className="resource-main"><strong>{item.title}</strong><span>{item.subject || "General"} · {item.uploaded_by || "University"} · {item.size || "File"}</span>{item.description&&<p>{item.description}</p>}{item.downloadUrl?<a className="resource-link" href={item.downloadUrl} target="_blank" rel="noreferrer">Open material <FileText size={14}/></a>:<small>File link unavailable</small>}</div></article>)}</div>:<p className="empty-state">No study materials are available.</p>}</section>
      </div>
      <section className="portal-section"><div className="portal-section-head"><div><div className="section-kicker">ATTENDANCE HISTORY</div><h2><Clock3 size={22}/> Recent attendance</h2></div></div>{records.length?<div className="table-wrap"><table className="portal-table"><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>{records.slice(0,15).map(record=><tr key={record.id}><td>{dateLabel(record.marked_at)}</td><td><span className={record.status==="present"?"status-present":"status-absent"}>{record.status}</span></td></tr>)}</tbody></table></div>:<p className="empty-state">Attendance records will appear here after sessions are recorded.</p>}</section>
      <AttendanceWorkspace role="student" slots={timetable.data ?? []} sessions={sessions.data ?? []}/>
      <footer className="portal-footer">GGSIPU Student Portal · Your academic record is governed by university access policies.</footer>
    </div>
  </main>;
}
