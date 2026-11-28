import { describe, expect, it, vi } from "vitest";
import { buildPlayerShareSpec, toPlayerShareInput } from "@/features/player-profile/share/player-card-model";
import type { PublicPlayerCard } from "@/features/player-profile/domain/directory";
import { downloadBlob, downloadTextFile } from "./download";
import { resolveShareFontBody, resolveShareFontDisplay } from "./fonts";
import { isShareablePortraitUrl } from "./portrait";
import { pngFilename, sanitizeFilename } from "./sanitize-filename";
import { renderShareCardBlob } from "./render";
import { ShareRenderError, type ShareCanvas, type ShareCardSpec } from "./types";

const sampleSpec: ShareCardSpec = {
  tone: "tool",
  eyebrow: "Prize Pool",
  title: "Tournament Split",
  subtitle: "INR planning breakdown",
  rows: [
    { label: "Total", value: "₹1,00,000" },
    { label: "1st", value: "₹50,000" },
  ],
  blocks: ["1st — ₹50,000", "2nd — ₹30,000"],
  disclaimer: "Planning aid only — not a payment.",
  destinationLabel: "micronestmicrotoolsesports.vercel.app/tools",
  filenameBase: "prize-pool-demo",
};

function mockCanvas(options?: {
  failContext?: boolean;
  emptyBlob?: boolean;
  track?: { drawImage: number; fillText: string[] };
}): ShareCanvas {
  const track = options?.track;
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineJoin: "miter",
    lineCap: "square",
    font: "",
    textBaseline: "alphabetic",
    textAlign: "left",
    fillRect: () => undefined,
    strokeRect: () => undefined,
    stroke: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    quadraticCurveTo: () => undefined,
    closePath: () => undefined,
    fill: () => undefined,
    clip: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    createRadialGradient: () => ({
      addColorStop: () => undefined,
    }),
    drawImage: () => {
      if (track) {
        track.drawImage += 1;
      }
    },
    fillText: (text: string) => {
      if (track) {
        track.fillText.push(text);
      }
    },
    measureText: (text: string) => ({ width: text.length * 10 }),
  } as unknown as CanvasRenderingContext2D;

  return {
    width: 1080,
    height: 1080,
    getContext: (id: "2d") => {
      if (id !== "2d" || options?.failContext) {
        return null;
      }
      return ctx;
    },
    toBlob: (cb) => {
      if (options?.emptyBlob) {
        cb(null);
        return;
      }
      cb(new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/png" }));
    },
  };
}

describe("resolveShareFonts (node fallback)", () => {
  it("returns system fallbacks when document is unavailable", () => {
    expect(resolveShareFontDisplay().toLowerCase()).toContain("oswald");
    expect(resolveShareFontBody().toLowerCase()).toContain("geist");
  });
});

describe("sanitizeFilename", () => {
  it("sanitizes unsafe characters and lowercases", () => {
    expect(sanitizeFilename("Prize Pool / 1st!!")).toBe("prize-pool-1st");
    expect(pngFilename("Team@@Name")).toBe("team-name.png");
  });

  it("falls back when empty", () => {
    expect(sanitizeFilename("???")).toBe("fragix-share");
  });
});

describe("renderShareCardBlob", () => {
  it("returns a non-empty PNG blob", async () => {
    const blob = await renderShareCardBlob(sampleSpec, () => mockCanvas());
    expect(blob.size).toBeGreaterThan(0);
    expect(blob.type).toBe("image/png");
  });

  it("handles long titles without throwing", async () => {
    const blob = await renderShareCardBlob(
      {
        ...sampleSpec,
        title: "A".repeat(120),
        subtitle: "B".repeat(120),
        rows: [{ label: "Note", value: "C".repeat(200) }],
      },
      () => mockCanvas(),
    );
    expect(blob.size).toBeGreaterThan(0);
  });

  it("throws when 2d context is missing", async () => {
    await expect(
      renderShareCardBlob(sampleSpec, () => mockCanvas({ failContext: true })),
    ).rejects.toBeInstanceOf(ShareRenderError);
  });

  it("throws when encoding yields an empty blob", async () => {
    await expect(
      renderShareCardBlob(sampleSpec, () => mockCanvas({ emptyBlob: true })),
    ).rejects.toBeInstanceOf(ShareRenderError);
  });
});

describe("downloadBlob", () => {
  it("creates an anchor download and revokes the object URL", () => {
    const click = vi.fn();
    const revoke = vi.fn();
    const createObjectURL = vi.fn(() => "blob:mock");
    const appendChild = vi.fn();
    const removeChild = vi.fn();

    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: revoke });
    vi.stubGlobal("document", {
      createElement: () => ({
        href: "",
        download: "",
        rel: "",
        style: { display: "" },
        click,
      }),
      body: { appendChild, removeChild },
    });

    downloadBlob(new Blob([new Uint8Array([9])], { type: "image/png" }), "My Card!!");
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith("blob:mock");

    vi.unstubAllGlobals();
  });

  it("rejects empty blobs", () => {
    expect(() => downloadBlob(new Blob([]), "x")).toThrow(ShareRenderError);
  });
});

