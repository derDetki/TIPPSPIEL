"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import {
  deactivateUser,
  deleteUserPermanently,
  loginUser,
  logoutUser,
  registerUser,
} from "@/lib/auth/service";
import { clearUserAvatar, updateUserAvatar } from "@/lib/auth/avatar";
import { updateUserPreferences } from "@/lib/auth/preferences";
import { getSession } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function safeNextPath(raw: string) {
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//")) return null;
  if (raw.includes("://")) return null;
  return raw;
}

export async function loginAction(formData: FormData) {
  const locale = await getLocale();
  const next = safeNextPath(formString(formData, "next"));
  const result = await loginUser({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });

  if (!result.ok) {
    const nextQs = next ? `&next=${encodeURIComponent(next)}` : "";
    redirect({ href: `/login?error=${result.error}${nextQs}`, locale });
    return;
  }

  if (next) {
    redirect({ href: next, locale });
    return;
  }

  redirect({
    href: result.reactivated ? "/dashboard?reactivated=1" : "/dashboard",
    locale: result.user.preferredLocale || locale,
  });
}

export async function registerAction(formData: FormData) {
  const locale = await getLocale();
  const next = safeNextPath(formString(formData, "next"));
  const birthYear = Number.parseInt(formString(formData, "birthYear"), 10);
  const result = await registerUser({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
    displayName: formString(formData, "displayName"),
    birthYear: Number.isFinite(birthYear) ? birthYear : NaN,
    preferredLocale: locale,
  });

  if (!result.ok) {
    const nextQs = next ? `&next=${encodeURIComponent(next)}` : "";
    redirect({ href: `/register?error=${result.error}${nextQs}`, locale });
    return;
  }

  if (next) {
    redirect({ href: next, locale });
    return;
  }

  redirect({
    href: result.reactivated ? "/dashboard?reactivated=1" : "/dashboard",
    locale: result.user.preferredLocale || locale,
  });
}

export async function logoutAction() {
  const locale = await getLocale();
  await logoutUser();
  redirect({ href: "/", locale });
}

export async function deactivateAction() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }
  await deactivateUser(session.userId);
  redirect({ href: "/login?deactivated=1", locale });
}

export async function deleteAccountAction() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }
  await deleteUserPermanently(session.userId);
  redirect({ href: "/?deleted=1", locale });
}

export async function updateAvatarAction(formData: FormData) {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }

  const file = formData.get("avatar");
  const result = await updateUserAvatar({
    userId: session.userId,
    file: file instanceof File ? file : null,
  });

  if (!result.ok) {
    redirect({ href: `/profile?error=${result.error}`, locale });
    return;
  }

  revalidatePath(`/${locale}/profile`);
  redirect({ href: "/profile?avatar=1", locale });
}

export async function removeAvatarAction() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }

  await clearUserAvatar(session.userId);
  revalidatePath(`/${locale}/profile`);
  redirect({ href: "/profile?avatarRemoved=1", locale });
}

export async function updatePreferencesAction(formData: FormData) {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }

  const preferredLocale = formString(formData, "preferredLocale");
  const themeId = formString(formData, "themeId");

  const result = await updateUserPreferences({
    userId: session.userId,
    preferredLocale: preferredLocale || undefined,
    themeId: themeId || undefined,
  });

  if (!result.ok) {
    redirect({ href: `/profile?error=${result.error}`, locale });
    return;
  }

  const targetLocale = result.preferredLocale;
  revalidatePath(`/${targetLocale}/profile`);
  redirect({ href: "/profile?prefs=1", locale: targetLocale });
}
