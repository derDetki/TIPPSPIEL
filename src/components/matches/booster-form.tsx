"use client";

import { useState } from "react";
import { boosterAction } from "@/app/actions/bank";

type Option = { value: string; label: string };

export function BoosterForm({
  matchId,
  options,
  defaultType,
  boostLabel,
  photoLabel,
  photoHint,
  boostLeftLabel,
  remaining,
}: {
  matchId: string;
  options: Option[];
  defaultType: string;
  boostLabel: string;
  photoLabel: string;
  photoHint: string;
  boostLeftLabel: string;
  remaining: number;
}) {
  const [drinkType, setDrinkType] = useState(defaultType);

  return (
    <form
      action={boosterAction}
      encType="multipart/form-data"
      className="mt-3 flex flex-wrap items-end gap-2"
    >
      <input type="hidden" name="matchId" value={matchId} />
      <label className="space-y-1">
        <select
          name="drinkType"
          value={drinkType}
          onChange={(e) => setDrinkType(e.target.value)}
          className="rounded-md border border-gold-500/20 bg-night-800 px-2 py-1.5 text-xs"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      {drinkType === "photo" ? (
        <label className="space-y-1">
          <span className="sr-only">{photoLabel}</span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
            className="max-w-[12rem] text-xs text-silver-300 file:mr-2 file:rounded-md file:border-0 file:bg-gold-500/20 file:px-2 file:py-1 file:text-gold-400"
          />
          <span className="block text-[10px] text-muted">{photoHint}</span>
        </label>
      ) : null}
      <button
        type="submit"
        className="rounded-md border border-gold-500/30 px-3 py-1.5 text-xs text-gold-400 hover:bg-night-700/50"
      >
        {boostLabel} ({boostLeftLabel}: {remaining})
      </button>
    </form>
  );
}
