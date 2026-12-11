"use client";

import { FormEvent, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Mail, Users, Send, Eye, RefreshCw, ShieldCheck, AlertCircle } from "lucide-react";

type Audience = "student" | "faculty" | "both";
type Filters = { audience: Audience; department: string; programme: string; semester: string };
type Preview = { count: number; filters: Filters };
type Campaign = { id: string; total_count: number; sent_count: number; failed_count: number; next_offset: number; has_more: boolean };

const emptyFilters: Filters = { audience: "student", department: "", programme: "", semester: "" };

export function BulkMailSender() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const supabase = useMemo(() => createClient(), []);

  async function invoke(payload: Record<string, unknown>) {
    const { data, error: invokeError } = await supabase.functions.invoke("bulk-mail", { body: payload });
    if (invokeError) throw new Error(invokeError.message || "Bulk mail service request failed.");
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async function loadPreview() {
    setBusy(true); setError(""); setMessage(""); setCampaign(null);
    try {
      const data = await invoke({ action: "preview", filters });
      setPreview({ count: Number(data.count || 0), filters });
      setMessage(`${Number(data.count || 0).toLocaleString()} eligible recipients found.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not preview recipients."); }
    finally { setBusy(false); }
  }

  async function startCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview || preview.count < 1) { setError("Preview recipients before sending."); return; }
    if (!window.confirm(`Send “${subject.trim()}” to ${preview.count.toLocaleString()} recipients? The system sends in batches of 100.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const data = await invoke({ action: "start", filters: preview.filters, subject: subject.trim(), body });
      setCampaign(data.campaign as Campaign);
      setMessage(data.message || "Campaign created.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start campaign."); }
    finally { setBusy(false); }
  }

  async function sendNextBatch() {
    if (!campaign) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const data = await invoke({ action: "continue", campaign_id: campaign.id });
      setCampaign(data.campaign as Campaign);
      setMessage(data.message || "Batch processed.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not process the next batch."); }
    finally { setBusy(false); }
  }

  const setFilter = (key: keyof Filters, value: string) => {
    setFilters(current => ({ ...current, [key]: value }));
    setPreview(null);
  };

  return <section className="admin-panel bulk-mail-panel">
    <div className="email-settings-heading">
      <div><span className="section-kicker">COMMUNICATIONS · UNIVERSITY MAIL</span><h2><Mail size={19}/> Bulk mail sender</h2>
        <p>Send official announcements to students and faculty with controlled recipient filters.</p></div>
      <span className="admin-secure"><ShieldCheck size={15}/> Admin access</span>
    </div>
    {message && <p className="admin-message" role="status">{message}</p>}
    {error && <p className="admin-error" role="alert"><AlertCircle size={15}/> {error}</p>}

    <form className="admin-form" onSubmit={startCampaign}>
      <div className="admin-form-row bulk-mail-filters">
        <label>Recipients
          <select value={filters.audience} onChange={e => setFilter("audience", e.target.value)}>
            <option value="student">Students</option><option value="faculty">Faculty</option><option value="both">Students and faculty</option>
          </select>
        </label>
        <label>School / department
          <input value={filters.department} onChange={e => setFilter("department", e.target.value)} placeholder="All accessible departments"/>
        </label>
      </div>
      <div className="admin-form-row bulk-mail-filters">
        <label>Programme (students)
          <input value={filters.programme} onChange={e => setFilter("programme", e.target.value)} placeholder="All programmes"/>
        </label>
        <label>Semester (students)
          <select value={filters.semester} onChange={e => setFilter("semester", e.target.value)}>
            <option value="">All semesters</option>{["1","2","3","4","5","6","7","8"].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
      </div>
      <div className="bulk-mail-preview">
        <div><Users size={19}/><span><strong>{preview ? preview.count.toLocaleString() : "—"}</strong><small>Eligible recipients</small></span></div>
        <button type="button" className="admin-secondary-button" onClick={loadPreview} disabled={busy}><Eye size={15}/>{busy ? "Please wait…" : "Preview recipients"}</button>
      </div>
      <div className="bulk-mail-divider"/>
      <label>Email subject<input value={subject} onChange={e => setSubject(e.target.value)} required maxLength={180} placeholder="Enter a clear subject"/></label>
      <label>Message
        <textarea value={body} onChange={e => setBody(e.target.value)} required rows={9} maxLength={20000} placeholder="Write the university announcement. Plain text is supported; line breaks are preserved."/>
      </label>
      <div className="email-settings-note">
        <strong>Before sending</strong>
        <span>Only approved, active accounts with valid email addresses are eligible. Emails are sent individually through the provider's batch API; recipients cannot see one another's addresses. Each send operation processes up to 100 recipients. Continue processing until the campaign is complete.</span>
      </div>
      <button type="submit" disabled={busy || !preview || preview.count < 1 || !subject.trim() || !body.trim() || !!campaign}><Send size={15}/>{busy ? "Processing…" : "Start bulk email campaign"}</button>
    </form>

    {campaign && <div className="bulk-mail-campaign">
      <div className="bulk-mail-campaign-head"><strong>Campaign progress</strong><span>{campaign.sent_count + campaign.failed_count} / {campaign.total_count} processed</span></div>
      <div className="bulk-mail-progress"><span style={{ width: `${campaign.total_count ? Math.min(100, ((campaign.sent_count + campaign.failed_count) / campaign.total_count) * 100) : 0}%` }}/></div>
      <div className="bulk-mail-counts"><span>Sent <strong>{campaign.sent_count}</strong></span><span>Failed <strong>{campaign.failed_count}</strong></span><span>Remaining <strong>{Math.max(0, campaign.total_count - campaign.sent_count - campaign.failed_count)}</strong></span></div>
      {campaign.has_more ? <button type="button" onClick={sendNextBatch} disabled={busy}><RefreshCw size={15}/>{busy ? "Processing batch…" : "Send next batch (up to 100)"}</button> : <p className="admin-message">Campaign processing complete. Review the sent and failed totals above.</p>}
    </div>}
  </section>;
}
