import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COLLECTIBLES_PRIVATE_FIELD_DENYLIST } from "../domain/types";

const here = dirname(fileURLToPath(import.meta.url));
const featureRoot = join(here, "..");
const adminRoot = join(
  process.cwd(),
  "src/app/workspace/admin/collectibles",
);

function walk(dir: string): { path: string; content: string }[] {
  const entries: { path: string; content: string }[] = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, name.name);
    if (name.isDirectory()) {
      entries.push(...walk(full));
    } else if (/\.(tsx?)$/.test(name.name) && !/\.test\.[jt]sx?$/.test(name.name)) {
      entries.push({ path: full, content: readFileSync(full, "utf8") });
    }
  }
  return entries;
}

describe("P30.2-B admin surface privacy", () => {
  it("gates collectibles page through gateAdminPage", () => {
    const page = readFileSync(join(adminRoot, "page.tsx"), "utf8");
    expect(page).toContain("gateAdminPage");
    expect(page).not.toContain("SERVICE_ROLE");
    expect(page).not.toContain("createAdminClient");
  });

  it("server actions require Super Admin and never embed service-role keys", () => {
    const actions = readFileSync(join(adminRoot, "actions.ts"), "utf8");
    expect(actions).toContain("requireSuperAdmin");
    expect(actions).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(actions).not.toContain("createAdminClient");
  });

  it("does not expose private denylist fields on public player surfaces via feature barrel", () => {
    const index = readFileSync(join(featureRoot, "index.ts"), "utf8");
    expect(index).toContain("COLLECTIBLES_PRIVATE_FIELD_DENYLIST");
    for (const field of [
      "storage_path",
      "curator_notes",
      "decision_notes",
    ] as const) {
      expect(COLLECTIBLES_PRIVATE_FIELD_DENYLIST).toContain(field);
    }
  });

  it("admin collectibles sources avoid impersonation / public submission wording", () => {
    for (const { path, content } of walk(adminRoot)) {
      expect(content, path).not.toMatch(/public submission|impersonat/i);
      expect(content, path).not.toMatch(/grantSuperAdmin|startImpersonation/i);
    }
  });
});
