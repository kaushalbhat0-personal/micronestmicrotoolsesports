import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const path = join(
  ROOT,
  "docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv",
);
const content = readFileSync(path, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

function splitLine(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const lines = content.split("\n").filter((l) => l.trim());
const hdr = splitLine(lines[0]);
const rows = lines.slice(1).map((l) => {
  const c = splitLine(l);
  const o = {};
  hdr.forEach((h, i) => {
    o[h] = (c[i] || "").trim();
  });
  return o;
});

const norm = (s) => s.trim().replace(/\s+/g, " ").toLowerCase() || null;
const map = new Map();
for (const r of rows) {
  const n = norm(r.ign);
  if (!map.has(n)) map.set(n, []);
  map.get(n).push(r);
}
const collisions = [...map.entries()].filter(([, v]) => v.length > 1);
console.log(
  JSON.stringify(
    {
      rows: rows.length,
      collidingNormalizedIgns: collisions.map(([n, v]) => ({
        normalized: n,
        players: v.map((p) => ({ id: p.player_id, ign: p.ign })),
      })),
      fixtureVsMortal: {
        fixture: norm("MortaL Local"),
        csvMortal: norm("MortaL"),
        exactMatch: norm("MortaL Local") === norm("MortaL"),
      },
      // Check if SQL ILIKE-style containment would false-positive (it shouldn't — we use =)
      containsMortal: rows
        .filter((r) => norm(r.ign)?.includes("mortal"))
        .map((r) => ({ id: r.player_id, ign: r.ign, n: norm(r.ign) })),
    },
    null,
    2,
  ),
);
