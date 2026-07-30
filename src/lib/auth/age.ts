/** Age of majority for drink vs kids vault contributions. */
export const ADULT_AGE = 18;

export function ageFromBirthYear(
  birthYear: number,
  now = new Date(),
): number {
  return now.getFullYear() - birthYear;
}

export function isMinor(birthYear: number, now = new Date()): boolean {
  return ageFromBirthYear(birthYear, now) < ADULT_AGE;
}

export function isValidBirthYear(birthYear: number, now = new Date()): boolean {
  const year = now.getFullYear();
  return (
    Number.isInteger(birthYear) &&
    birthYear >= year - 120 &&
    birthYear <= year
  );
}
