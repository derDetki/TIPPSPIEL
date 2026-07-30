import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import {
  getSpecialPicks,
  listTeamsForSeason,
} from "@/lib/specials/service";
import {
  CHAMP_POINTS,
  FINALIST_POINTS,
} from "@/lib/specials/rules";
import {
  resolveSpecialsAction,
  saveSpecialAction,
} from "@/app/actions/specials";
import { ensureMockMatchesSeeded } from "@/lib/matches/seed";
import { TeamCrest } from "@/components/teams/team-crest";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    saved?: string;
    resolved?: string;
    error?: string;
  }>;
};

export default async function SpecialsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) redirect({ href: "/login", locale });

  const t = await getTranslations("specials");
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

  await ensureMockMatchesSeeded();
  const [teams, picks] = await Promise.all([
    listTeamsForSeason(activeGroup.season),
    getSpecialPicks({
      userId: session!.userId,
      groupId: activeGroup.id,
    }),
  ]);

  const champ = picks.find((p) => p.type === "champ");
  const finalist = picks.find((p) => p.type === "finalist");
  const findTeam = (id: string | undefined) =>
    teams.find((team) => team.id === id);
  const teamName = (id: string | undefined) => {
    const team = findTeam(id);
    return team?.shortName || team?.name || "–";
  };

  const banner =
    query.saved === "champ"
      ? t("savedChamp")
      : query.saved === "finalist"
        ? t("savedFinalist")
        : query.resolved === "1"
          ? t("resolved")
          : query.error === "noFinal"
            ? t("errorNoFinal")
            : query.error === "closed"
              ? t("errorClosed")
              : query.error
                ? t("errorGeneric")
                : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("subtitle")}</p>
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

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("champTitle")} · {CHAMP_POINTS} {t("points")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("champHint")}</p>
        {champ ? (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-silver-300">
            {t("current")}:{" "}
            <TeamCrest
              teamName={teamName(champ.value)}
              crestUrl={findTeam(champ.value)?.crestUrl}
              size="lg"
            />
            <span className="text-foreground">{teamName(champ.value)}</span>
            {champ.pointsAwarded != null ? (
              <span className="text-gold-400">
                · {champ.pointsAwarded} {t("points")}
              </span>
            ) : null}
          </p>
        ) : null}
        {champ?.pointsAwarded == null ? (
          <form action={saveSpecialAction} className="mt-4 flex flex-wrap gap-2">
            <input type="hidden" name="type" value="champ" />
            <select
              name="teamId"
              defaultValue={champ?.value}
              required
              className="min-w-[12rem] flex-1 rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
            >
              <option value="">{t("chooseTeam")}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-md bg-gold-500 px-4 py-2.5 text-sm font-semibold text-night-950 hover:bg-gold-400"
            >
              {t("save")}
            </button>
          </form>
        ) : null}
      </section>

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("finalistTitle")} · {FINALIST_POINTS} {t("points")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("finalistHint")}</p>
        {finalist ? (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-silver-300">
            {t("current")}:{" "}
            <TeamCrest
              teamName={teamName(finalist.value)}
              crestUrl={findTeam(finalist.value)?.crestUrl}
              size="lg"
            />
            <span className="text-foreground">{teamName(finalist.value)}</span>
            {finalist.pointsAwarded != null ? (
              <span className="text-gold-400">
                · {finalist.pointsAwarded} {t("points")}
              </span>
            ) : null}
          </p>
        ) : null}
        {finalist?.pointsAwarded == null ? (
          <form action={saveSpecialAction} className="mt-4 flex flex-wrap gap-2">
            <input type="hidden" name="type" value="finalist" />
            <select
              name="teamId"
              defaultValue={finalist?.value}
              required
              className="min-w-[12rem] flex-1 rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
            >
              <option value="">{t("chooseTeam")}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-md bg-gold-500 px-4 py-2.5 text-sm font-semibold text-night-950 hover:bg-gold-400"
            >
              {t("save")}
            </button>
          </form>
        ) : null}
      </section>

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("advanceInfoTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("advanceInfoBody")}</p>
        <Link
          href="/matches"
          className="mt-4 inline-flex text-sm text-gold-400 hover:underline"
        >
          {t("goMatches")}
        </Link>
      </section>

      <form action={resolveSpecialsAction}>
        <button
          type="submit"
          className="rounded-md border border-gold-500/30 px-4 py-2 text-xs text-gold-400 hover:bg-night-700/50"
        >
          {t("demoResolve")}
        </button>
      </form>
      <p className="text-xs text-muted">{t("demoResolveHint")}</p>
    </div>
  );
}
