export const CHAMP_POINTS = 10;
export const FINALIST_POINTS = 3;
export const ADVANCE_POINTS = 1;

const KO_STAGE_MARKERS = [
  "LAST_16",
  "ROUND_OF_16",
  "QUARTER",
  "SEMI",
  "FINAL",
  "PLAYOFF",
  "KNOCKOUT",
];

export function isKnockoutStage(stage: string | null | undefined): boolean {
  if (!stage) return false;
  const upper = stage.toUpperCase();
  return KO_STAGE_MARKERS.some((marker) => upper.includes(marker));
}

export function isFinalStage(stage: string | null | undefined): boolean {
  if (!stage) return false;
  const upper = stage.toUpperCase();
  if (upper.includes("SEMI") || upper.includes("QUARTER")) return false;
  return upper === "FINAL" || upper.endsWith("_FINAL") || upper.includes("FINAL");
}
