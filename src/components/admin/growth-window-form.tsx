import type { GrowthWindow } from "@/server/admin/growth-math";

const OPTIONS: ReadonlyArray<{ value: GrowthWindow; label: string }> = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

export function GrowthWindowForm({ current }: { current: GrowthWindow }) {
  return (
    <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="block min-w-0 flex-1 text-sm">
        <span className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
          Time window (applies to “new in window” metrics only)
        </span>
        <select
          name="window"
          defaultValue={current}
          className="min-h-[44px] w-full rounded-none border border-white/15 bg-arena-900 px-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Apply
      </button>
    </form>
  );
}
