"use client";

import { useActionState, useState } from "react";
import { PASSWORD_REQUIREMENTS_COPY } from "@/lib/auth/validation";
import {
  updateRecoveredPasswordAction,
} from "./actions";
import type { RecoveryActionState } from "@/lib/auth/recovery";

const inputClass =
  "w-full min-w-0 rounded-none border border-slate-300 bg-white px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-600";
const labelClass = "text-sm font-medium";

const initialState: RecoveryActionState = { ok: false, message: "" };

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updateRecoveredPasswordAction,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <form action={formAction} aria-label="Set new password" className="grid gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="reset-password" className={labelClass}>
          New password
        </label>
        <div className="flex min-w-0 gap-2">
          <input
            id="reset-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            className={`${inputClass} min-w-0 flex-1`}
            aria-describedby="reset-password-requirements"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="hover:bg-steel-100 focus-visible:outline-accent-600 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-slate-300 px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <ul
          id="reset-password-requirements"
          className="mt-1 list-disc pl-5 text-xs text-slate-500"
        >
          {PASSWORD_REQUIREMENTS_COPY.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="reset-confirm" className={labelClass}>
          Confirm password
        </label>
        <div className="flex min-w-0 gap-2">
          <input
            id="reset-confirm"
            name="confirm_password"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            aria-pressed={showConfirm}
            aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"}
            className="hover:bg-steel-100 focus-visible:outline-accent-600 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-slate-300 px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {showConfirm ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className="text-accent-600 text-sm">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="bg-accent-600 hover:bg-accent-700 focus-visible:outline-accent-600 inline-flex min-h-[44px] w-full items-center justify-center px-4 py-2 text-sm font-bold tracking-wide text-white uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
      >
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
