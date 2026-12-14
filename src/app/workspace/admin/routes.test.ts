import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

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

const sources = walk(here);

describe("P24 Control Center route audit", () => {
  it("covers overview, growth, activity, players, collectibles, teams, organisers, tournaments, settings", () => {
    const paths = sources.map((s) => s.path);
    expect(paths.some((p) => p.endsWith(join("admin", "page.tsx")))).toBe(true);
    expect(paths.some((p) => p.includes(`${join("admin", "growth")}`) && p.endsWith("page.tsx"))).toBe(
      true,
    );
    expect(paths.some((p) => p.includes(`${join("admin", "activity")}`) && p.endsWith("page.tsx"))).toBe(
      true,
    );
    expect(paths.some((p) => p.includes(`${join("admin", "players")}`) && p.endsWith("page.tsx"))).toBe(
      true,
    );
    expect(
      paths.some((p) => p.includes(`${join("admin", "collectibles")}`) && p.endsWith("page.tsx")),
    ).toBe(true);
    expect(paths.some((p) => p.includes(`${join("admin", "teams")}`) && p.endsWith("page.tsx"))).toBe(
      true,
    );
    expect(
      paths.some((p) => p.includes(`${join("admin", "organisers")}`) && p.endsWith("page.tsx")),
    ).toBe(true);
    expect(
      paths.some((p) => p.includes(`${join("admin", "tournaments")}`) && p.endsWith("page.tsx")),
    ).toBe(true);
    expect(
      paths.some((p) => p.includes(`${join("admin", "settings")}`) && p.endsWith("page.tsx")),
    ).toBe(true);
  });

  it("gates every page through requireSuperAdmin / gateAdminPage", () => {
    for (const { path, content } of sources.filter((s) => s.path.endsWith("page.tsx"))) {
      expect(
        content.includes("gateAdminPage") || content.includes("requireSuperAdmin"),
        path,
      ).toBe(true);
    }
  });

  it("does not expose service-role keys or client-controlled admin flags in routes", () => {
    for (const { path, content } of sources) {
      expect(content, path).not.toContain("SERVICE_ROLE");
      expect(content, path).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(content, path).not.toContain('role === "super_admin"');
      expect(content, path).not.toContain("isAdmin=");
    }
  });

  it("keeps robots noindex on the control center layout", () => {
    const layout = sources.find((s) => s.path.endsWith(join("admin", "layout.tsx")));
    expect(layout?.content).toContain("index: false");
  });

  it("does not create admin grant or impersonation controls", () => {
    for (const { path, content } of sources) {
      expect(content, path).not.toMatch(/grantSuperAdmin|revokeSuperAdmin|startImpersonation/i);
      expect(content, path).not.toMatch(/from\(["']platform_admins["']\)/);
      expect(content, path).not.toMatch(/\.insert\(\s*\{\s*user_id/);
    }
  });
});
