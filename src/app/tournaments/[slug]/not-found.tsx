import Link from "next/link";

// Route-level not-found for /tournaments/[slug]: generic 404-equivalence
// copy. Identical for invalid, missing and unpublished slugs.
export default function TournamentSlugNotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="mx-auto mb-5 h-0.5 w-12 bg-accent-600" aria-hidden="true" />
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">Tournaments</p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase text-ink-900">
        Tournament not found
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
        This competition is not available. It may have been withdrawn, or the link may be incorrect.
      </p>
      <Link
        href="/tournaments"
        className="mt-8 inline-flex min-h-[44px] items-center bg-accent-600 px-5 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
      >
        Back to tournaments
      </Link>
    </div>
  );
}
