"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, X, BookOpen, GraduationCap, Landmark } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ embedded = false, onClose }: { embedded?: boolean; onClose?: () => void }) {
  const router = useRouter();
  const [audience, setAudience] = useState<"admin" | "faculty" | "student">("student");
  const search = useSearchParams();
  const [department, setDepartment] = useState("");
  const audienceLabel = audience === "admin" ? "Administrator" : audience === "faculty" ? "Faculty" : "Student";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register" | "reset" | "update">(search.get("mode") === "update" ? "update" : "login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const normalizedDepartment = department.trim().toLocaleLowerCase();
      const supabase = createClient();
      if (mode === "update") {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setMessage("Your password has been updated.");
        router.replace("/portal");
        router.refresh();
        return;
      }

      if (mode === "reset") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/login%3Fmode%3Dupdate`,
        });
        if (resetError) throw resetError;
        setMessage("If this email is registered, a password-reset link will be sent.");
        return;
      }

      if (mode === "register" && audience === "admin") {
        setError("Administrator accounts are created by the UITS Super Admin. Self-registration is disabled.");
        return;
      }

      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/portal` },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          await supabase.rpc("claim_my_university_profile", { p_department: department.trim() });
          const { data: profile } = await supabase
            .from("users")
            .select("id,status,is_active,department,role")
            .eq("supabase_uid", data.user?.id)
            .maybeSingle();
          if (!profile || profile.role !== audience || profile.status !== "approved" || !profile.is_active || (profile.department ?? (profile.role === "admin" ? "University Administration" : "")).trim().toLocaleLowerCase() !== normalizedDepartment) {
            await supabase.auth.signOut();
            setError(`This email is not linked to an approved ${audienceLabel.toLowerCase()} account for the selected department.`);
            return;
          }
          router.replace("/portal");
          router.refresh();
        } else {
          setMessage("Check your university email to verify the account. Portal access is granted only when your email matches an approved university record.");
        }
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      await supabase.rpc("claim_my_university_profile", { p_department: department.trim() });
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("id,status,is_active,department,role")
        .eq("supabase_uid", data.user.id)
        .maybeSingle();
      if (profileError || !profile || profile.role !== audience || profile.status !== "approved" || !profile.is_active || (profile.department ?? (profile.role === "admin" ? "University Administration" : "")).trim().toLocaleLowerCase() !== normalizedDepartment) {
        await supabase.auth.signOut();
        setError(`This account is not an active, approved ${audienceLabel.toLowerCase()} account for the selected department. Please use the correct login or contact your administrator.`);
        return;
      }
      const requestedNext = search.get("next");
      const safeNext = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/portal";
      router.replace(safeNext);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const heading = mode === "login" ? `${audienceLabel} sign in` : mode === "register" ? `Activate ${audienceLabel.toLowerCase()} account` : mode === "update" ? "Set a new password" : "Reset your password";

  return (
    <main className={embedded ? "auth-page auth-page-embedded" : "auth-page"}>
      <section className={embedded ? "auth-layout auth-layout-embedded" : "auth-layout"}>
        <aside className="auth-brand-panel">
          <Link href="/" className="auth-brand-link">
            <span className="auth-brand-mark"><img src="https://img.xuanxiao.org/images/institutions/47730/logo.webp" alt="GGSIPU emblem" /></span>
            <span><strong>GGSIPU</strong><small>Guru Gobind Singh Indraprastha University</small></span>
          </Link>
          <div className="auth-brand-message">
            <span className="auth-brand-eyebrow">THE DIGITAL CAMPUS</span>
            <h2>One university.<br/><em>One connected future.</em></h2>
            <p>Access your academic and university services through a secure, unified campus portal.</p>
          </div>
          <div className="auth-brand-footer"><ShieldCheck size={16}/> Secure access for the GGSIPU community</div>
          <div className="auth-brand-watermark">IPU</div>
        </aside>
        <section className="auth-card">
          {embedded && <button type="button" className="auth-modal-close" onClick={onClose} aria-label="Close login"><X size={20}/></button>}
          <Link href="/" className="auth-back"><ArrowLeft size={16}/> University home</Link>
          <div className="auth-form-heading">
            <span className="auth-form-kicker">WELCOME BACK</span>
            <h1>{mode === "login" ? "Sign in to your account" : heading}</h1>
            <p className="auth-copy">
              {mode === "register"
                ? "Activate your account using the university email registered against your student or staff record."
                : mode === "reset"
                  ? "Enter your registered university email to receive a password reset link."
                  : "Choose your role to continue to your GGSIPU account."}
            </p>
          </div>
          {search.get("reason") === "configuration" && <p className="auth-error">Portal configuration is incomplete. Please try again later.</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-success" role="status">{message}</p>}
          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "login" && <>
              <label className="auth-role-label">I am signing in as</label>
              <div className="auth-role-options" role="group" aria-label="Choose login role">
                <button type="button" className={audience === "admin" ? "auth-role-option active" : "auth-role-option"} aria-pressed={audience === "admin"} onClick={() => setAudience("admin")}>
                  <span className="auth-role-icon"><Landmark size={20}/></span>
                  <span className="auth-role-content"><strong>Administrator Login</strong><small>Department administration and university-wide portal management.</small></span>
                  <ArrowRight className="auth-role-arrow" size={17}/>
                </button>
                <button type="button" className={audience === "faculty" ? "auth-role-option active" : "auth-role-option"} aria-pressed={audience === "faculty"} onClick={() => setAudience("faculty")}>
                  <span className="auth-role-icon"><BookOpen size={20}/></span>
                  <span className="auth-role-content"><strong>Faculty Login</strong><small>Classes, attendance management, course materials and academic tools.</small></span>
                  <ArrowRight className="auth-role-arrow" size={17}/>
                </button>
                <button type="button" className={audience === "student" ? "auth-role-option active" : "auth-role-option"} aria-pressed={audience === "student"} onClick={() => setAudience("student")}>
                  <span className="auth-role-icon"><GraduationCap size={20}/></span>
                  <span className="auth-role-content"><strong>Student Login</strong><small>Attendance, timetable, results, assignments and learning resources.</small></span>
                  <ArrowRight className="auth-role-arrow" size={17}/>
                </button>
              </div>
            </>}
            {(mode === "login" || mode === "register") && <>
              <label htmlFor="department">School / Centre / Department</label>
              <select id="department" autoComplete="organization" required value={department} onChange={e => setDepartment(e.target.value)}>
                <option value="" disabled>Select your school or centre</option>
                <optgroup label="University Schools">
                  <option value="University School of Information, Communication & Technology">University School of Information, Communication & Technology (USICT)</option>
                  <option value="University School of Chemical Technology">University School of Chemical Technology (USCT)</option>
                  <option value="University School of Biotechnology">University School of Biotechnology (USBT)</option>
                  <option value="University School of Management Studies">University School of Management Studies (USMS)</option>
                  <option value="University School of Environment Management">University School of Environment Management (USEM)</option>
                  <option value="University School of Basic & Applied Sciences">University School of Basic & Applied Sciences (USBAS)</option>
                  <option value="University School of Humanities & Social Sciences">University School of Humanities & Social Sciences (USHSS)</option>
                  <option value="University School of Law and Legal Studies">University School of Law and Legal Studies (USLLS)</option>
                  <option value="University School of Education">University School of Education (USE)</option>
                  <option value="University School of Medicine and Allied Health Sciences">University School of Medicine and Allied Health Sciences (USMAHS)</option>
                  <option value="University School of Liberal Arts">University School of Liberal Arts (USLA)</option>
                  <option value="University School Ayush">University School Ayush</option>
                  <option value="University School of Fire and Industrial Safety">University School of Fire and Industrial Safety (USFIS)</option>
                  <option value="University School of Film Making">University School of Film Making</option>
                  <option value="University East Campus (Surajmal Vihar, Delhi)">University East Campus (Surajmal Vihar, Delhi)</option>
                  <option value="University School of Automation & Robotics">University School of Automation & Robotics (USAR)</option>
                  <option value="University School of Design & Innovation">University School of Design & Innovation (USDI)</option>
                  <option value="University School of Mass Communication">University School of Mass Communication (USMC)</option>
                  <option value="University School of Architecture & Planning">University School of Architecture & Planning (USAP)</option>
                </optgroup>
                <optgroup label="University Centres">
                  <option value="University Centre for Disaster Management Studies">University Centre for Disaster Management Studies</option>
                  <option value="Centre of Excellence in Pharmaceutical Sciences">Centre of Excellence in Pharmaceutical Sciences (CEPS)</option>
                  <option value="Centre for Human Values & Ethics">Centre for Human Values & Ethics</option>
                  <option value="In-Situ Centre for Indian Knowledge System and Technology Innovation">In-Situ Centre for Indian Knowledge System and Technology Innovation</option>
                  <option value="Centre of Online & Distance Education">Centre of Online & Distance Education</option>
                  <option value="Legal Aid Center">Legal Aid Center</option>
                  <option value="Indraprastha Centre for Skill Development">Indraprastha Centre for Skill Development (ICSD)</option>
                </optgroup>
                <optgroup label="University Administration"><option value="University Administration">University Administration</option></optgroup>
              </select>
            </>}
            <label htmlFor="email">{mode === "login" ? "University email / username" : "University email"}</label>
            <input id="email" type="text" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your university email or username"/>
            {mode !== "reset" && <>
              <label htmlFor="password">Password</label>
              <input id="password" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Enter your password"/>
            </>}
            <button className="button button-dark full" disabled={busy}>
              {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "register" ? "Activate account" : mode === "update" ? "Update password" : "Send reset link"}
              <ArrowRight size={17}/>
            </button>
          </form>
          <div className="auth-links">
            {mode === "login" ? <>
              {audience !== "admin" && <button onClick={() => {setMode("register");setError("");setMessage("");}}>First time? Activate account</button>}
              <button onClick={() => {setMode("reset");setError("");setMessage("");}}>Forgot password?</button>
            </> : <button onClick={() => {setMode("login");setError("");setMessage("");}}>Back to sign in</button>}
          </div>
          <div className="secure-note"><ShieldCheck size={15}/> Your account is protected by university access controls.</div>
        </section>
      </section>
    </main>
  );
}
