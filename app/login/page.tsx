"use client";

import Link from "next/link";
import { GraduationCap, BookOpen, ShieldCheck, ArrowRight } from "lucide-react";

const portals = [
  { href: "/login/student", title: "Student Login", description: "Attendance, timetable, results, assignments and learning resources.", icon: GraduationCap },
  { href: "/login/faculty", title: "Faculty Login", description: "Classes, attendance management, course materials and academic tools.", icon: BookOpen },
  { href: "/login/admin", title: "Administrator Login", description: "Department administration and university-wide portal management.", icon: ShieldCheck },
];

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-back">← Back to university home</Link>
        <div className="auth-seal official-auth-seal"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU university emblem" /></div>
        <div className="section-kicker">GGSIPU DIGITAL CAMPUS</div>
        <h1>Choose your portal</h1>
        <p className="auth-copy">Select the login area that matches your university role.</p>
        <div className="portal-choice-list">
          {portals.map(({href,title,description,icon:Icon}) => (
            <Link href={href} className="portal-choice" key={href}>
              <span className="portal-choice-icon"><Icon size={22}/></span>
              <span className="portal-choice-copy"><strong>{title}</strong><small>{description}</small></span>
              <ArrowRight size={18}/>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
