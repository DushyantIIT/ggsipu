"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowRight, Bell, BookOpen, Building2, CalendarDays, ChevronDown,
  GraduationCap, Menu, ShieldCheck, Sparkles, X
} from "lucide-react";

const quickLinks = [
  { icon: GraduationCap, title: "Student Portal", detail: "Classes, attendance, results and more", href: "#home-login" },
  { icon: BookOpen, title: "Academics", detail: "Programmes, syllabus and examinations", href: "#academics" },
  { icon: CalendarDays, title: "Admissions", detail: "Explore admission information", href: "#admissions" },
  { icon: Building2, title: "University Schools", detail: "Discover schools and institutes", href: "#schools" }
];

export default function Home() {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [department, setDepartment] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  async function handleHomeLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
      if (signInError) throw signInError;
      const { error: claimError } = await supabase.rpc("claim_my_university_profile", { p_department: department.trim() });
      if (claimError) throw claimError;
      const { data: profile, error: profileError } = await supabase.from("users")
        .select("id,status,is_active,department,role")
        .eq("supabase_uid", data.user.id).maybeSingle();
      const profileDepartment = (profile?.department ?? (profile?.role === "admin" ? "University Administration" : "")).trim().toLocaleLowerCase();
      if (profileError || !profile || profile.status !== "approved" || !profile.is_active || profileDepartment !== department.trim().toLocaleLowerCase()) {
        await supabase.auth.signOut();
        throw new Error("Your account is not linked to an active, approved GGSIPU profile. Please contact your institute administrator.");
      }
      router.replace("/portal");
      router.refresh();
    } catch (cause) {
      setLoginError(cause instanceof Error ? cause.message : "Unable to sign in. Please try again.");
    } finally {
      setLoginBusy(false);
    }
  }
  const [news, setNews] = useState<Array<{id:number;title:string;excerpt:string|null;tag:string|null;published_date:string}>>([]);
  const [events, setEvents] = useState<Array<{id:number;name:string;description:string|null;event_date:string;venue:string|null}>>([]);
  const [contentLoading, setContentLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    Promise.all([
      supabase.from("news_items").select("id,title,excerpt,tag,published_date").eq("published", true).order("published_date", {ascending:false}).limit(4),
      supabase.from("events").select("id,name,description,event_date,venue").order("event_date", {ascending:true}).gte("event_date", new Date().toISOString().slice(0,10)).limit(3),
    ]).then(([newsResult, eventResult]) => {
      if (!active) return;
      setNews(newsResult.data ?? []);
      setEvents(eventResult.data ?? []);
    }).catch(() => { if (active) { setNews([]); setEvents([]); } })
      .finally(() => { if (active) setContentLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main>
      <div className="topline">
        <div className="shell topline-inner">
          <span>Guru Gobind Singh Indraprastha University</span>
          <div><a href="#notices">Notices</a><a href="#contact">Contact</a><a href="#help">Help centre</a></div>
        </div>
      </div>

      <header className="header">
        <div className="shell nav-wrap">
          <a className="brand" href="#" aria-label="GGSIPU home">
            <div className="seal"><GraduationCap size={25} /></div>
            <div><strong>GGSIPU</strong><span>Guru Gobind Singh Indraprastha University</span></div>
          </a>
          <nav className={mobileOpen ? "nav-links open" : "nav-links"}>
            <a href="#about" onClick={() => setMobileOpen(false)}>About</a>
            <a href="#academics" onClick={() => setMobileOpen(false)}>Academics</a>
            <a href="#schools" onClick={() => setMobileOpen(false)}>Schools &amp; Institutes</a>
            <a href="#admissions" onClick={() => setMobileOpen(false)}>Admissions</a>
            <a href="#notices" onClick={() => setMobileOpen(false)}>Notices</a>
          </nav>
          <a className="nav-portal" href="#home-login">Student login <ArrowRight size={16} /></a>
          <button className="mobile-toggle" aria-label="Toggle navigation" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-grid" />
        <div className="shell hero-content">
          <div className="eyebrow"><span className="pulse" /> A connected university experience</div>
          <div className="hero-copy-column">
            <h1>One university.<br /><em>Many possibilities.</em></h1>
            <p className="hero-copy">Your gateway to learning, campus life, academic resources and the people who make GGSIPU.</p>
            <div className="hero-actions"><a className="text-link" href="#about">Explore the university <ArrowRight size={16} /></a></div>
            <div className="hero-note"><ShieldCheck size={17} /> A unified digital gateway for the GGSIPU community</div>
          </div>
          <aside id="home-login" className="home-login-glass" aria-label="Student and staff login">
            <div className="glass-heading"><div className="glass-icon"><GraduationCap size={23}/></div><div><span>GGSIPU DIGITAL CAMPUS</span><h2>Welcome back</h2></div></div>
            <p className="glass-intro">Sign in to access your university portal</p>
            {loginError && <div className="glass-error" role="alert">{loginError}</div>}
            <form className="glass-login-form" onSubmit={handleHomeLogin}>
              <label htmlFor="home-department">School / Centre / Department</label>
              <select id="home-department" required value={department} onChange={e=>setDepartment(e.target.value)}>
                <option value="" disabled>Select your school or centre</option>
                <optgroup label="University Schools">
                  <option value="University School of Information, Communication & Technology">USICT — Information, Communication & Technology</option>
                  <option value="University School of Chemical Technology">USCT — Chemical Technology</option>
                  <option value="University School of Biotechnology">USBT — Biotechnology</option>
                  <option value="University School of Management Studies">USMS — Management Studies</option>
                  <option value="University School of Environment Management">USEM — Environment Management</option>
                  <option value="University School of Basic & Applied Sciences">USBAS — Basic & Applied Sciences</option>
                  <option value="University School of Humanities & Social Sciences">USHSS — Humanities & Social Sciences</option>
                  <option value="University School of Law and Legal Studies">USLLS — Law and Legal Studies</option>
                  <option value="University School of Education">USE — Education</option>
                  <option value="University School of Medicine and Allied Health Sciences">USMAHS — Medicine and Allied Health Sciences</option>
                  <option value="University School of Liberal Arts">USLA — Liberal Arts</option>
                  <option value="University School Ayush">University School Ayush</option>
                  <option value="University School of Fire and Industrial Safety">USFIS — Fire and Industrial Safety</option>
                  <option value="University School of Film Making">University School of Film Making</option>
                  <option value="University East Campus (Surajmal Vihar, Delhi)">University East Campus</option>
                  <option value="University School of Automation & Robotics">USAR — Automation & Robotics</option>
                  <option value="University School of Design & Innovation">USDI — Design & Innovation</option>
                  <option value="University School of Mass Communication">USMC — Mass Communication</option>
                  <option value="University School of Architecture & Planning">USAP — Architecture & Planning</option>
                </optgroup>
                <optgroup label="University Centres">
                  <option value="University Centre for Disaster Management Studies">Centre for Disaster Management Studies</option>
                  <option value="Centre of Excellence in Pharmaceutical Sciences">Centre of Excellence in Pharmaceutical Sciences</option>
                  <option value="Centre for Human Values & Ethics">Centre for Human Values & Ethics</option>
                  <option value="In-Situ Centre for Indian Knowledge System and Technology Innovation">In-Situ Centre for Indian Knowledge System and Technology Innovation</option>
                  <option value="Centre of Online & Distance Education">Centre of Online & Distance Education</option>
                  <option value="Legal Aid Center">Legal Aid Center</option>
                  <option value="Indraprastha Centre for Skill Development">Indraprastha Centre for Skill Development</option>
                </optgroup>
                <optgroup label="University Administration"><option value="University Administration">University Administration</option></optgroup>
              </select>
              <label htmlFor="home-email">University email</label>
              <input id="home-email" type="email" autoComplete="username" required value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} placeholder="name@university.ac.in"/>
              <label htmlFor="home-password">Password</label>
              <input id="home-password" type="password" autoComplete="current-password" required value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} placeholder="Enter your password"/>
              <button className="glass-submit" disabled={loginBusy}>{loginBusy ? "Signing in…" : "Sign in securely"} <ArrowRight size={17}/></button>
            </form>
            <div className="glass-links"><a href="/login?mode=register">Activate account</a><a href="/login?mode=reset">Forgot password?</a></div>
            <div className="glass-secure"><ShieldCheck size={14}/> University-approved accounts only</div>
          </aside>
        </div>
        <div className="hero-side-label">DELHI · INDIA</div>
      </section>

      <section className="quick-section">
        <div className="shell">
          <div className="section-kicker">YOUR UNIVERSITY, WITHIN REACH</div>
          <div className="quick-grid">
            {quickLinks.map(({ icon: Icon, title, detail, href }) => (
              <a className="quick-card" href={href} key={title}>
                <div className="quick-icon"><Icon size={21} /></div>
                <div className="quick-text"><strong>{title}</strong><span>{detail}</span></div>
                <ArrowRight className="quick-arrow" size={18} />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="feature-section" id="about">
        <div className="shell feature-grid">
          <div>
            <div className="section-kicker">THE GGSIPU COMMUNITY</div>
            <h2>A digital campus<br /><em>that brings us together.</em></h2>
          </div>
          <div className="feature-copy">
            <p>A single starting point for students across university schools and affiliated institutes. Find the information you need, reach your academic services and stay connected with university updates.</p>
            <a className="dark-link" href="#schools">Discover the university <ArrowRight size={16} /></a>
          </div>
        </div>
        <div className="shell feature-cards">
          <article className="feature-card navy" id="academics"><span>01 / LEARNING</span><BookOpen size={26}/><h3>Academic life</h3><p>Programmes, academic calendars, examination information and learning resources.</p></article>
          <article className="feature-card sand" id="schools"><span>02 / COMMUNITY</span><Building2 size={26}/><h3>Schools &amp; institutes</h3><p>A university-wide directory connecting the GGSIPU academic community.</p></article>
          <article className="feature-card coral" id="admissions"><span>03 / OPPORTUNITY</span><Sparkles size={26}/><h3>Admissions</h3><p>Explore pathways, admission updates and important student information.</p></article>
        </div>
      </section>

      <section className="notice-section" id="notices">
        <div className="shell notice-inner">
          <div><div className="section-kicker">STAY IN THE LOOP</div><h2>University updates,<br /><em>all in one place.</em></h2></div>
          <div className="home-live-content">
            {contentLoading && <div className="home-live-empty"><Bell size={20}/> Loading university updates…</div>}
            {!contentLoading && news.length === 0 && <div className="home-live-empty"><Bell size={20}/><span><strong>No published news yet</strong><small>Official university updates will appear here when published.</small></span></div>}
            {news.map(item => <article className="home-news-item" key={item.id}><span>{item.tag || "UNIVERSITY UPDATE"} · {item.published_date}</span><strong>{item.title}</strong><p>{item.excerpt}</p></article>)}
            {events.length > 0 && <div className="home-events"><strong>Upcoming events</strong>{events.map(event => <div key={event.id}><span>{event.event_date}</span><b>{event.name}</b><small>{event.venue || "Venue to be announced"}</small></div>)}</div>}
          </div>
        </div>
      </section>

      <footer id="contact">
        <div className="shell footer-inner">
          <a className="brand footer-brand" href="#"><div className="seal"><GraduationCap size={24}/></div><div><strong>GGSIPU</strong><span>Guru Gobind Singh Indraprastha University</span></div></a>
          <span className="footer-note">A unified digital gateway · Initial concept preview</span>
        </div>
      </footer>

    </main>
  );
}