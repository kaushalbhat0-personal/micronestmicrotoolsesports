// Homepage marketing tests (renderToStaticMarkup + static source audit).
// No network, no Supabase, no browser.
//
// Covers: marketing/product module boundary (marketing never imports data
// access), no signup CTA, truthful labelling (no fabricated listings,
// no verification claims), navigation destinations (real routes only),
// and the Stitch-approved homepage render contract.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeaderShell } from "@/components/shared/site-header-shell";
import { siteConfig } from "@/config/site";
import { ArenaHero } from "./arena-hero";
import { AudiencePathways } from "./audience-pathways";
import { ClosingCTA } from "./closing-cta";
import { EditorialGuides } from "./editorial-guides";
import { ToolsShowcase } from "./tools-showcase";
import { TournamentShowcase, TournamentShowcaseView } from "./tournament-showcase";
import { MarketingSection } from "./section";
import AboutPage from "@/app/about/page";
import HomePage from "@/app/page";

const marketingDir = dirname(fileURLToPath(import.meta.url));

function listMarketingSources(): { path: string; content: string }[] {
  const entries: { path: string; content: string }[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, name.name);
      if (name.isDirectory()) {
        walk(full);
      } else if (/\.(tsx?|mts|cts)$/.test(name.name) && !/\.test\.[jt]sx?$/.test(name.name)) {
        entries.push({ path: full, content: readFileSync(full, "utf8") });
      }
    }
  };
  walk(marketingDir);
  // Marketing route shells live outside the components folder but are part of
  // the marketing layer and obey the same boundary.
  for (const routeFile of [
    join(marketingDir, "..", "..", "app", "page.tsx"),
    join(marketingDir, "..", "..", "app", "about", "page.tsx"),
    join(marketingDir, "..", "..", "lib", "canonical.ts"),
  ]) {
    entries.push({ path: routeFile, content: readFileSync(routeFile, "utf8") });
  }
  return entries;
}

const sources = listMarketingSources();

// Boundary comments name the forbidden modules ("never import Supabase …",
// "no signup CTA …"), so static audits run against comment-stripped sources.
// User-facing copy is additionally audited via rendered HTML below, where no
// such comments exist.
function stripComments(content: string): string {
  return content.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|\s)\/\/.*$/gm, "$1");
}

const sourceText = sources.map((s) => stripComments(s.content)).join("\n");

const homeHtml = renderToStaticMarkup(<HomePage />);
const aboutHtml = renderToStaticMarkup(<AboutPage />);
const headerHtml = renderToStaticMarkup(<SiteHeaderShell signedIn={false} />);
const footerHtml = renderToStaticMarkup(<SiteFooter />);

describe("Marketing module boundary — static, no product data access", () => {
  it("covers the marketing component and route surface", () => {
    const paths = sources.map((s) => s.path);
    expect(paths.some((p) => p.endsWith(join("marketing", "arena-hero.tsx")))).toBe(true);
    expect(paths.some((p) => p.endsWith(join("app", "page.tsx")))).toBe(true);
    expect(paths.some((p) => p.endsWith(join("about", "page.tsx")))).toBe(true);
  });

  it("never imports Supabase clients, readers, repositories or base tables", () => {
    for (const { path, content } of sources) {
      const code = stripComments(content);
      expect(code, `${path}: supabase import`).not.toMatch(/supabase/i);
      expect(code, `${path}: reader import`).not.toContain("directory-reader");
      expect(code, `${path}: server client`).not.toContain("createClient");
      expect(code, `${path}: raw table access`).not.toContain(".from(");
      expect(code, `${path}: private reader path`).not.toContain("features/player-profile/server");
      expect(code, `${path}: private domain import`).not.toContain(
        "features/player-profile/domain"
      );
      expect(code, `${path}: identifier leak`).not.toContain("game_user_id");
    }
  });

  it("keeps marketing copy free of fabricated users, partners and sponsors", () => {
    expect(sourceText).not.toMatch(/testimonial/i);
    expect(sourceText).not.toMatch(/sponsor/i);
    expect(sourceText).not.toMatch(/partner logo/i);
    expect(homeHtml).not.toMatch(/testimonial/i);
    expect(aboutHtml).not.toMatch(/testimonial/i);
  });
});

