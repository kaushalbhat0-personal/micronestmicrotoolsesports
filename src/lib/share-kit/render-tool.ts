import { siteConfig } from "@/config/site";
import { SHARE_COLORS } from "./colors";
import { drawShareMark } from "./mark";
import { fitText, wrapText } from "./text";
import { SHARE_CARD_SIZE, type ShareCardSpec } from "./types";

/**
 * Legacy Share Kit layout for tool / team tones (unchanged geometry).
 * Player cards use `render-player.ts` (P18 C+).
 */
export function drawToolShareCard(
  ctx: CanvasRenderingContext2D,
  spec: ShareCardSpec,
  fontDisplay: string,
  fontBody: string,
): void {
  const size = SHARE_CARD_SIZE;

  ctx.fillStyle = SHARE_COLORS.arena950;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = SHARE_COLORS.accent600;
  ctx.fillRect(0, 0, size, 8);

  const margin = 64;
  const contentWidth = size - margin * 2;
  let y = margin;

  drawShareMark(ctx, margin, y, 56);
  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 28px ${fontDisplay}`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    fitText(ctx, siteConfig.name.toUpperCase(), contentWidth - 72),
    margin + 72,
    y + 20,
  );
  ctx.fillStyle = SHARE_COLORS.accent300;
  ctx.font = `600 18px ${fontBody}`;
  ctx.fillText(
    fitText(ctx, siteConfig.tagline.toUpperCase(), contentWidth - 72),
    margin + 72,
    y + 44,
  );
  y += 96;

  ctx.fillStyle = SHARE_COLORS.accent300;
  ctx.font = `600 22px ${fontDisplay}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(fitText(ctx, spec.eyebrow.toUpperCase(), contentWidth), margin, y);
  y += 58;

  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 56px ${fontDisplay}`;
  const titleLines = wrapText(ctx, spec.title, contentWidth, 2);
  for (const line of titleLines) {
    ctx.fillText(line, margin, y);
    y += 64;
  }

  if (spec.subtitle !== undefined && spec.subtitle.trim() !== "") {
    y += 8;
    ctx.fillStyle = SHARE_COLORS.inkMuted;
    ctx.font = `400 26px ${fontBody}`;
    const subLines = wrapText(ctx, spec.subtitle, contentWidth, 2);
    for (const line of subLines) {
      ctx.fillText(line, margin, y);
      y += 34;
    }
  }

  y += 28;
  ctx.strokeStyle = SHARE_COLORS.arenaLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(size - margin, y);
  ctx.stroke();
  y += 36;

  for (const row of spec.rows) {
    if (y > size - 220) {
      break;
    }
    ctx.fillStyle = SHARE_COLORS.slateLight;
    ctx.font = `500 20px ${fontBody}`;
    ctx.fillText(fitText(ctx, row.label.toUpperCase(), contentWidth), margin, y);
    y += 28;
    ctx.fillStyle = SHARE_COLORS.paper;
    ctx.font = `600 30px ${fontBody}`;
    ctx.fillText(fitText(ctx, row.value, contentWidth), margin, y);
    y += 44;
  }

  if (spec.blocks !== undefined && spec.blocks.length > 0) {
    y += 8;
    ctx.fillStyle = SHARE_COLORS.arena800;
    const blockTop = y - 16;
    const blockHeight = Math.min(size - y - 160, 28 + spec.blocks.length * 34);
    ctx.fillRect(margin - 8, blockTop, contentWidth + 16, blockHeight);
    ctx.fillStyle = SHARE_COLORS.inkMuted;
    ctx.font = `400 24px ${fontBody}`;
    let by = y + 8;
    for (const line of spec.blocks) {
      if (by > blockTop + blockHeight - 20) {
        break;
      }
      ctx.fillText(fitText(ctx, line, contentWidth - 16), margin, by);
      by += 34;
    }
    y = blockTop + blockHeight + 28;
  }

  const footerTop = size - 150;
  if (y < footerTop - 20) {
    y = Math.max(y, footerTop - 80);
  } else {
    y = footerTop - 80;
  }
  ctx.fillStyle = SHARE_COLORS.slateMid;
  ctx.font = `400 18px ${fontBody}`;
  const discLines = wrapText(ctx, spec.disclaimer, contentWidth, 3);
  for (const line of discLines) {
    ctx.fillText(line, margin, y);
    y += 24;
  }

  ctx.fillStyle = SHARE_COLORS.arena900;
  ctx.fillRect(0, size - 96, size, 96);
  ctx.fillStyle = SHARE_COLORS.accent600;
  ctx.fillRect(0, size - 96, 8, 96);
  drawShareMark(ctx, margin, size - 72, 40);
  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 22px ${fontDisplay}`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    fitText(ctx, `${siteConfig.name} · ${siteConfig.tagline}`, contentWidth - 56),
    margin + 56,
    size - 58,
  );
  ctx.fillStyle = SHARE_COLORS.accent300;
  ctx.font = `500 18px ${fontBody}`;
  ctx.fillText(
    fitText(ctx, spec.destinationLabel, contentWidth - 56),
    margin + 56,
    size - 30,
  );
}
