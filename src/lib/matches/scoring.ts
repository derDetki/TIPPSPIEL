import { prisma } from "@/lib/prisma";
import { applyBooster, scorePrediction } from "@/lib/scoring";
import { resolveBountiesForMatchday } from "@/lib/bank/service";
import { advanceBonus } from "@/lib/specials/service";

export { canTipMatch } from "@/lib/matches/rules";

export async function scoreFinishedMatches() {
  const finished = await prisma.match.findMany({
    where: {
      status: "FINISHED",
      homeScore: { not: null },
      awayScore: { not: null },
    },
  });

  let updated = 0;

  for (const match of finished) {
    const predictions = await prisma.prediction.findMany({
      where: { matchId: match.id },
    });

    for (const prediction of predictions) {
      let points = scorePrediction(
        prediction.predictedHome,
        prediction.predictedAway,
        match.homeScore!,
        match.awayScore!,
      );
      if (prediction.isBoosted) {
        points = applyBooster(points);
      }
      points += advanceBonus({
        advanceTeamId: prediction.advanceTeamId,
        winnerTeamId: match.winnerTeamId,
        stage: match.stage,
      });

      if (prediction.pointsAwarded !== points) {
        await prisma.prediction.update({
          where: { id: prediction.id },
          data: { pointsAwarded: points },
        });
        updated += 1;
      }
    }
  }

  return { matches: finished.length, predictionsUpdated: updated };
}

export async function resolveAllActiveBounties() {
  const groups = await prisma.group.findMany({
    select: { id: true, season: true },
  });
  const active = await prisma.bounty.findMany({
    where: { status: "active" },
    select: { groupId: true, matchDay: true },
  });

  for (const bounty of active) {
    const group = groups.find((g) => g.id === bounty.groupId);
    if (!group) continue;
    await resolveBountiesForMatchday({
      groupId: bounty.groupId,
      season: group.season,
      matchDay: bounty.matchDay,
    });
  }
}

/** Demo helper: mark an open match finished with a score and score tips. */
export async function finishMatchWithScore(input: {
  matchId: string;
  homeScore: number;
  awayScore: number;
}) {
  const match = await prisma.match.findUnique({
    where: { id: input.matchId },
  });
  if (!match) return { ok: false as const, error: "notFound" as const };

  let winnerTeamId: string | null = null;
  if (input.homeScore > input.awayScore) winnerTeamId = match.homeTeamId;
  else if (input.awayScore > input.homeScore) winnerTeamId = match.awayTeamId;

  await prisma.match.update({
    where: { id: match.id },
    data: {
      status: "FINISHED",
      homeScore: input.homeScore,
      awayScore: input.awayScore,
      winnerTeamId,
      syncedAt: new Date(),
    },
  });

  await scoreFinishedMatches();
  await resolveAllActiveBounties();
  return { ok: true as const, matchId: match.id };
}
