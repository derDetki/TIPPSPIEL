import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import { listMatchesForGroup } from "@/lib/matches/predictions";
import { ensureMockMatchesSeeded } from "@/lib/matches/seed";
import { scoreFinishedMatches } from "@/lib/matches/scoring";
import { getBoosterStatus } from "@/lib/bank/service";
import { seedMatchesAction } from "@/app/actions/matches";
import { MatchTipCard } from "@/components/matches/match-tip-card";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    seeded?: string;
    saved?: string;
    cleared?: string;
    finished?: string;
    boosted?: string;
    error?: string;
  }>;
};

export default async function MatchesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const t = await getTranslations("matches");
  const b = await getTranslations("bank");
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
          className="inline-flex min-h-11 items-center rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950 hover:bg-gold-400"
        >
          {t("goGroups")}
        </Link>
      </div>
    );
  }

  await ensureMockMatchesSeeded();
  await scoreFinishedMatches();

  const [matches, booster] = await Promise.all([
    listMatchesForGroup({
      groupId: activeGroup.id,
      userId: session!.userId,
      season: activeGroup.season,
    }),
    getBoosterStatus({
      userId: session!.userId,
      groupId: activeGroup.id,
      season: activeGroup.season,
    }),
  ]);

  const byDay = new Map<number, typeof matches>();
  for (const match of matches) {
    const day = match.matchDay ?? 0;
    const list = byDay.get(day) ?? [];
    list.push(match);
    byDay.set(day, list);
  }

  const errorMap: Record<string, string> = {
    closed: t("errorClosed"),
    invalid: t("errorInvalid"),
    forbidden: t("errorForbidden"),
    limit: t("errorBoostLimit"),
    alreadyUsed: t("errorBoostUsed"),
    noTip: t("errorBoostNoTip"),
    drinkType: b("errorDrinkType"),
    photo: b("errorPhoto"),
  };

  const banner =
    query.seeded === "1"
      ? t("seeded")
      : query.saved === "1"
        ? t("saved")
        : query.cleared === "1"
          ? t("cleared")
          : query.finished === "1"
            ? t("finishedBanner")
            : query.boosted === "1"
              ? t("boostedBanner")
              : query.error
                ? (errorMap[query.error] ?? t("errorForbidden"))
                : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
            <span className="text-4xl leading-none md:text-5xl" aria-hidden>
              ⚽
            </span>
            {t("title")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {t("forGroup")}:{" "}
            <Link
              href={`/groups/${activeGroup.id}`}
              className="text-gold-400 hover:underline"
            >
              {activeGroup.name}
            </Link>
            <span className="mx-2 text-night-600">·</span>
            {t("boostersLeft", { count: booster.remaining })}
          </p>
        </div>
        <form action={seedMatchesAction}>
          <button
            type="submit"
            className="rounded-md border border-gold-500/30 px-3 py-2 text-xs text-gold-400 hover:bg-night-700/50"
          >
            {t("reloadDemo")}
          </button>
        </form>
      </div>

      {banner ? (
        <p
          className={`rounded-md px-4 py-3 text-sm ${
            query.error
              ? "border border-danger/30 bg-danger/10 text-danger"
              : "border border-success/30 bg-success/10 text-success"
          }`}
        >
          {banner}
        </p>
      ) : null}

      <p className="text-sm text-muted">{t("hint")}</p>

      {matches.length === 0 ? (
        <p className="text-muted">{t("empty")}</p>
      ) : (
        [...byDay.entries()].map(([day, dayMatches]) => (
          <section key={day} className="space-y-3">
            <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
              {t("matchday", { day })}
            </h2>
            <div className="space-y-3">
              {dayMatches.map((match) => (
                <MatchTipCard
                  key={match.id}
                  match={match}
                  groupId={activeGroup.id}
                  locale={locale}
                  boosterRemaining={booster.remaining}
                  isMinorUser={session!.isMinor}
                  labels={{
                    open: t("statusOpen"),
                    closed: t("statusClosed"),
                    finished: t("statusFinished"),
                    yourTip: t("yourTip"),
                    points: t("points"),
                    save: t("save"),
                    demoFinish: t("demoFinish"),
                    home: t("home"),
                    away: t("away"),
                    boost: t("boost"),
                    boosted: t("boosted"),
                    boostLeft: t("boostLeft"),
                    beer: b("beer"),
                    soda: b("soda"),
                    candy: b("candy"),
                    photo: b("photo"),
                    photoHint: b("photoHint"),
                    advance: t("advance"),
                    knockout: t("knockout"),
                    clearTip: t("clearTip"),
                    clearTipConfirm: t("clearTipConfirm"),
                  }}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
