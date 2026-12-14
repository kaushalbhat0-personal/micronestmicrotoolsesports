import fs from "node:fs";

const p =
  "src/app/settings/profile/_components/bgmi-ownership-verification-section.tsx";
let s = fs.readFileSync(p, "utf8");

const pairs = [
  [
    `<Button type="submit" disabled={createPending}>`,
    `<button type="submit" disabled={createPending} className={studioPrimaryBtn}>`,
  ],
  [
    `<Button type="submit" disabled={uploadPending}>`,
    `<button type="submit" disabled={uploadPending} className={studioPrimaryBtn}>`,
  ],
  [
    `<Button type="submit" disabled={submitPending}>`,
    `<button type="submit" disabled={submitPending} className={studioPrimaryBtn}>`,
  ],
  [
    `<Button type="submit" variant="secondary" disabled={withdrawPending}>`,
    `<button type="submit" disabled={withdrawPending} className={studioSecondaryBtn}>`,
  ],
  [
    `<Button type="submit" variant="secondary" disabled={pending}>`,
    `<button type="submit" disabled={pending} className={studioSecondaryBtn}>`,
  ],
  [
    `<Button type="submit" disabled={pending}>`,
    `<button type="submit" disabled={pending} className={studioPrimaryBtn}>`,
  ],
  [`</Button>`, `</button>`],
  [`text-sm text-slate-700`, `text-sm text-steel-100`],
  [`text-sm text-slate-600`, `text-sm text-slate-light`],
  [`text-sm font-medium text-slate-900`, `text-sm font-medium text-paper`],
  [`text-sm font-medium text-emerald-900`, `text-sm font-medium text-success`],
  [`text-sm text-accent-600`, `text-sm text-danger`],
  [`text-xs text-slate-500`, `text-xs text-slate-light`],
  [`text-xs text-accent-600`, `text-xs text-danger`],
  [
    `text-xs font-medium text-slate-900 underline underline-offset-2`,
    `text-xs font-medium text-accent-300 underline underline-offset-2`,
  ],
  [
    `rounded-md border border-slate-200 bg-slate-50 p-4`,
    `rounded-[4px] border border-arena-line bg-arena-800 p-4`,
  ],
  [
    `rounded-md border border-slate-200 px-3 py-2 text-sm`,
    `rounded-[4px] border border-arena-line bg-arena-800 px-3 py-2 text-sm text-steel-100`,
  ],
  [
    `file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white`,
    `file:rounded-[4px] file:border-0 file:bg-accent-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-paper`,
  ],
  [`mt-1 block w-full text-sm text-slate-700`, `mt-1 block w-full text-sm text-steel-100`],
];

for (const [a, b] of pairs) {
  s = s.split(a).join(b);
}

s = s.replace(
  /<Button\r?\n\s*type="button"\r?\n\s*variant="secondary"\r?\n\s*disabled=\{pending\}\r?\n\s*onClick=\{/,
  `<button\n        type="button"\n        disabled={pending}\n        className={studioSecondaryBtn}\n        onClick={`,
);

fs.writeFileSync(p, s);
console.log("Button left:", (s.match(/<Button/g) || []).length);
