"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

const SIZE_PX = {
  xs: 22,
  sm: 32,
  md: 44,
  lg: 56,
  xl: 72,
} as const;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 3).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function isSvgUrl(url: string) {
  try {
    const path = new URL(url).pathname.toLowerCase();
    return path.endsWith(".svg");
  } catch {
    return url.toLowerCase().includes(".svg");
  }
}

export function TeamCrest({
  teamName,
  crestUrl,
  size = "md",
  className,
}: {
  teamName: string;
  crestUrl?: string | null;
  size?: keyof typeof SIZE_PX;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const px = SIZE_PX[size];
  const label = initials(teamName);
  const showImage = Boolean(crestUrl) && !failed;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-night-800 ring-1 ring-gold-500/20",
        className,
      )}
      style={{ width: px, height: px }}
      title={teamName}
    >
      {showImage ? (
        <Image
          src={crestUrl!}
          alt={teamName}
          width={px}
          height={px}
          className="object-contain p-[2px]"
          unoptimized={isSvgUrl(crestUrl!)}
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-night-700 to-night-900 font-bold tracking-wide text-gold-400"
          style={{ fontSize: Math.max(11, Math.round(px * 0.34)) }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
