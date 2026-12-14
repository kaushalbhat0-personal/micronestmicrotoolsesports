"use server";

import { revalidatePath } from "next/cache";
import {
  createDuplicateReview,
  createHistoricalPlayer,
  ensureCommunitySubject,
  listHistoricalPlayers,
  resolveDuplicateReview,
  searchHistoricalDuplicates,
  setHistoricalPlayerStatus,
  setLikenessPermissionStatus,
  upsertLikenessPermission,
  registerPermissionEvidence,
} from "@/features/collectibles/server/admin";
import {
  applyHistoricalCsvImport,
  loadBundledHistoricalDataset,
} from "@/features/collectibles/server/import";
import { buildCollectibleEvidenceObjectPath } from "@/features/collectibles/server/evidence-path";
import {
  CollectiblesDuplicateReviewRequiredError,
  CollectiblesForbiddenError,
  CollectiblesUnauthenticatedError,
  CollectiblesValidationError,
  CollectiblesWritesDisabledError,
} from "@/features/collectibles/domain/errors";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";

export type CollectiblesActionState = {
  ok: boolean;
  message: string;
  duplicates?: Array<{
    historicalPlayerId: string;
    displayName: string;
    status: string;
  }>;
  reviewId?: string;
  subjectId?: string;
  permissionId?: string;
  importSummary?: {
    sha256: string;
    dataRowCount: number;
    validRowCount: number;
    invalidRowCount: number;
    duplicatePlayerIds: number;
    duplicateNormalizedIgns: number;
    createdPlayers: number;
    reusedPlayers: number;
    duplicateWarnings: number;
    dryRun: boolean;
    skippedExistingBatch: boolean;
    batchId: string | null;
  };
};

async function gatedClient() {
  const client = await createClient();
  await requireSuperAdmin(client);
  return client;
}

function toState(error: unknown): CollectiblesActionState {
  if (
    error instanceof UnauthenticatedError ||
    error instanceof CollectiblesUnauthenticatedError
  ) {
    return { ok: false, message: "Sign in required." };
  }
  if (
    error instanceof ForbiddenSuperAdminError ||
    error instanceof CollectiblesForbiddenError
  ) {
    return { ok: false, message: "Not allowed." };
  }
  if (error instanceof CollectiblesWritesDisabledError) {
    return { ok: false, message: "Curated writes are disabled." };
  }
  if (error instanceof CollectiblesDuplicateReviewRequiredError) {
    return {
      ok: false,
      message:
        "A matching historical name exists. Create and acknowledge a duplicate review first.",
    };
  }
  if (error instanceof CollectiblesValidationError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: "Operation failed." };
}

