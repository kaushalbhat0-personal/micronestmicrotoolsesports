"use client";

import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  BGMI_OWNERSHIP_MAX_ORIGINAL_BYTES,
} from "@/features/player-profile/domain/bgmi-ownership";
import { BGMI_OWNERSHIP_ALLOWED_MIME } from "@/features/player-profile/schemas/bgmi-ownership";
import {
  studioHelp,
  studioLabel,
  studioPrimaryBtn,
  studioSecondaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const ACCEPT = BGMI_OWNERSHIP_ALLOWED_MIME.join(",");
const MAX_MB = Math.floor(BGMI_OWNERSHIP_MAX_ORIGINAL_BYTES / (1024 * 1024));

export type EvidenceSelectionResult =
  | { status: "empty"; file: null; message: null }
  | { status: "valid"; file: File; message: null }
  | { status: "invalid"; file: null; message: string };

/** Client guidance only — server re-validates magic bytes and size. */
export function validateBgmiEvidenceSelection(
  files: FileList | null | undefined,
): EvidenceSelectionResult {
  const file = files?.[0] ?? null;
  if (file === null) {
    return { status: "empty", file: null, message: null };
  }
  if (file.size <= 0) {
    return {
      status: "invalid",
      file: null,
      message: "Choose a JPEG, PNG, or WebP screenshot.",
    };
  }
  if (file.size > BGMI_OWNERSHIP_MAX_ORIGINAL_BYTES) {
    return {
      status: "invalid",
      file: null,
      message: `Each screenshot must be ${MAX_MB} MB or smaller.`,
    };
  }
  if (!(BGMI_OWNERSHIP_ALLOWED_MIME as readonly string[]).includes(file.type)) {
    return {
      status: "invalid",
      file: null,
      message: "Use JPEG, PNG, or WebP only. PDF, SVG, GIF, and animated formats are not accepted.",
    };
  }
  return { status: "valid", file, message: null };
}

function formatSelectedLabel(file: File): string {
  const kb = file.size / 1024;
  const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
  return `${file.name} (${sizeLabel})`;
}

/**
 * Reliable evidence picker: explicit button opens the native file dialog via
 * input.click(). Avoids Tailwind `file:` pseudo-button hit-target failures on
 * dark arena chrome where selection also lacked clear app feedback.
 */
export function EvidenceUploadForm({
  caseId,
  evidenceCount,
  uploadAction,
  uploadPending,
}: {
  caseId: string;
  evidenceCount: number;
  uploadAction: (payload: FormData) => void;
  uploadPending: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const helpId = useId();
  const statusId = useId();
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [hasValidFile, setHasValidFile] = useState(false);

  function openPicker(): void {
    if (uploadPending) return;
    inputRef.current?.click();
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const result = validateBgmiEvidenceSelection(event.target.files);
    if (result.status === "empty") {
      setSelectedLabel(null);
      setClientError(null);
      setHasValidFile(false);
      return;
    }
    if (result.status === "invalid") {
      setSelectedLabel(null);
      setClientError(result.message);
      setHasValidFile(false);
      event.target.value = "";
      return;
    }
    setSelectedLabel(formatSelectedLabel(result.file));
    setClientError(null);
    setHasValidFile(true);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    if (uploadPending) {
      event.preventDefault();
      return;
    }
    if (!hasValidFile) {
      event.preventDefault();
      setClientError("Choose a JPEG, PNG, or WebP screenshot.");
    }
  }

  const chooseLabel =
    evidenceCount === 0 ? "Choose required screenshot" : "Choose optional second screenshot";

  return (
    <form action={uploadAction} className="grid gap-3" onSubmit={onSubmit}>
      <input type="hidden" name="case_id" value={caseId} />
      <div>
        <p className={studioLabel} id={`${inputId}-label`}>
          {evidenceCount === 0 ? "Required screenshot" : "Optional second screenshot"}
        </p>
        <input
          ref={inputRef}
          id={inputId}
          name="evidence"
          type="file"
          accept={ACCEPT}
          required
          disabled={uploadPending}
          className="sr-only"
          aria-labelledby={`${inputId}-label`}
          aria-describedby={`${helpId} ${statusId}`}
          onChange={onFileChange}
        />
        <button
          type="button"
          className={`${studioSecondaryBtn} mt-2 w-full sm:w-auto`}
          disabled={uploadPending}
          aria-controls={inputId}
          onClick={openPicker}
        >
          {chooseLabel}
        </button>
        <p id={helpId} className={studioHelp}>
          JPEG, PNG, or WebP up to {MAX_MB} MB. Client checks are for guidance only; the server
          re-encodes and validates every upload.
        </p>
        <div id={statusId} className="mt-2 space-y-1">
          {selectedLabel ? (
            <p role="status" aria-live="polite" className={studioStatusOk}>
              Selected: {selectedLabel}
            </p>
          ) : null}
          {clientError ? (
            <p role="alert" aria-live="assertive" className={studioStatusErr}>
              {clientError}
            </p>
          ) : null}
        </div>
      </div>
      <button
        type="submit"
        disabled={uploadPending || !hasValidFile}
        className={studioPrimaryBtn}
      >
        {uploadPending ? "Uploading…" : "Upload screenshot"}
      </button>
    </form>
  );
}
