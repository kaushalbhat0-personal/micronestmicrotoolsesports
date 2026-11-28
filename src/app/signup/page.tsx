import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPageShell } from "@/components/shared/auth-shell";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a FRAGIX account to manage teams and profile settings.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <AuthPageShell
      eyebrow="Join the ecosystem"
      title="Sign up"
      lede="Create your FRAGIX account and continue straight into profile setup. You can share your identity immediately; BGMI ownership review is a separate step for the public registry. Sessions use secure cookies — no email confirmation step."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Log in
          </Link>
        </>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-up form…</p>}>
        <SignupForm />
      </Suspense>
    </AuthPageShell>
  );
}
