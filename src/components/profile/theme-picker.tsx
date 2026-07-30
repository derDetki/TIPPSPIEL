"use client";

import { THEME_IDS, THEME_META, type ThemeId } from "@/lib/themes";

export function ThemePicker({
  name,
  value,
  labels,
}: {
  name: string;
  value: ThemeId;
  labels: Record<ThemeId, string>;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEME_IDS.map((id) => {
          const [a, b] = THEME_META[id].swatch;
          return (
            <label
              key={id}
              className={`cursor-pointer rounded-md border p-2 transition ${
                value === id
                  ? "border-gold-500 bg-gold-500/10"
                  : "border-gold-500/15 hover:border-gold-500/40"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={id}
                defaultChecked={value === id}
                className="sr-only"
              />
              <span
                className="mb-2 flex h-8 overflow-hidden rounded"
                aria-hidden
              >
                <span className="w-1/2" style={{ background: a }} />
                <span className="w-1/2" style={{ background: b }} />
              </span>
              <span className="block text-xs leading-snug text-silver-300">
                {labels[id]}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
