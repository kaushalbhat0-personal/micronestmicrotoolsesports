import Link from "next/link";
import { MODERATION_WORKSPACE_DISABLED_MESSAGE } from "../_lib/boundary";

export function ModerationDisabledNotice() {
  return (
    <div
      role="status"
      className="mt-4 rounded-none border border-warning/40 bg-arena-900 px-4 py-3 text-sm text-warning"
    >
      {MODERATION_WORKSPACE_DISABLED_MESSAGE}
    </div>
  );
}

export function ModerationSignInPrompt() {
  return (
    <p role="status" className="mt-6 text-sm text-slate-400">
      Sign in to access the moderation workspace.{" "}
      <Link href="/settings/profile" className="underline">
        Go to settings
      </Link>
    </p>
  );
}

export function ModerationQueueShell({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mt-6 rounded-none border border-white/10 bg-arena-900 p-4">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
      <p className="mt-3 text-sm text-slate-500">
        No queue rows are listed here: reviewer identity and report details stay
        private until an approved authorization boundary exists.
      </p>
    </div>
  );
}
