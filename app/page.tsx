"use client";

import { useState } from "react";
import {
  ArrowRight, Bell, BookOpen, Building2, CalendarDays, ChevronDown,
  GraduationCap, Menu, Search, ShieldCheck, Sparkles, X
} from "lucide-react";

const quickLinks = [
  { icon: GraduationCap, title: "Student Portal", detail: "Classes, attendance, results and more", href: "#student-login" },
  { icon: BookOpen, title: "Academics", detail: "Programmes, syllabus and examinations", href: "#academics" },
  { icon: CalendarDays, title: "Admissions", detail: "Explore admission information", href: "#admissions" },
  { icon: Building2, title: "University Schools", detail: "Discover schools and institutes", href: "#schools" }
];

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [studentId, setStudentId] = useState("");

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
          <button className="nav-portal" onClick={() => setPortalOpen(true)}>Student login <ArrowRight size={16} /></button>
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
            <button className="button button-light" onClick={() => setPortalOpen(true)}>Go to student portal <ArrowRight size={17} /></button>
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
          <div className="notice-placeholder"><Bell size={22}/><div><strong>University notices will appear here</strong><span>Official announcements and updates will be connected in the next phase.</span></div><span className="coming">COMING SOON</span></div>
        </div>
      </section>

      <footer id="contact">
        <div className="shell footer-inner">
          <a className="brand footer-brand" href="#"><div className="seal"><GraduationCap size={24}/></div><div><strong>GGSIPU</strong><span>Guru Gobind Singh Indraprastha University</span></div></a>
          <span className="footer-note">A unified digital gateway · Initial concept preview</span>
        </div>
      </footer>

      {portalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPortalOpen(false); }}>
          <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
            <button className="modal-close" onClick={() => setPortalOpen(false)} aria-label="Close"><X size={20}/></button>
            <div className="modal-seal"><GraduationCap size={27}/></div>
            <div className="section-kicker">GGSIPU DIGITAL CAMPUS</div>
            <h2 id="login-title">Student <em>portal</em></h2>
            <p className="modal-copy">A common sign-in gateway for students across GGSIPU schools and affiliated institutes.</p>
            <label htmlFor="student-id">Enrollment number / Student ID</label>
            <div className="input-wrap"><Search size={18}/><input id="student-id" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Enter your student ID" /></div>
            <button className="button button-dark full" onClick={() => alert("Student authentication will be enabled after the secure identity and database services are configured.")}>Continue <ArrowRight size={17}/></button>
            <div className="secure-note"><ShieldCheck size={15}/> Secure university authentication will be configured before launch.</div>
            <div className="modal-foot">Need assistance? <a href="#help" onClick={() => setPortalOpen(false)}>Visit help centre</a></div>
          </section>
        </div>
      )}
    </main>
  );
}