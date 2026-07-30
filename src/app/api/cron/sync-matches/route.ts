import { NextRequest, NextResponse } from "next/server";
import { ensureMockMatchesSeeded, seedMockMatches } from "@/lib/matches/seed";
import { syncFootballData } from "@/lib/matches/sync";
import {
  resolveAllActiveBounties,
  scoreFinishedMatches,
} from "@/lib/matches/scoring";

/**
 * Sync matches: uses football-data.org when FOOTBALL_DATA_API_KEY is set,
 * otherwise refreshes mock demo fixtures (including crests).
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
      const synced = await syncFootballData();
      const scored = await scoreFinishedMatches();
      await resolveAllActiveBounties();
      return NextResponse.json({
        ok: true,
        mode: "api",
        synced,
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
  } else {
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

export const POST = GET;
