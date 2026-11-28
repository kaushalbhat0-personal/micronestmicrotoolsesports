import { siteConfig } from "@/config/site";
import { SHARE_COLORS } from "./colors";
import {
  drawCornerBrackets,
  drawOuterFrame,
  drawShareMark,
  strokeRoundedRect,
} from "./mark";
import {
  drawCoverPortrait,
  drawPortraitFallback,
  sharePlayerPortraitSize,
} from "./portrait";
import { fitText, wrapText } from "./text";
import { SHARE_CARD_SIZE, type ShareCardSpec } from "./types";

/** P18 C+ — portrait-left collectible player identity card. */
export function drawPlayerShareCard(
  ctx: CanvasRenderingContext2D,
  spec: ShareCardSpec,
  fontDisplay: string,
  fontBody: string,
  portraitSource: CanvasImageSource | null,
): void {
  const size = SHARE_CARD_SIZE;
  const margin = 56;
  const contentWidth = size - margin * 2;
  const portraitSize = sharePlayerPortraitSize();

  // Background + restrained atmosphere (no neon glow).
  ctx.fillStyle = SHARE_COLORS.arena950;
  ctx.fillRect(0, 0, size, size);
  if (typeof ctx.createRadialGradient === "function") {
    const wash = ctx.createRadialGradient(
      size * 0.82,
      size * 0.18,
      20,
      size * 0.82,
      size * 0.18,
      420,
    );
    wash.addColorStop(0, "rgba(200,16,46,0.07)");
    wash.addColorStop(1, "rgba(200,16,46,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, size, size);
  }

  drawOuterFrame(ctx, size, 28);

  // —— Header ——
  let y = margin;
  const markSize = 36;
  drawShareMark(ctx, margin, y, markSize);
  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 22px ${fontDisplay}`;
  ctx.textBaseline = "middle";
  ctx.fillText("FRAGIX", margin + markSize + 14, y + 12);
  ctx.fillStyle = SHARE_COLORS.slateLight;
  ctx.font = `500 12px ${fontBody}`;
  ctx.fillText("PLAYER IDENTITY", margin + markSize + 14 + 92, y + 12);

  ctx.fillStyle = SHARE_COLORS.slateLight;
  ctx.font = `500 12px ${fontBody}`;
  ctx.textAlign = "right";
  const networkLabel = "GLOBAL ESPORTS NETWORK";
  ctx.fillText(networkLabel, size - margin - 8, y + 12);
  ctx.textAlign = "left";

  y += 52;
  ctx.strokeStyle = SHARE_COLORS.arenaLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(size - margin, y);
  ctx.stroke();
  y += 36;

  // —— Hero: portrait left + name right ——
  const portraitX = margin;
  const portraitY = y;
  if (portraitSource !== null) {
    drawCoverPortrait(ctx, portraitSource, portraitX, portraitY, portraitSize);
  } else {
    drawPortraitFallback(
      ctx,
      spec.portraitFallback ?? "?",
      portraitX,
      portraitY,
      portraitSize,
      fontDisplay,
    );
  }
  drawCornerBrackets(ctx, portraitX, portraitY, portraitSize);

  const textX = portraitX + portraitSize + 36;
  const textWidth = size - margin - textX;
  let textY = portraitY + 4;

  ctx.fillStyle = SHARE_COLORS.accent300;
  ctx.font = `600 13px ${fontBody}`;
  ctx.textBaseline = "top";
  const eyebrow = fitText(ctx, spec.eyebrow.toUpperCase(), textWidth - 28);
  ctx.fillRect(textX, textY + 6, 18, 2);
  ctx.fillText(eyebrow, textX + 28, textY);
  textY += 28;

  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 64px ${fontDisplay}`;
  const titleLines = wrapText(ctx, spec.title.toUpperCase(), textWidth, 3);
  for (const line of titleLines) {
    ctx.fillText(line, textX, textY);
    textY += 68;
  }

  // Crimson rule under name
  ctx.fillStyle = SHARE_COLORS.accent600;
  ctx.fillRect(textX, textY + 6, 120, 2);
  textY += 28;

  if (spec.subtitle !== undefined && spec.subtitle.trim() !== "") {
    // Convention from buildPlayerShareSpec: `${game} · @${handle}`
    const parts = spec.subtitle.split("·").map((p) => p.trim());
    const game = parts[0] ?? "";
    const handle = parts.length > 1 ? parts.slice(1).join(" · ") : "";

    ctx.textBaseline = "top";
    let cursorX = textX;
    if (handle !== "") {
      ctx.fillStyle = SHARE_COLORS.paper;
      ctx.font = `500 20px ${fontBody}`;
      const handleText = fitText(ctx, handle, textWidth * 0.55);
      ctx.fillText(handleText, cursorX, textY + 4);
      cursorX += ctx.measureText(handleText).width + 14;
    }

    if (game !== "") {
      const chipLabel = fitText(ctx, game.toUpperCase(), 200);
      ctx.font = `600 13px ${fontBody}`;
      const chipW = Math.min(220, ctx.measureText(chipLabel).width + 28);
      const chipX = Math.min(cursorX, size - margin - chipW);
      const chipY = textY;
      ctx.strokeStyle = SHARE_COLORS.arenaLine;
      ctx.lineWidth = 1;
      strokeRoundedRect(ctx, chipX, chipY, chipW, 28, 4);
      ctx.fillStyle = SHARE_COLORS.slateLight;
      ctx.textBaseline = "middle";
      ctx.fillText(chipLabel, chipX + 14, chipY + 14);
      ctx.textBaseline = "top";
    }
    textY += 40;
  }

  // —— Attributes: compact modules close under hero ——
  const attrsTop = Math.max(portraitY + portraitSize + 28, textY + 20);
  let attrY = attrsTop;

  ctx.strokeStyle = SHARE_COLORS.arenaLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin, attrY);
  ctx.lineTo(size - margin, attrY);
  ctx.stroke();
  attrY += 28;

  const modules = spec.rows.filter((row) => row.value.trim() !== "");
  if (modules.length > 0) {
    const colW = contentWidth / modules.length;
    modules.forEach((row, index) => {
      const cx = margin + colW * index;
      if (index > 0) {
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, attrY - 4);
        ctx.lineTo(cx, attrY + 70);
        ctx.stroke();
      }
      const pad = index === 0 ? 0 : 18;
      ctx.textBaseline = "top";
      ctx.fillStyle = SHARE_COLORS.slateLight;
      ctx.font = `500 12px ${fontBody}`;
      ctx.fillText(fitText(ctx, row.label.toUpperCase(), colW - pad - 8), cx + pad, attrY);

      const isRole = row.label.toLowerCase().includes("role");
      if (isRole) {
        ctx.fillStyle = SHARE_COLORS.accent600;
        ctx.fillRect(cx + pad, attrY + 22, 8, 8);
      }
      ctx.fillStyle = isRole ? SHARE_COLORS.accent300 : SHARE_COLORS.paper;
      ctx.font = `600 22px ${fontDisplay}`;
      const valueX = cx + pad + (isRole ? 16 : 0);
      ctx.fillText(
        fitText(ctx, row.value.toUpperCase(), colW - pad - (isRole ? 24 : 8)),
        valueX,
        attrY + 36,
      );
    });
    attrY += 78;
  }

  ctx.strokeStyle = SHARE_COLORS.arenaLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin, attrY);
  ctx.lineTo(size - margin, attrY);
  ctx.stroke();

  // —— Footer (docked under attributes; avoid large empty mid-card void) ——
  const footerBlockH = 120;
  const footerY = Math.min(size - margin - footerBlockH, attrY + 36);
  drawShareMark(ctx, margin, footerY, 28);
  ctx.fillStyle = SHARE_COLORS.paper;
  ctx.font = `700 18px ${fontDisplay}`;
  ctx.textBaseline = "top";
  ctx.fillText(siteConfig.name.toUpperCase(), margin + 40, footerY);
  ctx.fillStyle = SHARE_COLORS.slateLight;
  ctx.font = `500 12px ${fontBody}`;
  ctx.fillText(siteConfig.tagline.toUpperCase(), margin + 40, footerY + 24);

  const urlLabel = fitText(ctx, spec.destinationLabel, 420);
  ctx.font = `500 15px ${fontBody}`;
  const urlW = Math.min(440, ctx.measureText(urlLabel).width + 28);
  const urlX = size - margin - urlW;
  const urlY = footerY;
  ctx.strokeStyle = "rgba(200,16,46,0.4)";
  ctx.lineWidth = 1;
  strokeRoundedRect(ctx, urlX, urlY, urlW, 34, 4);
  ctx.fillStyle = SHARE_COLORS.accent300;
  ctx.textBaseline = "middle";
  ctx.fillText(urlLabel, urlX + 14, urlY + 17);

  ctx.fillStyle = SHARE_COLORS.slateMid;
  ctx.font = `400 15px ${fontBody}`;
  ctx.textBaseline = "top";
  const discLines = wrapText(ctx, spec.disclaimer, contentWidth, 3);
  let dy = footerY + 52;
  for (const line of discLines) {
    ctx.fillText(line, margin, dy);
    dy += 20;
  }
}
