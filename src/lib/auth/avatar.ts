import { deleteLocalUpload, saveAvatarImage } from "@/lib/uploads/photo";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, type SessionUser } from "@/lib/auth/session";
import { isMinor } from "@/lib/auth/age";
import { resolveThemeId } from "@/lib/themes";
import { setThemeCookie } from "@/lib/auth/preferences";

export type AvatarResult =
  | { ok: true; avatarUrl: string | null }
  | { ok: false; error: "missing" | "type" | "size" | "notFound" };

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

export async function updateUserAvatar(input: {
  userId: string;
  file: File | null;
}): Promise<AvatarResult> {
  const user = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!user) return { ok: false, error: "notFound" };

  const uploaded = await saveAvatarImage(input.file, input.userId);
  if (!uploaded.ok) return uploaded;

  const previous = user.avatarUrl;
  const updated = await prisma.user.update({
    where: { id: input.userId },
    data: { avatarUrl: uploaded.url },
  });

  await deleteLocalUpload(previous);
  await setSessionCookie(toSessionUser(updated));
  await setThemeCookie(resolveThemeId(updated.themeId));

  return { ok: true, avatarUrl: updated.avatarUrl };
}

export async function clearUserAvatar(userId: string): Promise<AvatarResult> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { ok: false, error: "notFound" };

  const previous = user.avatarUrl;
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: null },
  });

  await deleteLocalUpload(previous);
  await setSessionCookie(toSessionUser(updated));
  await setThemeCookie(resolveThemeId(updated.themeId));

  return { ok: true, avatarUrl: null };
}

export async function getUserPublicProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      email: true,
      birthYear: true,
      preferredLocale: true,
      themeId: true,
    },
  });
}
