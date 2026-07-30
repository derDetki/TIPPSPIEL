"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getActiveGroupId } from "@/lib/groups/service";
import { saveTip, clearTip } from "@/lib/matches/predictions";
import { seedMockMatches } from "@/lib/matches/seed";
import { finishMatchWithScore, scoreFinishedMatches } from "@/lib/matches/scoring";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formInt(formData: FormData, key: string) {
  const raw = formString(formData, key);
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : NaN;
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

export async function seedMatchesAction() {
  const ctx = await requireUser();
  if (!ctx) return;

  await seedMockMatches();
  await scoreFinishedMatches();
  redirect({ href: "/matches?seeded=1", locale: ctx.locale });
}

export async function saveTipAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId =
    formString(formData, "groupId") ||
    (await getActiveGroupId(ctx.session.userId));

  if (!groupId) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const matchId = formString(formData, "matchId");
  const result = await saveTip({
    userId: ctx.session.userId,
    groupId,
    matchId,
    predictedHome: formInt(formData, "predictedHome"),
    predictedAway: formInt(formData, "predictedAway"),
    advanceTeamId: formString(formData, "advanceTeamId") || null,
  });

  if (!result.ok) {
    redirect({
      href: `/matches?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({ href: `/matches?saved=1#match-${matchId}`, locale: ctx.locale });
}

export async function clearTipAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId =
    formString(formData, "groupId") ||
    (await getActiveGroupId(ctx.session.userId));

  if (!groupId) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const matchId = formString(formData, "matchId");
  const result = await clearTip({
    userId: ctx.session.userId,
    groupId,
    matchId,
  });

  if (!result.ok) {
    redirect({
      href: `/matches?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({ href: `/matches?cleared=1#match-${matchId}`, locale: ctx.locale });
}

export async function finishMatchAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const result = await finishMatchWithScore({
    matchId: formString(formData, "matchId"),
    homeScore: formInt(formData, "homeScore"),
    awayScore: formInt(formData, "awayScore"),
  });

  if (!result.ok) {
    redirect({ href: `/matches?error=${result.error}`, locale: ctx.locale });
    return;
  }

  redirect({
    href: `/matches?finished=1#match-${result.matchId}`,
    locale: ctx.locale,
  });
}
