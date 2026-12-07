import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPageShell } from "@/components/shared/auth-shell";
import { parseSignupIntent } from "@/config/launch";
import { SignupForm } from "./signup-form";
import { SignupIntentPicker } from "./intent-picker";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a FRAGIX account as a player or tournament organiser.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const intentRaw = typeof params.intent === "string" ? params.intent : null;
  const intent = parseSignupIntent(intentRaw);

  return (
    <AuthPageShell
      eyebrow="Join the ecosystem"
      title="Sign up"
      lede="Create your FRAGIX account. Choose player or tournament organiser intent — this only routes your onboarding, it does not grant privileges by itself."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={
              intent === "organiser"
                ? ("/login/organiser?next=/onboarding/organiser" as Route)
                : intent === "player"
                  ? ("/login?next=/onboarding/profile" as Route)
                  : "/login"
            }
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Log in
          </Link>
        </>
      }
    >
      <p className="mb-4 text-[11px] font-bold tracking-[0.14em] text-ink-600 uppercase">
        {intent === null ? "Step 1 of 2 · Choose path" : "Step 2 of 2 · Create account"}
      </p>
      <SignupIntentPicker selected={intent} />
      {intent !== null ? (
        <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-up form…</p>}>
          <SignupForm />
        </Suspense>
      ) : (
        <p className="text-sm text-slate-600">Select a path above to continue.</p>
      )}
    </AuthPageShell>
  );
}
