"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import {
  createGroup,
  joinGroupByCode,
  leaveGroup,
  dissolveGroup,
  removeMember,
  promoteMember,
  regenerateInviteCode,
  setActiveGroupCookie,
  switchActiveGroup,
} from "@/lib/groups/service";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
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

export async function createGroupAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const result = await createGroup({
    userId: ctx.session.userId,
    name: formString(formData, "name"),
  });

  if (!result.ok) {
    redirect({ href: `/groups?error=${result.error}`, locale: ctx.locale });
    return;
  }

  await setActiveGroupCookie(result.groupId);
  redirect({ href: `/groups/${result.groupId}?created=1`, locale: ctx.locale });
}

export async function joinGroupAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const result = await joinGroupByCode({
    userId: ctx.session.userId,
    inviteCode: formString(formData, "inviteCode"),
  });

  if (!result.ok) {
    if (result.error === "alreadyMember" && result.groupId) {
      await setActiveGroupCookie(result.groupId);
      redirect({
        href: `/groups/${result.groupId}?already=1`,
        locale: ctx.locale,
      });
      return;
    }
    redirect({ href: `/groups?error=${result.error}`, locale: ctx.locale });
    return;
  }

  await setActiveGroupCookie(result.groupId);
  redirect({ href: `/groups/${result.groupId}?joined=1`, locale: ctx.locale });
}

export async function leaveGroupAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const result = await leaveGroup({
    userId: ctx.session.userId,
    groupId,
  });

  if (!result.ok) {
    redirect({
      href: `/groups/${groupId}?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({ href: "/groups?left=1", locale: ctx.locale });
}

export async function switchGroupAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const result = await switchActiveGroup({
    userId: ctx.session.userId,
    groupId,
  });

  if (!result.ok) {
    redirect({ href: `/groups?error=${result.error}`, locale: ctx.locale });
    return;
  }

  await setActiveGroupCookie(result.groupId);
  const returnTo = formString(formData, "returnTo") || "/dashboard";
  redirect({ href: returnTo, locale: ctx.locale });
}

export async function regenerateInviteAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const result = await regenerateInviteCode({
    userId: ctx.session.userId,
    groupId,
  });

  if (!result.ok) {
    redirect({
      href: `/groups/${groupId}?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({
    href: `/groups/${groupId}?inviteRenewed=1`,
    locale: ctx.locale,
  });
}

export async function dissolveGroupAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const result = await dissolveGroup({
    userId: ctx.session.userId,
    groupId,
  });

  if (!result.ok) {
    redirect({
      href: `/groups/${groupId}?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({ href: "/groups?dissolved=1", locale: ctx.locale });
}

export async function removeMemberAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const memberUserId = formString(formData, "memberUserId");
  const result = await removeMember({
    adminUserId: ctx.session.userId,
    groupId,
    memberUserId,
  });

  if (!result.ok) {
    redirect({
      href: `/groups/${groupId}?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({
    href: `/groups/${groupId}?memberRemoved=1`,
    locale: ctx.locale,
  });
}

export async function promoteMemberAction(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx) return;

  const groupId = formString(formData, "groupId");
  const memberUserId = formString(formData, "memberUserId");
  const result = await promoteMember({
    adminUserId: ctx.session.userId,
    groupId,
    memberUserId,
  });

  if (!result.ok) {
    redirect({
      href: `/groups/${groupId}?error=${result.error}`,
      locale: ctx.locale,
    });
    return;
  }

  redirect({
    href: `/groups/${groupId}?promoted=1`,
    locale: ctx.locale,
  });
}
