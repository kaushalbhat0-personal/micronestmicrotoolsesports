import type { Metadata } from "next";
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
            href="/login"
            className="text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Log in
          </Link>
        </>
      }
    >
      <SignupIntentPicker selected={intent} />
      {intent !== null ? (
        <Suspense fallback={<p className="text-sm text-slate-600">Loading sign-up form…</p>}>
          <SignupForm />
        </Suspense>
      ) : (
        <p className="text-sm text-slate-600">Select an intent above to continue.</p>
      )}
    </AuthPageShell>
  );
}
