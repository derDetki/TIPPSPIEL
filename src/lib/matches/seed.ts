import { prisma } from "@/lib/prisma";
import { MOCK_MATCHES, MOCK_TEAMS } from "@/lib/matches/mock-data";
import type { MatchStatus } from "@/generated/prisma/enums";

const SEASON = "2025-26";

export async function seedMockMatches(now = new Date()) {
  for (const team of MOCK_TEAMS) {
    await prisma.team.upsert({
      where: { externalId: team.externalId },
      create: {
        externalId: team.externalId,
        name: team.name,
        shortName: team.shortName,
        tla: team.tla,
        crestUrl: team.crestUrl,
      },
      update: {
        name: team.name,
        shortName: team.shortName,
        tla: team.tla,
        crestUrl: team.crestUrl,
      },
    });
  }

  const teams = await prisma.team.findMany({
    where: { tla: { in: MOCK_TEAMS.map((t) => t.tla) } },
  });
  const byTla = new Map(teams.map((t) => [t.tla, t]));

  let upserted = 0;

  for (const match of MOCK_MATCHES) {
    const home = byTla.get(match.homeTla);
    const away = byTla.get(match.awayTla);
    if (!home || !away) continue;

    const kickoff = new Date(
      now.getTime() + match.kickoffOffsetHours * 60 * 60 * 1000,
    );

    let winnerTeamId: string | null = null;
    if (
      match.status === "FINISHED" &&
      match.homeScore != null &&
      match.awayScore != null
    ) {
      if (match.homeScore > match.awayScore) winnerTeamId = home.id;
      else if (match.awayScore > match.homeScore) winnerTeamId = away.id;
    }

    await prisma.match.upsert({
      where: { externalId: match.externalId },
      create: {
        externalId: match.externalId,
        homeTeamId: home.id,
        awayTeamId: away.id,
        kickoff,
        matchDay: match.matchDay,
        stage: match.stage,
        status: match.status as MatchStatus,
        homeScore: match.homeScore ?? null,
        awayScore: match.awayScore ?? null,
        winnerTeamId,
        season: SEASON,
        syncedAt: now,
      },
      update: {
        homeTeamId: home.id,
        awayTeamId: away.id,
        kickoff,
        matchDay: match.matchDay,
        stage: match.stage,
        status: match.status as MatchStatus,
        homeScore: match.homeScore ?? null,
        awayScore: match.awayScore ?? null,
        winnerTeamId,
        season: SEASON,
        syncedAt: now,
      },
    });
    upserted += 1;
  }

  return { teams: teams.length, matches: upserted };
}

export async function ensureMockMatchesSeeded() {
  const count = await prisma.match.count();
  if (count === 0) {
    return seedMockMatches();
  }
  return { teams: 0, matches: 0, skipped: true as const };
}
