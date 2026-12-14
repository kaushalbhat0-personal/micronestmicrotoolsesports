import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261207000001_p29_2_privacy_authorization.sql"),
  "utf8",
);
const onboarding = readFileSync(
  path.join(process.cwd(), "src/app/onboarding/organiser/page.tsx"),
  "utf8",
);
const workspace = readFileSync(
  path.join(process.cwd(), "src/app/workspace/organizer/page.tsx"),
  "utf8",
);
const tournaments = readFileSync(
  path.join(process.cwd(), "src/app/workspace/organizer/tournaments/page.tsx"),
  "utf8",
);
const newTournament = readFileSync(
  path.join(process.cwd(), "src/app/workspace/organizer/tournaments/new/page.tsx"),
  "utf8",
);
const writer = readFileSync(
  path.join(process.cwd(), "src/features/organizers/server/organizer-writer.ts"),
  "utf8",
);
const actions = readFileSync(
  path.join(process.cwd(), "src/app/workspace/organizer/actions.ts"),
  "utf8",
);

describe("P29.2 organiser create isolation contract", () => {
  it("denies player-only create at the RPC boundary", () => {
    expect(sql).toContain("from public.player_profiles pp where pp.user_id = v_uid");
    expect(sql).toContain("from public.organizer_members om where om.user_id = v_uid");
    expect(sql).toContain("raise exception 'not authorized'");
  });

  it("gates create UX and the server writer without a workspace switcher", () => {
    expect(onboarding).toContain("canAccessOrganiserCreate");
    expect(workspace).toContain("WorkspacePlayerPortalOnly");
    expect(tournaments).toContain("canAccessOrganiserCreate");
    expect(newTournament).toContain("canAccessOrganiserCreate");
    expect(writer).toContain("assertOrganiserCreateAllowed");
    expect(writer).toContain('.eq("user_id", user.id)');
    expect(actions).toContain("OrganizerCreateForbiddenError");
    expect(onboarding).not.toContain("workspace switcher");
    expect(workspace).not.toContain("Choose a workspace");
  });
});
