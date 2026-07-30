import { prisma } from "@/lib/prisma";

const MAX_LENGTH = 500;

export type ChatResult =
  | { ok: true; id: string }
  | { ok: false; error: "forbidden" | "missing" | "tooLong" | "notFound" };

export async function listChatMessages(input: {
  groupId: string;
  userId: string;
  afterId?: string;
  take?: number;
}) {
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return null;

  const after = input.afterId
    ? await prisma.chatMessage.findUnique({
        where: { id: input.afterId },
        select: { createdAt: true },
      })
    : null;

  return prisma.chatMessage.findMany({
    where: {
      groupId: input.groupId,
      ...(after
        ? { createdAt: { gt: after.createdAt } }
        : {}),
    },
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "asc" },
    take: input.take ?? 100,
  });
}

export async function sendChatMessage(input: {
  groupId: string;
  userId: string;
  body: string;
}): Promise<ChatResult> {
  const body = input.body.trim();
  if (!body) return { ok: false, error: "missing" };
  if (body.length > MAX_LENGTH) return { ok: false, error: "tooLong" };

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: input.groupId, userId: input.userId },
    },
  });
  if (!membership) return { ok: false, error: "forbidden" };

  const message = await prisma.chatMessage.create({
    data: {
      groupId: input.groupId,
      userId: input.userId,
      body,
    },
  });

  return { ok: true, id: message.id };
}

export async function deleteChatMessage(input: {
  messageId: string;
  userId: string;
}): Promise<ChatResult> {
  const message = await prisma.chatMessage.findUnique({
    where: { id: input.messageId },
  });
  if (!message) return { ok: false, error: "notFound" };
  if (message.userId !== input.userId) {
    return { ok: false, error: "forbidden" };
  }

  await prisma.chatMessage.delete({ where: { id: message.id } });
  return { ok: true, id: message.id };
}
