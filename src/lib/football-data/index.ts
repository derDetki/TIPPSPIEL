const BASE_URL = "https://api.football-data.org/v4";

export type FdTeam = {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crest: string | null;
};

export type FdMatch = {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  stage: string | null;
  homeTeam: { id: number; name: string; shortName?: string; crest?: string };
  awayTeam: { id: number; name: string; shortName?: string; crest?: string };
  score: {
    fullTime: { home: number | null; away: number | null };
    winner: string | null;
  };
};

function getApiKey() {
  const key = process.env.FOOTBALL_DATA_API_KEY;
  if (!key) {
    throw new Error("FOOTBALL_DATA_API_KEY is not set");
  }
  return key;
}

async function fdFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "X-Auth-Token": getApiKey() },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`football-data.org ${res.status}: ${await res.text()}`);
  }

  return res.json() as Promise<T>;
}

/** Champions League competition code: CL */
export async function fetchClMatches(season?: number) {
  const qs = season ? `?season=${season}` : "";
  return fdFetch<{ matches: FdMatch[] }>(`/competitions/CL/matches${qs}`);
}

export async function fetchClTeams(season?: number) {
  const qs = season ? `?season=${season}` : "";
  return fdFetch<{ teams: FdTeam[] }>(`/competitions/CL/teams${qs}`);
}
