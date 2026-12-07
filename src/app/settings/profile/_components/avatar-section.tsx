"use client";

import { useActionState } from "react";
import { AVATAR_MAX_BYTES } from "@/features/player-profile/schemas/avatar";
import {
  removeAvatarAction,
  uploadAvatarAction,
  type SettingsActionState,
} from "../actions";
import {
  studioDangerBtn,
  studioHeading,
  studioHelp,
  studioLabel,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function AvatarSection({
  avatarPublicUrl,
  hasAvatar,
}: {
  avatarPublicUrl: string | null;
  hasAvatar: boolean;
}) {
  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadAvatarAction,
    initialState,
  );
  const [removeState, removeAction, removePending] = useActionState(
    removeAvatarAction,
    initialState,
  );
  const message = uploadState.message || removeState.message;
  const ok = uploadState.message ? uploadState.ok : removeState.ok;
  const maxKb = Math.floor(AVATAR_MAX_BYTES / 1024);

  return (
    <section aria-labelledby="avatar-heading" className={studioPanel}>
      <h2 id="avatar-heading" className={studioHeading}>
        Avatar
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Public portrait (PNG, JPEG, or WebP, max {maxKb} KB). Not used for BGMI ownership evidence.
      </p>
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
        {avatarPublicUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- public storage URL
          <img
            src={avatarPublicUrl}
            alt="Your current avatar"
            width={160}
            height={160}
            className="size-40 rounded-[8px] border border-arena-line bg-arena-800 object-cover object-center"
          />
        ) : (
          <div
            className="flex size-40 items-center justify-center rounded-[8px] border border-dashed border-arena-line bg-arena-800 text-xs text-slate-light"
            aria-hidden="true"
          >
            No avatar
          </div>
        )}
        <form action={uploadAction} className="flex min-w-0 flex-1 flex-col gap-3">
          <label htmlFor="settings-avatar" className={studioLabel}>
            Upload image
          </label>
          <input
            id="settings-avatar"
            name="avatar"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            className="block w-full text-sm text-steel-100 file:mr-3 file:min-h-[44px] file:rounded-[4px] file:border-0 file:bg-accent-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-paper"
          />
          <p className={studioHelp}>1:1 framing works best for the share card portrait.</p>
          <button type="submit" disabled={uploadPending} className={studioPrimaryBtn}>
            {uploadPending ? "Uploading…" : "Upload avatar"}
          </button>
        </form>
      </div>
      {hasAvatar ? (
        <form action={removeAction} className="mt-4">
          <button type="submit" disabled={removePending} className={studioDangerBtn}>
            {removePending ? "Removing…" : "Remove avatar"}
          </button>
        </form>
      ) : null}
      {message.length > 0 ? (
        <p
          role={ok ? "status" : "alert"}
          className={`mt-3 ${ok ? studioStatusOk : studioStatusErr}`}
        >
          {message}
        </p>
      ) : null}
    </section>
  );
}
