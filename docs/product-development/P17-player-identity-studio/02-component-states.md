# 02 — Component & interaction states

Canonical visual board: `evidence/component-states.png` (Stitch screen `d855b26e107a4fbb9ec158a468b69dbd`).

## Buttons

| Variant | States |
|---|---|
| Primary (crimson fill, paper text) | default · hover `accent-700` · focus-visible ring · pressed · disabled · loading (“Saving…”) |
| Secondary (1px arena-line, paper text) | default · hover · disabled |
| Destructive (danger border/text) | Remove game profile · Delete player profile |

Min height **44px**. Never hover-only primary actions.

## Chips

| Kind | Behavior | States |
|---|---|---|
| Role | single-select | idle · selected (crimson keyline) · focus · disabled |
| Region | single-select | same |
| Play modes | multi-select | idle · selected |
| Availability | multi-select | idle · selected |

Vocabularies stay schema-bound (`BGMI_ROLES`, `BGMI_REGION_VOCABULARY`, `BGMI_PLAY_MODES`, availability suggestions).

## Fields

Visible labels above controls. States: idle · focus (paper outline + crimson bottom keyline) · error (danger border + helper) · disabled (handle cooldown).

## Avatar dropzone

empty · filled · uploading · error. Maps to `AvatarSection` upload/remove actions.

## Completeness

Incomplete (checklist of missing keys) vs Complete. Copy: completeness is **not** verification.

## Ownership status

Not submitted · Draft · Pending review · Approved · Rejected · ID mismatch · Withdrawn — match `BgmiOwnershipVerificationSection`.

## Discovery eligibility

Three calm pills: Profile complete · Consent · Ownership. Informational chrome; enable/disable consent uses existing actions. Sharing URL/PNG allowed without ownership approval.

## Save feedback

`role="status"` success · `role="alert"` error. Per-section saves preserved (no invented mega-form API).

## Focus & motion

Focus never removed. `prefers-reduced-motion`: no non-essential transitions.
