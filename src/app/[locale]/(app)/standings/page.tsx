import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import { getGroupStandings } from "@/lib/matches/predictions";
import { scoreFinishedMatches } from "@/lib/matches/scoring";
import { Avatar } from "@/components/ui/avatar";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function StandingsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const t = await getTranslations("standings");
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

  await scoreFinishedMatches();
  const rows = await getGroupStandings(activeGroup.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <span className="text-4xl leading-none md:text-5xl" aria-hidden>
            🏆
          </span>
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {activeGroup.name} · {activeGroup.season}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-gold-500/15 bg-surface/60">
        <table className="w-full text-sm">
          <thead className="border-b border-gold-500/10 text-left text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">{t("player")}</th>
              <th className="px-4 py-3 text-right">{t("points")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const medal =
                index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : null;
              return (
              <tr
                key={row.userId}
                className="border-b border-gold-500/5 last:border-0"
              >
                <td className="px-4 py-3 text-muted">
                  <span className="inline-flex w-10 justify-center text-2xl leading-none">
                    {medal ?? (
                      <span className="text-base font-medium">{index + 1}</span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-3">
                    <Avatar
                      name={row.displayName}
                      src={row.avatarUrl}
                      size="md"
                    />
                    <span className="text-base">
                      {row.displayName}
                      {row.userId === session!.userId ? (
                        <span className="ml-2 text-xs text-gold-400">
                          ({t("you")})
                        </span>
                      ) : null}
                    </span>
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-mono text-lg text-gold-400">
                  {row.points}
                  {index === 0 ? (
                    <span className="ml-2 text-xl leading-none" aria-hidden>
                      ⚽
                    </span>
                  ) : null}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
