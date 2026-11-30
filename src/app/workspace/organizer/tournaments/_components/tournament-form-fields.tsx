"use client";

import type { ReactNode } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui";
import {
  DEFAULT_DISPLAY_TIMEZONE,
  DEFAULT_TIMEZONE_LABEL,
  regionCodeLabel,
  timezoneDisplayLabel,
} from "@/features/tournaments/domain/presentation";

const BGMI_REGIONS = [
  "india",
  "asia",
  "europe",
  "north-america",
  "south-america",
  "middle-east",
  "online",
] as const;

/** Common IANA zones; Asia/Kolkata first. Capability preserved beyond IST. */
const TIMEZONE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "Asia/Kolkata", label: `${DEFAULT_TIMEZONE_LABEL} (IST)` },
  { value: "Asia/Dubai", label: timezoneDisplayLabel("Asia/Dubai") },
  { value: "Asia/Singapore", label: timezoneDisplayLabel("Asia/Singapore") },
  { value: "Europe/London", label: timezoneDisplayLabel("Europe/London") },
  { value: "America/New_York", label: timezoneDisplayLabel("America/New_York") },
  { value: "UTC", label: timezoneDisplayLabel("UTC") },
];

export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-none border border-white/10 bg-arena-900/80 p-4 sm:p-5"
    >
      <h2 id={id} className="font-display text-sm font-extrabold tracking-wide text-white uppercase">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{description}</p>
      ) : null}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

const darkControl =
  "border-white/15 bg-arena-950 text-white placeholder:text-slate-500 focus-visible:outline-accent-600";

export function TextField({
  id,
  label,
  name,
  defaultValue,
  required,
  optional,
  type = "text",
  placeholder,
  hint,
  inputMode,
  autoComplete,
  prefix,
}: {
  id: string;
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  optional?: boolean;
  type?: string;
  placeholder?: string;
  hint?: string;
  inputMode?: "decimal" | "text" | "url" | "numeric";
  autoComplete?: string;
  prefix?: string;
}) {
  return (
    <Field
      label={label}
      htmlFor={id}
      className="[&_label]:text-slate-200 [&_p]:text-slate-400"
      {...(required ? { required: true } : {})}
      {...(optional ? { optional: true } : {})}
      {...(hint !== undefined ? { hint } : {})}
    >
      <div className={prefix ? "flex min-w-0 items-stretch" : undefined}>
        {prefix ? (
          <span
            aria-hidden="true"
            className="inline-flex min-h-[44px] items-center border border-r-0 border-white/15 bg-arena-950 px-3 text-sm font-semibold text-slate-300"
          >
            {prefix}
          </span>
        ) : null}
        <Input
          id={id}
          name={name}
          type={type}
          className={`${darkControl} ${prefix ? "flex-1" : ""}`}
          {...(defaultValue !== undefined ? { defaultValue } : {})}
          {...(required ? { required: true } : {})}
          {...(placeholder !== undefined ? { placeholder } : {})}
          {...(inputMode !== undefined ? { inputMode } : {})}
          {...(autoComplete !== undefined ? { autoComplete } : {})}
        />
      </div>
    </Field>
  );
}

export function DateTimeFields({
  dateId,
  timeId,
  dateName,
  timeName,
  label,
  required,
  defaultDate,
  defaultTime,
  hint,
}: {
  dateId: string;
  timeId: string;
  dateName: string;
  timeName: string;
  label: string;
  required?: boolean;
  defaultDate?: string;
  defaultTime?: string;
  hint?: string;
}) {
  return (
    <fieldset className="min-w-0 space-y-1.5">
      <legend className="text-sm font-semibold text-slate-200">
        {label}
        {required ? (
          <span className="ml-1 text-xs font-medium text-red-400" aria-hidden="true">
            *
          </span>
        ) : null}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={dateId} className="sr-only">
            {label} date
          </label>
          <Input
            id={dateId}
            name={dateName}
            type="date"
            className={darkControl}
            {...(required ? { required: true } : {})}
            {...(defaultDate !== undefined ? { defaultValue: defaultDate } : {})}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor={timeId} className="sr-only">
            {label} time
          </label>
          <Input
            id={timeId}
            name={timeName}
            type="time"
            className={darkControl}
            {...(required ? { required: true } : {})}
            {...(defaultTime !== undefined ? { defaultValue: defaultTime } : {})}
          />
        </div>
      </div>
      {hint ? <p className="text-xs text-slate-400">{hint}</p> : null}
    </fieldset>
  );
}

