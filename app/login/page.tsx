"use client";

import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-page"><section className="auth-card">Loading secure sign-in…</section></main>}>
      <LoginForm />
    </Suspense>
  );
}
