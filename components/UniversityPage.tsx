"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Building2, CalendarDays, ChevronDown, GraduationCap, Landmark, Menu, Newspaper, Search, Users, X } from "lucide-react";

const nav = [
  { label: "About University", href: "/about" },
  { label: "Administration", href: "/administration" },
  { label: "Academics", href: "/academics" },
  { label: "Schools & Centres", href: "/schools-centres" },
  { label: "Admissions", href: "/admissions" },
  { label: "Examinations", href: "/examinations" },
  { label: "Research", href: "/research" },
  { label: "Students", href: "/students" },
  { label: "Information Corner", href: "/information-corner" },
];
const pages: Record<string, {eyebrow:string; title:string; accent:string; intro:string; groups:{title:string; description:string; links:string[]}[]}> = {
  about: {eyebrow:"THE UNIVERSITY",title:"About",accent:"GGSIPU.",intro:"Learn about the university, its vision, institutional framework, campus and wider academic community.",groups:[
    {title:"University profile",description:"An overview of Guru Gobind Singh Indraprastha University and its institutional identity.",links:["About the University","Vision 2030","University Campus","Accreditation, Ranking & Approval"]},
    {title:"Governance & statutes",description:"Explore the statutory and policy framework that guides the university.",links:["Acts, Statutes & Ordinances","Annual Reports","Board of Governors","Board of Studies"]},
    {title:"Affiliation & institutions",description:"Information about affiliated colleges and the university's academic network.",links:["Affiliated Colleges","University Schools & Centres","Institutional Information"]}]},
  administration:{eyebrow:"LEADERSHIP & GOVERNANCE",title:"University",accent:"Administration.",intro:"Find leadership, administrative offices, statutory bodies and the services that support university operations.",groups:[
    {title:"University leadership",description:"Institutional leadership and key university offices.",links:["Chancellor","Vice Chancellor","Registrar","Finance & Accounts","Controller of Examinations"]},
    {title:"Statutory bodies",description:"Governance, oversight and academic decision-making bodies.",links:["Board of Governors","Board of Management","Board of Studies","Internal Complaint Committee"]},
    {title:"Administrative offices",description:"Connect with the branches and offices responsible for university administration.",links:["Establishment","General Administration","Estate","Security","Purchase","Planning & Policy"]}]},
  academics:{eyebrow:"LEARNING & DISCOVERY",title:"Academics at",accent:"IPU.",intro:"Explore programmes, academic calendars, schools, faculty, syllabi, libraries and academic collaborations.",groups:[
    {title:"Programmes & curriculum",description:"Academic programme information and learning resources across disciplines.",links:["List of Programmes","Scheme & Syllabus","Academic Calendar","Statutes & Ordinances"]},
    {title:"Schools & academic units",description:"Discover the university schools, centres and academic departments.",links:["Schools & Centres","Faculty Profiles","Library (UIRC)","Academic Affairs"]},
    {title:"Academic initiatives",description:"University-wide academic development and partnerships.",links:["International Affairs","New Education Policy","Academic Collaboration","Online & Distance Programmes"]}]},
  admissions:{eyebrow:"JOIN THE UNIVERSITY",title:"Admissions",accent:"2026–27.",intro:"Use the admissions section to find programme information, brochures, counselling updates, seat information and admission notices. Check official notices for current dates and eligibility.",groups:[
    {title:"Admission information",description:"Start with the university's admission pages and published programme information.",links:["Admission Main Page","Admission Brochures","Admission Notices","Admission Regulatory Information"]},
    {title:"Counselling & seats",description:"Follow official counselling announcements and seat-related updates.",links:["Counselling / Admission Updates","Seat Matrix / Status","CET Notices","Management Quota"]},
    {title:"Applicant resources",description:"Important information and support for applicants.",links:["Admission Help & Grievances","Refund Policy","International Student Admissions"]}]},
  examinations:{eyebrow:"EXAMINATION SERVICES",title:"Examinations",accent:"& results.",intro:"Access examination notices, datesheets, results, regulations, forms and related student services.",groups:[
    {title:"Examination updates",description:"Keep track of official examination announcements and schedules.",links:["Examination Department","Examination Notices","Examination Datesheets","NAD Notices"]},
    {title:"Results & records",description:"Find result-related services and academic record resources.",links:["Examination Results Portal","Old Examination Results","Online Fee Services"]},
    {title:"Rules & support",description:"Refer to examination regulations, forms and convocation information.",links:["Examination Regulations / Forms","Convocation","Examination Help & Contact"]}]},
  research:{eyebrow:"RESEARCH & INNOVATION",title:"Research",accent:"at IPU.",intro:"Explore research development, projects, intellectual property, industry partnerships, innovation and central facilities.",groups:[
    {title:"Research development",description:"University structures and opportunities supporting research activity.",links:["Research & Development Cell","Projects & Consultations","Central Facilities","University Computer Centre"]},
    {title:"Innovation & enterprise",description:"Initiatives that support innovation, entrepreneurship and translation of ideas.",links:["IPR Cell","Incubation Centre / Startups / EDC","Institutions Innovation Council","AICTE IDEA Lab"]},
    {title:"Collaborations",description:"Research and knowledge partnerships across institutions and industry.",links:["Industry Collaborations","Foreign Collaborations","Research Opportunities"]}]},
  students:{eyebrow:"CAMPUS COMMUNITY",title:"Student",accent:"life.",intro:"Explore student support, campus activities, sports, placements, hostels, welfare, grievance support and opportunities.",groups:[
    {title:"Campus life",description:"Student activities and communities across the university.",links:["Sports Activities","NSS Cell","NCC Cell","Events & Activities","Students Clubs","Photo Gallery"]},
    {title:"Student support",description:"Services and resources supporting student wellbeing and participation.",links:["Hostel Facilities","Health Centre","Students Welfare","Students Council","Alumni Cell"]},
    {title:"Safety & opportunities",description:"Support channels, placement information and student rights.",links:["Placement","Student Grievance Committee","Anti-Ragging","Equal Opportunity / SC-ST Cell","Office of the Proctor"]}]},
  "information-corner":{eyebrow:"UNIVERSITY UPDATES",title:"Information",accent:"Corner.",intro:"A central place for university news, events, notices, circulars, publications, opportunities and public information.",groups:[
    {title:"News & announcements",description:"Follow university updates and official communications.",links:["News & Events","Notices / Circulars","Events & Activities","Seminar / Conference"]},
    {title:"Public information",description:"Access public documents, disclosures and institutional information.",links:["RTI Act 2005","Publications","Public Self Disclosure","Citizen Charter"]},
    {title:"Opportunities & resources",description:"Find opportunities, tenders and useful university resources.",links:["Jobs & Opportunities","Tenders","International Affairs","Cyber Security & Cyber Hygiene","Contact Us"]}]}
};
export default function UniversityPage({slug}:{slug:string}) {
  const [open,setOpen] = useState(false);
  const page = pages[slug] || pages.about;
  return <main className="university-site">
    <div className="univ-topline"><div className="univ-container univ-topline-inner"><span>GURU GOBIND SINGH INDRAPRASTHA UNIVERSITY</span><div><span>Dwarka, New Delhi</span><Link href="/information-corner">Information Corner</Link><Link href="/contact">Contact</Link></div></div></div>
    <header className="univ-header"><div className="univ-container univ-nav">
      <Link className="univ-brand" href="/"><span className="univ-seal">IPU</span><span className="univ-brand-copy"><strong>GGSIPU</strong><small>Guru Gobind Singh Indraprastha University</small></span></Link>
      <nav className={open?"univ-nav-links is-open":"univ-nav-links"} aria-label="Main navigation">{nav.map(item=><Link key={item.href} href={item.href} onClick={()=>setOpen(false)}>{item.label}</Link>)}</nav>
      <Link className="univ-header-cta" href="/information-corner">University updates <ArrowUpRight size={15}/></Link>
      <button className="univ-mobile-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button>
    </div></header>
    <section className="univ-inner-hero"><div className="univ-container"><div className="univ-breadcrumb"><Link href="/">Home</Link><span>/</span><span>{page.title} {page.accent}</span></div><span className="univ-kicker">{page.eyebrow}</span><h1>{page.title}<br/><em>{page.accent}</em></h1><p>{page.intro}</p><div className="univ-inner-meta"><span>GURU GOBIND SINGH INDRAPRASTHA UNIVERSITY</span><span>DELHI · INDIA</span></div></div></section>
    <section className="univ-inner-content"><div className="univ-container"><div className="univ-inner-heading"><div><span className="univ-kicker">EXPLORE THIS SECTION</span><h2>Information, organised<br/><em>around your needs.</em></h2></div><p>Browse the key areas below. For authoritative notices, dates and documents, always refer to the linked official university resources.</p></div><div className="univ-inner-grid">{page.groups.map((group,index)=><article className="univ-inner-card" key={group.title}><span className="univ-inner-index">0{index+1} / SECTION</span><div className="univ-inner-card-icon">{index===0?<Landmark/>:index===1?<BookOpen/>:<Users/>}</div><h3>{group.title}</h3><p>{group.description}</p><ul>{group.links.map(link=><li key={link}><span>{link}</span><ArrowUpRight size={15}/></li>)}</ul></article>)}</div></div></section>
    <section className="univ-inner-cta"><div className="univ-container"><div><span className="univ-kicker">OFFICIAL UNIVERSITY RESOURCE</span><h2>Looking for an official notice<br/>or document?</h2><p>Visit the university's official website for the latest published information.</p></div><a className="univ-button-primary" href="https://ipu.ac.in/" target="_blank" rel="noreferrer">Visit ipu.ac.in <ArrowRight size={16}/></a></div></section>
    <footer className="univ-footer"><div className="univ-container"><div className="univ-footer-main"><Link className="univ-brand univ-footer-brand" href="/"><span className="univ-seal">IPU</span><span className="univ-brand-copy"><strong>GGSIPU</strong><small>Guru Gobind Singh Indraprastha University</small></span></Link><p>Dwarka, New Delhi, India.</p><div className="univ-footer-links">{nav.map(item=><Link key={item.href} href={item.href}>{item.label}</Link>)}</div></div><div className="univ-footer-bottom"><span>© {new Date().getFullYear()} GGSIPU Digital University Website</span><span>Designed for access, clarity and discovery.</span></div></div></footer>
  </main>;
}
