"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getActiveGroupId } from "@/lib/groups/service";
import { deleteChatMessage, sendChatMessage } from "@/lib/chat/service";
import { revalidatePath } from "next/cache";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function sendChatAction(formData: FormData) {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }

  const groupId =
    formString(formData, "groupId") ||
    (await getActiveGroupId(session.userId));

  if (!groupId) {
    redirect({ href: "/groups", locale });
    return;
  }

  const result = await sendChatMessage({
    groupId,
    userId: session.userId,
    body: formString(formData, "body"),
  });

  if (!result.ok) {
    redirect({ href: `/chat?error=${result.error}`, locale });
    return;
  }

  revalidatePath(`/${locale}/chat`);
  redirect({ href: "/chat", locale });
}

export async function deleteChatAction(formData: FormData) {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return;
  }

  const messageId = formString(formData, "messageId");
  const result = await deleteChatMessage({
    messageId,
    userId: session.userId,
  });

  if (!result.ok) {
    redirect({ href: `/chat?error=${result.error}`, locale });
    return;
  }

  revalidatePath(`/${locale}/chat`);
  redirect({ href: "/chat", locale });
}
