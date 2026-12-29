"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Building2, CalendarDays,
  ChevronDown, ExternalLink, GraduationCap, Landmark, Menu, Newspaper, Search,
  ShieldCheck, Sparkles, X, LockKeyhole, Eye, EyeOff
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type NewsItem = { id:number; title:string; excerpt:string|null; tag:string|null; published_date:string };
type EventItem = { id:number; name:string; description:string|null; event_date:string; venue:string|null };
type Department = { id:number; name:string; short_name:string|null; department_type:string|null };

const quickLinks = [
  { title:"Admissions", detail:"Programmes, eligibility and admission updates", icon:GraduationCap, href:"/admissions" },
  { title:"Academics", detail:"Schools, courses and academic resources", icon:BookOpen, href:"/academics" },
  { title:"Examinations", detail:"Examination notices and student information", icon:CalendarDays, href:"/examinations" },
  { title:"University", detail:"About GGSIPU and its campuses", icon:Landmark, href:"/about" },
];

const schoolFallback = [
  "University School of Information, Communication & Technology",
  "University School of Management Studies",
  "University School of Humanities & Social Sciences",
  "University School of Law and Legal Studies",
  "University School of Biotechnology",
  "University School of Chemical Technology",
];

function dateLabel(value:string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
}

export default function Home() {
  const router = useRouter();
  const [mobileOpen,setMobileOpen] = useState(false);
  const [loginOpen,setLoginOpen] = useState(false);
  const [loginRole,setLoginRole] = useState<"Student"|"Faculty"|"Admin">("Student");
  const [loginId,setLoginId] = useState("");
  const [loginPassword,setLoginPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [loginMessage,setLoginMessage] = useState("");
  const [loginSubmitting,setLoginSubmitting] = useState(false);
  const [news,setNews] = useState<NewsItem[]>([]);
  const [events,setEvents] = useState<EventItem[]>([]);
  const [departments,setDepartments] = useState<Department[]>([]);
  const [loading,setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    Promise.all([
      supabase.from("news_items").select("id,title,excerpt,tag,published_date").eq("published",true).order("published_date",{ascending:false}).limit(4),
      supabase.from("events").select("id,name,description,event_date,venue").order("event_date",{ascending:true}).gte("event_date",new Date().toISOString().slice(0,10)).limit(3),
      supabase.from("departments").select("id,name,short_name,department_type").eq("is_active",true).order("name").limit(12),
    ]).then(([n,e,d]) => {
      if (!active) return;
      setNews(n.data ?? []);
      setEvents(e.data ?? []);
      setDepartments(d.data ?? []);
    }).catch(() => {
      if (!active) return;
      setNews([]); setEvents([]); setDepartments([]);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  },[]);


  useEffect(() => {
    if (!loginOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setLoginOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKeyDown); document.body.style.overflow = ""; previous?.focus(); };
  }, [loginOpen]);

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>(
      ".univ-hero-copy, .univ-hero-art, .univ-quick-card, .univ-about-heading, .univ-about-copy, .univ-academic-card, .univ-school-row, .univ-news-heading, .univ-news-item, .univ-event-item, .univ-contact-inner > *"
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    targets.forEach((element, index) => {
      element.classList.add("univ-reveal");
      element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 75}ms`);
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const schools = departments.length ? departments : schoolFallback.map((name,index)=>({id:index,name,short_name:null,department_type:"University School"}));

  return (
    <main className="university-site">
      <div className="univ-topline">
        <div className="univ-container univ-topline-inner">
          <span>GURU GOBIND SINGH INDRAPRASTHA UNIVERSITY</span>
          <div><span>Dwarka, New Delhi</span><a href="#contact">Contact directory</a><a href="#notices">Latest notices</a></div>
        </div>
      </div>

      <header className="univ-header">
        <div className="univ-container univ-nav">
          <a className="univ-brand" href="#" aria-label="GGSIPU homepage">
            <span className="univ-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU emblem"/></span>
            <span className="univ-brand-copy"><strong>GGSIPU</strong><small>Guru Gobind Singh Indraprastha University</small></span>
          </a>
          <nav className={mobileOpen ? "univ-nav-links is-open" : "univ-nav-links"} aria-label="Main navigation">
            <a href="#about" onClick={()=>setMobileOpen(false)}>About</a>
            <a href="#academics" onClick={()=>setMobileOpen(false)}>Academics</a>
            <a href="/schools-centres" onClick={()=>setMobileOpen(false)}>Schools &amp; Centres</a>
            <a href="#admissions" onClick={()=>setMobileOpen(false)}>Admissions</a>
            <a href="#notices" onClick={()=>setMobileOpen(false)}>Notices</a>
          </nav>
          <button className="univ-header-cta univ-login-trigger" type="button" onClick={()=>{setLoginMessage("");setLoginOpen(true)}}><LockKeyhole size={14}/> Login <ArrowUpRight size={15}/></button>
          <button className="univ-mobile-toggle" onClick={()=>setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"}>{mobileOpen ? <X/> : <Menu/>}</button>
        </div>
      </header>

      <section className="univ-hero">
        <div className="univ-hero-orb univ-hero-orb-one"/><div className="univ-hero-orb univ-hero-orb-two"/>
        <div className="univ-container univ-hero-grid">
          <div className="univ-hero-copy">
            <div className="univ-eyebrow"><span/> A PUBLIC UNIVERSITY FOR A CHANGING WORLD</div>
            <h1>Knowledge.<br/><em>Innovation.</em><br/>Impact.</h1>
            <p>Discover a university where learning meets opportunity. Explore academic programmes, research, campus life and the people shaping tomorrow.</p>
            <div className="univ-hero-actions"><a className="univ-button-primary" href="#academics">Explore the university <ArrowRight size={17}/></a><a className="univ-button-quiet" href="#about">Discover GGSIPU <ArrowDownRight size={17}/></a></div>
            <div className="univ-hero-caption"><ShieldCheck size={16}/> An inclusive academic community in the National Capital Region</div>
          </div>
          <div className="univ-hero-art" aria-label="University campus feature">
            <div className="univ-art-frame"><div className="univ-art-sun"/><div className="univ-art-building"><div className="univ-building-roof"/><div className="univ-building-top"><i/><i/><i/><i/><i/></div><div className="univ-building-base"><i/><i/><i/><i/><i/><i/></div><div className="univ-building-steps"/></div><div className="univ-art-ground"/></div>
            <div className="univ-art-label"><span>01 /  UNIVERSITY</span><strong>Ideas that move society forward.</strong></div>
            <div className="univ-art-stamp">GGSIPU<br/><small>EST. 1998</small></div>
          </div>
        </div>
        <div className="univ-hero-bottom"><span>DELHI · INDIA</span><span>LEARN MORE <ArrowDownRight size={13}/></span></div>
      </section>

      <section className="univ-quick-section">
        <div className="univ-container">
          <div className="univ-section-intro"><span className="univ-kicker">EXPLORE GGSIPU</span><h2>Everything you need to<br/><em>find your way forward.</em></h2></div>
          <div className="univ-quick-grid">{quickLinks.map(({title,detail,icon:Icon,href},index)=><a className="univ-quick-card" href={href} key={title}><span className="univ-quick-number">0{index+1}</span><span className="univ-quick-icon"><Icon size={22}/></span><strong>{title}</strong><small>{detail}</small><ArrowUpRight className="univ-quick-arrow" size={18}/></a>)}</div>
        </div>
      </section>

      <section className="univ-about-section" id="about">
        <div className="univ-container univ-about-grid">
          <div className="univ-about-heading"><span className="univ-kicker">ABOUT THE UNIVERSITY</span><h2>A place to question,<br/><em>create and lead.</em></h2><div className="univ-about-mark">IPU</div></div>
          <div className="univ-about-copy"><p className="univ-lead">Guru Gobind Singh Indraprastha University brings together diverse disciplines, ambitious ideas and a community committed to learning.</p><p>From classrooms and laboratories to research, professional practice and public engagement, the university creates spaces where knowledge can make a meaningful difference.</p><a className="univ-text-link" href="#schools">Explore our academic community <ArrowRight size={16}/></a></div>
        </div>
      </section>

      <section className="univ-academic-section" id="academics">
        <div className="univ-container">
          <div className="univ-section-head"><div><span className="univ-kicker">LEARNING &amp; DISCOVERY</span><h2>Academic life at <em>IPU.</em></h2></div><p>Explore the academic pathways, disciplines and opportunities that make up the university.</p></div>
          <div className="univ-academic-grid">
            <article className="univ-academic-card univ-academic-dark"><span>01 / PROGRAMMES</span><BookOpen size={25}/><h3>Study across disciplines</h3><p>Discover undergraduate, postgraduate and doctoral learning opportunities across a broad range of fields.</p><a href="/schools-centres">Explore schools <ArrowUpRight size={16}/></a></article>
            <article className="univ-academic-card univ-academic-sand" id="admissions"><span>02 / ADMISSIONS</span><GraduationCap size={25}/><h3>Begin your journey</h3><p>Find admission-related information, programme pathways and important university announcements.</p><a href="#notices">View university updates <ArrowUpRight size={16}/></a></article>
            <article className="univ-academic-card univ-academic-blue"><span>03 / RESEARCH</span><Sparkles size={25}/><h3>Ideas into impact</h3><p>Engage with research, innovation and interdisciplinary work addressing real-world challenges.</p><a href="#contact">Connect with GGSIPU <ArrowUpRight size={16}/></a></article>
          </div>
        </div>
      </section>

      <section className="univ-schools-section" id="schools">
        <div className="univ-container">
          <div className="univ-section-head"><div><span className="univ-kicker">OUR ACADEMIC COMMUNITY</span><h2>Schools &amp; <em>centres.</em></h2></div><p>A university-wide academic network spanning technology, sciences, humanities, law, management and more.</p></div>
          <div className="univ-school-list">{schools.slice(0,8).map((school,index)=><div className="univ-school-row" key={school.id}><span>0{index+1}</span><strong>{school.name}</strong><small>{school.short_name || school.department_type || "Academic unit"}</small><ArrowUpRight size={17}/></div>)}</div>
          <p className="univ-data-note">{departments.length ? "Showing active academic units from the university directory." : "University directory preview. Academic unit information will appear here as it is published."}</p>
        </div>
      </section>

      <section className="univ-news-section" id="notices">
        <div className="univ-container univ-news-layout">
          <div className="univ-news-heading"><span className="univ-kicker">WHAT'S HAPPENING</span><h2>News, notices<br/>&amp; <em>university life.</em></h2><p>Stay connected with the latest announcements and upcoming events from across GGSIPU.</p><a className="univ-text-link" href="#contact">University contact information <ArrowRight size={16}/></a></div>
          <div className="univ-news-content">
            <div className="univ-news-block"><div className="univ-block-title"><h3><Newspaper size={18}/> Latest updates</h3><span>NEWS &amp; NOTICES</span></div>
              {loading ? <p className="univ-empty">Loading university updates…</p> : news.length ? news.map(item=><article className="univ-news-item" key={item.id}><span>{item.tag || "UNIVERSITY UPDATE"} · {dateLabel(item.published_date)}</span><strong>{item.title}</strong>{item.excerpt && <p>{item.excerpt}</p>}</article>) : <p className="univ-empty">University announcements will appear here when they are published.</p>}
            </div>
            <div className="univ-events-block"><div className="univ-block-title"><h3><CalendarDays size={18}/> Upcoming events</h3><span>ON CAMPUS</span></div>
              {loading ? <p className="univ-empty">Loading events…</p> : events.length ? events.map(event=><article className="univ-event-item" key={event.id}><time>{dateLabel(event.event_date)}</time><div><strong>{event.name}</strong><small>{event.venue || "Venue to be announced"}</small>{event.description && <p>{event.description}</p>}</div><ArrowUpRight size={16}/></article>) : <p className="univ-empty">Upcoming university events will be listed here.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="univ-contact-band" id="contact"><div className="univ-container univ-contact-inner"><div><span className="univ-kicker">STAY CONNECTED</span><h2>Be part of the <em>GGSIPU community.</em></h2><p>For university information, academic enquiries and general assistance, connect with the university.</p></div><a href="https://www.ipu.ac.in/" target="_blank" rel="noreferrer" className="univ-button-primary">Official university website <ExternalLink size={16}/></a></div></section>

      {loginOpen && (
        <div className="univ-login-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)setLoginOpen(false)}}>
          <section className="univ-login-modal" role="dialog" aria-modal="true" aria-labelledby="univ-login-title">
            <button className="univ-login-close" type="button" onClick={()=>setLoginOpen(false)} aria-label="Close login"><X size={19}/></button>
            <div className="univ-login-brand"><span className="univ-login-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt=""/></span><span><strong>GGSIPU</strong><small>UNIVERSITY ACCESS</small></span></div>
            <span className="univ-login-kicker">WELCOME BACK</span>
            <h2 id="univ-login-title">Sign in to <em>continue.</em></h2>
            <p className="univ-login-intro">Choose your access category and enter your university credentials.</p>
            <div className="univ-login-roles" role="group" aria-label="Login category">
              {(["Student","Faculty","Admin"] as const).map(role=><button type="button" key={role} className={loginRole===role?"active":""} onClick={()=>{setLoginRole(role);setLoginId("");setLoginMessage("")}}>{role}</button>)}
            </div>
            <form className="univ-login-form" onSubmit={async (event)=>{event.preventDefault();if(loginSubmitting)return;setLoginSubmitting(true);setLoginMessage("");try{const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:loginRole,identifier:loginId,password:loginPassword})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Sign-in failed. Please try again.");setLoginOpen(false);router.push(result.redirectTo||"/portal");router.refresh();}catch(error){setLoginMessage(error instanceof Error?error.message:"Unable to sign in right now.");}finally{setLoginSubmitting(false);}}}>
              <label htmlFor="univ-login-id">{loginRole==="Student"?"Enrollment number":"University email"}</label>
              <input id="univ-login-id" autoComplete={loginRole==="Student"?"username":"email"} inputMode={loginRole==="Student"?"numeric":"email"} type={loginRole==="Student"?"text":"email"} placeholder={loginRole==="Student"?"Enter your enrollment number":"name@ipu.ac.in"} value={loginId} onChange={event=>setLoginId(event.target.value)} required/>
              <div className="univ-login-password-label"><label htmlFor="univ-login-password">Password</label><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={13}/>:<Eye size={13}/>} {showPassword?"Hide":"Show"}</button></div>
              <input id="univ-login-password" autoComplete="current-password" type={showPassword?"text":"password"} placeholder="Enter your password" value={loginPassword} onChange={event=>setLoginPassword(event.target.value)} required/>
              {loginMessage && <p className="univ-login-message" role="status">{loginMessage}</p>}
              <button className="univ-login-submit" type="submit" disabled={loginSubmitting}>{loginSubmitting?"Verifying…":"Continue securely"} <ArrowUpRight size={16}/></button>
            </form>
            <div className="univ-login-foot"><ShieldCheck size={14}/> Secure university access · GGSIPU</div>
          </section>
        </div>
      )}

      <footer className="univ-footer"><div className="univ-container"><div className="univ-footer-main"><a className="univ-brand univ-footer-brand" href="#"><span className="univ-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU emblem"/></span><span className="univ-brand-copy"><strong>GGSIPU</strong><small>Guru Gobind Singh Indraprastha University</small></span></a><p>A connected academic community.<br/>Dwarka, New Delhi, India.</p><div className="univ-footer-links"><a href="#about">About</a><a href="#academics">Academics</a><a href="/schools-centres">Schools &amp; Centres</a><a href="#notices">Notices</a><a href="https://www.ipu.ac.in/" target="_blank" rel="noreferrer">Official website <ExternalLink size={12}/></a></div></div><div className="univ-footer-bottom"><span>© {new Date().getFullYear()} GGSIPU Digital University Website</span><span>Designed for access, clarity and discovery.</span></div></div></footer>
    </main>
  );
}
