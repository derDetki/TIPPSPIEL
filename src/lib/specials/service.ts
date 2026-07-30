import { prisma } from "@/lib/prisma";
import {
  ADVANCE_POINTS,
  CHAMP_POINTS,
  FINALIST_POINTS,
  isFinalStage,
  isKnockoutStage,
} from "@/lib/specials/rules";
import { canTipMatch } from "@/lib/matches/rules";

export type SpecialType = "champ" | "finalist";

export async function listTeamsForSeason(season = "2025-26") {
  const matches = await prisma.match.findMany({
    where: { season },
    select: { homeTeamId: true, awayTeamId: true },
  });
  const ids = [
    ...new Set(matches.flatMap((m) => [m.homeTeamId, m.awayTeamId])),
  ];
  return prisma.team.findMany({
    where: { id: { in: ids } },
    orderBy: { name: "asc" },
  });
}

export async function getSpecialPicks(input: {
  userId: string;
  groupId: string;
}) {
  return prisma.specialPick.findMany({
    where: { userId: input.userId, groupId: input.groupId },
  });
}

export type SpecialResult =
  | { ok: true }
  | { ok: false; error: "forbidden" | "missing" | "closed" | "notFound" };

export async function saveSpecialPick(input: {
  userId: string;
  groupId: string;
  type: SpecialType;
  teamId: string;
}): Promise<SpecialResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  const team = await prisma.team.findUnique({ where: { id: input.teamId } });
  if (!team) return { ok: false, error: "notFound" };

  // Lock when already scored
  const existing = await prisma.specialPick.findUnique({
    where: {
      userId_groupId_type: {
        userId: input.userId,
        groupId: input.groupId,
        type: input.type,
      },
    },
  });
  if (existing?.pointsAwarded != null) {
    return { ok: false, error: "closed" };
  }

  await prisma.specialPick.upsert({
    where: {
      userId_groupId_type: {
        userId: input.userId,
        groupId: input.groupId,
        type: input.type,
      },
    },
    create: {
      userId: input.userId,
      groupId: input.groupId,
      type: input.type,
      value: input.teamId,
    },
    update: {
      value: input.teamId,
    },
  });

  return { ok: true };
}

export async function saveAdvancePick(input: {
  userId: string;
  groupId: string;
  matchId: string;
  advanceTeamId: string;
}): Promise<SpecialResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  const match = await prisma.match.findUnique({ where: { id: input.matchId } });
  if (!match) return { ok: false, error: "notFound" };
  if (!isKnockoutStage(match.stage)) return { ok: false, error: "missing" };
  if (!canTipMatch(match)) return { ok: false, error: "closed" };

  if (
    input.advanceTeamId !== match.homeTeamId &&
    input.advanceTeamId !== match.awayTeamId
  ) {
    return { ok: false, error: "missing" };
  }

  const tip = await prisma.prediction.findUnique({
    where: {
      userId_groupId_matchId: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
      },
    },
  });
  if (!tip) return { ok: false, error: "missing" };

  await prisma.prediction.update({
    where: { id: tip.id },
    data: { advanceTeamId: input.advanceTeamId },
  });

  return { ok: true };
}

/** Score advance bonus into prediction.pointsAwarded (on top of result+booster). */
export function advanceBonus(input: {
  advanceTeamId: string | null;
  winnerTeamId: string | null;
  stage: string | null;
}): number {
  if (!isKnockoutStage(input.stage)) return 0;
  if (!input.advanceTeamId || !input.winnerTeamId) return 0;
  return input.advanceTeamId === input.winnerTeamId ? ADVANCE_POINTS : 0;
}

export async function resolveSeasonSpecials(input: {
  groupId: string;
  championTeamId: string;
  finalistTeamIds: [string, string];
}) {
  const picks = await prisma.specialPick.findMany({
    where: { groupId: input.groupId },
  });

  let updated = 0;
  for (const pick of picks) {
    let points = 0;
    if (pick.type === "champ") {
      points = pick.value === input.championTeamId ? CHAMP_POINTS : 0;
    } else if (pick.type === "finalist") {
      points = input.finalistTeamIds.includes(pick.value)
        ? FINALIST_POINTS
        : 0;
    }

    if (pick.pointsAwarded !== points) {
      await prisma.specialPick.update({
        where: { id: pick.id },
        data: { pointsAwarded: points },
      });
      updated += 1;
    }
  }

  return { updated };
}

/** Demo: take last finished FINAL match winner as champ; both finalists from that match. */
export async function resolveSpecialsFromFinal(groupId: string, season: string) {
  const finals = await prisma.match.findMany({
    where: {
      season,
      status: "FINISHED",
      winnerTeamId: { not: null },
    },
    orderBy: { kickoff: "desc" },
  });
  const final = finals.find((m) => isFinalStage(m.stage));

  if (!final?.winnerTeamId) {
    return { ok: false as const, error: "noFinal" as const };
  }

  await resolveSeasonSpecials({
    groupId,
    championTeamId: final.winnerTeamId,
    finalistTeamIds: [final.homeTeamId, final.awayTeamId],
  });

  return { ok: true as const, championTeamId: final.winnerTeamId };
}
