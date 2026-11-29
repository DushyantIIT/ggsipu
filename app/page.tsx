"use client";

import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowRight, Bell, BookOpen, Building2, CalendarDays,
  GraduationCap, Menu, ShieldCheck, Sparkles, X
} from "lucide-react";
import { LoginForm } from "@/components/LoginForm";

const quickLinks = [
  { icon: GraduationCap, title: "Student Portal", detail: "Classes, attendance, results and more", href: "/login" },
  { icon: BookOpen, title: "Academics", detail: "Programmes, syllabus and examinations", href: "#academics" },
  { icon: CalendarDays, title: "Admissions", detail: "Explore admission information", href: "#admissions" },
  { icon: Building2, title: "University Schools", detail: "Discover schools and institutes", href: "#schools" }
];

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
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
            <div className="seal official-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU official university emblem" /></div>
            <div><strong>GGSIPU</strong><span>Guru Gobind Singh Indraprastha University</span></div>
          </a>
          <nav className={mobileOpen ? "nav-links open" : "nav-links"}>
            <a href="#about" onClick={() => setMobileOpen(false)}>About</a>
            <a href="#academics" onClick={() => setMobileOpen(false)}>Academics</a>
            <a href="#schools" onClick={() => setMobileOpen(false)}>Schools &amp; Institutes</a>
            <a href="#admissions" onClick={() => setMobileOpen(false)}>Admissions</a>
            <a href="#notices" onClick={() => setMobileOpen(false)}>Notices</a>
          </nav>
          <button className="nav-portal" type="button" onClick={() => setLoginOpen(true)}>Student login <ArrowRight size={16} /></button>
          <button className="mobile-toggle" aria-label="Toggle navigation" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-grid" />
        <div className="shell hero-content">
          <div className="eyebrow"><span className="pulse" /> A connected university experience</div>
          <h1>One university.<br /><em>Many possibilities.</em></h1>
          <p className="hero-copy">Your gateway to learning, campus life, academic resources and the people who make GGSIPU.</p>
          <div className="hero-actions">
            <button className="button button-light" type="button" onClick={() => setLoginOpen(true)}>Go to student portal <ArrowRight size={17} /></button>
            <a className="text-link" href="#about">Explore the university <ArrowRight size={16} /></a>
          </div>
          <div className="hero-note"><ShieldCheck size={17} /> A unified digital gateway for the GGSIPU community</div>
        </div>
        <div className="hero-side-label">DELHI · INDIA</div>
      </section>

      <section className="quick-section">
        <div className="shell">
          <div className="section-kicker">YOUR UNIVERSITY, WITHIN REACH</div>
          <div className="quick-grid">
            {quickLinks.map(({ icon: Icon, title, detail, href }) => (
              <a className="quick-card" href={title === "Student Portal" ? undefined : href} key={title} onClick={title === "Student Portal" ? (event) => { event.preventDefault(); setLoginOpen(true); } : undefined}>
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
          <a className="brand footer-brand" href="#"><div className="seal official-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU official university emblem" /></div><div><strong>GGSIPU</strong><span>Guru Gobind Singh Indraprastha University</span></div></a>
          <span className="footer-note">A unified digital gateway · Initial concept preview</span>
        </div>
      </footer>

      {loginOpen && (
        <div className="login-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLoginOpen(false); }}>
          <div className="login-modal-shell" role="dialog" aria-modal="true" aria-label="Student and staff login">
            <Suspense fallback={<div className="login-modal-loading">Loading secure sign-in…</div>}>
              <LoginForm embedded onClose={() => setLoginOpen(false)} />
            </Suspense>
          </div>
        </div>
      )}

    </main>
  );
}