import { AdminNav } from "./admin-nav";

export function AdminShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[70vh] bg-arena-950 text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-6">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-accent-300 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
          Control Center
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">{description}</p>
        <div className="mt-6">
          <AdminNav />
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
