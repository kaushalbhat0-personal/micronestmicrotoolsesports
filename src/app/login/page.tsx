import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPageShell } from "@/components/shared/auth-shell";
import { PLAYER_LOGIN_NEXT_PATH } from "@/features/account-identity/domain/capabilities";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Player sign in",
  description: "Sign in to the FRAGIX player portal.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Player portal sign-in (P14-D7 / P28.5). Default destination is player home.
export default function LoginPage() {
  return (
    <AuthPageShell
      eyebrow="Player portal"
      title="Player sign in"
      lede="Sign in to your FRAGIX player experience. Sessions are stored in secure cookies for server actions."
      footer={
        <>
          New to FRAGIX?{" "}
          <Link
            href={"/signup?intent=player" as Route}
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Join as a player
          </Link>
          <span className="mt-2 block">
            Tournament organiser?{" "}
            <Link
              href={"/login/organiser" as Route}
              className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Organiser sign in
            </Link>
          </span>
        </>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-in form…</p>}>
        <LoginForm fallbackNext={PLAYER_LOGIN_NEXT_PATH} />
      </Suspense>
    </AuthPageShell>
  );
}
