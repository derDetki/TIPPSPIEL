"use client";

import { useState } from "react";

export function CopyInviteButton({
  value,
  copiedLabel,
  copyLabel,
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          // ignore
        }
      }}
      className="rounded-md border border-gold-500/30 px-3 py-1.5 text-xs text-gold-400 hover:bg-night-700/50"
    >
      {copied ? copiedLabel : copyLabel}
    </button>
  );
}