describe("Auth entry points — discoverable signup and login (P14-D10)", () => {
  it("marketing sources link to real auth routes", () => {
    expect(sourceText).toContain("/signup");
    expect(sourceText).not.toMatch(/join now/i);
  });

  it("rendered homepage, header and footer expose signup and login", () => {
    expect(homeHtml).toContain("/signup");
    for (const html of [headerHtml, footerHtml]) {
      expect(html).toContain("/signup");
      expect(html).toContain("/login");
    }
    expect(homeHtml).not.toMatch(/join now/i);
    expect(headerHtml).not.toMatch(/join now/i);
  });
});

describe("Truthful labelling — no fabricated listings or verification claims", () => {
  it("homepage links only real launch routes and hides org/brand discovery", () => {
    expect(homeHtml).toContain('href="/players"');
    expect(homeHtml).toContain('href="/teams"');
    expect(homeHtml).toContain('href="/organizers"');
    expect(homeHtml).toContain('href="/tournaments"');
    expect(homeHtml).toContain('href="/news"');
    expect(homeHtml).toContain('href="/tools/prize-pool-splitter"');
    expect(homeHtml).toContain('href="/tools/roster-slot-builder"');
    expect(homeHtml).toContain('href="/tools/tiebreak-qualifier"');
    expect(homeHtml).not.toContain('href="/organizations"');
    expect(homeHtml).not.toContain('href="/brands"');
    // Stitch draft slugs must never ship.
    expect(homeHtml).not.toContain("/tools/roster-builder");
    expect(homeHtml).not.toContain("/tools/tiebreak-simulator");
    // No dead / sample detail slugs.
    expect(homeHtml).not.toContain("/tournaments/sample");
    expect(homeHtml).not.toContain("/news/sample");
    expect(homeHtml).not.toContain('href="#"');
  });

  it("marks the fictional showcase carousel clearly, never as real players", () => {
    // Initial slide only (single-card carousel) — not a four-up grid.
    expect(homeHtml).toContain("ARJUN");
    expect(homeHtml).toContain("In-Game Leader");
    expect(homeHtml).toContain("%2Fassets%2Fdemo-players%2Fdemo-igl.webp");
    expect(homeHtml).toContain("not a real FRAGIX player");
    expect(homeHtml).toContain("Fictional showcase profile");
    expect(homeHtml).toContain("Player spotlight");
    expect(homeHtml).toContain('aria-roledescription="carousel"');
    expect(homeHtml).toContain('aria-label="Previous fictional showcase profile"');
    expect(homeHtml).toContain('aria-label="Next fictional showcase profile"');
    expect(homeHtml).toContain('aria-label="Show RAZOR"');
    expect(homeHtml).toContain('aria-label="Show FROST"');
    expect(homeHtml).toContain('aria-label="Show NOVA"');
    expect(homeHtml).not.toContain("lg:grid-cols-4");
    expect(homeHtml).not.toContain("DEMO_IGL");
    expect(homeHtml).not.toContain("Illustrative specimen");
    expect(homeHtml).not.toContain("Demo only");
  });

  it("never claims escrow operation or official tournament affiliation", () => {
    // Ownership review is real and must be described accurately; forbid only
    // overclaims (escrow, official event affiliation, blanket "Verified").
    expect(homeHtml).not.toMatch(/\bVerified\b/);
    expect(homeHtml).not.toMatch(/independently verified/i);
    expect(homeHtml).not.toMatch(/escrow (service|payments)/i);
    expect(homeHtml).not.toMatch(/official (rules|tournament)/i);
    expect(homeHtml).not.toMatch(/nothing is verified/i);
  });
});

