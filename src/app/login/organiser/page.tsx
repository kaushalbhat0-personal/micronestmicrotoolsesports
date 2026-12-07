import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPageShell } from "@/components/shared/auth-shell";
import { ORGANISER_LOGIN_NEXT_PATH } from "@/features/account-identity/domain/capabilities";
import { LoginForm } from "../login-form";

export const metadata: Metadata = {
  title: "Organiser sign in",
  description: "Sign in to the FRAGIX tournament organiser portal.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Dedicated organiser portal sign-in (P28.5). Default destination is the
// organiser workspace, never the player dashboard.
export default function OrganiserLoginPage() {
  return (
    <AuthPageShell
      eyebrow="Tournament organiser"
      title="Organiser sign in"
      lede="Sign in to your FRAGIX organiser workspace, verification, and tournament management."
      footer={
        <>
          New organiser?{" "}
          <Link
            href={
              "/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as Route
            }
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Organise a tournament
          </Link>
          <span className="mt-2 block">
            Competing as a player?{" "}
            <Link
              href="/login"
              className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Player sign in
            </Link>
          </span>
        </>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-in form…</p>}>
        <LoginForm fallbackNext={ORGANISER_LOGIN_NEXT_PATH} />
      </Suspense>
    </AuthPageShell>
  );
}
