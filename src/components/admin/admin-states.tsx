import Link from "next/link";

export function AdminSignInPrompt() {
  return (
    <div className="mt-8 rounded-none border border-white/10 bg-arena-900 p-6" role="status">
      <p className="text-sm text-slate-300">Sign in with a platform super-admin account.</p>
      <p className="mt-4">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

export function AdminForbidden() {
  return (
    <div className="mt-8 rounded-none border border-white/10 bg-arena-900 p-6" role="alert">
      <p className="text-sm font-semibold text-white">Not allowed</p>
      <p className="mt-2 text-sm text-slate-400">
        This Control Center is limited to platform super-admins.
      </p>
      <p className="mt-4">
        <Link
          href="/"
          className="text-sm font-semibold text-accent-300 underline underline-offset-2 hover:text-white"
        >
          Return home
        </Link>
      </p>
    </div>
  );
}

export function AdminEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div
      className="mt-6 rounded-none border border-dashed border-white/15 bg-arena-900/60 p-6"
      role="status"
    >
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
    </div>
  );
}

export function AdminErrorState({ message }: { message: string }) {
  return (
    <div className="mt-6 rounded-none border border-accent-600/40 bg-arena-900 p-6" role="alert">
      <p className="text-sm font-semibold text-white">Could not load this view</p>
      <p className="mt-1 text-sm text-slate-400">{message}</p>
    </div>
  );
}

export function AdminDeferredNotice({ title, description }: { title: string; description: string }) {
  return (
    <div className="mt-6 rounded-none border border-white/10 bg-arena-900 p-6" role="status">
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
    </div>
  );
}