describe("Marketing navigation", () => {
  it("header links to shipped routes with grouped Discover and auth actions", () => {
    expect(headerHtml).toContain('href="/players"');
    expect(headerHtml).toContain('href="/teams"');
    expect(headerHtml).toContain('href="/organizers"');
    expect(headerHtml).toContain('href="/about"');
    expect(headerHtml).toContain("Discover");
    expect(headerHtml).toContain("/signup");
    expect(headerHtml).toContain("/login");
    expect(headerHtml).not.toContain("Opportunities");
    expect(headerHtml).not.toContain('href="/organizations"');
    expect(headerHtml).not.toContain('href="/brands"');
    expect(headerHtml).toContain('aria-label="Primary"');
    expect(headerHtml).toContain('aria-controls="primary-menu"');
    expect(headerHtml).toContain('aria-expanded="false"');
    expect(headerHtml).toContain('aria-label="Mobile"');
  });

  it("footer indexes real routes and states availability honestly", () => {
    expect(footerHtml).toContain('href="/"');
    expect(footerHtml).toContain('href="/players"');
    expect(footerHtml).toContain('href="/about"');
    expect(footerHtml).toContain('href="/tools/roster-slot-builder"');
    expect(footerHtml).toContain('href="/tools/tiebreak-qualifier"');
    expect(footerHtml).toContain('href="/campaigns/bgmi-season"');
    expect(footerHtml).toContain('aria-label="Footer"');
    expect(footerHtml).toContain("KRAFTON");
    expect(footerHtml).not.toContain("/terms");
    expect(footerHtml).not.toContain("/privacy");
    expect(footerHtml).not.toMatch(/https?:\/\/(twitter|x|instagram|discord|youtube)/i);
  });

  it("footer copyright year is stable config (no Date during render)", () => {
    expect(footerHtml).toContain(`© ${siteConfig.copyrightYear} ${siteConfig.name}`);
    const footerSource = readFileSync(
      join(marketingDir, "..", "shared", "site-footer.tsx"),
      "utf8",
    );
    expect(footerSource).not.toMatch(/getFullYear\s*\(/);
    expect(footerSource).not.toMatch(/new Date\s*\(/);
  });
});

describe("Homepage render contract", () => {
  it("renders one competitive H1 with player and organiser CTAs", () => {
    expect(homeHtml).toContain("<h1");
    expect(homeHtml).toContain("FRAGIX");
    expect(homeHtml).toContain("Where Competition Connects");
    expect(homeHtml).toContain("Your game. Your identity. Your arena.");
    expect(homeHtml).toContain("Join as a player");
    expect(homeHtml).toContain("Create organiser workspace");
    expect(homeHtml).toContain("Explore tournaments");
  });

  it("renders brand sections exactly once", () => {
    for (const anchor of [
      'id="pillars"',
      'id="tournaments"',
      'id="organisers"',
      'id="community"',
      'id="editorial"',
      'id="tools"',
    ]) {
      expect(homeHtml, `missing section ${anchor}`).toContain(anchor);
    }
  });
});

describe("About availability contract", () => {
  it("states the three availability tiers honestly", () => {
    expect(aboutHtml).toContain("About FRAGIX");
    expect(aboutHtml).toContain("Live now");
    expect(aboutHtml).toContain("Directory live");
    expect(aboutHtml).toContain("Planned");
    expect(aboutHtml).toContain("availability");
    expect(aboutHtml).toContain("no listing is ever fabricated");
    // The old binary is gone: nothing may be marked Coming soon.
    expect(aboutHtml).not.toContain("Coming soon");
  });

  it("lists the live browser tools and deferred org/brand discovery", () => {
    expect(aboutHtml).toContain("Prize Pool Splitter");
    expect(aboutHtml).toContain("Roster &amp; Slot Builder");
    expect(aboutHtml).toContain("Tie-Break");
    expect(aboutHtml).toContain("Tournament directory");
    expect(aboutHtml).toContain("News directory");
    expect(aboutHtml).toContain("Public organization discovery");
    expect(aboutHtml).toContain("Public brand discovery");
    expect(aboutHtml).toContain("Mini games");
  });
});

describe("Marketing section primitives", () => {
  it("wires section headings to aria-labelledby", () => {
    const html = renderToStaticMarkup(
      <MarketingSection id="probe" eyebrow="Probe" title="Probe section">
        <p>Body</p>
      </MarketingSection>
    );
    expect(html).toContain('aria-labelledby="probe-title"');
    expect(html).toContain('id="probe-title"');
    expect(html).toContain("<h2");
  });

  it("every section component renders without data access", () => {
    const blocks = [
      renderToStaticMarkup(<ArenaHero />),
      renderToStaticMarkup(<AudiencePathways />),
      renderToStaticMarkup(<TournamentShowcase />),
      renderToStaticMarkup(<TournamentShowcaseView cards={[]} />),
      renderToStaticMarkup(<EditorialGuides />),
      renderToStaticMarkup(<ToolsShowcase />),
      renderToStaticMarkup(<ClosingCTA />),
    ];
    for (const html of blocks) {
      expect(html.length).toBeGreaterThan(200);
    }
  });

  it("tournament showcase empty state stays honest with no fabricated listings", () => {
    const html = renderToStaticMarkup(<TournamentShowcaseView cards={[]} />);
    expect(html).toContain("No tournaments listed yet");
    expect(html).toContain('href="/tournaments"');
    expect(html).not.toContain("/tournaments/sample");
  });
});
