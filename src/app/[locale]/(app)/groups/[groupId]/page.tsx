import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getGroupDetail } from "@/lib/groups/service";
import {
  leaveGroupAction,
  dissolveGroupAction,
  removeMemberAction,
  promoteMemberAction,
  regenerateInviteAction,
  switchGroupAction,
} from "@/app/actions/groups";
import { CopyInviteButton } from "@/components/groups/copy-invite-button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Avatar } from "@/components/ui/avatar";

type Props = {
  params: Promise<{ locale: string; groupId: string }>;
  searchParams: Promise<{
    created?: string;
    joined?: string;
    already?: string;
    inviteRenewed?: string;
    memberRemoved?: string;
    promoted?: string;
    error?: string;
  }>;
};

export default async function GroupDetailPage({ params, searchParams }: Props) {
  const { locale, groupId } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const detail = await getGroupDetail(groupId, session!.userId);
  if (!detail) {
    redirect({ href: "/groups?error=forbidden", locale });
  }

  const t = await getTranslations("groups");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteLink = `${appUrl}/${locale}/join/${detail!.group.inviteCode}`;

  const banner =
    query.created === "1"
      ? t("created")
      : query.joined === "1"
        ? t("joined")
        : query.already === "1"
          ? t("alreadyMember")
          : query.inviteRenewed === "1"
            ? t("inviteRenewed")
            : query.memberRemoved === "1"
              ? t("memberRemoved")
              : query.promoted === "1"
                ? t("promoted")
                : query.error === "lastAdmin"
                  ? t("errorLastAdmin")
                  : query.error === "forbidden"
                    ? t("errorForbidden")
                    : query.error === "cannotRemoveSelf"
                      ? t("errorCannotRemoveSelf")
                      : query.error === "notFound"
                        ? t("errorNotFound")
                        : null;

  const isError =
    query.error === "lastAdmin" ||
    query.error === "forbidden" ||
    query.error === "cannotRemoveSelf" ||
    query.error === "notFound";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">
            <Link href="/groups" className="hover:text-gold-400">
              {t("title")}
            </Link>
          </p>
          <h1 className="text-display mt-1 text-3xl font-bold">
            {detail!.group.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t("season")}: {detail!.group.season} ·{" "}
            {detail!.role === "admin" ? t("roleAdmin") : t("roleMember")}
          </p>
        </div>
        <form action={switchGroupAction}>
          <input type="hidden" name="groupId" value={groupId} />
          <input type="hidden" name="returnTo" value={`/groups/${groupId}`} />
          <button
            type="submit"
            className="rounded-md border border-gold-500/30 px-3 py-2 text-xs text-gold-400 hover:bg-night-700/50"
          >
            {t("setActive")}
          </button>
        </form>
      </div>

      {banner ? (
        <p
          className={`rounded-md px-4 py-3 text-sm ${
            isError
              ? "border border-danger/30 bg-danger/10 text-danger"
              : "border border-success/30 bg-success/10 text-success"
          }`}
        >
          {banner}
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("inviteTitle")}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-md bg-night-800 px-3 py-2 font-mono text-lg tracking-[0.2em] text-gold-400">
            {detail!.group.inviteCode}
          </code>
          <CopyInviteButton
            value={detail!.group.inviteCode}
            copyLabel={t("copyCode")}
            copiedLabel={t("copied")}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="break-all text-sm text-silver-300">{inviteLink}</p>
          <CopyInviteButton
            value={inviteLink}
            copyLabel={t("copyLink")}
            copiedLabel={t("copied")}
          />
        </div>
        {detail!.role === "admin" ? (
          <form action={regenerateInviteAction}>
            <input type="hidden" name="groupId" value={groupId} />
            <button
              type="submit"
              className="text-xs text-muted underline-offset-2 hover:text-gold-400 hover:underline"
            >
              {t("regenerateInvite")}
            </button>
          </form>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("membersTitle")}
        </h2>
        <ul className="divide-y divide-gold-500/10 rounded-lg border border-gold-500/15 bg-surface/60">
          {detail!.group.members.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                <Avatar
                  name={member.user.displayName}
                  src={member.user.avatarUrl}
                  size="md"
                />
                <span className="truncate">
                  {member.user.displayName}
                  {member.userId === session!.userId ? (
                    <span className="ml-2 text-xs text-muted">({t("you")})</span>
                  ) : null}
                </span>
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted">
                  {member.role === "admin" ? t("roleAdmin") : t("roleMember")}
                </span>
                {detail!.role === "admin" &&
                member.userId !== session!.userId ? (
                  <div className="flex items-center gap-2">
                    {member.role !== "admin" ? (
                      <form action={promoteMemberAction}>
                        <input type="hidden" name="groupId" value={groupId} />
                        <input
                          type="hidden"
                          name="memberUserId"
                          value={member.userId}
                        />
                        <ConfirmButton
                          confirmMessage={t("promoteConfirm")}
                          className="text-xs text-gold-400 hover:underline"
                        >
                          {t("promote")}
                        </ConfirmButton>
                      </form>
                    ) : null}
                    <form action={removeMemberAction}>
                      <input type="hidden" name="groupId" value={groupId} />
                      <input
                        type="hidden"
                        name="memberUserId"
                        value={member.userId}
                      />
                      <ConfirmButton
                        confirmMessage={t("removeMemberConfirm")}
                        className="text-xs text-danger hover:underline"
                      >
                        {t("removeMember")}
                      </ConfirmButton>
                    </form>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <form action={leaveGroupAction}>
          <input type="hidden" name="groupId" value={groupId} />
          <ConfirmButton
            confirmMessage={t("leaveConfirm")}
            className="min-h-11 rounded-md border border-danger/40 px-4 text-sm text-danger hover:bg-danger/10"
          >
            {t("leave")}
          </ConfirmButton>
        </form>
        {detail!.role === "admin" ? (
          <form action={dissolveGroupAction}>
            <input type="hidden" name="groupId" value={groupId} />
            <ConfirmButton
              confirmMessage={t("dissolveConfirm")}
              className="min-h-11 rounded-md border border-danger/40 bg-danger/10 px-4 text-sm text-danger hover:bg-danger/20"
            >
              {t("dissolve")}
            </ConfirmButton>
          </form>
        ) : null}
      </div>
      <p className="text-xs text-muted">{t("leaveHint")}</p>
      {detail!.role === "admin" ? (
        <p className="text-xs text-muted">{t("dissolveHint")}</p>
      ) : null}
    </div>
  );
}
