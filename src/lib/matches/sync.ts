import { prisma } from "@/lib/prisma";
import { fetchClMatches, fetchClTeams, type FdMatch } from "@/lib/football-data";
import type { MatchStatus } from "@/generated/prisma/enums";

const SEASON = "2025-26";

const STATUS_MAP: Record<string, MatchStatus> = {
  SCHEDULED: "SCHEDULED",
  TIMED: "TIMED",
  IN_PLAY: "IN_PLAY",
  PAUSED: "PAUSED",
  FINISHED: "FINISHED",
  POSTPONED: "POSTPONED",
  SUSPENDED: "SUSPENDED",
  CANCELLED: "CANCELLED",
};

function mapStatus(raw: string): MatchStatus {
  return STATUS_MAP[raw] ?? "SCHEDULED";
}

async function upsertTeamFromFd(team: {
  id: number;
  name: string;
  shortName?: string | null;
  tla?: string | null;
  crest?: string | null;
}) {
  return prisma.team.upsert({
    where: { externalId: team.id },
    create: {
      externalId: team.id,
      name: team.name,
      shortName: team.shortName ?? null,
      tla: team.tla ?? null,
      crestUrl: team.crest ?? null,
    },
    update: {
      name: team.name,
      shortName: team.shortName ?? null,
      tla: team.tla ?? null,
      ...(team.crest ? { crestUrl: team.crest } : {}),
    },
  });
}

async function upsertMatchFromFd(
  match: FdMatch,
  homeId: string,
  awayId: string,
  now: Date,
) {
  let winnerTeamId: string | null = null;
  const homeScore = match.score.fullTime.home;
  const awayScore = match.score.fullTime.away;
  if (match.status === "FINISHED" && homeScore != null && awayScore != null) {
    if (homeScore > awayScore) winnerTeamId = homeId;
    else if (awayScore > homeScore) winnerTeamId = awayId;
  }

  await prisma.match.upsert({
    where: { externalId: match.id },
    create: {
      externalId: match.id,
      homeTeamId: homeId,
      awayTeamId: awayId,
      kickoff: new Date(match.utcDate),
      matchDay: match.matchday,
      stage: match.stage,
      status: mapStatus(match.status),
      homeScore,
      awayScore,
      winnerTeamId,
      season: SEASON,
      syncedAt: now,
    },
    update: {
      homeTeamId: homeId,
      awayTeamId: awayId,
      kickoff: new Date(match.utcDate),
      matchDay: match.matchday,
      stage: match.stage,
      status: mapStatus(match.status),
      homeScore,
      awayScore,
      winnerTeamId,
      season: SEASON,
      syncedAt: now,
    },
  });
}

/** Pull CL teams + matches from football-data.org and persist crests. */
export async function syncFootballData(seasonYear?: number) {
  const now = new Date();
  const [teamsRes, matchesRes] = await Promise.all([
    fetchClTeams(seasonYear),
    fetchClMatches(seasonYear),
  ]);

  const teamIdByExternal = new Map<number, string>();

  for (const team of teamsRes.teams) {
    const row = await upsertTeamFromFd(team);
    teamIdByExternal.set(team.id, row.id);
  }

  // Ensure teams referenced only on matches are also stored (with crest if present)
  for (const match of matchesRes.matches) {
    for (const side of [match.homeTeam, match.awayTeam]) {
      if (teamIdByExternal.has(side.id)) continue;
      const row = await upsertTeamFromFd({
        id: side.id,
        name: side.name,
        shortName: side.shortName ?? null,
        crest: side.crest ?? null,
      });
      teamIdByExternal.set(side.id, row.id);
    }
  }

  let matchesUpserted = 0;
  for (const match of matchesRes.matches) {
    const homeId = teamIdByExternal.get(match.homeTeam.id);
    const awayId = teamIdByExternal.get(match.awayTeam.id);
    if (!homeId || !awayId) continue;

    // Refresh crest from match payload when available
    if (match.homeTeam.crest) {
      await prisma.team.update({
        where: { id: homeId },
        data: { crestUrl: match.homeTeam.crest },
      });
    }
    if (match.awayTeam.crest) {
      await prisma.team.update({
        where: { id: awayId },
        data: { crestUrl: match.awayTeam.crest },
      });
    }

    await upsertMatchFromFd(match, homeId, awayId, now);
    matchesUpserted += 1;
  }

  return {
    teams: teamIdByExternal.size,
    matches: matchesUpserted,
  };
}
