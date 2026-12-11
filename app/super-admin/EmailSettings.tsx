"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Mail, Save, ShieldCheck } from "lucide-react";

export function EmailSettings() {
  const router = useRouter();
  const [senderEmail, setSenderEmail] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [displayName, setDisplayName] = useState("Guru Gobind Singh Indraprastha University");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    createClient().rpc("admin_get_email_settings").then(({ data, error: loadError }) => {
      if (!active) return;
      if (loadError) setError("Email settings could not be loaded. Check the database migration and administrator permissions.");
      else if (data) {
        setSenderEmail(data.sender_email ?? "");
        setReplyTo(data.reply_to_email ?? "");
        setDisplayName(data.display_name ?? "Guru Gobind Singh Indraprastha University");
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage(""); setError("");
    const supabase = createClient();
    const { error: saveError } = await supabase.rpc("admin_update_email_settings", {
      p_sender_email: senderEmail.trim(),
      p_reply_to_email: replyTo.trim() || null,
      p_display_name: displayName.trim() || "Guru Gobind Singh Indraprastha University",
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setMessage("Sender settings saved. Email delivery remains disabled until the selected sending provider verifies this address and its credentials are configured.");
    router.refresh();
  }

  return <section className="admin-panel email-settings-panel">
    <div className="email-settings-heading">
      <div><span className="section-kicker">COMMUNICATIONS · UITS ONLY</span><h2><Mail size={19}/> Student email settings</h2>
        <p>Choose the sender identity used for student announcements, notices and university communications.</p></div>
      <span className="admin-secure"><ShieldCheck size={15}/> Super Admin only</span>
    </div>
    {message && <p className="admin-message" role="status">{message}</p>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    <form className="admin-form" onSubmit={save}>
      <label>Sender email address
        <input type="email" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} placeholder="Leave blank — admin can configure any sender address later" maxLength={254}/>
      </label>
      <div className="admin-form-row">
        <label>Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={120}/></label>
        <label>Reply-to email (optional)<input type="email" value={replyTo} onChange={e => setReplyTo(e.target.value)} placeholder="Optional reply address" maxLength={254}/></label>
      </div>
      <div className="email-settings-note">
        <strong>{senderEmail ? "Sender address entered — provider verification required" : "No sender address configured"}</strong>
        <span>The sender can be any valid email address; it does not have to use the university domain. The email provider must verify/authorize the sender or its domain before messages can be delivered. Provider credentials will be configured securely by UITS, not stored in this form.</span>
      </div>
      <button type="submit" disabled={loading || saving}><Save size={15}/>{loading ? "Loading settings…" : saving ? "Saving…" : "Save email settings"}</button>
    </form>
  </section>;
}
