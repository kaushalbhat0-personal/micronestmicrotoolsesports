import { readFileSync } from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  HISTORICAL_DATASET_FILENAME,
  HISTORICAL_DATASET_PROVENANCE,
  rowsToImportPayload,
  validateHistoricalCsv,
  type ImportValidationReport,
} from "../domain/import-csv";
import {
  CollectiblesForbiddenError,
  CollectiblesOperationError,
  CollectiblesUnauthenticatedError,
  CollectiblesValidationError,
  CollectiblesWritesDisabledError,
} from "../domain/errors";
import { COLLECTIBLES_CURATED_WRITES_ENABLED } from "./flags";

const DATASET_PATH = path.join(
  process.cwd(),
  "docs/product-development/P30-tcg/datasets",
  HISTORICAL_DATASET_FILENAME,
);

export function loadBundledHistoricalDataset(): {
  content: string;
  report: ImportValidationReport;
} {
  const content = readFileSync(DATASET_PATH, "utf8");
  return {
    content,
    report: validateHistoricalCsv(content, HISTORICAL_DATASET_FILENAME),
  };
}

function mapRpcError(error: unknown): never {
  const msg =
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
      ? (error as { message: string }).message.toLowerCase()
      : "";
  if (msg.includes("not authenticated")) throw new CollectiblesUnauthenticatedError();
  if (msg.includes("collectibles curated writes disabled")) {
    throw new CollectiblesWritesDisabledError();
  }
  if (msg.includes("not authorized")) throw new CollectiblesForbiddenError();
  if (msg.includes("invalid")) throw new CollectiblesValidationError();
  throw new CollectiblesOperationError();
}

function assertAppWritesEnabled(): void {
  if (!COLLECTIBLES_CURATED_WRITES_ENABLED) {
    throw new CollectiblesWritesDisabledError();
  }
}

export type ImportApplyResult = {
  batchId: string | null;
  status: string;
  dryRun: boolean;
  importVersion: number;
  createdPlayers: number;
  reusedPlayers: number;
  duplicateWarnings: number;
  rawRowsWritten: number;
  statsWritten: number;
  claimsWritten: number;
  skippedExistingBatch: boolean;
};

export async function applyHistoricalCsvImport(
  client: SupabaseClient,
  opts: {
    dryRun: boolean;
    forceNewVersion?: boolean;
    report?: ImportValidationReport;
  },
): Promise<{ report: ImportValidationReport; result: ImportApplyResult }> {
  assertAppWritesEnabled();
  const report = opts.report ?? loadBundledHistoricalDataset().report;
  if (!report.headersMatch) {
    throw new CollectiblesValidationError("CSV headers do not match expected schema.");
  }

  const { data, error } = await client.rpc("admin_apply_historical_csv_import", {
    p_source_filename: report.filename,
    p_source_sha256: report.sha256,
    p_dataset_provenance: HISTORICAL_DATASET_PROVENANCE,
    p_rows: rowsToImportPayload(report),
    p_dry_run: opts.dryRun,
    p_force_new_version: opts.forceNewVersion ?? false,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new CollectiblesOperationError();

  return {
    report,
    result: {
      batchId: (row.batch_id as string | null) ?? null,
      status: row.status as string,
      dryRun: Boolean(row.dry_run),
      importVersion: Number(row.import_version),
      createdPlayers: Number(row.created_players),
      reusedPlayers: Number(row.reused_players),
      duplicateWarnings: Number(row.duplicate_warnings),
      rawRowsWritten: Number(row.raw_rows_written),
      statsWritten: Number(row.stats_written),
      claimsWritten: Number(row.claims_written),
      skippedExistingBatch: Boolean(row.skipped_existing_batch),
    },
  };
}

export async function listImportBatches(client: SupabaseClient) {
  const { data, error } = await client.rpc("admin_list_import_batches", {
    p_limit: 20,
  });
  if (error) mapRpcError(error);
  return (data ?? []) as Array<{
    batch_id: string;
    source_filename: string;
    source_sha256: string;
    import_version: number;
    status: string;
    dry_run: boolean;
    row_count: number;
    valid_row_count: number;
    invalid_row_count: number;
    validation_summary: Record<string, unknown>;
    created_at: string;
    applied_at: string | null;
  }>;
}
