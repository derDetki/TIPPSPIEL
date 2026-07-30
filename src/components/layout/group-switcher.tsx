"use client";

import { switchGroupAction } from "@/app/actions/groups";
import type { GroupSummary } from "@/lib/groups/service";

export function GroupSwitcher({
  groups,
  activeGroupId,
  label,
  returnTo = "/dashboard",
}: {
  groups: GroupSummary[];
  activeGroupId: string | null;
  label: string;
  returnTo?: string;
}) {
  if (groups.length === 0) {
    return null;
  }

  return (
    <form action={switchGroupAction} className="relative inline-flex items-center">
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="sr-only">{label}</label>
      <select
        name="groupId"
        defaultValue={activeGroupId ?? groups[0]?.id}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="max-w-[9.5rem] appearance-none truncate rounded-md border border-gold-500/20 bg-night-800/80 py-1.5 pr-7 pl-2 text-xs font-medium text-silver-300 outline-none transition hover:border-gold-500/40 focus:ring-2 focus:ring-[var(--ring)] sm:max-w-[12rem]"
      >
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute right-2 text-[10px] text-muted"
      >
        ▾
      </span>
    </form>
  );
}
