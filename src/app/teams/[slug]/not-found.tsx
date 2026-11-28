import Link from "next/link";

export default function TeamNotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">Teams</p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase">
        Team not found
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        This team is not available. It may be private, inactive, or the link may be incorrect.
      </p>
      <p className="mt-8">
        <Link
          href="/teams"
          className="inline-flex min-h-[44px] items-center font-semibold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          ← Back to team directory
        </Link>
      </p>
    </div>
  );
}
