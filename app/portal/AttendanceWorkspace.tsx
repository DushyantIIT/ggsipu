"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MapPin, Play, Square, CheckCircle2, Clock3 } from "lucide-react";

type Slot={id:number;subject:string;day_of_week:string;start_time:string;end_time:string;room:string|null;programme:string;batch:string;semester:string|null;section:string|null};
type Session={id:number;date:string;opened_at:string;closed_at?:string|null;is_open?:boolean;session_cap?:number|null;slot_id?:number;slot?:{subject?:string;day_of_week?:string;room?:string|null}|{subject?:string;day_of_week?:string;room?:string|null}[]|null;records?:{id:number;review_status:string}[]|null};
type Props={role:string;slots:Slot[];sessions:Session[]};

function locate():Promise<GeolocationPosition>{
  return new Promise((resolve,reject)=>{
    if(!navigator.geolocation){reject(new Error("Location services are unavailable on this device."));return;}
    navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:12000,maximumAge:0});
  });
}

export function AttendanceWorkspace({role,slots,sessions}:Props){
  const router=useRouter();
  const [slotId,setSlotId]=useState("");
  const [busyId,setBusyId]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const isStudent=role==="student";
  const canManage=role==="faculty"||role==="admin";

  async function startSession(){
    if(!slotId){setError("Select a timetable class first.");return;}
    setBusy(true);setError("");setMessage("");
    try{
      const position=await locate();
      const {data,error:rpcError}=await createClient().rpc("start_attendance_session",{
        p_slot_id:Number(slotId),p_latitude:position.coords.latitude,p_longitude:position.coords.longitude,
        p_accuracy:position.coords.accuracy,p_session_cap:1024
      });
      if(rpcError)throw rpcError;
      setMessage("Attendance session started. Students in this class can now mark attendance.");
      router.refresh();
    }catch(cause){
      setError(cause instanceof Error?cause.message:"Could not start the attendance session. Allow location access and try again.");
    }finally{setBusy(false);}
  }

  async function closeSession(id:number){
    if(!window.confirm("Close this attendance session? Students will no longer be able to mark attendance."))return;
    setBusyId(id);setError("");setMessage("");
    const {error:rpcError}=await createClient().rpc("close_attendance_session",{p_session_id:id});
    setBusyId(null);
    if(rpcError)setError(rpcError.message);else{setMessage("Attendance session closed.");router.refresh();}
  }

  async function markPresent(id:number){
    setBusyId(id);setError("");setMessage("");
    let latitude:number|null=null,longitude:number|null=null;
    try{
      const position=await locate();latitude=position.coords.latitude;longitude=position.coords.longitude;
    }catch{
      // A mark without GPS is recorded for manual review rather than silently discarded.
    }
    const {error:rpcError}=await createClient().rpc("mark_session_attendance",{
      p_session_id:id,p_latitude:latitude,p_longitude:longitude,p_device_uuid:crypto.randomUUID()
    });
    setBusyId(null);
    if(rpcError)setError(rpcError.message);else{setMessage(latitude===null?"Attendance submitted for manual review because GPS was unavailable.":"Attendance marked successfully.");router.refresh();}
  }

  if(!isStudent&&!canManage)return null;
  return <section className="portal-section attendance-workspace">
    <div className="portal-section-head"><div><div className="section-kicker">LIVE CLASS REGISTER</div><h2><MapPin size={21}/> Attendance</h2></div></div>
    {message&&<p className="portal-success" role="status">{message}</p>}{error&&<p className="auth-error" role="alert">{error}</p>}
    {canManage&&<div className="attendance-start">
      <label>Choose a class
        <select value={slotId} onChange={event=>setSlotId(event.target.value)}>
          <option value="">Select from your timetable</option>
          {slots.map(slot=><option key={slot.id} value={slot.id}>{slot.subject} · {slot.day_of_week} · {slot.start_time}–{slot.end_time} · {slot.programme} {slot.batch} Sem {slot.semester||"—"} {slot.section||""}</option>)}
        </select>
      </label>
      <button className="button button-dark" onClick={startSession} disabled={busy||!slotId}><Play size={15}/> Start attendance</button>
      <small>Starting a session records the faculty device location as the classroom reference. Capacity: 1,024 students.</small>
    </div>}
    <div className="attendance-session-list">
      {sessions.length===0?<p className="empty-state">{isStudent?"There are no open attendance sessions for your class right now.":"No attendance sessions have been started yet."}</p>:sessions.map(session=>{
        const slot=Array.isArray(session.slot)?session.slot[0]:session.slot;
        return <article className="attendance-session" key={session.id}>
          <div className="attendance-session-info">
            <strong>{slot?.subject||"Class attendance"}</strong>
            <span>{slot?.day_of_week||"Today"} · {slot?.room||"Room not set"}</span>
            <small><Clock3 size={12}/> {new Date(session.opened_at).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})} · {session.date}</small>
            {!isStudent&&<small>{session.records?.length??0} marked · {session.records?.filter(record=>record.review_status!=="approved").length??0} flagged for review</small>}
          </div>
          {isStudent
            ?<button className="button button-dark" disabled={busyId===session.id} onClick={()=>markPresent(session.id)}><CheckCircle2 size={15}/>{busyId===session.id?"Submitting…":"Mark present"}</button>
            :session.is_open
              ?<button className="attendance-close" disabled={busyId===session.id} onClick={()=>closeSession(session.id)}><Square size={14}/>{busyId===session.id?"Closing…":"Close session"}</button>
              :<span className="attendance-closed">Closed</span>}
        </article>;
      })}
    </div>
    {isStudent&&<small className="attendance-note">Your location is checked against the classroom reference. If GPS is unavailable, your submission is flagged for manual review. Location checks are a verification signal, not proof of physical presence.</small>}
  </section>;
}
