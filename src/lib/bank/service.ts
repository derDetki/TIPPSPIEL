import { prisma } from "@/lib/prisma";
import {
  BAILOUT_COST,
  BOOSTER_COST,
  BOOSTER_LIMIT_PER_SEASON,
  BOUNTY_COST,
  emptyVault,
  isAllowedDrinkType,
  previewJackpotPayout,
  vaultTotal,
  type DrinkTypeValue,
  type DrinkUnit,
} from "@/lib/bank";
import { isMinor } from "@/lib/auth/age";
import { scorePrediction } from "@/lib/scoring";
import { canTipMatch } from "@/lib/matches/rules";
import { getGroupStandings } from "@/lib/matches/predictions";

export type { DrinkTypeValue };

export async function getVaultTotals(groupId: string): Promise<DrinkUnit> {
  const txs = await prisma.drinkBankTransaction.findMany({
    where: { groupId },
    select: { amount: true, drinkType: true },
  });

  const vault = emptyVault();
  for (const tx of txs) {
    if (tx.drinkType === "beer") vault.beer += tx.amount;
    else if (tx.drinkType === "soda") vault.soda += tx.amount;
    else if (tx.drinkType === "candy") vault.candy += tx.amount;
    else if (tx.drinkType === "photo") vault.photo += tx.amount;
  }
  return vault;
}

