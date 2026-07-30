import { NextRequest, NextResponse } from "next/server";
import { ensureMockMatchesSeeded, seedMockMatches } from "@/lib/matches/seed";
import {
  resolveAllActiveBounties,
  scoreFinishedMatches,
} from "@/lib/matches/scoring";
import { fetchClMatches, fetchClTeams } from "@/lib/football-data";

/**
 * Sync matches: uses football-data.org when FOOTBALL_DATA_API_KEY is set,
 * otherwise refreshes mock demo fixtures.
 */
export async function GET(request: NextRequest) {
  const secret = request.headers.get("authorization");
  const expected = process.env.CRON_SECRET;

  if (expected && secret !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.FOOTBALL_DATA_API_KEY?.trim();

  if (apiKey) {
    try {
      const [teams, matches] = await Promise.all([
        fetchClTeams(),
        fetchClMatches(),
      ]);
      const scored = await scoreFinishedMatches();
      await resolveAllActiveBounties();
      return NextResponse.json({
        ok: true,
        mode: "api",
        teams: teams.teams.length,
        matches: matches.matches.length,
        note: "API fetch ok — full upsert wiring can be expanded; scoring ran on local FINISHED matches",
        scored,
      });
    } catch (error) {
      return NextResponse.json(
        {
          ok: false,
          mode: "api",
          error: error instanceof Error ? error.message : "sync failed",
        },
        { status: 502 },
      );
    }
  }

  const seeded = await ensureMockMatchesSeeded();
  if ("skipped" in seeded && seeded.skipped) {
    await seedMockMatches();
  }
  const scored = await scoreFinishedMatches();
  await resolveAllActiveBounties();

  return NextResponse.json({
    ok: true,
    mode: "mock",
    seeded,
    scored,
  });
}
