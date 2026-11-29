"use client";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
export default function StudentLoginPage() { return <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading student sign-in…</section></main>}><LoginForm audience="student" /></Suspense>; }
