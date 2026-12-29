"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { KeyRound, ShieldCheck } from "lucide-react";

export default function ChangePasswordPage() {
  const router=useRouter();
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");
    if(password.length<12){setError("Use at least 12 characters.");return;}
    if(password!==confirm){setError("The passwords do not match.");return;}
    setBusy(true);
    const supabase=createClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user){setBusy(false);setError("Your session has expired. Sign in again.");return;}
    const {error:updateError}=await supabase.auth.updateUser({password});
    if(updateError){setBusy(false);setError(updateError.message);return;}
    const {error:flagError}=await supabase.from("users").update({must_change_password:false}).eq("supabase_uid",user.id);
    setBusy(false);
    if(flagError){setError("Password changed, but the first-login flag could not be cleared. Contact UITS before continuing.");return;}
    router.replace("/portal");router.refresh();
  }

  return <main className="portal-page"><div className="portal-shell" style={{maxWidth:560,paddingTop:80}}><section className="portal-section"><div className="section-kicker">ACCOUNT SECURITY</div><h1><KeyRound size={25}/> Change your temporary password</h1><p>Your administrator issued a one-time password. Create a new private password before accessing your university portal.</p><form className="admin-form" onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" minLength={12} value={password} onChange={e=>setPassword(e.target.value)} required/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} value={confirm} onChange={e=>setConfirm(e.target.value)} required/></label>{error&&<p className="admin-error" role="alert">{error}</p>}<button disabled={busy}><ShieldCheck size={16}/> {busy?"Updating…":"Set new password"}</button></form></section></div></main>;
}