describe("downloadTextFile", () => {
  it("downloads a csv with sanitized name", () => {
    const click = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:csv",
      revokeObjectURL: vi.fn(),
    });
    vi.stubGlobal("document", {
      createElement: () => {
        const el: { href: string; download: string; rel: string; style: { display: string }; click: () => void } = {
          href: "",
          download: "",
          rel: "",
          style: { display: "" },
          click,
        };
        return el;
      },
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    });
    downloadTextFile("Slot,Team,Player\n", "Roster Plan");
    expect(click).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("player share portrait rendering path", () => {
  const playerCard: PublicPlayerCard = {
    handle: "fragix_qa",
    display_name: "FRAGIX Avatar QA",
    avatar_url: "https://cdn.example/public-avatars/u/avatar.png",
    bio: null,
    country_code: "IN",
    game_key: "bgmi",
    game_name: "Battlegrounds Mobile India",
    ign: "FRAGIX_QA_PLAYER",
    primary_role: "Support",
    play_modes: ["squad"],
    region_code: "india",
    availability: [],
  };

  it("loads avatar before export and draws it in the portrait area", async () => {
    const track = { drawImage: 0, fillText: [] as string[] };
    const loadOrder: string[] = [];
    const fakeImage = { width: 256, height: 256 } as unknown as CanvasImageSource;
    const loadImage = vi.fn(async (url: string) => {
      loadOrder.push(`load:${url}`);
      return fakeImage;
    });

    const input = toPlayerShareInput(playerCard, "https://example.test/players/fragix_qa")!;
    const spec = buildPlayerShareSpec(input);
    expect(spec.portraitUrl).toBe(playerCard.avatar_url);

    const blob = await renderShareCardBlob(
      spec,
      () => {
        loadOrder.push("createCanvas");
        return mockCanvas({ track });
      },
      loadImage,
    );

    expect(loadImage).toHaveBeenCalledWith(playerCard.avatar_url);
    expect(loadOrder[0]?.startsWith("load:")).toBe(true);
    expect(loadOrder).toContain("createCanvas");
    expect(loadOrder.indexOf("createCanvas")).toBeGreaterThan(
      loadOrder.findIndex((s) => s.startsWith("load:")),
    );
    expect(track.drawImage).toBeGreaterThanOrEqual(1);
    expect(blob.type).toBe("image/png");
    expect(blob.size).toBeGreaterThan(0);
    expect(track.fillText.some((t) => /FRAGIX/i.test(t))).toBe(true);
    expect(track.fillText.join(" ")).toContain("example.test/players/fragix_qa");
    expect(track.fillText.join(" ").toLowerCase()).not.toContain("bgmi player id");
    expect(track.fillText.join(" ").toLowerCase()).not.toContain("evidence");
  });

  it("still exports PNG when image load fails (monogram fallback)", async () => {
    const track = { drawImage: 0, fillText: [] as string[] };
    const input = toPlayerShareInput(playerCard, "https://example.test/players/fragix_qa")!;
    const spec = buildPlayerShareSpec(input);
    const blob = await renderShareCardBlob(
      spec,
      () => mockCanvas({ track }),
      async () => null,
    );
    expect(track.drawImage).toBe(0);
    expect(track.fillText.some((t) => t === "FR")).toBe(true);
    expect(blob.size).toBeGreaterThan(0);
  });

  it("exports without portrait for tool cards", async () => {
    const track = { drawImage: 0, fillText: [] as string[] };
    const loadImage = vi.fn(async () => ({ width: 1, height: 1 }) as unknown as CanvasImageSource);
    await renderShareCardBlob(sampleSpec, () => mockCanvas({ track }), loadImage);
    expect(loadImage).not.toHaveBeenCalled();
    expect(track.drawImage).toBe(0);
  });

  it("renders P18 C+ player chrome without private identifiers", async () => {
    const track = { drawImage: 0, fillText: [] as string[] };
    const input = toPlayerShareInput(playerCard, "https://example.test/players/fragix_qa")!;
    const spec = buildPlayerShareSpec(input);
    await renderShareCardBlob(spec, () => mockCanvas({ track }), async () => null);
    const drawn = track.fillText.join(" ");
    expect(drawn).toContain("PLAYER IDENTITY");
    expect(drawn).toContain("FRAGIX AVATAR QA");
    expect(drawn.toLowerCase()).toContain("@fragix_qa");
    expect(drawn).toContain("IGN");
    expect(drawn.toLowerCase()).not.toContain("bgmi player id");
    expect(drawn.toLowerCase()).not.toMatch(/\bplayer id\b/);
    expect(drawn.toLowerCase()).not.toContain("verified");
    expect(drawn.toLowerCase()).not.toContain("evidence");
  });

  it("omits empty optional attribute modules from player rows", () => {
    const input = toPlayerShareInput(
      { ...playerCard, primary_role: null, region_code: null, country_code: null, play_modes: [] },
      "https://example.test/players/fragix_qa",
    )!;
    const spec = buildPlayerShareSpec(input);
    expect(spec.rows.map((r) => r.label)).toEqual(["IGN"]);
  });

  it("rejects signed portrait URLs as unsafe for canvas", () => {
    expect(isShareablePortraitUrl("https://cdn.example/a.png?token=x")).toBe(false);
    expect(isShareablePortraitUrl("https://cdn.example/a.png")).toBe(true);
  });
});
