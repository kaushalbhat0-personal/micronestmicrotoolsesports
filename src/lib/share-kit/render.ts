import {
  ensureShareFonts,
  resolveShareFontBody,
  resolveShareFontDisplay,
} from "./fonts";
import { defaultLoadShareImage } from "./portrait";
import { drawPlayerShareCard } from "./render-player";
import { drawToolShareCard } from "./render-tool";
import {
  SHARE_CARD_SIZE,
  ShareRenderError,
  type CreateShareCanvas,
  type LoadShareImage,
  type ShareCardSpec,
  type ShareCanvas,
} from "./types";

function defaultCreateCanvas(width: number, height: number): ShareCanvas {
  if (typeof document === "undefined") {
    throw new ShareRenderError("Canvas is only available in the browser.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasToBlob(canvas: ShareCanvas): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob === null || blob.size <= 0) {
            reject(new ShareRenderError("Could not encode the share image."));
            return;
          }
          resolve(blob);
        },
        "image/png",
      );
    } catch (error) {
      reject(
        error instanceof ShareRenderError
          ? error
          : new ShareRenderError("Could not encode the share image."),
      );
    }
  });
}

function isPlayerCardLayout(spec: ShareCardSpec): boolean {
  return spec.tone === "player" && spec.portraitFallback !== undefined;
}

/**
 * Render a branded 1080×1080 PNG blob from a declarative ShareCardSpec.
 * Pure presentation — callers supply only already-authorized public/local data.
 * Player tone → P18 C+ collectible layout; tool/team → legacy stacked layout.
 */
export async function renderShareCardBlob(
  spec: ShareCardSpec,
  createCanvas: CreateShareCanvas = defaultCreateCanvas,
  loadImage: LoadShareImage = defaultLoadShareImage,
): Promise<Blob> {
  await ensureShareFonts();
  const fontDisplay = resolveShareFontDisplay();
  const fontBody = resolveShareFontBody();

  const playerLayout = isPlayerCardLayout(spec);
  let portraitSource: CanvasImageSource | null = null;
  if (
    playerLayout &&
    typeof spec.portraitUrl === "string" &&
    spec.portraitUrl.trim() !== ""
  ) {
    try {
      portraitSource = await loadImage(spec.portraitUrl);
    } catch {
      portraitSource = null;
    }
  }

  const size = SHARE_CARD_SIZE;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new ShareRenderError("2D canvas context is unavailable.");
  }

  if (playerLayout) {
    drawPlayerShareCard(ctx, spec, fontDisplay, fontBody, portraitSource);
  } else {
    drawToolShareCard(ctx, spec, fontDisplay, fontBody);
  }

  return canvasToBlob(canvas);
}
