export const THEME_IDS = [
  "cl-night",
  "emerald-pitch",
  "crimson-stadium",
  "ocean-teal",
  "midnight-copper",
  "arctic-frost",
  "slate-silver",
  "sunset-amber",
  "royal-navy",
  "matchday-green",
  "ivory-classic",
  "obsidian-gold",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = "cl-night";

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return !!value && (THEME_IDS as readonly string[]).includes(value);
}

export function resolveThemeId(value: string | null | undefined): ThemeId {
  return isThemeId(value) ? value : DEFAULT_THEME;
}

/** Display metadata for settings UI (labels via i18n keys). */
export const THEME_META: Record<
  ThemeId,
  { swatch: [string, string]; tone: "dark" | "light" }
> = {
  "cl-night": { swatch: ["#0b1426", "#c9a227"], tone: "dark" },
  "emerald-pitch": { swatch: ["#071a12", "#3dd68c"], tone: "dark" },
  "crimson-stadium": { swatch: ["#1a0a0c", "#e85d5d"], tone: "dark" },
  "ocean-teal": { swatch: ["#06181c", "#2ec4b6"], tone: "dark" },
  "midnight-copper": { swatch: ["#120c08", "#d4894c"], tone: "dark" },
  "arctic-frost": { swatch: ["#0d1520", "#7eb6ff"], tone: "dark" },
  "slate-silver": { swatch: ["#12151a", "#aeb7c2"], tone: "dark" },
  "sunset-amber": { swatch: ["#1a1008", "#f0a202"], tone: "dark" },
  "royal-navy": { swatch: ["#0a1628", "#5b8def"], tone: "dark" },
  "matchday-green": { swatch: ["#0c1a0f", "#8fd14f"], tone: "dark" },
  "ivory-classic": { swatch: ["#f3f1ea", "#1e3a5f"], tone: "light" },
  "obsidian-gold": { swatch: ["#050505", "#f5d76e"], tone: "dark" },
};
