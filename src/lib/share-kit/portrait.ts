// Portrait helpers for Share Kit player cards.
// CORS-safe load + cover crop. Failures return null so export still succeeds.

import { SHARE_COLORS } from "./colors";

/** Legacy tool-adjacent portrait stamp (pre-P18). */
const PORTRAIT_SIZE = 240 as const;
/** P18 C+ player hero portrait (left column). */
const PLAYER_PORTRAIT_SIZE = 320 as const;

export function sharePortraitSize(): number {
  return PORTRAIT_SIZE;
}

export function sharePlayerPortraitSize(): number {
  return PLAYER_PORTRAIT_SIZE;
}

/** True for plain http(s) URLs that are safe to draw onto canvas with CORS. */
export function isShareablePortraitUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    if (parsed.searchParams.has("token") || parsed.searchParams.has("t")) {
      return false;
    }
    return !url.includes("token=") && !url.includes("?t=");
  } catch {
    return false;
  }
}

export async function defaultLoadShareImage(
  url: string,
): Promise<CanvasImageSource | null> {
  if (!isShareablePortraitUrl(url)) {
    return null;
  }
  if (typeof Image === "undefined") {
    return null;
  }
  return await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    try {
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function sourceSize(source: CanvasImageSource): { width: number; height: number } {
  const maybe = source as {
    naturalWidth?: number;
    naturalHeight?: number;
    width?: number;
    height?: number;
  };
  const width =
    typeof maybe.naturalWidth === "number" && maybe.naturalWidth > 0
      ? maybe.naturalWidth
      : typeof maybe.width === "number"
        ? maybe.width
        : PORTRAIT_SIZE;
  const height =
    typeof maybe.naturalHeight === "number" && maybe.naturalHeight > 0
      ? maybe.naturalHeight
      : typeof maybe.height === "number"
        ? maybe.height
        : PORTRAIT_SIZE;
  return { width, height };
}

/** object-fit: cover into a rounded square (matches public PlayerAvatar). */
export function drawCoverPortrait(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  x: number,
  y: number,
  size: number,
): void {
  const { width: sw, height: sh } = sourceSize(source);
  if (sw <= 0 || sh <= 0) {
    return;
  }
  const scale = Math.max(size / sw, size / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = x + (size - dw) / 2;
  const dy = y + (size - dh) / 2;
  const radius = Math.max(4, size * 0.06);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + size - radius, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + radius);
  ctx.lineTo(x + size, y + size - radius);
  ctx.quadraticCurveTo(x + size, y + size, x + size - radius, y + size);
  ctx.lineTo(x + radius, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(source, dx, dy, dw, dh);
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + size - radius, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + radius);
  ctx.lineTo(x + size, y + size - radius);
  ctx.quadraticCurveTo(x + size, y + size, x + size - radius, y + size);
  ctx.lineTo(x + radius, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.stroke();
}

export function drawPortraitFallback(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  size: number,
  fontFamily: string,
): void {
  const radius = Math.max(4, size * 0.06);
  ctx.fillStyle = SHARE_COLORS.arena800;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + size - radius, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + radius);
  ctx.lineTo(x + size, y + size - radius);
  ctx.quadraticCurveTo(x + size, y + size, x + size - radius, y + size);
  ctx.lineTo(x + radius, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 ${Math.floor(size * 0.34)}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label.slice(0, 2).toUpperCase(), x + size / 2, y + size / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
