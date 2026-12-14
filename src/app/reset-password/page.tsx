import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AuthPageShell } from "@/components/shared/auth-shell";
import {
  RECOVERY_LINK_ERROR,
  RECOVERY_UPDATED_QUERY,
} from "@/lib/auth/recovery";
import { resolvePasswordRecoveryState } from "@/lib/auth/recovery-session";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Set a new password",
  description: "Choose a new FRAGIX password after a recovery email.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const linkClass =
  "text-accent-600 focus-visible:outline-accent-600 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; updated?: string }>;
}) {
  const params = await searchParams;
  const updated = params[RECOVERY_UPDATED_QUERY] === "1" || params.updated === "1";
  const linkError = params.error === RECOVERY_LINK_ERROR;
  const state = updated ? null : await resolvePasswordRecoveryState();

  if (updated) {
    return (
      <AuthPageShell
        eyebrow="Account recovery"
        title="Password updated"
        lede="Your password has been changed. Sign in with the new password to continue."
        footer={
          <Link href="/login" className={linkClass}>
            Player sign in
          </Link>
        }
      >
        <p role="status" className="text-sm text-slate-700">
          The previous reset session has been closed. Use your new password on the
          player or organiser sign-in page.
        </p>
        <p className="mt-4">
          <Link href={"/login/organiser" as Route} className={linkClass}>
            Organiser sign in
          </Link>
        </p>
      </AuthPageShell>
    );
  }

  if (state?.kind === "ready") {
    return (
      <AuthPageShell
        eyebrow="Account recovery"
        title="Set a new password"
        lede="Choose a new password for this FRAGIX account. You will sign in again after it is saved."
        footer={
          <Link href="/forgot-password" className={linkClass}>
            Request a new reset link
          </Link>
        }
      >
        <ResetPasswordForm />
      </AuthPageShell>
    );
  }

  if (state?.kind === "signed-in") {
    return (
      <AuthPageShell
        eyebrow="Account recovery"
        title="Password reset"
        lede="This page is only available from a password reset email. Your current sign-in is unchanged."
        footer={
          <Link href="/forgot-password" className={linkClass}>
            Request a reset link
          </Link>
        }
      >
        <p className="text-sm text-slate-700">
          If you already know your password, continue from your portal. If you need
          a new password, sign out and use the reset email.
        </p>
        <p className="mt-4">
          <Link href={"/workspace/player" as Route} className={linkClass}>
            Player home
          </Link>
        </p>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      eyebrow="Account recovery"
      title="Reset link unavailable"
      lede={
        linkError
          ? "That reset link is invalid, expired, or already used. Request a new one to continue."
          : "Open the latest reset email, or request a new link if this page was opened without one."
      }
      footer={
        <Link href="/login" className={linkClass}>
          Back to sign in
        </Link>
      }
    >
      <p role="alert" className="text-sm text-slate-700">
        No recovery session is active. Password updates are blocked until a valid
        reset link is used.
      </p>
      <p className="mt-4">
        <Link
          href="/forgot-password"
          className="bg-accent-600 hover:bg-accent-700 focus-visible:outline-accent-600 inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold tracking-wide text-white uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Request a new reset link
        </Link>
      </p>
    </AuthPageShell>
  );
}