export async function getBankFeed(groupId: string, take = 30) {
  return prisma.drinkBankTransaction.findMany({
    where: { groupId },
    include: {
      user: { select: { displayName: true, birthYear: true, avatarUrl: true } },
      match: {
        include: {
          homeTeam: { select: { shortName: true, name: true } },
          awayTeam: { select: { shortName: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export type MemberContribution = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  vault: DrinkUnit;
  total: number;
  /** Units still needed to reach the equal share (floor of group total / members). */
  stillDue: number;
  /** personal − average (negative = below fair share). */
  delta: number;
  recentPhotos: string[];
};

/** Per-member vault breakdown so the group sees who paid what and who still owes. */
export async function getMemberContributions(
  groupId: string,
): Promise<{
  members: MemberContribution[];
  average: number;
  fairShare: number;
  total: number;
  memberCount: number;
}> {
  const [members, txs] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      include: {
        user: {
          select: { id: true, displayName: true, avatarUrl: true },
        },
      },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.drinkBankTransaction.findMany({
      where: { groupId },
      select: {
        userId: true,
        amount: true,
        drinkType: true,
        photoUrl: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const byUser = new Map<
    string,
    { vault: DrinkUnit; photos: string[] }
  >();

  for (const m of members) {
    byUser.set(m.userId, { vault: emptyVault(), photos: [] });
  }

  for (const tx of txs) {
    const row = byUser.get(tx.userId);
    if (!row) continue;
    if (tx.drinkType === "beer") row.vault.beer += tx.amount;
    else if (tx.drinkType === "soda") row.vault.soda += tx.amount;
    else if (tx.drinkType === "candy") row.vault.candy += tx.amount;
    else if (tx.drinkType === "photo") {
      row.vault.photo += tx.amount;
      if (tx.photoUrl && row.photos.length < 4) {
        row.photos.push(tx.photoUrl);
      }
    }
  }

  const memberCount = members.length;
  const total = [...byUser.values()].reduce(
    (sum, row) => sum + vaultTotal(row.vault),
    0,
  );
  const average = memberCount > 0 ? total / memberCount : 0;
  const fairShare = memberCount > 0 ? Math.floor(total / memberCount) : 0;

  const rows: MemberContribution[] = members.map((m) => {
    const data = byUser.get(m.userId) ?? {
      vault: emptyVault(),
      photos: [] as string[],
    };
    const personal = vaultTotal(data.vault);
    return {
      userId: m.userId,
      displayName: m.user.displayName,
      avatarUrl: m.user.avatarUrl,
      vault: data.vault,
      total: personal,
      stillDue: Math.max(0, fairShare - personal),
      delta: personal - average,
      recentPhotos: data.photos,
    };
  });

  rows.sort((a, b) => {
    if (b.stillDue !== a.stillDue) return b.stillDue - a.stillDue;
    if (a.total !== b.total) return a.total - b.total;
    return a.displayName.localeCompare(b.displayName, "de");
  });

  return { members: rows, average, fairShare, total, memberCount };
}

export async function getJackpotPreview(groupId: string) {
  const vault = await getVaultTotals(groupId);
  const total = vaultTotal(vault);
  const payout = previewJackpotPayout(total);
  const standings = await getGroupStandings(groupId);

  return {
    vault,
    total,
    payout,
    standings: standings.slice(0, 3).map((row, index) => ({
      ...row,
      rank: (index + 1) as 1 | 2 | 3,
      units: payout[index]?.units ?? 0,
    })),
  };
}

export type BankResult =
  | { ok: true; meta?: Record<string, number | string> }
  | {
      ok: false;
      error:
        | "forbidden"
        | "missing"
        | "limit"
        | "closed"
        | "notFound"
        | "notEligible"
        | "alreadyUsed"
        | "notLast"
        | "activeBounty"
        | "noTip"
        | "drinkType"
        | "photo";
    };

async function assertMember(groupId: string, userId: string) {
  return prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
}

async function assertDrinkTypeForUser(
  userId: string,
  drinkType: string,
): Promise<
  | { ok: true; drinkType: DrinkTypeValue }
  | { ok: false; error: "notFound" | "drinkType" }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { birthYear: true },
  });
  if (!user) return { ok: false, error: "notFound" };
  if (!isAllowedDrinkType(drinkType, isMinor(user.birthYear))) {
    return { ok: false, error: "drinkType" };
  }
  return { ok: true, drinkType };
}

export async function depositManual(input: {
  userId: string;
  groupId: string;
  drinkType: DrinkTypeValue;
  amount: number;
  photoUrl?: string | null;
}): Promise<BankResult> {
  if (!Number.isInteger(input.amount) || input.amount < 1 || input.amount > 20) {
    return { ok: false, error: "missing" };
  }
  if (!(await assertMember(input.groupId, input.userId))) {
    return { ok: false, error: "forbidden" };
  }

  const drinkCheck = await assertDrinkTypeForUser(
    input.userId,
    input.drinkType,
  );
  if (!drinkCheck.ok) return { ok: false, error: drinkCheck.error };

  if (drinkCheck.drinkType === "photo" && !input.photoUrl) {
    return { ok: false, error: "photo" };
  }

  await prisma.drinkBankTransaction.create({
    data: {
      groupId: input.groupId,
      userId: input.userId,
      amount: input.amount,
      drinkType: drinkCheck.drinkType,
      reason: "manual",
      photoUrl: input.photoUrl ?? null,
    },
  });

  return { ok: true };
}

export async function getBoosterStatus(input: {
  userId: string;
  groupId: string;
  season: string;
}) {
  const used = await prisma.boosterUsage.count({
    where: {
      userId: input.userId,
      groupId: input.groupId,
      season: input.season,
    },
  });
  return {
    used,
    remaining: Math.max(0, BOOSTER_LIMIT_PER_SEASON - used),
    limit: BOOSTER_LIMIT_PER_SEASON,
  };
}

export async function applyBooster(input: {
  userId: string;
  groupId: string;
  matchId: string;
  drinkType: DrinkTypeValue;
  season: string;
  photoUrl?: string | null;
}): Promise<BankResult> {
  if (!(await assertMember(input.groupId, input.userId))) {
    return { ok: false, error: "forbidden" };
  }

  const drinkCheck = await assertDrinkTypeForUser(
    input.userId,
    input.drinkType,
  );
  if (!drinkCheck.ok) return { ok: false, error: drinkCheck.error };
  if (drinkCheck.drinkType === "photo" && !input.photoUrl) {
    return { ok: false, error: "photo" };
  }

  const match = await prisma.match.findUnique({ where: { id: input.matchId } });
  if (!match) return { ok: false, error: "notFound" };
  if (!canTipMatch(match)) return { ok: false, error: "closed" };

  const existingBooster = await prisma.boosterUsage.findUnique({
    where: {
      userId_groupId_matchId: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
      },
    },
  });
  if (existingBooster) return { ok: false, error: "alreadyUsed" };

  const status = await getBoosterStatus({
    userId: input.userId,
    groupId: input.groupId,
    season: input.season,
  });
  if (status.remaining <= 0) return { ok: false, error: "limit" };

  const tip = await prisma.prediction.findUnique({
    where: {
      userId_groupId_matchId: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
      },
    },
  });
  if (!tip) return { ok: false, error: "noTip" };

  await prisma.$transaction(async (tx) => {
    const drinkTx = await tx.drinkBankTransaction.create({
      data: {
        groupId: input.groupId,
        userId: input.userId,
        amount: BOOSTER_COST,
        drinkType: drinkCheck.drinkType,
        reason: "booster",
        matchId: input.matchId,
        matchDay: match.matchDay,
        photoUrl: input.photoUrl ?? null,
      },
    });

    await tx.boosterUsage.create({
      data: {
        userId: input.userId,
        groupId: input.groupId,
        matchId: input.matchId,
        season: input.season,
        drinkTxId: drinkTx.id,
      },
    });

    await tx.prediction.update({
      where: { id: tip.id },
      data: { isBoosted: true },
    });
  });

  return { ok: true };
}

async function finishedMatchDays(season: string) {
  const finished = await prisma.match.findMany({
    where: { season, status: "FINISHED", matchDay: { not: null } },
    select: { matchDay: true },
    distinct: ["matchDay"],
    orderBy: { matchDay: "asc" },
  });
  return finished
    .map((m) => m.matchDay)
    .filter((d): d is number => d != null);
}

export async function getBailoutInfo(input: {
  userId: string;
  groupId: string;
  season: string;
}) {
  const used = await prisma.bailoutUsage.findUnique({
    where: {
      userId_groupId_season: {
        userId: input.userId,
        groupId: input.groupId,
        season: input.season,
      },
    },
  });

  const days = await finishedMatchDays(input.season);
  const finishedMatches = await prisma.match.findMany({
    where: { season: input.season, status: "FINISHED" },
    select: { id: true, matchDay: true },
  });

  const tipped = await prisma.prediction.findMany({
    where: {
      userId: input.userId,
      groupId: input.groupId,
      matchId: { in: finishedMatches.map((m) => m.id) },
    },
    select: { matchId: true },
  });
  const tippedSet = new Set(tipped.map((t) => t.matchId));
  const missed = finishedMatches.filter((m) => !tippedSet.has(m.id)).length;

  const standings = await getGroupStandings(input.groupId);
  const me = standings.find((s) => s.userId === input.userId);
  const avg =
    standings.length === 0
      ? 0
      : standings.reduce((sum, s) => sum + s.points, 0) / standings.length;

  const eligible =
    !used &&
    days.length >= 3 &&
    (missed >= 3 || (me?.points ?? 0) < avg);

  const dayOptions = await Promise.all(
    days.map(async (matchDay) => {
      const avgPoints = await averageBasePointsForMatchday({
        groupId: input.groupId,
        season: input.season,
        matchDay,
      });
      return { matchDay, avgPoints };
    }),
  );

  return {
    eligible,
    used: Boolean(used),
    missed,
    daysAvailable: dayOptions,
    cost: BAILOUT_COST,
  };
}

async function averageBasePointsForMatchday(input: {
  groupId: string;
  season: string;
  matchDay: number;
}) {
  const matches = await prisma.match.findMany({
    where: {
      season: input.season,
      matchDay: input.matchDay,
      status: "FINISHED",
      homeScore: { not: null },
      awayScore: { not: null },
    },
  });
  if (matches.length === 0) return 0;

  const members = await prisma.groupMember.findMany({
    where: { groupId: input.groupId },
    select: { userId: true },
  });
  if (members.length === 0) return 0;

  let total = 0;
  for (const member of members) {
    let memberDay = 0;
    for (const match of matches) {
      const tip = await prisma.prediction.findUnique({
        where: {
          userId_groupId_matchId: {
            userId: member.userId,
            groupId: input.groupId,
            matchId: match.id,
          },
        },
      });
      if (!tip) continue;
      memberDay += scorePrediction(
        tip.predictedHome,
        tip.predictedAway,
        match.homeScore!,
        match.awayScore!,
      );
    }
    total += memberDay;
  }

  return Math.round(total / members.length);
}

export async function useBailout(input: {
  userId: string;
  groupId: string;
  season: string;
  matchDay: number;
  drinkType: DrinkTypeValue;
  photoUrl?: string | null;
}): Promise<BankResult> {
  const info = await getBailoutInfo(input);
  if (!info.eligible) return { ok: false, error: "notEligible" };
  if (info.used) return { ok: false, error: "alreadyUsed" };

  const option = info.daysAvailable.find((d) => d.matchDay === input.matchDay);
  if (!option) return { ok: false, error: "notFound" };

  const drinkCheck = await assertDrinkTypeForUser(
    input.userId,
    input.drinkType,
  );
  if (!drinkCheck.ok) return { ok: false, error: drinkCheck.error };
  if (drinkCheck.drinkType === "photo" && !input.photoUrl) {
    return { ok: false, error: "photo" };
  }

  const pointsGranted = option.avgPoints;

  await prisma.$transaction(async (tx) => {
    const drinkTx = await tx.drinkBankTransaction.create({
      data: {
        groupId: input.groupId,
        userId: input.userId,
        amount: BAILOUT_COST,
        drinkType: drinkCheck.drinkType,
        reason: "bailout",
        matchDay: input.matchDay,
        photoUrl: input.photoUrl ?? null,
      },
    });

    await tx.bailoutUsage.create({
      data: {
        userId: input.userId,
        groupId: input.groupId,
        season: input.season,
        matchDay: input.matchDay,
        pointsGranted,
        drinkTxId: drinkTx.id,
      },
    });
  });

  return { ok: true, meta: { pointsGranted } };
}

/** Bailout points are tracked separately; include in standings. */
export async function getBailoutPointsByUser(groupId: string, season: string) {
  const rows = await prisma.bailoutUsage.findMany({
    where: { groupId, season },
    select: { userId: true, pointsGranted: true },
  });
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.userId, (map.get(row.userId) ?? 0) + row.pointsGranted);
  }
  return map;
}

export async function getBountyPointsByUser(groupId: string) {
  const claims = await prisma.bountyClaim.findMany({
    where: { bounty: { groupId } },
    select: { userId: true, pointsGranted: true },
  });
  const map = new Map<string, number>();
  for (const claim of claims) {
    map.set(
      claim.userId,
      (map.get(claim.userId) ?? 0) + claim.pointsGranted,
    );
  }
  return map;
}

export async function startBounty(input: {
  userId: string;
  groupId: string;
  matchDay: number;
  drinkType: DrinkTypeValue;
  photoUrl?: string | null;
}): Promise<BankResult> {
  if (!(await assertMember(input.groupId, input.userId))) {
    return { ok: false, error: "forbidden" };
  }

  const drinkCheck = await assertDrinkTypeForUser(
    input.userId,
    input.drinkType,
  );
  if (!drinkCheck.ok) return { ok: false, error: drinkCheck.error };
  if (drinkCheck.drinkType === "photo" && !input.photoUrl) {
    return { ok: false, error: "photo" };
  }

  const standings = await getGroupStandings(input.groupId);
  if (standings.length === 0) return { ok: false, error: "notEligible" };
  const last = standings[standings.length - 1];
  if (last?.userId !== input.userId) return { ok: false, error: "notLast" };

  const existing = await prisma.bounty.findFirst({
    where: {
      groupId: input.groupId,
      matchDay: input.matchDay,
      status: "active",
    },
  });
  if (existing) return { ok: false, error: "activeBounty" };

  await prisma.$transaction(async (tx) => {
    const drinkTx = await tx.drinkBankTransaction.create({
      data: {
        groupId: input.groupId,
        userId: input.userId,
        amount: BOUNTY_COST,
        drinkType: drinkCheck.drinkType,
        reason: "bounty",
        matchDay: input.matchDay,
        photoUrl: input.photoUrl ?? null,
      },
    });

    await tx.bounty.create({
      data: {
        groupId: input.groupId,
        matchDay: input.matchDay,
        createdBy: input.userId,
        status: "active",
        drinkTxId: drinkTx.id,
      },
    });
  });

  return { ok: true };
}

export async function listActiveBounties(groupId: string) {
  return prisma.bounty.findMany({
    where: { groupId, status: "active" },
    include: {
      creator: { select: { displayName: true, avatarUrl: true } },
    },
    orderBy: { matchDay: "asc" },
  });
}

export async function resolveBountiesForMatchday(input: {
  groupId: string;
  season: string;
  matchDay: number;
}) {
  const bounty = await prisma.bounty.findFirst({
    where: {
      groupId: input.groupId,
      matchDay: input.matchDay,
      status: "active",
    },
  });
  if (!bounty) return { resolved: false };

  const matches = await prisma.match.findMany({
    where: {
      season: input.season,
      matchDay: input.matchDay,
    },
  });
  if (matches.length === 0 || matches.some((m) => m.status !== "FINISHED")) {
    return { resolved: false };
  }

  const standings = await getGroupStandings(input.groupId);
  const leaderId = standings[0]?.userId;
  if (!leaderId) {
    await prisma.bounty.update({
      where: { id: bounty.id },
      data: { status: "expired" },
    });
    return { resolved: true };
  }

  const dayPoints = new Map<string, number>();
  for (const match of matches) {
    const tips = await prisma.prediction.findMany({
      where: { groupId: input.groupId, matchId: match.id },
    });
    for (const tip of tips) {
      const base = scorePrediction(
        tip.predictedHome,
        tip.predictedAway,
        match.homeScore ?? 0,
        match.awayScore ?? 0,
      );
      dayPoints.set(tip.userId, (dayPoints.get(tip.userId) ?? 0) + base);
    }
  }

  const leaderDay = dayPoints.get(leaderId) ?? 0;
  const winners = [...dayPoints.entries()].filter(
    ([userId, points]) => userId !== leaderId && points > leaderDay,
  );

  await prisma.$transaction(async (tx) => {
    for (const [userId] of winners) {
      await tx.bountyClaim.create({
        data: {
          bountyId: bounty.id,
          userId,
          pointsGranted: 1,
        },
      });
    }
    await tx.bounty.update({
      where: { id: bounty.id },
      data: { status: winners.length > 0 ? "claimed" : "expired" },
    });
  });

  return { resolved: true, winners: winners.length };
}
