"use server";

import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { submitContactMessage } from "@/lib/contact/service";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function contactAction(formData: FormData) {
  const locale = await getLocale();
  const session = await getSession();

  const result = await submitContactMessage({
    name: formString(formData, "name"),
    email: formString(formData, "email") || session?.email || "",
    topic: formString(formData, "topic"),
    body: formString(formData, "body"),
    userId: session?.userId ?? null,
  });

  if (!result.ok) {
    redirect({ href: `/contact?error=${result.error}`, locale });
    return;
  }

  redirect({ href: "/contact?sent=1", locale });
}
