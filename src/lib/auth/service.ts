import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isValidBirthYear } from "@/lib/auth/age";
import { isMinor } from "@/lib/auth/age";
import {
  clearSessionCookie,
  setSessionCookie,
  type SessionUser,
} from "@/lib/auth/session";
import { setThemeCookie } from "@/lib/auth/preferences";
import { resolveThemeId } from "@/lib/themes";
import { clearActiveGroupCookie } from "@/lib/groups/service";

const SALT_ROUNDS = 10;

export type AuthResult =
  | { ok: true; user: SessionUser; reactivated: boolean }
  | {
      ok: false;
      error: "invalid" | "exists" | "weak" | "missing" | "birthYear";
    };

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
    themeId: user.themeId || "cl-night",
  };
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
  birthYear: number;
  preferredLocale?: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const password = input.password;
  const birthYear = input.birthYear;

  if (!email || !displayName || !password) {
    return { ok: false, error: "missing" };
  }
  if (!isValidBirthYear(birthYear)) {
    return { ok: false, error: "birthYear" };
  }
  if (password.length < 8) {
    return { ok: false, error: "weak" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (existing.deactivatedAt) {
      const valid = await bcrypt.compare(password, existing.passwordHash);
      if (!valid) return { ok: false, error: "exists" };

      const user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          deactivatedAt: null,
          displayName,
          birthYear,
          preferredLocale: input.preferredLocale ?? existing.preferredLocale,
        },
      });
      const session = toSessionUser(user);
      await setSessionCookie(session);
      await setThemeCookie(resolveThemeId(user.themeId));
      return { ok: true, user: session, reactivated: true };
    }

    return { ok: false, error: "exists" };
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName,
      birthYear,
      preferredLocale: input.preferredLocale ?? "de",
    },
  });

  const session = toSessionUser(user);
  await setSessionCookie(session);
  await setThemeCookie(resolveThemeId(user.themeId));
  return { ok: true, user: session, reactivated: false };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    return { ok: false, error: "missing" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { ok: false, error: "invalid" };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { ok: false, error: "invalid" };

  let reactivated = false;
  let active = user;

  if (user.deactivatedAt) {
    active = await prisma.user.update({
      where: { id: user.id },
      data: { deactivatedAt: null },
    });
    reactivated = true;
  }

  const session = toSessionUser(active);
  await setSessionCookie(session);
  await setThemeCookie(resolveThemeId(active.themeId));
  return { ok: true, user: session, reactivated };
}

export async function logoutUser() {
  await clearSessionCookie();
}

export async function deactivateUser(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { deactivatedAt: new Date() },
  });
  await clearSessionCookie();
}

/** Hard-delete: removes the user and personal data (cascade). */
export async function deleteUserPermanently(userId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: {
      group: {
        include: {
          members: { orderBy: { joinedAt: "asc" } },
        },
      },
    },
  });

  await prisma.$transaction(async (tx) => {
    for (const membership of memberships) {
      const others = membership.group.members.filter((m) => m.userId !== userId);
      if (others.length === 0) {
        await tx.group.delete({ where: { id: membership.groupId } });
        continue;
      }

      if (membership.role === "admin") {
        const otherAdmins = others.filter((m) => m.role === "admin");
        if (otherAdmins.length === 0) {
          const promote = others[0]!;
          await tx.groupMember.update({
            where: { id: promote.id },
            data: { role: "admin" },
          });
        }
      }

      await tx.groupMember.delete({ where: { id: membership.id } });
    }

    await tx.user.delete({ where: { id: userId } });
  });

  await clearActiveGroupCookie();
  await clearSessionCookie();
}
