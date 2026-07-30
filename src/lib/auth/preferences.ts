import { prisma } from "@/lib/prisma";
import { setSessionCookie, type SessionUser } from "@/lib/auth/session";
import { isMinor } from "@/lib/auth/age";
import { locales, type Locale } from "@/i18n/routing";
import { isThemeId, resolveThemeId, type ThemeId } from "@/lib/themes";
import { cookies } from "next/headers";

export const THEME_COOKIE = "tippspiel_theme";

export type PreferencesResult =
  | { ok: true; preferredLocale: Locale; themeId: ThemeId }
  | { ok: false; error: "invalid" | "notFound" };

function toSessionUser(user: {
  id: string;
  email: string;
  displayName: string;
  preferredLocale: string;
  birthYear: number;
  avatarUrl: string | null;
  themeId: string;
}): SessionUser {
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    preferredLocale: user.preferredLocale,
    birthYear: user.birthYear,
    isMinor: isMinor(user.birthYear),
    avatarUrl: user.avatarUrl,
    themeId: resolveThemeId(user.themeId),
  };
}

export async function setThemeCookie(themeId: ThemeId) {
  const cookieStore = await cookies();
  cookieStore.set(THEME_COOKIE, themeId, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function getThemeCookie(): Promise<ThemeId | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(THEME_COOKIE)?.value;
  return raw && isThemeId(raw) ? raw : null;
}

function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export async function updateUserPreferences(input: {
  userId: string;
  preferredLocale?: string;
  themeId?: string;
}): Promise<PreferencesResult> {
  const user = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!user) return { ok: false, error: "notFound" };

  if (input.preferredLocale !== undefined && !isLocale(input.preferredLocale)) {
    return { ok: false, error: "invalid" };
  }
  if (input.themeId !== undefined && !isThemeId(input.themeId)) {
    return { ok: false, error: "invalid" };
  }

  const updated = await prisma.user.update({
    where: { id: input.userId },
    data: {
      ...(input.preferredLocale ? { preferredLocale: input.preferredLocale } : {}),
      ...(input.themeId ? { themeId: input.themeId } : {}),
    },
  });

  await setSessionCookie(toSessionUser(updated));
  await setThemeCookie(resolveThemeId(updated.themeId));

  return {
    ok: true,
    preferredLocale: updated.preferredLocale as Locale,
    themeId: resolveThemeId(updated.themeId),
  };
}
