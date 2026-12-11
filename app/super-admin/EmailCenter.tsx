"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Activity, FileText, Mail, Plus, RefreshCw, Save, Send, ShieldCheck, Trash2 } from "lucide-react";

type Template = { id: string; name: string; subject: string; body: string; category: string; updated_at: string };
type Log = { id: number; recipient_email: string; status: string; error_message: string | null; processed_at: string; campaign_id: string };
type Overview = { provider: string; configured: boolean; sender: string; templates: Template[]; logs: Log[] };

export function EmailCenter() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [template, setTemplate] = useState<Partial<Template>>({ name: "", subject: "", body: "", category: "general" });
  const [testTo, setTestTo] = useState("");

  async function call(action: string, payload: Record<string, unknown> = {}) {
    const { data, error } = await createClient().functions.invoke("email-center", { body: { action, ...payload } });
    if (error) throw new Error(error.message || "Email service request failed.");
    if (data?.error) throw new Error(data.error);
    return data;
  }
  async function refresh() {
    setLoading(true); setError("");
    try { setData(await call("overview")); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load email centre."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);
  async function saveTemplate(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await call("save-template", { template }); setTemplate({ name: "", subject: "", body: "", category: "general" }); setNotice("Template saved."); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save template."); }
    finally { setBusy(false); }
  }
  async function deleteTemplate(id: string) {
    if (!window.confirm("Delete this email template?")) return;
    setBusy(true);
    try { await call("delete-template", { id }); setNotice("Template deleted."); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete template."); }
    finally { setBusy(false); }
  }
  async function sendTest(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await call("test-send", { to: testTo }); setNotice("Test email accepted by the provider."); }
    catch (e) { setError(e instanceof Error ? e.message : "Test email failed."); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel email-center-panel">
    <div className="email-settings-heading"><div><span className="section-kicker">UITS · EMAIL OPERATIONS</span><h2><Mail size={19}/> University email centre</h2><p>Provider health, reusable templates, test delivery and recent recipient activity.</p></div><span className="admin-secure"><ShieldCheck size={15}/> Super Admin</span></div>
    {notice && <p className="admin-message" role="status">{notice}</p>}{error && <p className="admin-error" role="alert">{error}</p>}
    <div className="email-center-toolbar"><button type="button" className="admin-secondary-button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> Refresh status</button><span>{loading ? "Checking service…" : data?.configured ? "Provider credentials detected" : "Provider setup required"}</span></div>
    <div className="admin-stats email-center-stats">
      <div><small>Provider</small><strong>{data?.provider || "Resend"}</strong></div>
      <div><small>Delivery configuration</small><strong>{data?.configured ? "Configured" : "Pending"}</strong></div>
      <div><small>Saved templates</small><strong>{data?.templates?.length ?? "—"}</strong></div>
      <div><small>Recent delivery records</small><strong>{data?.logs?.length ?? "—"}</strong></div>
    </div>
    <div className="email-center-grid">
      <div className="email-center-card"><h3><Send size={17}/> Send a test email</h3><p>Send a single verification message to an address you control. This does not contact students.</p><form className="admin-form" onSubmit={sendTest}><label>Test recipient<input type="email" required value={testTo} onChange={e=>setTestTo(e.target.value)} placeholder="your-email@example.com"/></label><button type="submit" disabled={busy || !data?.configured}><Send size={14}/> Send test</button></form></div>
      <div className="email-center-card"><h3><ShieldCheck size={17}/> Provider setup checklist</h3><ul><li>Set <code>RESEND_API_KEY</code> as a Supabase Edge Function secret.</li><li>Verify the sending domain or sender address with Resend.</li><li>Configure sender identity under Student email settings.</li><li>Send a test email before launching a campaign.</li></ul><p className="email-center-hint">API keys are never stored in this website or browser.</p></div>
    </div>
    <div className="email-center-card email-template-card"><h3><FileText size={17}/> Email template library</h3><form className="admin-form" onSubmit={saveTemplate}>
      <div className="admin-form-row"><label>Template name<input required maxLength={100} value={template.name || ""} onChange={e=>setTemplate(v=>({...v,name:e.target.value}))} placeholder="Semester registration notice"/></label><label>Category<select value={template.category || "general"} onChange={e=>setTemplate(v=>({...v,category:e.target.value}))}><option value="general">General</option><option value="academic">Academic</option><option value="admissions">Admissions</option><option value="examination">Examinations</option><option value="administrative">Administrative</option></select></label></div>
      <label>Subject<input required maxLength={180} value={template.subject || ""} onChange={e=>setTemplate(v=>({...v,subject:e.target.value}))} placeholder="Email subject"/></label>
      <label>Message body<textarea required rows={5} maxLength={20000} value={template.body || ""} onChange={e=>setTemplate(v=>({...v,body:e.target.value}))} placeholder="Write a reusable message. Use {{student_name}} or {{programme}} as placeholders."/></label>
      <button type="submit" disabled={busy}><Save size={14}/> Save template</button>
    </form>
    <div className="email-template-list">{(data?.templates || []).map(t=><article key={t.id}><div><strong>{t.name}</strong><small>{t.category} · {t.subject}</small><p>{t.body.slice(0,180)}{t.body.length>180?"…":""}</p></div><div className="email-template-actions"><button type="button" className="admin-secondary-button" onClick={()=>setTemplate(t)}>Edit</button><button type="button" className="admin-secondary-button" onClick={()=>deleteTemplate(t.id)} disabled={busy} aria-label="Delete template"><Trash2 size={14}/></button></div></article>)}</div></div>
    <div className="email-center-card"><h3><Activity size={17}/> Recent delivery activity</h3><div className="email-log-table"><div className="email-log-row email-log-head"><span>Recipient</span><span>Status</span><span>Processed</span></div>{(data?.logs || []).map(log=><div className="email-log-row" key={log.id}><span>{log.recipient_email}</span><span className={log.status==="sent"?"email-status-sent":"email-status-failed"}>{log.status}</span><span>{new Date(log.processed_at).toLocaleString()}</span>{log.error_message && <small>{log.error_message}</small>}</div>)}{!loading && !data?.logs?.length && <p className="email-center-hint">No delivery records yet.</p>}</div></div>
  </section>;
}
