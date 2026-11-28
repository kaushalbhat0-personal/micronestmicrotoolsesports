# P16 — Player share-card avatar rendering

## Defect

Uploaded public avatars appeared on `/players/[handle]` but not on downloaded FRAGIX player share PNGs.

## Root cause

`PlayerShareInput.avatar_url` existed, but `buildPlayerShareSpec` never mapped it into `ShareCardSpec`, and `renderShareCardBlob` had no portrait draw path.

## Fix (local, uncommitted)

- Map sanitized public `avatar_url` → `ShareCardSpec.portraitUrl` + monogram `portraitFallback`.
- Load portrait with `crossOrigin="anonymous"` before canvas export; cover-crop into the reserved portrait area.
- Failed loads fall back to monogram; tool/team cards unchanged.

## Evidence

See `evidence/` — synthetic fixture only (no production accounts or personal photos).
