"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Plus, Trash2, Newspaper, CalendarDays, Users } from "lucide-react";

type News = {id:number;title:string;excerpt:string|null;tag:string|null;published:boolean;published_date:string};
type Event = {id:number;name:string;description:string|null;event_date:string;event_time:string|null;venue:string|null;category:string|null;is_featured:boolean};
type Faculty = {id:number;name:string;designation:string;department:string|null;specialisation:string|null;email:string|null;is_active:boolean;sort_order:number};
type Props = {news:News[];events:Event[];faculty:Faculty[]};

export function AdminManager({news,events,faculty}:Props) {
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function submit(event:FormEvent<HTMLFormElement>, table:"news_items"|"events"|"faculty_directory") {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    const text=(key:string)=>String(form.get(key)||"").trim();
    let payload:Record<string,unknown>;
    if(table==="news_items") payload={title:text("title"),excerpt:text("excerpt")||null,tag:text("tag")||"UNIVERSITY UPDATE",body:text("excerpt")||null,published:form.get("published")==="on",published_date:text("date")||new Date().toISOString().slice(0,10)};
    else if(table==="events") payload={name:text("name"),description:text("description")||null,event_date:text("date"),event_time:text("time")||null,venue:text("venue")||null,category:text("category")||null,is_featured:form.get("featured")==="on"};
    else payload={name:text("name"),designation:text("designation"),department:text("department")||null,specialisation:text("specialisation")||null,email:text("email")||null,is_active:true};
    try {
      const supabase=createClient();
      const {error:insertError}=await supabase.from(table).insert(payload);
      if(insertError) throw insertError;
      formElement.reset();
      setMessage("Saved successfully."); router.refresh();
    } catch(cause) {setError(cause instanceof Error?cause.message:"Could not save this item.");}
    finally {setBusy(false);}
  }

  async function remove(table:"news_items"|"events"|"faculty_directory",id:number) {
    if(!window.confirm("Delete this item? This cannot be undone.")) return;
    setBusy(true);setError("");setMessage("");
    const {error:deleteError}=await createClient().from(table).delete().eq("id",id);
    setBusy(false);
    if(deleteError) setError(deleteError.message); else {setMessage("Item deleted.");router.refresh();}
  }

  return <section className="admin-content">
    {message&&<p className="admin-message">{message}</p>}{error&&<p className="admin-error">{error}</p>}
    <div className="admin-grid">
      <section className="admin-panel"><h2><Newspaper size={19}/> Publish university news</h2>
        <form onSubmit={e=>submit(e,"news_items")} className="admin-form">
          <label>Headline<input name="title" required maxLength={220}/></label>
          <label>Short description<textarea name="excerpt" rows={3}/></label>
          <div className="admin-form-row"><label>Category / tag<input name="tag" placeholder="Admissions, Examination…"/></label><label>Publish date<input name="date" type="date"/></label></div>
          <label className="admin-check"><input name="published" type="checkbox" defaultChecked/> Publish immediately</label>
          <button disabled={busy}><Plus size={15}/> Save news</button>
        </form>
        <div className="admin-list">{news.map(item=><article key={item.id}><div><strong>{item.title}</strong><small>{item.published?"Published":"Draft"} · {item.published_date}</small></div><button className="admin-delete" disabled={busy} onClick={()=>remove("news_items",item.id)} aria-label="Delete news"><Trash2 size={15}/></button></article>)}</div>
      </section>

      <section className="admin-panel"><h2><CalendarDays size={19}/> Add university event</h2>
        <form onSubmit={e=>submit(e,"events")} className="admin-form">
          <label>Event name<input name="name" required maxLength={180}/></label>
          <label>Description<textarea name="description" rows={3}/></label>
          <div className="admin-form-row"><label>Date<input name="date" type="date" required/></label><label>Time<input name="time" placeholder="10:00 AM"/></label></div>
          <label>Venue<input name="venue"/></label><label>Category<input name="category" placeholder="Academic, Cultural…"/></label>
          <label className="admin-check"><input name="featured" type="checkbox"/> Feature this event</label>
          <button disabled={busy}><Plus size={15}/> Save event</button>
        </form>
        <div className="admin-list">{events.map(item=><article key={item.id}><div><strong>{item.name}</strong><small>{item.event_date} · {item.venue||"Venue TBA"}</small></div><button className="admin-delete" disabled={busy} onClick={()=>remove("events",item.id)} aria-label="Delete event"><Trash2 size={15}/></button></article>)}</div>
      </section>

      <section className="admin-panel"><h2><Users size={19}/> Faculty directory</h2>
        <form onSubmit={e=>submit(e,"faculty_directory")} className="admin-form">
          <label>Faculty name<input name="name" required maxLength={160}/></label>
          <label>Designation<input name="designation" required maxLength={120}/></label>
          <div className="admin-form-row"><label>Department<input name="department"/></label><label>Email<input name="email" type="email"/></label></div>
          <label>Specialisation<input name="specialisation"/></label>
          <button disabled={busy}><Plus size={15}/> Add faculty profile</button>
        </form>
        <div className="admin-list">{faculty.map(item=><article key={item.id}><div><strong>{item.name}</strong><small>{item.designation} · {item.department||"Department not set"}</small></div><button className="admin-delete" disabled={busy} onClick={()=>remove("faculty_directory",item.id)} aria-label="Delete faculty profile"><Trash2 size={15}/></button></article>)}</div>
      </section>
    </div>
  </section>;
}
