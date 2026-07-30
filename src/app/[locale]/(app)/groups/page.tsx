import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { listUserGroups } from "@/lib/groups/service";
import { createGroupAction, joinGroupAction } from "@/app/actions/groups";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    error?: string;
    left?: string;
    dissolved?: string;
  }>;
};

export default async function GroupsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const t = await getTranslations("groups");
  const groups = await listUserGroups(session!.userId);

  const errorMessage =
    query.error === "missing"
      ? t("errorMissing")
      : query.error === "notFound"
        ? t("errorNotFound")
        : query.error === "forbidden"
          ? t("errorForbidden")
          : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("subtitle")}</p>
      </div>

      {query.left === "1" ? (
        <p className="rounded-md border border-gold-500/20 bg-night-800/60 px-4 py-3 text-sm text-silver-300">
          {t("left")}
        </p>
      ) : null}
      {query.dissolved === "1" ? (
        <p className="rounded-md border border-gold-500/20 bg-night-800/60 px-4 py-3 text-sm text-silver-300">
          {t("dissolved")}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
            {t("createTitle")}
          </h2>
          <form action={createGroupAction} className="mt-4 space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs text-silver-300">{t("nameLabel")}</span>
              <input
                name="name"
                required
                minLength={2}
                maxLength={60}
                placeholder={t("namePlaceholder")}
                className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
            </label>
            <button
              type="submit"
              className="min-h-11 w-full rounded-md bg-gold-500 text-sm font-semibold text-night-950 hover:bg-gold-400"
            >
              {t("createCta")}
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
            {t("joinTitle")}
          </h2>
          <form action={joinGroupAction} className="mt-4 space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs text-silver-300">{t("codeLabel")}</span>
              <input
                name="inviteCode"
                required
                minLength={6}
                maxLength={12}
                placeholder="ABCD1234"
                className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 font-mono text-sm tracking-wider uppercase outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
            </label>
            <button
              type="submit"
              className="min-h-11 w-full rounded-md border border-gold-500/30 text-sm font-medium text-gold-400 hover:bg-night-700/50"
            >
              {t("joinCta")}
            </button>
          </form>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("yourGroups")}
        </h2>
        {groups.length === 0 ? (
          <p className="text-sm text-muted">{t("empty")}</p>
        ) : (
          <ul className="divide-y divide-gold-500/10 rounded-lg border border-gold-500/15 bg-surface/60">
            {groups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/groups/${group.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-night-700/40"
                >
                  <div>
                    <p className="font-medium text-foreground">{group.name}</p>
                    <p className="text-xs text-muted">
                      {t("memberCount", { count: group.memberCount })} ·{" "}
                      {group.role === "admin" ? t("roleAdmin") : t("roleMember")}
                    </p>
                  </div>
                  <span className="font-mono text-xs tracking-wider text-gold-400">
                    {group.inviteCode}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
