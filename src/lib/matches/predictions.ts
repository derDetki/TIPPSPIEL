import { prisma } from "@/lib/prisma";
import { canTipMatch } from "@/lib/matches/rules";
import { isKnockoutStage } from "@/lib/specials/rules";

export type MatchWithTip = Awaited<ReturnType<typeof listMatchesForGroup>>[number];

export async function listMatchesForGroup(input: {
  groupId: string;
  userId: string;
  season?: string;
}) {
  const season = input.season ?? "2025-26";
  const matches = await prisma.match.findMany({
    where: { season },
    include: {
      homeTeam: true,
      awayTeam: true,
      predictions: {
        where: { groupId: input.groupId, userId: input.userId },
        take: 1,
      },
    },
    orderBy: [{ matchDay: "asc" }, { kickoff: "asc" }],
  });

  const now = new Date();

  return matches.map((match) => {
    const tip = match.predictions[0] ?? null;
    return {
      id: match.id,
      kickoff: match.kickoff,
      matchDay: match.matchDay,
      stage: match.stage,
      status: match.status,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
      winnerTeamId: match.winnerTeamId,
      knockout: isKnockoutStage(match.stage),
      homeTeam: {
        id: match.homeTeam.id,
        name: match.homeTeam.name,
        shortName: match.homeTeam.shortName,
        tla: match.homeTeam.tla,
        crestUrl: match.homeTeam.crestUrl,
      },
      awayTeam: {
        id: match.awayTeam.id,
        name: match.awayTeam.name,
        shortName: match.awayTeam.shortName,
        tla: match.awayTeam.tla,
        crestUrl: match.awayTeam.crestUrl,
      },
      tip: tip
        ? {
            predictedHome: tip.predictedHome,
            predictedAway: tip.predictedAway,
            pointsAwarded: tip.pointsAwarded,
            isBoosted: tip.isBoosted,
            advanceTeamId: tip.advanceTeamId,
          }
        : null,
      open: canTipMatch(match, now),
    };
  });
}

export type SaveTipResult =
  | { ok: true }
  | { ok: false; error: "closed" | "invalid" | "forbidden" | "notFound" };

export async function saveTip(input: {
  userId: string;
  groupId: string;
  matchId: string;
  predictedHome: number;
  predictedAway: number;
  advanceTeamId?: string | null;
}): Promise<SaveTipResult> {
  if (
    !Number.isInteger(input.predictedHome) ||
    !Number.isInteger(input.predictedAway) ||
    input.predictedHome < 0 ||
    input.predictedAway < 0 ||
    input.predictedHome > 20 ||
    input.predictedAway > 20
  ) {
    return { ok: false, error: "invalid" };
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  const match = await prisma.match.findUnique({ where: { id: input.matchId } });
  if (!match) return { ok: false, error: "notFound" };
  if (!canTipMatch(match)) return { ok: false, error: "closed" };

  let advanceTeamId: string | null = null;
  if (isKnockoutStage(match.stage) && input.advanceTeamId) {
    if (
      input.advanceTeamId === match.homeTeamId ||
      input.advanceTeamId === match.awayTeamId
    ) {
      advanceTeamId = input.advanceTeamId;
    }
  }

  await prisma.prediction.upsert({
    where: {
      userId_groupId_matchId: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
      },
    },
    create: {
      userId: input.userId,
      groupId: input.groupId,
      matchId: input.matchId,
      predictedHome: input.predictedHome,
      predictedAway: input.predictedAway,
      advanceTeamId,
    },
    update: {
      predictedHome: input.predictedHome,
      predictedAway: input.predictedAway,
      ...(advanceTeamId ? { advanceTeamId } : {}),
      pointsAwarded: null,
    },
  });

  return { ok: true };
}

export async function clearTip(input: {
  userId: string;
  groupId: string;
  matchId: string;
}): Promise<SaveTipResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  const match = await prisma.match.findUnique({ where: { id: input.matchId } });
  if (!match) return { ok: false, error: "notFound" };
  if (!canTipMatch(match)) return { ok: false, error: "closed" };

  const tip = await prisma.prediction.findUnique({
    where: {
      userId_groupId_matchId: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
      },
    },
  });
  if (!tip) return { ok: false, error: "notFound" };

  await prisma.$transaction(async (tx) => {
    const booster = await tx.boosterUsage.findUnique({
      where: {
        userId_groupId_matchId: {
          userId: input.userId,
          groupId: input.groupId,
          matchId: input.matchId,
        },
      },
    });

    if (booster) {
      await tx.boosterUsage.delete({ where: { id: booster.id } });
      await tx.drinkBankTransaction.delete({
        where: { id: booster.drinkTxId },
      });
    }

    await tx.prediction.delete({ where: { id: tip.id } });
  });

  return { ok: true };
}

export async function getGroupStandings(groupId: string) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { season: true },
  });

  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
    },
  });

  const predictions = await prisma.prediction.findMany({
    where: {
      groupId,
      pointsAwarded: { not: null },
    },
    select: { userId: true, pointsAwarded: true },
  });

  const pointsByUser = new Map<string, number>();
  for (const p of predictions) {
    pointsByUser.set(
      p.userId,
      (pointsByUser.get(p.userId) ?? 0) + (p.pointsAwarded ?? 0),
    );
  }

  if (group) {
    const bailouts = await prisma.bailoutUsage.findMany({
      where: { groupId, season: group.season },
      select: { userId: true, pointsGranted: true },
    });
    for (const row of bailouts) {
      pointsByUser.set(
        row.userId,
        (pointsByUser.get(row.userId) ?? 0) + row.pointsGranted,
      );
    }
  }

  const bountyClaims = await prisma.bountyClaim.findMany({
    where: { bounty: { groupId } },
    select: { userId: true, pointsGranted: true },
  });
  for (const claim of bountyClaims) {
    pointsByUser.set(
      claim.userId,
      (pointsByUser.get(claim.userId) ?? 0) + claim.pointsGranted,
    );
  }

  const specials = await prisma.specialPick.findMany({
    where: { groupId, pointsAwarded: { not: null } },
    select: { userId: true, pointsAwarded: true },
  });
  for (const pick of specials) {
    pointsByUser.set(
      pick.userId,
      (pointsByUser.get(pick.userId) ?? 0) + (pick.pointsAwarded ?? 0),
    );
  }

  return members
    .map((m) => ({
      userId: m.user.id,
      displayName: m.user.displayName,
      avatarUrl: m.user.avatarUrl,
      points: pointsByUser.get(m.user.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.points - a.points || a.displayName.localeCompare(b.displayName),
    );
}
