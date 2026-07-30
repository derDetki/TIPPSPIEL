"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import {
  applyBooster,
  depositManual,
  startBounty,
  useBailout,
  type DrinkTypeValue,
} from "@/lib/bank/service";
import { saveFunnyPhoto } from "@/lib/uploads/photo";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formInt(formData: FormData, key: string) {
  const n = Number.parseInt(formString(formData, key), 10);
  return Number.isFinite(n) ? n : NaN;
}

function formDrinkType(formData: FormData): DrinkTypeValue {
  const raw = formString(formData, "drinkType");
  if (raw === "soda" || raw === "candy" || raw === "photo" || raw === "beer") {
    return raw;
  }
  return "beer";
}

function formFile(formData: FormData, key: string) {
  const value = formData.get(key);
  return value instanceof File ? value : null;
}

async function requireUser() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return null;
  }
  return { session, locale };
}

async function activeGroup(userId: string) {
  const groupId = await getActiveGroupId(userId);
  if (!groupId) return null;
  const groups = await listUserGroups(userId);
  return groups.find((g) => g.id === groupId) ?? null;
}

async function resolvePhotoUrl(
  formData: FormData,
  userId: string,
  drinkType: DrinkTypeValue,
  redirectBase: string,
  locale: string,
) {
  if (drinkType !== "photo") return { ok: true as const, photoUrl: null };

  const uploaded = await saveFunnyPhoto(formFile(formData, "photo"), userId);
  if (!uploaded.ok) {
    redirect({
      href: `${redirectBase}?error=photo`,
      locale,
    });
    return { ok: false as const, photoUrl: null };
  }
  return { ok: true as const, photoUrl: uploaded.url };
}

export async function depositAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const type = formDrinkType(formData);
  const photo = await resolvePhotoUrl(
    formData,
    ctx.session.userId,
    type,
    "/bank",
    ctx.locale,
  );
  if (!photo.ok) return;

  const result = await depositManual({
    userId: ctx.session.userId,
    groupId: group.id,
    drinkType: type,
    amount: type === "photo" ? 1 : formInt(formData, "amount"),
    photoUrl: photo.photoUrl,
  });

  if (!result.ok) {
    redirect({ href: `/bank?error=${result.error}`, locale: ctx.locale });
    return;
  }
  redirect({ href: "/bank?deposited=1", locale: ctx.locale });
}

export async function boosterAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const matchId = formString(formData, "matchId");
  const type = formDrinkType(formData);
  const photo = await resolvePhotoUrl(
    formData,
    ctx.session.userId,
    type,
    "/matches",
    ctx.locale,
  );
  if (!photo.ok) return;

  const result = await applyBooster({
    userId: ctx.session.userId,
    groupId: group.id,
    matchId,
    drinkType: type,
    season: group.season,
    photoUrl: photo.photoUrl,
  });

  if (!result.ok) {
    redirect({ href: `/matches?error=${result.error}`, locale: ctx.locale });
    return;
  }
  redirect({ href: `/matches?boosted=1#match-${matchId}`, locale: ctx.locale });
}

export async function bailoutAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const type = formDrinkType(formData);
  const photo = await resolvePhotoUrl(
    formData,
    ctx.session.userId,
    type,
    "/bank",
    ctx.locale,
  );
  if (!photo.ok) return;

  const result = await useBailout({
    userId: ctx.session.userId,
    groupId: group.id,
    season: group.season,
    matchDay: formInt(formData, "matchDay"),
    drinkType: type,
    photoUrl: photo.photoUrl,
  });

  if (!result.ok) {
    redirect({ href: `/bank?error=${result.error}`, locale: ctx.locale });
    return;
  }
  redirect({
    href: `/bank?bailout=1&points=${result.meta?.pointsGranted ?? 0}`,
    locale: ctx.locale,
  });
}

export async function bountyAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;
  const group = await activeGroup(ctx.session.userId);
  if (!group) {
    redirect({ href: "/groups", locale: ctx.locale });
    return;
  }

  const type = formDrinkType(formData);
  const photo = await resolvePhotoUrl(
    formData,
    ctx.session.userId,
    type,
    "/bank",
    ctx.locale,
  );
  if (!photo.ok) return;

  const result = await startBounty({
    userId: ctx.session.userId,
    groupId: group.id,
    matchDay: formInt(formData, "matchDay"),
    drinkType: type,
    photoUrl: photo.photoUrl,
  });

  if (!result.ok) {
    redirect({ href: `/bank?error=${result.error}`, locale: ctx.locale });
    return;
  }
  redirect({ href: "/bank?bounty=1", locale: ctx.locale });
}
