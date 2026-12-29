"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { UserPlus, Check, X, PauseCircle, PlayCircle, RefreshCw } from "lucide-react";

type UserProfile = {
  id:number; full_name:string; email:string; role:string; status:string; is_active:boolean;
  department:string|null; enrollment_no:string|null; programme:string|null; batch:string|null;
  semester:string|null; section:string|null; designation:string|null; created_at:string;
  supabase_uid:string|null;
};
type Props={users:UserProfile[];currentProfileId:number;forcedDepartment?:string;allowAdminCreation?:boolean};

export function UserAccessManager({users,currentProfileId,forcedDepartment,allowAdminCreation=false}:Props) {
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [issuedCredential,setIssuedCredential]=useState<{email:string;password:string;role:string}|null>(null);

  async function createProfile(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setMessage("");setIssuedCredential(null);
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    const value=(key:string)=>String(form.get(key)||"").trim();
    const supabase=createClient();
    const {data:profileId,error:rpcError}=await supabase.rpc("admin_create_user_profile",{
      p_full_name:value("full_name"),p_email:value("email"),p_role:value("role"),
      p_department:value("department"),p_enrollment_no:value("enrollment_no")||null,
      p_programme:value("programme")||null,p_batch:value("batch")||null,
      p_semester:value("semester")||null,p_section:value("section")||null,
      p_designation:value("designation")||null
    });
    if(rpcError){setBusy(false);setError(rpcError.message);return;}
    const {data:provisioned,error:provisionError}=await supabase.functions.invoke("provision-account",{body:{profileId}});
    setBusy(false);
    if(provisionError || !provisioned?.success){
      setError(provisionError?.message || provisioned?.error || "Profile created, but login provisioning failed. Retry from the account record or contact UITS.");
      router.refresh();return;
    }
    setIssuedCredential({email:value("email"),password:provisioned.temporaryPassword,role:provisioned.role});
    formElement.reset();
    setMessage("Profile and login created. Copy the temporary password now; it will not be shown again.");
    router.refresh();
  }

  async function changeAccess(profile:UserProfile,status:"approved"|"rejected"|"pending",active:boolean) {
    const prompt=status==="approved"?"Approve this university account?":status==="rejected"?"Reject this account?":"Suspend this account?";
    if(!window.confirm(prompt))return;
    setBusy(true);setError("");setMessage("");
    const {error:rpcError}=await createClient().rpc("admin_set_user_access",{p_user_id:profile.id,p_status:status,p_is_active:active});
    setBusy(false);
    if(rpcError){setError(rpcError.message);return;}
    setMessage("Account access updated.");router.refresh();
  }

  const pending=users.filter(user=>user.status==="pending").length;
  return <section className="account-management">
    <div className="account-heading"><div><span className="section-kicker">IDENTITY & ACCESS</span><h2>University accounts</h2><p>Create student and staff records, then approve portal access after verification.</p></div><div className="account-pending"><strong>{pending}</strong><span>Pending approval</span></div></div>
    {message&&<p className="admin-message" role="status">{message}</p>}{error&&<p className="admin-error" role="alert">{error}</p>}
    {issuedCredential&&<section className="admin-panel temporary-credential" role="status"><h3>Temporary login credentials</h3><p>{issuedCredential.email} · {issuedCredential.role.toUpperCase()}</p><code>{issuedCredential.password}</code><button type="button" onClick={()=>navigator.clipboard.writeText("Login: "+issuedCredential.email+"\\nTemporary password: "+issuedCredential.password)}>Copy credentials</button><small>Share privately. This password is displayed only once.</small></section>}\n    <div className="account-layout">
      <section className="admin-panel">
        <h3><UserPlus size={18}/> Create university profile</h3>
        <form className="admin-form" onSubmit={createProfile}>
          <label>Full name<input name="full_name" required maxLength={160}/></label>
          <label>University email<input name="email" type="email" required maxLength={254}/></label>
          <div className="admin-form-row"><label>Account type<select name="role" defaultValue="student"><option value="student">Student</option><option value="faculty">Faculty</option><option value="cr">Class representative</option>{allowAdminCreation && <option value="admin">Department administrator</option>}</select></label>{forcedDepartment ? <input type="hidden" name="department" value={forcedDepartment}/> : <label>Department / school<input name="department" required placeholder="School / institute name"/></label>}</div>
          <div className="admin-form-row"><label>Programme<input name="programme" placeholder="BA, MA, B.Tech…"/></label><label>Batch / year<input name="batch" placeholder="2026–2030"/></label></div>
          <div className="admin-form-row"><label>Semester<input name="semester" placeholder="1–8"/></label><label>Section<input name="section" placeholder="A, B or —"/></label></div>
          <div className="admin-form-row"><label>Enrolment number<input name="enrollment_no"/></label><label>Designation (faculty)<input name="designation" placeholder="Assistant Professor"/></label></div>
          <button disabled={busy}><UserPlus size={15}/> Create pending profile</button>
          <small className="account-help">No password is created here. The user activates access using their university email after approval.</small>
        </form>
      </section>
      <section className="admin-panel">
        <div className="account-list-head"><h3>Registered profiles</h3><button type="button" className="account-refresh" onClick={()=>router.refresh()} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>
        <div className="account-list">
          {users.length===0?<p className="empty-state">No university profiles are registered yet.</p>:users.map(user=><article className="account-row" key={user.id}>
            <div className="account-details"><div className="account-person"><strong>{user.full_name}</strong><span className={user.status==="approved"&&user.is_active?"account-status approved":user.status==="rejected"?"account-status rejected":"account-status pending"}>{user.status}{!user.is_active&&user.status==="approved"?" · suspended":""}</span></div>
              <small>{user.email} · {user.role.toUpperCase()}</small><small>{[user.department,user.programme,user.semester ? "Semester " + user.semester : null,user.section ? "Section " + user.section : null].filter(Boolean).join(" · ")||"Department not specified"}</small>
              <small>{user.supabase_uid?"Login linked":"Login not activated"} · Added {new Date(user.created_at).toLocaleDateString("en-IN")}</small>
            </div>
            <div className="account-actions">
              {user.status!=="approved"&&<button disabled={busy} title="Approve account" onClick={()=>changeAccess(user,"approved",true)}><Check size={15}/> Approve</button>}
              {user.status!=="rejected"&&user.id!==currentProfileId&&<button className="reject" disabled={busy} title="Reject account" onClick={()=>changeAccess(user,"rejected",false)}><X size={15}/> Reject</button>}
              {user.status==="approved"&&user.is_active&&user.id!==currentProfileId&&<button className="suspend" disabled={busy} title="Suspend access" onClick={()=>changeAccess(user,"approved",false)}><PauseCircle size={15}/> Suspend</button>}
              {user.status==="approved"&&!user.is_active&&<button disabled={busy} title="Restore access" onClick={()=>changeAccess(user,"approved",true)}><PlayCircle size={15}/> Activate</button>}
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </section>;
}
