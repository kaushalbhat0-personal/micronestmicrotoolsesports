"use client";

import { useState } from "react";

export function AnalyticsPreferenceForm({
  initial,
}: {
  initial: "accepted" | "declined" | "unknown";
}) {
  const [value, setValue] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(status: "accepted" | "declined"): Promise<void> {
    setPending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/analytics/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status }),
      });
      const body = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok && body.ok) {
        setValue(status);
        setMessage(body.message ?? "Saved.");
      } else {
        setMessage("Could not save preference. Try again.");
      }
    } catch {
      setMessage("Could not save preference. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="border border-slate-200 bg-white p-5">
      <p className="text-sm font-semibold text-ink-900">Current preference</p>
      <p className="mt-1 text-sm text-slate-600">
        {value === "accepted"
          ? "Analytics accepted"
          : value === "declined"
            ? "Analytics declined"
            : "No choice saved yet"}
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            void save("accepted");
          }}
          className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:opacity-60"
        >
          Accept analytics
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            void save("declined");
          }}
          className="inline-flex min-h-[44px] items-center justify-center border border-slate-300 px-4 text-sm font-bold tracking-wide uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:opacity-60"
        >
          Decline analytics
        </button>
      </div>
      {message ? (
        <p role="status" className="mt-3 text-sm text-slate-600">
          {message}
        </p>
      ) : null}
    </div>
  );
}
