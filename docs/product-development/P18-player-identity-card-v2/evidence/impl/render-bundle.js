"use strict";
var P18Share = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // docs/product-development/P18-player-identity-card-v2/evidence/impl/render-entry.ts
  var render_entry_exports = {};
  __export(render_entry_exports, {
    renderPlayerPng: () => renderPlayerPng,
    renderToolPng: () => renderToolPng
  });

  // src/features/player-profile/share/player-card-model.ts
  function playerPortraitFallback(displayName) {
    const initials = displayName.trim().slice(0, 2).toUpperCase();
    return initials === "" ? "?" : initials;
  }
  function sanitizePublicPortraitUrl(url) {
    if (url === null || url.trim() === "") {
      return null;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return null;
      }
      if (parsed.searchParams.has("token") || parsed.searchParams.has("t")) {
        return null;
      }
      if (url.includes("token=") || url.includes("?t=")) {
        return null;
      }
      return url;
    } catch {
      return null;
    }
  }
  function buildPlayerShareSpec(input, options) {
    const ownershipReviewed = options?.ownershipReviewed === true;
    const location = [input.region_code, input.country_code].filter(
      (part) => part !== null && part.trim() !== ""
    );
    const rows = [
      { label: "IGN", value: input.ign }
    ];
    if (input.primary_role !== null && input.primary_role.trim() !== "") {
      rows.push({ label: "Primary role", value: input.primary_role });
    }
    if (location.length > 0) {
      rows.push({ label: "Region", value: location.join(" \xB7 ") });
    }
    if (input.play_modes.length > 0) {
      rows.push({ label: "Play modes", value: input.play_modes.join(" \xB7 ") });
    }
    if (input.availability.length > 0) {
      rows.push({ label: "Availability", value: input.availability.join(" \xB7 ") });
    }
    return {
      tone: "player",
      eyebrow: ownershipReviewed ? "BGMI ownership evidence reviewed" : "FRAGIX player identity",
      title: input.display_name,
      subtitle: `${input.game_name} \xB7 @${input.handle}`,
      rows,
      disclaimer: ownershipReviewed ? "BGMI ownership evidence reviewed by FRAGIX. Not official BGMI or tournament endorsement. Self-reported profile fields." : "FRAGIX player identity card. Sharing does not require ownership review. Not official BGMI endorsement.",
      destinationLabel: input.profileUrl.replace(/^https?:\/\//, ""),
      filenameBase: `player-${input.handle}`,
      portraitUrl: sanitizePublicPortraitUrl(input.avatar_url),
      portraitFallback: playerPortraitFallback(input.display_name)
    };
  }

  // src/lib/share-kit/fonts.ts
  var FALLBACK_DISPLAY = 'Oswald, "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  var FALLBACK_BODY = 'Geist, system-ui, -apple-system, "Segoe UI", sans-serif';
  function readCssFontVar(varName, fallback) {
    if (typeof document === "undefined") {
      return fallback;
    }
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    return value.length > 0 ? value : fallback;
  }
  function resolveShareFontDisplay() {
    return readCssFontVar("--font-display", FALLBACK_DISPLAY);
  }
  function resolveShareFontBody() {
    return readCssFontVar("--font-sans", FALLBACK_BODY);
  }
  async function ensureShareFonts(timeoutMs = 2e3) {
    if (typeof document === "undefined" || !document.fonts) {
      return;
    }
    const display = resolveShareFontDisplay();
    const body = resolveShareFontBody();
    const primaryDisplay = display.split(",")[0]?.trim() || "Oswald";
    const primaryBody = body.split(",")[0]?.trim() || "Geist";
    const specs = [
      `700 96px ${primaryDisplay}`,
      `700 72px ${primaryDisplay}`,
      `700 64px ${primaryDisplay}`,
      `600 36px ${primaryDisplay}`,
      `600 24px ${primaryDisplay}`,
      `500 28px ${primaryDisplay}`,
      `700 28px Oswald`,
      `400 28px ${primaryBody}`,
      `500 24px ${primaryBody}`,
      `500 14px ${primaryBody}`,
      `400 22px Geist`,
      `400 15px Geist`
    ];
    const loads = specs.map((spec) => document.fonts.load(spec).catch(() => void 0));
    await Promise.race([
      Promise.all(loads).then(() => void 0),
      new Promise((resolve) => {
        setTimeout(resolve, timeoutMs);
      })
    ]);
  }

  // src/lib/share-kit/colors.ts
  var SHARE_COLORS = {
    arena950: "#0A0E14",
    arena900: "#11161F",
    arena800: "#1C2534",
    arenaLine: "rgba(255,255,255,0.14)",
    paper: "#FFFFFF",
    accent600: "#C8102E",
    accent300: "#FF8A96",
    slateLight: "#94A3B8",
    slateMid: "#64748B",
    inkMuted: "#CBD5E1"
  };

  // src/lib/share-kit/portrait.ts
  var PORTRAIT_SIZE = 240;
  var PLAYER_PORTRAIT_SIZE = 320;
  function sharePlayerPortraitSize() {
    return PLAYER_PORTRAIT_SIZE;
  }
  function isShareablePortraitUrl(url) {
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
  async function defaultLoadShareImage(url) {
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
  function sourceSize(source) {
    const maybe = source;
    const width = typeof maybe.naturalWidth === "number" && maybe.naturalWidth > 0 ? maybe.naturalWidth : typeof maybe.width === "number" ? maybe.width : PORTRAIT_SIZE;
    const height = typeof maybe.naturalHeight === "number" && maybe.naturalHeight > 0 ? maybe.naturalHeight : typeof maybe.height === "number" ? maybe.height : PORTRAIT_SIZE;
    return { width, height };
  }
  function drawCoverPortrait(ctx, source, x, y, size) {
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
  function drawPortraitFallback(ctx, label, x, y, size, fontFamily) {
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

  // src/config/site.ts
  var siteConfig = {
    name: "FRAGIX",
    tagline: "Where Competition Connects",
    category: "Global Esports Network",
    description: "FRAGIX is a global esports network for competitive players \u2014 create your identity, share your card, and get BGMI ownership reviewed to appear in the public player registry. Starting with BGMI; multi-game ahead.",
    /**
     * Stable copyright year for SSR/CSR markup parity.
     * Do not derive from `new Date()` during render — that hydrates differently
     * across server/client clocks and time zones near year boundaries.
     */
    copyrightYear: 2026,
    /** Interim geometric mark only — final approved logo asset still required. */
    markStatus: "interim-geometric"
  };

  // src/lib/share-kit/mark.ts
  function drawShareMark(ctx, x, y, size) {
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
  function strokeRoundedRect(ctx, x, y, w, h, radius) {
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
  function drawCornerBrackets(ctx, x, y, size, arm = 22, inset = 8) {
    ctx.strokeStyle = SHARE_COLORS.accent600;
    ctx.lineWidth = 2;
    ctx.lineCap = "square";
    ctx.beginPath();
    ctx.moveTo(x + inset, y + inset + arm);
    ctx.lineTo(x + inset, y + inset);
    ctx.lineTo(x + inset + arm, y + inset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + size - inset, y + size - inset - arm);
    ctx.lineTo(x + size - inset, y + size - inset);
    ctx.lineTo(x + size - inset - arm, y + size - inset);
    ctx.stroke();
  }
  function drawOuterFrame(ctx, size, inset = 28) {
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    const arm = 24;
    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(inset, inset + arm);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset + arm, inset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size - inset, size - inset - arm);
    ctx.lineTo(size - inset, size - inset);
    ctx.lineTo(size - inset - arm, size - inset);
    ctx.stroke();
  }

  // src/lib/share-kit/text.ts
  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) {
      return text;
    }
    const ellipsis = "\u2026";
    let low = 0;
    let high = text.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      const candidate = `${text.slice(0, mid)}${ellipsis}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    return low <= 0 ? ellipsis : `${text.slice(0, low)}${ellipsis}`;
  }
  function wrapText(ctx, text, maxWidth, maxLines) {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return [];
    }
    const lines = [];
    let current = words[0] ?? "";
    for (let i = 1; i < words.length; i += 1) {
      const word = words[i] ?? "";
      const trial = `${current} ${word}`;
      if (ctx.measureText(trial).width <= maxWidth) {
        current = trial;
      } else {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) {
          break;
        }
      }
    }
    if (lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length === maxLines) {
      const last = lines[maxLines - 1] ?? "";
      const remaining = words.slice(lines.join(" ").split(/\s+/).filter(Boolean).length).length > 0;
      if (remaining || words.join(" ") !== lines.join(" ")) {
        lines[maxLines - 1] = fitText(ctx, last, maxWidth);
      }
    }
    return lines;
  }

  // src/lib/share-kit/types.ts
  var SHARE_CARD_SIZE = 1080;
  var ShareRenderError = class extends Error {
    constructor(message) {
      super(message);
      this.name = "ShareRenderError";
    }
  };

  // src/lib/share-kit/render-player.ts
  function drawPlayerShareCard(ctx, spec, fontDisplay, fontBody, portraitSource) {
    const size = SHARE_CARD_SIZE;
    const margin = 56;
    const contentWidth = size - margin * 2;
    const portraitSize = sharePlayerPortraitSize();
    ctx.fillStyle = SHARE_COLORS.arena950;
    ctx.fillRect(0, 0, size, size);
    if (typeof ctx.createRadialGradient === "function") {
      const wash = ctx.createRadialGradient(
        size * 0.82,
        size * 0.18,
        20,
        size * 0.82,
        size * 0.18,
        420
      );
      wash.addColorStop(0, "rgba(200,16,46,0.07)");
      wash.addColorStop(1, "rgba(200,16,46,0)");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, size, size);
    }
    drawOuterFrame(ctx, size, 28);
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
        fontDisplay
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
    ctx.fillStyle = SHARE_COLORS.accent600;
    ctx.fillRect(textX, textY + 6, 120, 2);
    textY += 28;
    if (spec.subtitle !== void 0 && spec.subtitle.trim() !== "") {
      const parts = spec.subtitle.split("\xB7").map((p) => p.trim());
      const game = parts[0] ?? "";
      const handle = parts.length > 1 ? parts.slice(1).join(" \xB7 ") : "";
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
          attrY + 36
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

  // src/lib/share-kit/render-tool.ts
  function drawToolShareCard(ctx, spec, fontDisplay, fontBody) {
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
      y + 20
    );
    ctx.fillStyle = SHARE_COLORS.accent300;
    ctx.font = `600 18px ${fontBody}`;
    ctx.fillText(
      fitText(ctx, siteConfig.tagline.toUpperCase(), contentWidth - 72),
      margin + 72,
      y + 44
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
    if (spec.subtitle !== void 0 && spec.subtitle.trim() !== "") {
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
    if (spec.blocks !== void 0 && spec.blocks.length > 0) {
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
      fitText(ctx, `${siteConfig.name} \xB7 ${siteConfig.tagline}`, contentWidth - 56),
      margin + 56,
      size - 58
    );
    ctx.fillStyle = SHARE_COLORS.accent300;
    ctx.font = `500 18px ${fontBody}`;
    ctx.fillText(
      fitText(ctx, spec.destinationLabel, contentWidth - 56),
      margin + 56,
      size - 30
    );
  }

  // src/lib/share-kit/render.ts
  function defaultCreateCanvas(width, height) {
    if (typeof document === "undefined") {
      throw new ShareRenderError("Canvas is only available in the browser.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  function canvasToBlob(canvas) {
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
          "image/png"
        );
      } catch (error) {
        reject(
          error instanceof ShareRenderError ? error : new ShareRenderError("Could not encode the share image.")
        );
      }
    });
  }
  function isPlayerCardLayout(spec) {
    return spec.tone === "player" && spec.portraitFallback !== void 0;
  }
  async function renderShareCardBlob(spec, createCanvas = defaultCreateCanvas, loadImage = defaultLoadShareImage) {
    await ensureShareFonts();
    const fontDisplay = resolveShareFontDisplay();
    const fontBody = resolveShareFontBody();
    const playerLayout = isPlayerCardLayout(spec);
    let portraitSource = null;
    if (playerLayout && typeof spec.portraitUrl === "string" && spec.portraitUrl.trim() !== "") {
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

  // docs/product-development/P18-player-identity-card-v2/evidence/impl/render-entry.ts
  async function renderPlayerPng(input, options) {
    const spec = buildPlayerShareSpec(input, options);
    const blob = await renderShareCardBlob(spec);
    const buf = await blob.arrayBuffer();
    return Array.from(new Uint8Array(buf));
  }
  async function renderToolPng(spec) {
    const blob = await renderShareCardBlob(spec);
    const buf = await blob.arrayBuffer();
    return Array.from(new Uint8Array(buf));
  }
  return __toCommonJS(render_entry_exports);
})();
