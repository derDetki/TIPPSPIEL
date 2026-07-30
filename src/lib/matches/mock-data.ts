export type MockTeam = {
  externalId: number;
  name: string;
  shortName: string;
  tla: string;
  crestUrl: string;
};

export type MockMatch = {
  externalId: number;
  homeTla: string;
  awayTla: string;
  /** Hours from now at seed time (negative = past) */
  kickoffOffsetHours: number;
  matchDay: number;
  stage: string;
  status: "SCHEDULED" | "TIMED" | "FINISHED";
  homeScore?: number;
  awayScore?: number;
};

function crest(externalId: number) {
  return `https://crests.football-data.org/${externalId}.png`;
}

export const MOCK_TEAMS: MockTeam[] = [
  {
    externalId: 5,
    name: "FC Bayern München",
    shortName: "Bayern",
    tla: "FCB",
    crestUrl: crest(5),
  },
  {
    externalId: 81,
    name: "FC Barcelona",
    shortName: "Barça",
    tla: "FCBAR",
    crestUrl: crest(81),
  },
  {
    externalId: 86,
    name: "Real Madrid",
    shortName: "Real Madrid",
    tla: "RMA",
    crestUrl: crest(86),
  },
  {
    externalId: 65,
    name: "Manchester City",
    shortName: "Man City",
    tla: "MCI",
    crestUrl: crest(65),
  },
  {
    externalId: 64,
    name: "Liverpool FC",
    shortName: "Liverpool",
    tla: "LIV",
    crestUrl: crest(64),
  },
  {
    externalId: 108,
    name: "Inter",
    shortName: "Inter",
    tla: "INT",
    crestUrl: crest(108),
  },
  {
    externalId: 524,
    name: "Paris Saint-Germain",
    shortName: "PSG",
    tla: "PSG",
    crestUrl: crest(524),
  },
  {
    externalId: 4,
    name: "Borussia Dortmund",
    shortName: "Dortmund",
    tla: "BVB",
    crestUrl: crest(4),
  },
  {
    externalId: 113,
    name: "AC Milan",
    shortName: "Milan",
    tla: "ACM",
    crestUrl: crest(113),
  },
  {
    externalId: 78,
    name: "Atlético Madrid",
    shortName: "Atlético",
    tla: "ATM",
    crestUrl: crest(78),
  },
  {
    externalId: 61,
    name: "Chelsea FC",
    shortName: "Chelsea",
    tla: "CHE",
    crestUrl: crest(61),
  },
  {
    externalId: 503,
    name: "FC Porto",
    shortName: "Porto",
    tla: "FCP",
    crestUrl: crest(503),
  },
];

/** Demo fixture list — offsets relative to seed time. */
export const MOCK_MATCHES: MockMatch[] = [
  {
    externalId: 900001,
    homeTla: "FCB",
    awayTla: "INT",
    kickoffOffsetHours: -72,
    matchDay: 1,
    stage: "LEAGUE_STAGE",
    status: "FINISHED",
    homeScore: 2,
    awayScore: 1,
  },
  {
    externalId: 900002,
    homeTla: "RMA",
    awayTla: "LIV",
    kickoffOffsetHours: -70,
    matchDay: 1,
    stage: "LEAGUE_STAGE",
    status: "FINISHED",
    homeScore: 1,
    awayScore: 1,
  },
  {
    externalId: 900003,
    homeTla: "MCI",
    awayTla: "PSG",
    kickoffOffsetHours: -48,
    matchDay: 1,
    stage: "LEAGUE_STAGE",
    status: "FINISHED",
    homeScore: 3,
    awayScore: 0,
  },
  {
    externalId: 900004,
    homeTla: "BVB",
    awayTla: "ATM",
    kickoffOffsetHours: -46,
    matchDay: 1,
    stage: "LEAGUE_STAGE",
    status: "FINISHED",
    homeScore: 0,
    awayScore: 2,
  },
  {
    externalId: 900005,
    homeTla: "FCBAR",
    awayTla: "CHE",
    kickoffOffsetHours: 6,
    matchDay: 2,
    stage: "LEAGUE_STAGE",
    status: "TIMED",
  },
  {
    externalId: 900006,
    homeTla: "ACM",
    awayTla: "FCP",
    kickoffOffsetHours: 8,
    matchDay: 2,
    stage: "LEAGUE_STAGE",
    status: "TIMED",
  },
  {
    externalId: 900007,
    homeTla: "LIV",
    awayTla: "FCB",
    kickoffOffsetHours: 30,
    matchDay: 2,
    stage: "LEAGUE_STAGE",
    status: "SCHEDULED",
  },
  {
    externalId: 900008,
    homeTla: "PSG",
    awayTla: "RMA",
    kickoffOffsetHours: 32,
    matchDay: 2,
    stage: "LEAGUE_STAGE",
    status: "SCHEDULED",
  },
  {
    externalId: 900009,
    homeTla: "INT",
    awayTla: "MCI",
    kickoffOffsetHours: 54,
    matchDay: 3,
    stage: "LEAGUE_STAGE",
    status: "SCHEDULED",
  },
  {
    externalId: 900010,
    homeTla: "ATM",
    awayTla: "FCBAR",
    kickoffOffsetHours: 56,
    matchDay: 3,
    stage: "LEAGUE_STAGE",
    status: "SCHEDULED",
  },
  {
    externalId: 900011,
    homeTla: "RMA",
    awayTla: "MCI",
    kickoffOffsetHours: 80,
    matchDay: 4,
    stage: "LAST_16",
    status: "SCHEDULED",
  },
  {
    externalId: 900012,
    homeTla: "FCB",
    awayTla: "PSG",
    kickoffOffsetHours: 82,
    matchDay: 4,
    stage: "LAST_16",
    status: "SCHEDULED",
  },
  {
    externalId: 900013,
    homeTla: "RMA",
    awayTla: "FCB",
    kickoffOffsetHours: -20,
    matchDay: 5,
    stage: "FINAL",
    status: "FINISHED",
    homeScore: 2,
    awayScore: 1,
  },
];
