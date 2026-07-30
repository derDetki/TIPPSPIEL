import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import { listMatchesForGroup, getGroupStandings } from "@/lib/matches/predictions";
import { ensureMockMatchesSeeded } from "@/lib/matches/seed";
import { Avatar } from "@/components/ui/avatar";
import { TeamCrest } from "@/components/teams/team-crest";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ reactivated?: string }>;
};

export default async function DashboardPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");
  const a = await getTranslations("auth");
  const g = await getTranslations("groups");
  const m = await getTranslations("matches");

  const session = await getSession();
  const groups = session ? await listUserGroups(session.userId) : [];
  const activeGroupId = session ? await getActiveGroupId(session.userId) : null;
  const activeGroup = groups.find((group) => group.id === activeGroupId) ?? null;

  let openTips: Awaited<ReturnType<typeof listMatchesForGroup>> = [];
  let myPoints = 0;
  let topStandings: Awaited<ReturnType<typeof getGroupStandings>> = [];

  if (session && activeGroup) {
    await ensureMockMatchesSeeded();
    const matches = await listMatchesForGroup({
      groupId: activeGroup.id,
      userId: session.userId,
      season: activeGroup.season,
    });
    openTips = matches.filter((match) => match.open).slice(0, 4);
    const standings = await getGroupStandings(activeGroup.id);
    topStandings = standings.slice(0, 3);
    myPoints =
      standings.find((row) => row.userId === session.userId)?.points ?? 0;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display text-3xl font-bold text-foreground">
          {t("title")}
        </h1>
        {activeGroup ? (
          <p className="mt-2 text-sm text-muted">
            {g("activeGroup")}:{" "}
            <Link
              href={`/groups/${activeGroup.id}`}
              className="text-gold-400 hover:underline"
            >
              {activeGroup.name}
            </Link>
            <span className="mx-2 text-night-600">·</span>
            {t("yourPoints")}:{" "}
            <span className="font-mono text-gold-400">{myPoints}</span>
          </p>
        ) : null}
      </div>
      {query.reactivated === "1" ? (
        <p className="rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          {a("reactivated")}
        </p>
      ) : null}
      {groups.length === 0 ? (
        <section className="rounded-lg border border-gold-500/20 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {g("noGroupTitle")}
          </h2>
          <p className="mt-2 text-sm text-muted">{g("noGroupBody")}</p>
          <Link
            href="/groups"
            className="mt-4 inline-flex min-h-11 items-center rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950 hover:bg-gold-400"
          >
            {g("goToGroups")}
          </Link>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
                {t("nextTips")}
              </h2>
              <Link href="/matches" className="text-xs text-muted hover:text-gold-400">
                {t("allMatches")}
              </Link>
            </div>
            {openTips.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t("noOpenTips")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {openTips.map((match) => (
                  <li key={match.id}>
                    <Link
                      href={`/matches#match-${match.id}`}
                      className="flex items-center justify-between rounded-md px-2 py-2 text-sm hover:bg-night-700/40"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <TeamCrest
                            teamName={match.homeTeam.name}
                            crestUrl={match.homeTeam.crestUrl}
                            size="sm"
                          />
                          <TeamCrest
                            teamName={match.awayTeam.name}
                            crestUrl={match.awayTeam.crestUrl}
                            size="sm"
                          />
                        </span>
                        <span className="truncate text-base">
                          {match.homeTeam.shortName ?? match.homeTeam.name} vs{" "}
                          {match.awayTeam.shortName ?? match.awayTeam.name}
                        </span>
                      </span>
                      <span className="text-xs text-muted">
                        {match.tip ? m("tipped") : m("openShort")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
                {t("standingsTeaser")}
              </h2>
              <Link
                href="/standings"
                className="text-xs text-muted hover:text-gold-400"
              >
                {t("viewStandings")}
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">{t("standingsHint")}</p>
            {topStandings.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {topStandings.map((row, index) => {
                  const medal =
                    index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : null;
                  return (
                  <li
                    key={row.userId}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex w-8 justify-center text-xl leading-none">
                        {medal ?? (
                          <span className="text-xs text-muted">{index + 1}.</span>
                        )}
                      </span>
                      <Avatar
                        name={row.displayName}
                        src={row.avatarUrl}
                        size="md"
                      />
                      <span className="truncate text-base">{row.displayName}</span>
                    </span>
                    <span className="font-mono text-base text-gold-400">
                      {row.points}
                    </span>
                  </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
