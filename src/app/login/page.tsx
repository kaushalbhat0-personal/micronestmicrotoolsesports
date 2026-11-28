import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPageShell } from "@/components/shared/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to FRAGIX to manage teams and profile settings.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Minimal auth surface for cookie-session flows (P14-D7, refined P14-D10).
export default function LoginPage() {
  return (
    <AuthPageShell
      eyebrow="Welcome back"
      title="Sign in"
      lede="Use your FRAGIX account. Sessions are stored in secure cookies for server actions."
      footer={
        <>
          New to FRAGIX?{" "}
          <Link
            href="/signup"
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-in form…</p>}>
        <LoginForm />
      </Suspense>
    </AuthPageShell>
  );
}
