// P9/P27.1 workspace organizer route audit: workspace data-path + write-gate audit.
// Public organizer routes stay reader-only (see src/app/organizers/routes.test.ts).
// Workspace routes are session-bound: they may read the caller's own rows
// through base-table RLS (organizers/organizer_members/tournaments) but must
// never touch the service role, never accept caller-supplied user IDs, never
// expose other users' identity. Broad tournament writes stay OFF; P27.1
// self-service create goes through create_own_organizer only.
// Pure static audit: no network, no Supabase client.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

function listRouteSources(): { path: string; content: string }[] {
  const entries: { path: string; content: string }[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      if (name.name === "node_modules") {
        continue;
      }
      const full = join(dir, name.name);
      if (name.isDirectory()) {
        walk(full);
      } else if (/\.(tsx?|mts|cts)$/.test(name.name) && !/\.test\.[jt]sx?$/.test(name.name)) {
        entries.push({ path: full, content: readFileSync(full, "utf8") });
      }
    }
  };
  walk(here);
  return entries;
}

const routeSources = listRouteSources().filter((s) => !s.path.endsWith("routes.test.ts"));

const writerPath = join(
  here,
  "..",
  "..",
  "..",
  "features",
  "organizers",
  "server",
  "organizer-writer.ts"
);
const writerContent = readFileSync(writerPath, "utf8");

describe("P9/P27.1 organizer workspace route audit — session-bound, narrow create", () => {
  it("covers the expected workspace surface", () => {
    const paths = routeSources.map((s) => s.path);
    expect(paths.some((p) => p.endsWith(join("organizer", "page.tsx")))).toBe(true);
    expect(paths.some((p) => p.endsWith(join("tournaments", "page.tsx")))).toBe(true);
    expect(paths.some((p) => p.includes("new") && p.endsWith("page.tsx"))).toBe(true);
    expect(paths.some((p) => p.includes("edit") && p.endsWith("page.tsx"))).toBe(true);
  });

  it("derives identity from the session: no caller-supplied user IDs", () => {
    const renderSources = routeSources.filter((s) => !s.path.includes("_lib"));
    for (const { path, content } of renderSources) {
      expect(content, `${path}: caller user id`).not.toContain("user_id");
      expect(content, `${path}: caller user id`).not.toContain("userId");
    }
    const actionsPath = join(here, "actions.ts");
    const actionsContent = readFileSync(actionsPath, "utf8");
    expect(actionsContent).toContain("auth.getUser");
    expect(actionsContent).not.toContain("user_id");
    expect(actionsContent).not.toContain("userId");
  });

  it("uses no service-role or elevated client in route modules", () => {
    for (const { path, content } of routeSources) {
      expect(content, `${path}: service key`).not.toContain("SERVICE_ROLE");
      expect(content, `${path}: service client`).not.toMatch(
        /createServiceClient|serviceRoleClient|getServiceClient|withServiceRole/i
      );
      expect(content, `${path}: direct client import`).not.toContain("@supabase/supabase-js");
    }
  });

  it("routes tournament writes through P27.2 RPC wrappers (not direct table DML)", () => {
    const actionsPath = join(here, "actions.ts");
    const actionsContent = readFileSync(actionsPath, "utf8");
    const boundaryPath = join(here, "_lib", "boundary.ts");
    const boundaryContent = readFileSync(boundaryPath, "utf8");
    expect(boundaryContent).toContain("ORGANIZER_WORKSPACE_DISABLED_MESSAGE");
    expect(boundaryContent).toContain("Nothing was saved");
    expect(actionsContent).toContain("createOrganizerOp");
    expect(actionsContent).toContain("createTournamentDraft");
    expect(actionsContent).toContain("updateTournamentDraft");
    expect(actionsContent).toContain("submitTournamentForReview");
    expect(actionsContent).toContain("withdrawTournament");
    expect(actionsContent).toContain("createTournamentDraftAction");
    expect(actionsContent).not.toContain(".insert(");
    expect(actionsContent).not.toContain(".update(");
    expect(actionsContent).not.toContain(".delete(");
    expect(actionsContent).not.toContain(".upsert(");
  });

  it("keeps the broad organizer publishing kill switch OFF", () => {
    expect(writerContent).toContain("ORGANIZER_WRITES_ENABLED: boolean = false");
  });

  it("enables narrow self-create via create_own_organizer only", () => {
    expect(writerContent).toContain("ORGANIZER_SELF_CREATE_ENABLED");
    expect(writerContent).toContain('rpc("create_own_organizer"');
  });

  it("exposes no verification self-approval or ownership assignment surface", () => {
    for (const { path, content } of routeSources) {
      expect(content, `${path}: trust control`).not.toContain('name="trust');
      // Requesting verification is allowed; organiser self-approval controls are not.
      expect(content, `${path}: approve button`).not.toMatch(/name=["']decision["']\s+value=["']approve["']/i);
      expect(content, `${path}: trust_state field`).not.toContain('name="trust_state"');
      expect(content, `${path}: direct mutation`).not.toMatch(/\.(insert|update|delete|upsert)\(/);
    }
    const actionsContent = readFileSync(join(here, "actions.ts"), "utf8");
    expect(actionsContent).toContain("requestOrganizerVerification");
    expect(actionsContent).not.toContain("decideOrganizerVerification");
  });

  it("does not fabricate tournament metrics on the overview", () => {
    const page = readFileSync(join(here, "page.tsx"), "utf8");
    expect(page).not.toMatch(/revenue|registration count|fake/i);
    expect(page).toContain("Manage tournaments");
  });
});
