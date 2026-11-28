/**
 * Bundle Share Kit player renderer for headless Chromium PNG evidence.
 * Usage: node docs/.../evidence/impl/bundle-renderer.mjs
 */
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../../../../../");
const entry = path.join(__dirname, "render-entry.ts");
const outfile = path.join(__dirname, "render-bundle.js");

const source = `
import { buildPlayerShareSpec } from "@/features/player-profile/share/player-card-model";
import { renderShareCardBlob } from "@/lib/share-kit/render";

export async function renderPlayerPng(input, options) {
  const spec = buildPlayerShareSpec(input, options);
  const blob = await renderShareCardBlob(spec);
  const buf = await blob.arrayBuffer();
  return Array.from(new Uint8Array(buf));
}

export async function renderToolPng(spec) {
  const blob = await renderShareCardBlob(spec);
  const buf = await blob.arrayBuffer();
  return Array.from(new Uint8Array(buf));
}
`;

fs.writeFileSync(entry, source);

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: "iife",
  globalName: "P18Share",
  outfile,
  platform: "browser",
  target: ["chrome120"],
  alias: {
    "@": path.join(root, "src"),
  },
  logLevel: "info",
});

fs.unlinkSync(entry);
console.log("WROTE", outfile);
