// Roster presentation (P22).
// Member cards show public handle/display when available, membership role,
// game role, and a "you" marker. Raw user_ids are keys only — never rendered.
// Captains/owners get an add form that searches FRAGIX player accounts only.

import type { RosterMemberView, WorkspaceRole } from "@/features/teams/domain/workspace";
import { RosterAddForm } from "./roster-add-form";

export function RosterMemberCard({ member }: { member: RosterMemberView }) {
  const isCaptain = member.role === "captain";
  const label = member.handle
    ? `@${member.handle}`
    : member.display_name
      ? member.display_name
      : isCaptain
        ? "Captain"
        : member.role;
  return (
    <li
      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-4 ${isCaptain ? "border-amber-300" : "border-slate-200"}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold">
          {label}
          {member.is_self ? <span className="font-normal text-slate-500"> · you</span> : null}
        </p>
        <p className="mt-0.5 text-sm text-slate-600">
          {member.role}
          {member.game_role ? ` · ${member.game_role}` : " · Flexible role"}
        </p>
      </div>
      {isCaptain ? (
        <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
          Captain
        </span>
      ) : (
        <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {member.role}
        </span>
      )}
    </li>
  );
}

export function RosterList({
  members,
  teamId,
  canManage,
}: {
  members: RosterMemberView[];
  teamId: string;
  canManage: boolean;
}) {
  return (
    <div className="grid gap-6">
      {canManage ? (
        <RosterAddForm teamId={teamId} existingKeys={members.map((m) => m.key)} />
      ) : null}

      {members.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-lg font-semibold">Empty roster</h2>
          <p className="mt-2 text-sm text-slate-600">
            No members yet.
            {canManage
              ? " Search for an existing FRAGIX player above to add them."
              : " Ask a captain to add FRAGIX player accounts."}
          </p>
        </div>
      ) : (
        <ul aria-label="Team roster" className="grid gap-3 sm:grid-cols-2">
          {members.map((member) => (
            <RosterMemberCard key={member.key} member={member} />
          ))}
        </ul>
      )}

      {!canManage ? (
        <p
          role="note"
          className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        >
          Roster changes require owner or captain permission. Members can view the list only.
        </p>
      ) : null}
    </div>
  );
}

export function canManageRoster(role: WorkspaceRole): boolean {
  return role === "owner" || role === "captain";
}
