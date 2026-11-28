"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [department, setDepartment] = useState("");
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
          if (!profile || profile.status !== "approved" || !profile.is_active || (profile.department ?? (profile.role === "admin" ? "University Administration" : "")).trim().toLocaleLowerCase() !== normalizedDepartment) {
            await supabase.auth.signOut();
            setError("This email is not linked to an approved university account. Contact your institute administrator.");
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
      if (profileError || !profile || profile.status !== "approved" || !profile.is_active || (profile.department ?? (profile.role === "admin" ? "University Administration" : "")).trim().toLocaleLowerCase() !== normalizedDepartment) {
        await supabase.auth.signOut();
        setError("Your account is not linked to an active, approved GGSIPU profile. Please contact your institute administrator.");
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

  const heading = mode === "login" ? "Welcome back" : mode === "register" ? "Activate your account" : mode === "update" ? "Set a new password" : "Reset your password";

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-back"><ArrowLeft size={16}/> Back to university home</Link>
        <div className="auth-seal"><GraduationCap size={28}/></div>
        <div className="section-kicker">GGSIPU DIGITAL CAMPUS</div>
        <h1>{heading}</h1>
        <p className="auth-copy">
          {mode === "register"
            ? "Create your portal credentials using the university email already registered against your student or staff record."
            : mode === "reset"
              ? "Enter your registered university email and we will send a reset link if the account exists."
              : "Sign in to access your university timetable, attendance, announcements, assignments and learning materials."}
        </p>
        {search.get("reason") === "configuration" && <p className="auth-error">Portal configuration is incomplete. Please try again later.</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-success" role="status">{message}</p>}
        <form onSubmit={handleSubmit} className="auth-form">
          {(mode === "login" || mode === "register") && <>
            <label htmlFor="department">Department name</label>
            <input id="department" type="text" autoComplete="organization-title" required value={department} onChange={e => setDepartment(e.target.value)} placeholder="Enter your department name"/>
          </>}
          <label htmlFor="email">University email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@university.ac.in"/>
          {mode !== "reset" && <>
            <label htmlFor="password">Password</label>
            <input id="password" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 8 characters"/>
          </>}
          <button className="button button-dark full" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in securely" : mode === "register" ? "Create portal account" : mode === "update" ? "Update password" : "Send reset link"}
            <ArrowRight size={17}/>
          </button>
        </form>
        <div className="auth-links">
          {mode === "login" ? <>
            <button onClick={() => {setMode("register");setError("");setMessage("");}}>First time? Activate account</button>
            <button onClick={() => {setMode("reset");setError("");setMessage("");}}>Forgot password?</button>
          </> : <button onClick={() => {setMode("login");setError("");setMessage("");}}>Back to sign in</button>}
        </div>
        <div className="secure-note"><ShieldCheck size={15}/> Protected by university account approval and database access rules.</div>
      </section>
    </main>
  );
}


export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading secure sign-in…</section></main>}>
      <LoginForm />
    </Suspense>
  );
}
