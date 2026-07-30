import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";

export const ACTIVE_GROUP_COOKIE = "tippspiel_active_group";

export type GroupSummary = {
  id: string;
  name: string;
  inviteCode: string;
  season: string;
  role: "admin" | "member";
  memberCount: number;
};

function generateInviteCode() {
  // 8 chars, unambiguous alphabet
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[bytes[i]! % alphabet.length];
  }
  return code;
}

async function uniqueInviteCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const inviteCode = generateInviteCode();
    const existing = await prisma.group.findUnique({ where: { inviteCode } });
    if (!existing) return inviteCode;
  }
  throw new Error("Could not generate invite code");
}

export async function listUserGroups(userId: string): Promise<GroupSummary[]> {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: {
      group: {
        include: { _count: { select: { members: true } } },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  return memberships.map((m) => ({
    id: m.group.id,
    name: m.group.name,
    inviteCode: m.group.inviteCode,
    season: m.group.season,
    role: m.role,
    memberCount: m.group._count.members,
  }));
}

export async function getActiveGroupId(userId: string): Promise<string | null> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(ACTIVE_GROUP_COOKIE)?.value ?? null;
  const groups = await listUserGroups(userId);

  if (groups.length === 0) return null;

  if (fromCookie && groups.some((g) => g.id === fromCookie)) {
    return fromCookie;
  }

  return groups[0]!.id;
}

export async function setActiveGroupCookie(groupId: string) {
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_GROUP_COOKIE, groupId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function clearActiveGroupCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_GROUP_COOKIE);
}

export type GroupResult =
  | { ok: true; groupId: string }
  | {
      ok: false;
      error:
        | "missing"
        | "notFound"
        | "alreadyMember"
        | "forbidden"
        | "lastAdmin"
        | "cannotRemoveSelf";
      groupId?: string;
    };

export async function createGroup(input: {
  userId: string;
  name: string;
  season?: string;
}): Promise<GroupResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "missing" };

  const inviteCode = await uniqueInviteCode();
  const season = input.season?.trim() || "2025-26";

  const group = await prisma.group.create({
    data: {
      name,
      inviteCode,
      season,
      members: {
        create: {
          userId: input.userId,
          role: "admin",
        },
      },
      seasons: {
        create: {
          seasonLabel: season,
        },
      },
    },
  });

  return { ok: true, groupId: group.id };
}

export async function joinGroupByCode(input: {
  userId: string;
  inviteCode: string;
}): Promise<GroupResult> {
  const inviteCode = input.inviteCode.trim().toUpperCase();
  if (!inviteCode) return { ok: false, error: "missing" };

  const group = await prisma.group.findUnique({ where: { inviteCode } });
  if (!group) return { ok: false, error: "notFound" };

  const existing = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: group.id, userId: input.userId },
    },
  });
  if (existing) {
    return { ok: false, error: "alreadyMember", groupId: group.id };
  }

  await prisma.groupMember.create({
    data: {
      groupId: group.id,
      userId: input.userId,
      role: "member",
    },
  });

  return { ok: true, groupId: group.id };
}

export async function leaveGroup(input: {
  userId: string;
  groupId: string;
}): Promise<GroupResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "notFound" };

  if (membership.role === "admin") {
    const adminCount = await prisma.groupMember.count({
      where: { groupId: input.groupId, role: "admin" },
    });
    if (adminCount <= 1) {
      const memberCount = await prisma.groupMember.count({
        where: { groupId: input.groupId },
      });
      if (memberCount > 1) {
        return { ok: false, error: "lastAdmin" };
      }
    }
  }

  await prisma.groupMember.delete({ where: { id: membership.id } });

  const remaining = await prisma.groupMember.count({
    where: { groupId: input.groupId },
  });
  if (remaining === 0) {
    await prisma.group.delete({ where: { id: input.groupId } });
  }

  const active = await getActiveGroupId(input.userId);
  if (!active) {
    await clearActiveGroupCookie();
  }

  return { ok: true, groupId: input.groupId };
}

export async function switchActiveGroup(input: {
  userId: string;
  groupId: string;
}): Promise<GroupResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  return { ok: true, groupId: input.groupId };
}

export async function getGroupDetail(groupId: string, userId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    include: {
      group: {
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  displayName: true,
                  email: true,
                  avatarUrl: true,
                },
              },
            },
            orderBy: { joinedAt: "asc" },
          },
        },
      },
    },
  });

  if (!membership) return null;

  return {
    role: membership.role,
    group: membership.group,
  };
}

export async function regenerateInviteCode(input: {
  userId: string;
  groupId: string;
}): Promise<GroupResult & { inviteCode?: string }> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership || membership.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }

  const inviteCode = await uniqueInviteCode();
  await prisma.group.update({
    where: { id: input.groupId },
    data: { inviteCode },
  });

  return { ok: true, groupId: input.groupId, inviteCode };
}

export async function dissolveGroup(input: {
  userId: string;
  groupId: string;
}): Promise<GroupResult> {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership || membership.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }

  await prisma.group.delete({ where: { id: input.groupId } });

  const active = await getActiveGroupId(input.userId);
  if (!active) {
    await clearActiveGroupCookie();
  }

  return { ok: true, groupId: input.groupId };
}

export async function removeMember(input: {
  adminUserId: string;
  groupId: string;
  memberUserId: string;
}): Promise<GroupResult> {
  if (input.adminUserId === input.memberUserId) {
    return { ok: false, error: "cannotRemoveSelf" };
  }

  const admin = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: input.groupId,
        userId: input.adminUserId,
      },
    },
  });
  if (!admin || admin.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }

  const target = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: input.groupId,
        userId: input.memberUserId,
      },
    },
  });
  if (!target) return { ok: false, error: "notFound" };

  if (target.role === "admin") {
    const adminCount = await prisma.groupMember.count({
      where: { groupId: input.groupId, role: "admin" },
    });
    if (adminCount <= 1) {
      return { ok: false, error: "lastAdmin" };
    }
  }

  await prisma.groupMember.delete({ where: { id: target.id } });
  return { ok: true, groupId: input.groupId };
}

export async function promoteMember(input: {
  adminUserId: string;
  groupId: string;
  memberUserId: string;
}): Promise<GroupResult> {
  if (input.adminUserId === input.memberUserId) {
    return { ok: false, error: "cannotRemoveSelf" };
  }

  const admin = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: input.groupId,
        userId: input.adminUserId,
      },
    },
  });
  if (!admin || admin.role !== "admin") {
    return { ok: false, error: "forbidden" };
  }

  const target = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: input.groupId,
        userId: input.memberUserId,
      },
    },
  });
  if (!target) return { ok: false, error: "notFound" };
  if (target.role === "admin") {
    return { ok: true, groupId: input.groupId };
  }

  await prisma.groupMember.update({
    where: { id: target.id },
    data: { role: "admin" },
  });

  return { ok: true, groupId: input.groupId };
}
