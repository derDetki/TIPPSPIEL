import { cn } from "@/lib/utils";

const PALETTE = [
  "bg-[#1a3a5c] text-gold-400",
  "bg-[#2a1f4d] text-silver-200",
  "bg-[#14352f] text-gold-300",
  "bg-[#3a2418] text-gold-400",
  "bg-[#1f2a44] text-silver-200",
  "bg-[#2c1830] text-gold-300",
] as const;

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function colorForKey(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length]!;
}

const SIZE_CLASS = {
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
} as const;

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
}) {
  const initials = initialsFromName(name);
  const tone = colorForKey(name || initials);

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-gold-500/25",
          SIZE_CLASS[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden={name ? undefined : true}
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ring-1 ring-gold-500/20",
        SIZE_CLASS[size],
        tone,
        className,
      )}
    >
      {initials}
    </span>
  );
}
