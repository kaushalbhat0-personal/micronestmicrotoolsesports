import { SHARE_COLORS } from "./colors";

/** Interim geometric F mark for canvas share cards — matches `src/app/icon.svg`. */
export function drawShareMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  const r = Math.max(2, size * 0.08);
  ctx.fillStyle = SHARE_COLORS.arena950;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + size - r, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + r);
  ctx.lineTo(x + size, y + size - r);
  ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
  ctx.lineTo(x + r, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();

  const padX = size * 0.28;
  const padY = size * 0.25;
  const bar = Math.max(2, size * 0.11);
  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.fillRect(x + padX, y + padY, bar, size - padY * 2 - size * 0.12);
  ctx.fillRect(x + padX, y + padY, size - padX * 2, bar);
  ctx.fillRect(x + padX, y + size * 0.48, size * 0.42, bar);

  ctx.fillStyle = SHARE_COLORS.accent600;
  ctx.fillRect(x + padX, y + size - padY * 0.85, size - padX * 2, size * 0.09);
}

export function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.stroke();
}

/** Brand-accent L-brackets at opposing corners of a square frame. */
export function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  arm = 22,
  inset = 8,
): void {
  ctx.strokeStyle = SHARE_COLORS.accent600;
  ctx.lineWidth = 2;
  ctx.lineCap = "square";
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x + inset, y + inset + arm);
  ctx.lineTo(x + inset, y + inset);
  ctx.lineTo(x + inset + arm, y + inset);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + size - inset, y + size - inset - arm);
  ctx.lineTo(x + size - inset, y + size - inset);
  ctx.lineTo(x + size - inset - arm, y + size - inset);
  ctx.stroke();
}

export function drawOuterFrame(ctx: CanvasRenderingContext2D, size: number, inset = 28): void {
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  const arm = 24;
  ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.lineWidth = 1.5;
  // TL
  ctx.beginPath();
  ctx.moveTo(inset, inset + arm);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + arm, inset);
  ctx.stroke();
  // BR
  ctx.beginPath();
  ctx.moveTo(size - inset, size - inset - arm);
  ctx.lineTo(size - inset, size - inset);
  ctx.lineTo(size - inset - arm, size - inset);
  ctx.stroke();
}
