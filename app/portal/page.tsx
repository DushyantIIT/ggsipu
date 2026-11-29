import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, CalendarDays, Clock3, FileText, LogOut, Megaphone, ShieldCheck, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PortalActions, DeleteMaterialButton } from "./PortalActions";
import { AttendanceWorkspace } from "./AttendanceWorkspace";

export const dynamic = "force-dynamic";

function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function PortalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id,full_name,email,role,enrollment_no,department,programme,batch,semester,section,designation,status,is_active,is_super_admin")
    .eq("supabase_uid", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.status !== "approved" || !profile.is_active) {
    await supabase.auth.signOut();
    redirect("/login?reason=profile");
  }

  const [announcementsResult, timetableResult, assignmentsResult, materialsResult, attendanceResult, attendanceSessionsResult] = await Promise.all([
    supabase.from("announcements").select("id,title,body,target,priority,pinUntil,ts").order("ts", { ascending: false }).limit(8),
    supabase.from("timetable_slots").select("id,subject,day_of_week,start_time,end_time,room,programme,course,batch,semester,section,department,faculty_id").order("day_of_week").order("start_time").limit(30),
    supabase.from("assignments").select("id,title,description,subject,programme,batch,due_date,file_name,file_url,posted_at").eq("is_active", true).order("posted_at", { ascending: false }).limit(8),
    supabase.from("study_materials").select("id,title,description,subject,programme,batch,file_name,file_url,uploaded_by,size,created_by,uploaded_at").eq("is_active", true).order("uploaded_at", { ascending: false }).limit(12),
    profile.role === "student"
      ? supabase.from("attendance_records").select("id,status,marked_at,session_id").eq("student_id", profile.id).order("marked_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [], error: null }),
    profile.role === "student"
      ? supabase.from("attendance_sessions").select("id,date,opened_at,session_cap,slot:timetable_slots(subject,day_of_week,room)").eq("is_open", true).order("opened_at", { ascending: false }).limit(20)
      : (profile.role === "faculty" || profile.role === "admin")
        ? supabase.from("attendance_sessions").select("id,date,opened_at,closed_at,is_open,slot_id,slot:timetable_slots(subject,day_of_week,room),records:attendance_records(id,review_status)").order("opened_at", { ascending: false }).limit(30)
        : Promise.resolve({ data: [], error: null }),
  ]);

  const materials = await Promise.all((materialsResult.data ?? []).map(async (item: any) => {
    if (!item.file_url) return { ...item, downloadUrl: null };
    if (item.file_url.startsWith("http")) return { ...item, downloadUrl: item.file_url };
    const { data } = await supabase.storage.from("study-materials").createSignedUrl(item.file_url, 60 * 60);
    return { ...item, downloadUrl: data?.signedUrl ?? null };
  }));

  const attendance = attendanceResult.data ?? [];
  const present = attendance.filter((record: any) => record.status === "present").length;
  const attendancePercent = attendance.length ? Math.round((present / attendance.length) * 100) : null;
  const role = String(profile.role);
  const roleLabel = role === "cr" ? "Class representative" : role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <main className="portal-page">
      <header className="portal-topbar">
        <Link href="/" className="portal-brand"><span className="portal-brand-seal"><GraduationCap size={22}/></span><span><strong>GGSIPU</strong><small>Digital Campus</small></span></Link>
        <form action="/auth/signout" method="post"><button className="signout-button"><LogOut size={16}/> Sign out</button></form>
      </header>
      <div className="portal-shell">
        <section className="portal-welcome">
          <div>
            <div className="section-kicker">YOUR UNIVERSITY DASHBOARD</div>
            <h1>Good to see you, <em>{profile.full_name.split(" ")[0]}</em>.</h1>
            <p>Your academic information and university updates, together in one place.</p>
          </div>
          <div className="portal-role"><ShieldCheck size={16}/>{roleLabel}</div>
        </section>

        {role === "admin" && <section className="admin-shortcut"><div><strong>{profile.is_super_admin ? "UITS Super Admin" : "Department administration"}</strong><span>{profile.is_super_admin ? "University-wide accounts, department administrators and platform controls." : `Manage accounts for ${profile.department || "your department"}.`}</span></div><Link href={profile.is_super_admin ? "/super-admin" : "/admin"}>Open {profile.is_super_admin ? "UITS dashboard" : "department dashboard"} <ShieldCheck size={15}/></Link></section>}

        <section className="profile-strip">
          <div><span>NAME</span><strong>{profile.full_name}</strong></div>
          <div><span>ENROLMENT</span><strong>{profile.enrollment_no || "Not provided"}</strong></div>
          <div><span>PROGRAMME / COURSE</span><strong>{[profile.programme, profile.department].filter(Boolean).join(" · ") || "—"}</strong></div>
          <div><span>SEMESTER / SECTION</span><strong>{[profile.semester, profile.section].filter(Boolean).join(" · ") || "—"}</strong></div>
        </section>

        {role === "student" && <section className="stat-grid">
          <article className="stat-card"><div className="stat-icon"><CalendarDays size={18}/></div><span>Attendance records</span><strong>{attendance.length}</strong><small>Recorded sessions</small></article>
          <article className="stat-card"><div className="stat-icon"><ShieldCheck size={18}/></div><span>Attendance rate</span><strong>{attendancePercent === null ? "—" : `${attendancePercent}%`}</strong><small>Based on recorded sessions</small></article>
          <article className="stat-card"><div className="stat-icon"><FileText size={18}/></div><span>Active assignments</span><strong>{assignmentsResult.data?.length ?? 0}</strong><small>Visible to your programme</small></article>
          <article className="stat-card"><div className="stat-icon"><BookOpen size={18}/></div><span>Study materials</span><strong>{materials.length}</strong><small>Available resources</small></article>
        </section>}

        <div className="portal-columns">
          <section className="portal-section">
            <div className="portal-section-head"><div><div className="section-kicker">UNIVERSITY COMMUNICATION</div><h2><Megaphone size={22}/> Announcements</h2></div></div>
            {announcementsResult.error ? <p className="empty-state">Announcements are temporarily unavailable.</p> : (announcementsResult.data?.length ?? 0) === 0 ? <p className="empty-state">No announcements have been published for your account yet.</p> : <div className="notice-list">
              {announcementsResult.data?.map((item: any) => <article className="notice-item" key={item.id}>
                <div className={item.priority === "urgent" ? "notice-priority urgent" : item.priority === "important" ? "notice-priority important" : "notice-priority"}>{item.priority || "normal"}</div>
                <div><h3>{item.title}</h3><p>{item.body || "No additional details."}</p><small>{dateLabel(item.ts)} · {item.target}</small></div>
              </article>)}
            </div>}
          </section>

          <section className="portal-section">
            <div className="portal-section-head"><div><div className="section-kicker">YOUR ACADEMIC SCHEDULE</div><h2><CalendarDays size={22}/> Timetable</h2></div></div>
            {timetableResult.error ? <p className="empty-state">Timetable is temporarily unavailable.</p> : (timetableResult.data?.length ?? 0) === 0 ? <p className="empty-state">No timetable slots match your academic profile yet.</p> : <div className="table-wrap"><table className="portal-table"><thead><tr><th>Day / Time</th><th>Subject</th><th>Room</th></tr></thead><tbody>
              {timetableResult.data?.map((slot: any) => <tr key={slot.id}><td><strong>{slot.day_of_week}</strong><small>{slot.start_time}–{slot.end_time}</small></td><td>{slot.subject}<small>{[slot.course, slot.semester ? `Semester ${slot.semester}` : null].filter(Boolean).join(" · ")}</small></td><td>{slot.room || "—"}</td></tr>)}
            </tbody></table></div>}
          </section>

          <section className="portal-section">
            <div className="portal-section-head"><div><div className="section-kicker">COURSEWORK</div><h2><FileText size={22}/> Assignments</h2></div></div>
            {assignmentsResult.error ? <p className="empty-state">Assignments are temporarily unavailable.</p> : (assignmentsResult.data?.length ?? 0) === 0 ? <p className="empty-state">No active assignments are available.</p> : <div className="resource-list">
              {assignmentsResult.data?.map((item: any) => <article className="resource-item" key={item.id}><div className="resource-icon"><FileText size={18}/></div><div className="resource-main"><strong>{item.title}</strong><span>{item.subject || "Coursework"} · Due {dateLabel(item.due_date)}</span>{item.description && <p>{item.description}</p>}</div></article>)}
            </div>}
          </section>

          <section className="portal-section">
            <div className="portal-section-head"><div><div className="section-kicker">LEARNING LIBRARY</div><h2><BookOpen size={22}/> Study materials</h2></div></div>
            {materialsResult.error ? <p className="empty-state">Study materials are temporarily unavailable.</p> : materials.length === 0 ? <p className="empty-state">No study materials have been uploaded yet.</p> : <div className="resource-list">
              {materials.map((item: any) => <article className="resource-item" key={item.id}><div className="resource-icon"><BookOpen size={18}/></div><div className="resource-main"><strong>{item.title}</strong><span>{item.subject || "General"} · {item.uploaded_by || "University"} · {item.size || "File"}</span>{item.description && <p>{item.description}</p>}{item.downloadUrl ? <a className="resource-link" href={item.downloadUrl} target="_blank" rel="noreferrer">Open material <FileText size={14}/></a> : <small>File link unavailable</small>}</div><DeleteMaterialButton material={item} role={role}/></article>)}
            </div>}
          </section>
        </div>

        {role === "student" && <section className="portal-section">
          <div className="portal-section-head"><div><div className="section-kicker">ATTENDANCE HISTORY</div><h2><Clock3 size={22}/> Recent attendance</h2></div></div>
          {attendance.length === 0 ? <p className="empty-state">Attendance records will appear here after sessions are recorded.</p> : <div className="table-wrap"><table className="portal-table"><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>{attendance.slice(0,12).map((record: any)=><tr key={record.id}><td>{dateLabel(record.marked_at)}</td><td><span className={record.status === "present" ? "status-present" : "status-absent"}>{record.status}</span></td></tr>)}</tbody></table></div>}
        </section>}

        <AttendanceWorkspace role={role} slots={timetableResult.data ?? []} sessions={attendanceSessionsResult.data ?? []}/>
        <PortalActions profileId={Number(profile.id)} userId={user.id} role={role} fullName={profile.full_name}/>
        <footer className="portal-footer">GGSIPU Digital Campus · Account access is governed by university-approved records.</footer>
      </div>
    </main>
  );
}
