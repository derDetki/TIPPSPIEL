"use server";

import { getSession } from "@/lib/auth/session";
import { updateUserPreferences } from "@/lib/auth/preferences";
import { locales, type Locale } from "@/i18n/routing";

export async function persistLocaleAction(locale: string) {
  if (!(locales as readonly string[]).includes(locale)) return;
  const session = await getSession();
  if (!session) return;
  await updateUserPreferences({
    userId: session.userId,
    preferredLocale: locale as Locale,
  });
}
