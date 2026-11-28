"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Upload, Plus, Trash2 } from "lucide-react";

type Props = { profileId: number; userId: string; role: string; fullName: string };
type Material = { id: number; file_url: string | null; created_by: number | null };

export function PortalActions({ profileId, userId, role, fullName }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submitAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("announcements").insert({
        title: String(form.get("title")), body: String(form.get("body")),
        target: String(form.get("target")), priority: String(form.get("priority")),
        created_by: profileId,
      });
      if (insertError) throw insertError;
      formElement.reset(); setMessage("Announcement published."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not publish announcement."); }
    finally { setBusy(false); }
  }

  async function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("assignments").insert({
        title: String(form.get("title")), description: String(form.get("description")),
        subject: String(form.get("subject")), programme: String(form.get("programme")) || null,
        batch: String(form.get("batch")) || null, due_date: String(form.get("due_date")) || null,
        created_by: profileId, is_active: true,
      });
      if (insertError) throw insertError;
      formElement.reset(); setMessage("Assignment published."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not publish assignment."); }
    finally { setBusy(false); }
  }

  async function submitTimetable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("timetable_slots").insert({
        subject: String(form.get("subject")), day_of_week: String(form.get("day")),
        start_time: String(form.get("start_time")), end_time: String(form.get("end_time")),
        room: String(form.get("room")) || null, programme: String(form.get("programme")),
        course: String(form.get("course")) || null, batch: String(form.get("batch")),
        semester: String(form.get("semester")) || null, section: String(form.get("section")) || null,
        department: String(form.get("department")) || null,
        faculty_id: role === "faculty" ? profileId : (String(form.get("faculty_id")) ? Number(form.get("faculty_id")) : null),
      });
      if (insertError) throw insertError;
      formElement.reset(); setMessage("Timetable slot saved."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save timetable slot."); }
    finally { setBusy(false); }
  }

  async function uploadMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) { setError("Choose a file to upload."); setBusy(false); return; }
    if (file.size > 25 * 1024 * 1024) { setError("File must be 25 MB or smaller."); setBusy(false); return; }
    const allowed = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|png|jpg|jpeg)$/i;
    if (!allowed.test(file.name)) { setError("Allowed formats: PDF, Office documents, PNG and JPG."); setBusy(false); return; }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
    try {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from("study-materials").upload(path, file, { upsert: false });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from("study_materials").insert({
        title: String(form.get("title")), description: String(form.get("description")) || null,
        subject: String(form.get("subject")) || null, programme: String(form.get("programme")) || null,
        batch: String(form.get("batch")) || null, file_name: file.name, file_url: path,
        uploaded_by: fullName, size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        created_by: profileId, is_active: true,
      });
      if (insertError) {
        await supabase.storage.from("study-materials").remove([path]);
        throw insertError;
      }
      formElement.reset(); setMessage("Study material uploaded."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed."); }
    finally { setBusy(false); }
  }

  if (!["admin", "faculty", "cr"].includes(role)) return null;

  return (
    <section className="portal-section">
      <div className="portal-section-head"><div><div className="section-kicker">STAFF WORKSPACE</div><h2>Manage learning</h2></div></div>
      {message && <p className="portal-success" role="status">{message}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="management-grid">
        <form className="manage-card" onSubmit={uploadMaterial}>
          <div className="manage-heading"><Upload size={18}/><h3>Upload study material</h3></div>
          <label>Title<input name="title" required maxLength={160}/></label>
          <label>Subject<input name="subject" maxLength={120}/></label>
          <label>Description<textarea name="description" rows={2}/></label>
          <div className="form-pair"><label>Programme<input name="programme" placeholder="e.g. BA"/></label><label>Batch<input name="batch" placeholder="e.g. 2024"/></label></div>
          <label>File<input name="file" type="file" required accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg"/></label>
          <button className="button button-dark" disabled={busy}>Upload <Upload size={15}/></button>
        </form>
        {role !== "cr" && <form className="manage-card" onSubmit={submitAnnouncement}>
          <div className="manage-heading"><Plus size={18}/><h3>Publish announcement</h3></div>
          <label>Title<input name="title" required maxLength={180}/></label>
          <label>Message<textarea name="body" rows={4} required maxLength={5000}/></label>
          <div className="form-pair"><label>Audience<select name="target"><option value="All">Everyone</option><option value="student">Students</option><option value="faculty">Faculty</option><option value="cr">Class representatives</option></select></label><label>Priority<select name="priority"><option value="normal">Normal</option><option value="important">Important</option><option value="urgent">Urgent</option></select></label></div>
          <button className="button button-dark" disabled={busy}>Publish <Plus size={15}/></button>
        </form>}
        {role !== "cr" && <form className="manage-card" onSubmit={submitAssignment}>
          <div className="manage-heading"><Plus size={18}/><h3>Create assignment</h3></div>
          <label>Title<input name="title" required maxLength={180}/></label>
          <label>Subject<input name="subject" required maxLength={120}/></label>
          <label>Description<textarea name="description" rows={3}/></label>
          <div className="form-pair"><label>Programme<input name="programme" placeholder="Blank = all"/></label><label>Batch<input name="batch" placeholder="Blank = all"/></label></div>
          <label>Due date<input name="due_date" type="date"/></label>
          <button className="button button-dark" disabled={busy}>Publish assignment <Plus size={15}/></button>
        </form>}
        {role === "admin" && <form className="manage-card" onSubmit={submitTimetable}>
          <div className="manage-heading"><Plus size={18}/><h3>Add timetable slot</h3></div>
          <label>Subject<input name="subject" required/></label>
          <div className="form-pair"><label>Day<select name="day" required>{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(day=><option key={day}>{day}</option>)}</select></label><label>Room<input name="room"/></label></div>
          <div className="form-pair"><label>Start<input name="start_time" type="time" required/></label><label>End<input name="end_time" type="time" required/></label></div>
          <div className="form-pair"><label>Programme<input name="programme" required/></label><label>Course<input name="course"/></label></div>
          <div className="form-pair"><label>Batch<input name="batch" required/></label><label>Semester<input name="semester"/></label></div>
          <div className="form-pair"><label>Section<input name="section"/></label><label>Department<input name="department"/></label></div>
          <label>Faculty profile ID (optional)<input name="faculty_id" type="number" min="1"/></label>
          <button className="button button-dark" disabled={busy}>Save timetable <Plus size={15}/></button>
        </form>}
      </div>
    </section>
  );
}

export function DeleteMaterialButton({ material, role }: { material: Material; role: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!["admin", "faculty"].includes(role)) return null;
  async function remove() {
    if (!window.confirm("Delete this study material?")) return;
    setBusy(true);
    const supabase = createClient();
    if (material.file_url && !material.file_url.startsWith("http")) {
      await supabase.storage.from("study-materials").remove([material.file_url]);
    }
    const { error } = await supabase.from("study_materials").delete().eq("id", material.id);
    setBusy(false);
    if (error) window.alert(error.message);
    else router.refresh();
  }
  return <button className="icon-button danger" onClick={remove} disabled={busy} aria-label="Delete study material"><Trash2 size={16}/></button>;
}
