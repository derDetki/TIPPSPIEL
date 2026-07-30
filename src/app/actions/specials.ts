"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import {
  resolveSpecialsFromFinal,
  saveSpecialPick,
  type SpecialType,
} from "@/lib/specials/service";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function requireUser() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return null;
  }
  return { session, locale };
}

async function activeGroup(userId: string) {
  const groupId = await getActiveGroupId(userId);
  if (!groupId) return null;
  const groups = await listUserGroups(userId);
  return groups.find((g) => g.id === groupId) ?? null;
}

export async function saveSpecialAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const type = formString(formData, "type") as SpecialType;
  if (type !== "champ" && type !== "finalist") {
    redirect({ href: "/specials?error=missing", locale: ctx.locale });
    return;
  }

  const result = await saveSpecialPick({
    userId: ctx.session.userId,
    groupId: group.id,
    type,
    teamId: formString(formData, "teamId"),
  });

  if (!result.ok) {
    redirect({ href: `/specials?error=${result.error}`, locale: ctx.locale });
    return;
  }

  redirect({ href: `/specials?saved=${type}`, locale: ctx.locale });
}

export async function resolveSpecialsAction() {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const result = await resolveSpecialsFromFinal(group.id, group.season);
  if (!result.ok) {
    redirect({ href: `/specials?error=${result.error}`, locale: ctx.locale });
    return;
  }

  redirect({ href: "/specials?resolved=1", locale: ctx.locale });
}
