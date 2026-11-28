import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatSubmittedAt } from "../bgmi-ownership-verification-section";

describe("P17.2 hydration-safe ownership timestamps", () => {
  it("formats ISO timestamps with a fixed locale and UTC zone", () => {
    expect(formatSubmittedAt(null)).toBe("—");
    const formatted = formatSubmittedAt("2026-11-28T12:30:00.000Z");
    expect(formatted).toMatch(/28/);
    expect(formatted).toMatch(/2026/);
    // Same input always yields the same string (SSR/CSR parity).
    expect(formatSubmittedAt("2026-11-28T12:30:00.000Z")).toBe(formatted);
  });

  it("ownership section source never uses runtime locale for dates", () => {
    const source = readFileSync(
      join(
        process.cwd(),
        "src/app/settings/profile/_components/bgmi-ownership-verification-section.tsx",
      ),
      "utf8",
    );
    expect(source).not.toMatch(/DateTimeFormat\(\s*undefined/);
    expect(source).toMatch(/DateTimeFormat\(\s*"en-IN"/);
    expect(source).toMatch(/timeZone:\s*"UTC"/);
  });
});