export function RegionSelect({
  id,
  name,
  defaultValue,
  required,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <Field
      label="Region"
      htmlFor={id}
      hint="Where this tournament is primarily played."
      className="[&_label]:text-slate-200 [&_p]:text-slate-400"
      {...(required ? { required: true } : {})}
    >
      <Select
        id={id}
        name={name}
        defaultValue={defaultValue ?? "india"}
        className={darkControl}
        {...(required ? { required: true } : {})}
      >
        {BGMI_REGIONS.map((code) => (
          <option key={code} value={code}>
            {regionCodeLabel(code)}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function FormatSelect({
  id,
  name,
  defaultValue,
  required,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <Field
      label="Participation format"
      htmlFor={id}
      className="[&_label]:text-slate-200 [&_p]:text-slate-400"
      {...(required ? { required: true } : {})}
    >
      <Select
        id={id}
        name={name}
        defaultValue={defaultValue ?? "team"}
        className={darkControl}
        {...(required ? { required: true } : {})}
      >
        <option value="team">Teams</option>
        <option value="individual">Individual players</option>
        <option value="both">Teams and individual players</option>
      </Select>
    </Field>
  );
}

export function TimezoneSelect({
  id,
  name,
  defaultValue,
  required,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const selected = defaultValue && defaultValue.length > 0 ? defaultValue : DEFAULT_DISPLAY_TIMEZONE;
  const known = TIMEZONE_OPTIONS.some((opt) => opt.value === selected);
  return (
    <Field
      label="Time zone"
      htmlFor={id}
      hint="Dates and times above use this zone. Players see India Standard Time by default on public pages."
      className="[&_label]:text-slate-200 [&_p]:text-slate-400"
      {...(required ? { required: true } : {})}
    >
      <Select
        id={id}
        name={name}
        defaultValue={selected}
        className={darkControl}
        {...(required ? { required: true } : {})}
      >
        {!known ? (
          <option value={selected}>{timezoneDisplayLabel(selected)}</option>
        ) : null}
        {TIMEZONE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function DescriptionField({
  id,
  name,
  defaultValue,
}: {
  id: string;
  name: string;
  defaultValue?: string;
}) {
  return (
    <Field
      label="Description"
      htmlFor={id}
      optional
      hint="Optional. Up to 4,000 characters. Shown on the public listing after approval."
      className="[&_label]:text-slate-200 [&_p]:text-slate-400"
    >
      <Textarea
        id={id}
        name={name}
        defaultValue={defaultValue}
        rows={5}
        maxLength={4000}
        className={`${darkControl} min-h-[120px]`}
      />
    </Field>
  );
}

export function FormBanner({
  tone,
  role = "status",
  title,
  children,
}: {
  tone: "info" | "warning" | "success" | "danger";
  role?: "status" | "alert";
  title?: string;
  children: ReactNode;
}) {
  const toneClass =
    tone === "warning"
      ? "border-amber-500/40 bg-amber-500/10 text-amber-100"
      : tone === "success"
        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
        : tone === "danger"
          ? "border-red-500/40 bg-red-500/10 text-red-100"
          : "border-sky-500/40 bg-sky-500/10 text-sky-100";
  return (
    <div role={role} className={`rounded-none border px-4 py-3 text-sm ${toneClass}`}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-1" : undefined}>{children}</div>
    </div>
  );
}
