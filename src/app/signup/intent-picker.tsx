import Link from "next/link";
import type { Route } from "next";
import { signupNextForIntent, type SignupIntent } from "@/config/launch";

const intents: Array<{
  intent: SignupIntent;
  title: string;
  copy: string;
  href: Route;
}> = [
  {
    intent: "player",
    title: "Join as a Player",
    copy: "Create your competitive identity, share your card, and optionally join the public player registry after BGMI ownership review.",
    href: `/signup?intent=player&next=${encodeURIComponent(signupNextForIntent("player"))}` as Route,
  },
  {
    intent: "organiser",
    title: "Join as a Tournament Organiser",
    copy: "Authenticate and continue into organiser onboarding to manage community tournament listings — without claiming official event endorsement.",
    href: `/signup?intent=organiser&next=${encodeURIComponent(signupNextForIntent("organiser"))}` as Route,
  },
];

export function SignupIntentPicker({ selected }: { selected: SignupIntent | null }) {
  if (selected !== null) {
    return (
      <p className="mb-4 border border-slate-deep/15 bg-steel-100 px-3 py-2 text-sm text-ink-600">
        Continuing as{" "}
        <span className="font-semibold text-ink-900">
          {selected === "player" ? "Player" : "Tournament Organiser"}
        </span>
        .{" "}
        <Link
          href="/signup"
          className="font-semibold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Change
        </Link>
      </p>
    );
  }

  return (
    <div className="mb-6 grid gap-3">
      <p className="text-sm font-medium text-ink-900">How will you use FRAGIX?</p>
      <ul className="grid gap-3">
        {intents.map((item) => (
          <li key={item.intent}>
            <Link
              href={item.href}
              className="block min-h-[44px] border border-slate-deep/15 bg-paper p-4 hover:border-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              <span className="font-display text-base font-extrabold tracking-tight uppercase">
                {item.title}
              </span>
              <span className="mt-1 block text-sm text-slate-600">{item.copy}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
