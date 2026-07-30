export const JACKPOT_SHARES = {
  first: 0.6,
  second: 0.3,
  third: 0.1,
} as const;

export const BOOSTER_LIMIT_PER_SEASON = 2;
export const BAILOUT_COST = 2;
export const BOUNTY_COST = 1;
export const BOOSTER_COST = 1;

export type DrinkTypeValue = "beer" | "soda" | "candy" | "photo";

export type DrinkUnit = {
  beer: number;
  soda: number;
  candy: number;
  photo: number;
};

export function emptyVault(): DrinkUnit {
  return { beer: 0, soda: 0, candy: 0, photo: 0 };
}

export function vaultTotal(vault: DrinkUnit): number {
  return vault.beer + vault.soda + vault.candy + vault.photo;
}

export function allowedDrinkTypes(isMinorUser: boolean): DrinkTypeValue[] {
  return isMinorUser ? ["candy", "photo"] : ["beer", "soda"];
}

export function isAllowedDrinkType(
  drinkType: string,
  isMinorUser: boolean,
): drinkType is DrinkTypeValue {
  return allowedDrinkTypes(isMinorUser).includes(drinkType as DrinkTypeValue);
}

/** Integer payout preview: 60/30/10, remainder to higher ranks. */
export function previewJackpotPayout(
  totalUnits: number,
): { rank: 1 | 2 | 3; units: number }[] {
  if (totalUnits <= 0) {
    return [
      { rank: 1, units: 0 },
      { rank: 2, units: 0 },
      { rank: 3, units: 0 },
    ];
  }

  const first = Math.floor(totalUnits * JACKPOT_SHARES.first);
  const second = Math.floor(totalUnits * JACKPOT_SHARES.second);
  const third = Math.floor(totalUnits * JACKPOT_SHARES.third);
  let remainder = totalUnits - first - second - third;

  const units = [first, second, third] as [number, number, number];
  let i = 0;
  while (remainder > 0) {
    units[i % 3] += 1;
    remainder -= 1;
    i += 1;
  }

  return [
    { rank: 1, units: units[0] },
    { rank: 2, units: units[1] },
    { rank: 3, units: units[2] },
  ];
}
