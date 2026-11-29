"use client";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
export default function FacultyLoginPage() { return <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading faculty sign-in…</section></main>}><LoginForm audience="faculty" /></Suspense>; }
