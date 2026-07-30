import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import { listChatMessages } from "@/lib/chat/service";
import { ChatPanel } from "@/components/chat/chat-panel";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function ChatPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) redirect({ href: "/login", locale });

  const t = await getTranslations("chat");
  const groups = await listUserGroups(session!.userId);
  const activeGroupId = await getActiveGroupId(session!.userId);
  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? null;

  if (!activeGroup) {
    return (
      <div className="space-y-4">
        <h1 className="text-display text-3xl font-bold">{t("title")}</h1>
        <p className="text-muted">{t("needGroup")}</p>
        <Link
          href="/groups"
          className="inline-flex min-h-11 items-center rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950"
        >
          {t("goGroups")}
        </Link>
      </div>
    );
  }

  const messages = await listChatMessages({
    groupId: activeGroup.id,
    userId: session!.userId,
  });

  const error =
    query.error === "missing"
      ? t("errorMissing")
      : query.error === "tooLong"
        ? t("errorTooLong")
        : query.error === "forbidden"
          ? t("errorForbidden")
          : query.error === "notFound"
            ? t("errorForbidden")
            : null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-display text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted">
          {t("forGroup")}:{" "}
          <Link
            href={`/groups/${activeGroup.id}`}
            className="text-gold-400 hover:underline"
          >
            {activeGroup.name}
          </Link>
        </p>
      </div>

      {error ? (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <ChatPanel
        groupId={activeGroup.id}
        currentUserId={session!.userId}
        locale={locale}
        initialMessages={(messages ?? []).map((m) => ({
          id: m.id,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
          userId: m.user.id,
          displayName: m.user.displayName,
          avatarUrl: m.user.avatarUrl,
        }))}
        labels={{
          placeholder: t("placeholder"),
          send: t("send"),
          empty: t("empty"),
          you: t("you"),
          delete: t("delete"),
          deleteConfirm: t("deleteConfirm"),
        }}
      />
    </div>
  );
}
