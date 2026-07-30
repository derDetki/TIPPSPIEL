"use client";

import { useState } from "react";

type Option = { value: string; label: string };

export function ContributionFields({
  options,
  amountLabel,
  photoLabel,
  photoHint,
  typeLabel,
  defaultType,
  hideAmount = false,
}: {
  options: Option[];
  amountLabel: string;
  photoLabel: string;
  photoHint: string;
  typeLabel: string;
  defaultType: string;
  hideAmount?: boolean;
}) {
  const [drinkType, setDrinkType] = useState(defaultType);
  const isPhoto = drinkType === "photo";

  return (
    <div className="space-y-3">
      <label className="block space-y-1">
        <span className="text-xs text-muted">{typeLabel}</span>
        <select
          name="drinkType"
          value={drinkType}
          onChange={(e) => setDrinkType(e.target.value)}
          className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      {isPhoto ? (
        <label className="block space-y-1">
          <span className="text-xs text-muted">{photoLabel}</span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
            className="block w-full text-sm text-silver-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-500/20 file:px-3 file:py-2 file:text-gold-400"
          />
          <span className="block text-xs text-muted">{photoHint}</span>
        </label>
      ) : hideAmount ? null : (
        <label className="block space-y-1">
          <span className="text-xs text-muted">{amountLabel}</span>
          <input
            name="amount"
            type="number"
            min={1}
            max={20}
            defaultValue={1}
            required
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
          />
        </label>
      )}
    </div>
  );
}
