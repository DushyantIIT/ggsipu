"use client";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
export default function AdminLoginPage() { return <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading administrator sign-in…</section></main>}><LoginForm audience="admin" /></Suspense>; }
