import type { Route } from "next";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteHeaderShell } from "./site-header-shell";

describe("SiteHeaderShell — P14-D10 navigation (anonymous vs authenticated)", () => {
  it("anonymous desktop shows grouped Discover plus Log in / Sign up, no account menu", () => {
    const html = renderToStaticMarkup(<SiteHeaderShell signedIn={false} />);
    expect(html).toContain("Discover");
    expect(html).toContain('href="/players"');
    expect(html).toContain('href="/teams"');
    expect(html).toContain('href="/organizers"');
    expect(html).toContain('href="/tournaments"');
    expect(html).toContain('href="/news"');
    expect(html).toContain('href="/tools"');
    expect(html).toContain('href="/about"');
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/signup"');
    expect(html).not.toContain('href="/organizations"');
    expect(html).not.toContain('href="/brands"');
    expect(html).not.toContain("Account");
    expect(html).not.toContain("/settings/profile");
    expect(html).not.toContain("Sign out");
    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain('aria-controls="discover-menu"');
  });

  it("authenticated desktop shows Workspace + Account, no redundant signup/login", () => {
    const html = renderToStaticMarkup(
      <SiteHeaderShell
        signedIn={true}
        showPlayerHome={true}
        showTeamWorkspace={true}
        primaryWorkspaceHref={"/workspace/player" as Route}
      />,
    );
    expect(html).toContain("Workspace");
    expect(html).toContain("Account");
    expect(html).toContain('href="/workspace/player"');
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain('href="/login"');
  });

  it("organiser-only nav hides Team workspace on desktop and mobile", () => {
    const html = renderToStaticMarkup(
      <SiteHeaderShell
        signedIn={true}
        showPlayerHome={false}
        showTeamWorkspace={false}
        showOrganiserWorkspace={true}
        primaryWorkspaceHref="/workspace/organizer"
        accountSettingsLabel="Account"
      />,
    );
    expect(html).toContain('href="/workspace/organizer"');
    expect(html).toContain("Organiser workspace");
    expect(html).toContain(">Account<");
    expect(html).not.toContain("Team workspace");
    expect(html).not.toContain('href="/workspace/teams"');
    expect(html).not.toContain("Player home");
  });

  it("player-only nav keeps player home and team workspace and hides organiser workspace", () => {
    const html = renderToStaticMarkup(
      <SiteHeaderShell
        signedIn={true}
        showPlayerHome={true}
        showTeamWorkspace={true}
        showOrganiserWorkspace={false}
        primaryWorkspaceHref={"/workspace/player" as Route}
      />,
    );
    expect(html).toContain("Player home");
    expect(html).toContain("Team workspace");
    expect(html).not.toContain("Organiser workspace");
    expect(html).toContain("Profile settings");
  });

  it("player portal nav never exposes organiser dashboard shortcuts", () => {
    const html = renderToStaticMarkup(
      <SiteHeaderShell
        signedIn={true}
        showPlayerHome={true}
        showTeamWorkspace={true}
        showOrganiserWorkspace={false}
        primaryWorkspaceHref={"/workspace/player" as Route}
      />,
    );
    expect(html).toContain("Player home");
    expect(html).toContain("Team workspace");
    expect(html).not.toContain("Organiser workspace");
    expect(html).not.toContain('href="/workspace/organizer"');
    expect(html).toContain('href="/workspace/player"');
  });

  it("mobile panel exposes stacked nav and touch-friendly auth actions", () => {
    const anon = renderToStaticMarkup(<SiteHeaderShell signedIn={false} />);
    expect(anon).toContain('aria-label="Mobile"');
    expect(anon).toContain('aria-controls="primary-menu"');
    expect(anon).toContain("Sign up");
    expect(anon).toContain("Log in");
    const authed = renderToStaticMarkup(
      <SiteHeaderShell
        signedIn={true}
        showPlayerHome={true}
        showTeamWorkspace={true}
        showOrganiserWorkspace={false}
      />,
    );
    expect(authed).toContain("Team workspace");
    expect(authed).toContain("Profile settings");
    expect(authed).toContain("Sign out");
  });

  it("keeps Competitive Arena treatment and no horizontal-overflow primitives", () => {
    const html = renderToStaticMarkup(<SiteHeaderShell signedIn={false} />);
    expect(html).toContain("bg-arena-950");
    expect(html).toContain("bg-accent-600");
    expect(html).not.toContain("rounded-full");
    expect(html).not.toContain("Opportunities");
  });

  it("uses the official FRAGIX logo asset in the brand mark", () => {
    const html = renderToStaticMarkup(<SiteHeaderShell signedIn={false} />);
    expect(html).toContain("/assets/Logo/fragix-logo.png");
    expect(html).not.toContain("Fragix Logo.png");
    expect(html).not.toContain("#C8102E");
  });

  it("shows Control Center only when server-derived isSuperAdmin is true", () => {
    const ordinary = renderToStaticMarkup(<SiteHeaderShell signedIn={true} />);
    expect(ordinary).not.toContain("Control Center");
    expect(ordinary).not.toContain('href="/workspace/admin"');

    const admin = renderToStaticMarkup(
      <SiteHeaderShell signedIn={true} isSuperAdmin={true} />,
    );
    expect(admin).toContain("Control Center");
    expect(admin).toContain('href="/workspace/admin"');
  });
});