export async function actionSearchDuplicates(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const displayName = String(formData.get("displayName") ?? "");
    const duplicates = await searchHistoricalDuplicates(client, displayName);
    return {
      ok: true,
      message:
        duplicates.length === 0
          ? "No active duplicates found."
          : `Found ${duplicates.length} possible duplicate(s).`,
      duplicates: duplicates.map((d) => ({
        historicalPlayerId: d.historicalPlayerId,
        displayName: d.displayName,
        status: d.status,
      })),
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionCreateHistoricalPlayer(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const result = await createHistoricalPlayer(client, {
      displayName: String(formData.get("displayName") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      shortBio: String(formData.get("shortBio") ?? "") || null,
      primaryGameKey: String(formData.get("primaryGameKey") ?? "") || null,
      acknowledgeDuplicateReviewId:
        String(formData.get("acknowledgeDuplicateReviewId") ?? "") || null,
    });
    revalidatePath("/workspace/admin/collectibles");
    return {
      ok: true,
      message: `Draft created (${result.slug}).`,
      subjectId: result.subjectId,
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionSetHistoricalStatus(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const result = await setHistoricalPlayerStatus(client, {
      historicalPlayerId: String(formData.get("historicalPlayerId") ?? ""),
      status: String(formData.get("status") ?? ""),
    });
    revalidatePath("/workspace/admin/collectibles");
    return { ok: true, message: `Status → ${result.status}.` };
  } catch (error) {
    return toState(error);
  }
}

export async function actionCreateAndAckDuplicate(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const existingId = String(formData.get("existingHistoricalPlayerId") ?? "");
    const proposed = String(formData.get("proposedDisplayName") ?? "");
    const created = await createDuplicateReview(client, existingId, proposed);
    const resolved = await resolveDuplicateReview(client, {
      reviewId: created.id,
      status: "acknowledged_distinct",
      notes: "Admin acknowledged distinct identity after review.",
    });
    return {
      ok: true,
      message: `Duplicate review ${resolved.status}. Use this id when creating.`,
      reviewId: created.id,
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionUpsertPermission(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const channelsRaw = String(formData.get("permittedChannels") ?? "");
    const channels = channelsRaw
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const expiresRaw = String(formData.get("expiresAt") ?? "").trim();
    let expiresAt: string | null = null;
    if (expiresRaw) {
      const parsed = new Date(expiresRaw);
      if (Number.isNaN(parsed.getTime())) {
        return { ok: false, message: "Invalid expiry date." };
      }
      expiresAt = parsed.toISOString();
    }
    const created = await upsertLikenessPermission(client, {
      subjectId: String(formData.get("subjectId") ?? ""),
      scope: String(formData.get("scope") ?? ""),
      permittedChannels: channels,
      expiresAt,
    });
    revalidatePath("/workspace/admin/collectibles");
    return {
      ok: true,
      message: `Permission draft (${created.permissionId.slice(0, 8)}…).`,
      permissionId: created.permissionId,
      subjectId: String(formData.get("subjectId") ?? ""),
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionSetPermissionStatus(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const result = await setLikenessPermissionStatus(client, {
      permissionId: String(formData.get("permissionId") ?? ""),
      status: String(formData.get("status") ?? ""),
      decisionNotes: String(formData.get("decisionNotes") ?? "") || null,
    });
    revalidatePath("/workspace/admin/collectibles");
    return { ok: true, message: `Permission → ${result.status}.` };
  } catch (error) {
    return toState(error);
  }
}

export async function actionEnsureCommunitySubject(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const result = await ensureCommunitySubject(client, {
      userId: String(formData.get("userId") ?? ""),
      slug: String(formData.get("slug") ?? "") || null,
    });
    revalidatePath("/workspace/admin/collectibles");
    return {
      ok: true,
      message: result.created
        ? `Community subject created (${result.slug}).`
        : `Community subject already existed (${result.slug}).`,
      subjectId: result.subjectId,
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionUploadPermissionEvidence(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const permissionId = String(formData.get("permissionId") ?? "");
    const subjectId = String(formData.get("subjectId") ?? "");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size <= 0) {
      return { ok: false, message: "Evidence file required." };
    }
    if (file.size > 5_242_880) {
      return { ok: false, message: "File too large (max 5 MB)." };
    }
    const contentType = file.type;
    if (
      !["image/png", "image/jpeg", "image/webp", "application/pdf"].includes(
        contentType,
      )
    ) {
      return { ok: false, message: "Unsupported file type." };
    }

    const path = buildCollectibleEvidenceObjectPath({
      subjectId,
      permissionId,
      fileName: file.name,
    });

    // Session-bound upload; Storage RLS requires is_super_admin() for collectibles/*.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadError } = await client.storage
      .from("private-verification")
      .upload(path, bytes, { contentType, upsert: false });
    if (uploadError) {
      return { ok: false, message: "Evidence upload failed." };
    }

    await registerPermissionEvidence(client, {
      permissionId,
      storagePath: path,
      contentType,
      byteSize: file.size,
    });

    revalidatePath("/workspace/admin/collectibles");
    return {
      ok: true,
      message: "Evidence registered (private).",
      permissionId,
      subjectId,
    };
  } catch (error) {
    return toState(error);
  }
}

export async function loadHistoricalQueue() {
  const client = await gatedClient();
  return listHistoricalPlayers(client, null);
}

export async function actionPreviewHistoricalImport(
  _prev: CollectiblesActionState,
  _formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const { report, result } = await applyHistoricalCsvImport(client, {
      dryRun: true,
    });
    return {
      ok: true,
      message: `Dry-run OK: ${report.validRowCount}/${report.dataRowCount} valid; ${result.createdPlayers} new drafts; ${result.duplicateWarnings} duplicate warning(s). No writes.`,
      importSummary: {
        sha256: report.sha256,
        dataRowCount: report.dataRowCount,
        validRowCount: report.validRowCount,
        invalidRowCount: report.invalidRowCount,
        duplicatePlayerIds: report.duplicatePlayerIds.length,
        duplicateNormalizedIgns: report.duplicateNormalizedIgns.length,
        createdPlayers: result.createdPlayers,
        reusedPlayers: result.reusedPlayers,
        duplicateWarnings: result.duplicateWarnings,
        dryRun: true,
        skippedExistingBatch: result.skippedExistingBatch,
        batchId: result.batchId,
      },
    };
  } catch (error) {
    return toState(error);
  }
}

export async function actionApplyHistoricalImport(
  _prev: CollectiblesActionState,
  formData: FormData,
): Promise<CollectiblesActionState> {
  try {
    const client = await gatedClient();
    const force = String(formData.get("forceNewVersion") ?? "") === "1";
    const { report, result } = await applyHistoricalCsvImport(client, {
      dryRun: false,
      forceNewVersion: force,
    });
    revalidatePath("/workspace/admin/collectibles");
    if (result.skippedExistingBatch) {
      return {
        ok: true,
        message: `Same-file import already applied (batch ${result.batchId}). Idempotent skip.`,
        importSummary: {
          sha256: report.sha256,
          dataRowCount: report.dataRowCount,
          validRowCount: report.validRowCount,
          invalidRowCount: report.invalidRowCount,
          duplicatePlayerIds: report.duplicatePlayerIds.length,
          duplicateNormalizedIgns: report.duplicateNormalizedIgns.length,
          createdPlayers: 0,
          reusedPlayers: 0,
          duplicateWarnings: 0,
          dryRun: false,
          skippedExistingBatch: true,
          batchId: result.batchId,
        },
      };
    }
    return {
      ok: true,
      message: `Imported ${result.createdPlayers} draft historical players (${result.reusedPlayers} reused). Claims/stats remain imported_unverified. Not published.`,
      importSummary: {
        sha256: report.sha256,
        dataRowCount: report.dataRowCount,
        validRowCount: report.validRowCount,
        invalidRowCount: report.invalidRowCount,
        duplicatePlayerIds: report.duplicatePlayerIds.length,
        duplicateNormalizedIgns: report.duplicateNormalizedIgns.length,
        createdPlayers: result.createdPlayers,
        reusedPlayers: result.reusedPlayers,
        duplicateWarnings: result.duplicateWarnings,
        dryRun: false,
        skippedExistingBatch: false,
        batchId: result.batchId,
      },
    };
  } catch (error) {
    return toState(error);
  }
}

export async function getBundledImportPreviewMeta() {
  await gatedClient();
  const { report } = loadBundledHistoricalDataset();
  return {
    filename: report.filename,
    sha256: report.sha256,
    dataRowCount: report.dataRowCount,
    validRowCount: report.validRowCount,
    invalidRowCount: report.invalidRowCount,
    duplicatePlayerIds: report.duplicatePlayerIds,
    duplicateNormalizedIgns: report.duplicateNormalizedIgns,
    rarityValues: report.rarityValues,
    statusValues: report.statusValues,
    headersMatch: report.headersMatch,
  };
}
