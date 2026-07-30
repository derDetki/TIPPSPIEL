import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import {
  getBailoutInfo,
  getBankFeed,
  getBoosterStatus,
  getJackpotPreview,
  getMemberContributions,
  listActiveBounties,
} from "@/lib/bank/service";
import {
  bailoutAction,
  bountyAction,
  depositAction,
} from "@/app/actions/bank";
import { ContributionFields } from "@/components/bank/contribution-fields";
import { Avatar } from "@/components/ui/avatar";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    deposited?: string;
    bailout?: string;
    bounty?: string;
    points?: string;
    error?: string;
  }>;
};

export default async function BankPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) redirect({ href: "/login", locale });

  const t = await getTranslations("bank");
  const groups = await listUserGroups(session!.userId);
  const activeGroupId = await getActiveGroupId(session!.userId);
  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? null;

  if (!activeGroup) {
    return (
      <div className="space-y-4">
        <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <span className="text-4xl leading-none md:text-5xl" aria-hidden>🍻</span>
          {t("title")}
        </h1>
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

  const isKid = session!.isMinor;
  const typeOptions = isKid
    ? [
        { value: "candy", label: `🍬 ${t("candy")}` },
        { value: "photo", label: `📷 ${t("photo")}` },
      ]
    : [
        { value: "beer", label: `🍺 ${t("beer")}` },
        { value: "soda", label: `🥤 ${t("soda")}` },
      ];

  const reasonEmoji = (reason: string) => {
    if (reason === "booster") return "⚡";
    if (reason === "bailout") return "🛟";
    if (reason === "bounty") return "🎯";
    return "➕";
  };

  const [preview, feed, booster, bailout, bounties, upcomingDays, contributions] =
    await Promise.all([
      getJackpotPreview(activeGroup.id),
      getBankFeed(activeGroup.id),
      getBoosterStatus({
        userId: session!.userId,
        groupId: activeGroup.id,
        season: activeGroup.season,
      }),
      getBailoutInfo({
        userId: session!.userId,
        groupId: activeGroup.id,
        season: activeGroup.season,
      }),
      listActiveBounties(activeGroup.id),
      prisma.match.findMany({
        where: {
          season: activeGroup.season,
          status: { in: ["SCHEDULED", "TIMED"] },
          matchDay: { not: null },
        },
        select: { matchDay: true },
        distinct: ["matchDay"],
        orderBy: { matchDay: "asc" },
      }),
      getMemberContributions(activeGroup.id),
    ]);

  const errorMap: Record<string, string> = {
    forbidden: t("errorForbidden"),
    missing: t("errorMissing"),
    limit: t("errorLimit"),
    closed: t("errorClosed"),
    notFound: t("errorNotFound"),
    notEligible: t("errorNotEligible"),
    alreadyUsed: t("errorAlreadyUsed"),
    notLast: t("errorNotLast"),
    activeBounty: t("errorActiveBounty"),
    noTip: t("errorNoTip"),
    drinkType: t("errorDrinkType"),
    photo: t("errorPhoto"),
  };

  const banner =
    query.deposited === "1"
      ? t("deposited")
      : query.bailout === "1"
        ? t("bailoutOk", { points: query.points ?? "0" })
        : query.bounty === "1"
          ? t("bountyOk")
          : query.error
            ? (errorMap[query.error] ?? t("errorForbidden"))
            : null;

  const reasonLabel = (reason: string) => {
    if (reason === "booster") return t("reasonBooster");
    if (reason === "bailout") return t("reasonBailout");
    if (reason === "bounty") return t("reasonBounty");
    return t("reasonManual");
  };

  const typeShort = (type: string) => {
    if (type === "beer") return t("beerShort");
    if (type === "soda") return t("sodaShort");
    if (type === "candy") return t("candyShort");
    return t("photoShort");
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <span className="text-4xl leading-none md:text-5xl" aria-hidden>🍻</span>
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {activeGroup.name} · {t("boosterLeft", { count: booster.remaining })}
          <span className="mx-2 text-night-600">·</span>
          {isKid ? t("modeKid") : t("modeAdult")}
        </p>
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

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {(
          [
            ["beer", preview.vault.beer, "🍺"],
            ["soda", preview.vault.soda, "🥤"],
            ["candy", preview.vault.candy, "🍬"],
            ["photo", preview.vault.photo, "📷"],
            ["total", preview.total, "🏦"],
          ] as const
        ).map(([key, value, emoji]) => (
          <div
            key={key}
            className="rounded-lg border border-gold-500/15 bg-surface/60 p-5"
          >
            <p className="flex items-center gap-2 text-xs tracking-wide text-muted uppercase">
              <span className="text-3xl leading-none" aria-hidden>
                {emoji}
              </span>
              {t(key)}
            </p>
            <p
              className={`mt-3 font-mono text-3xl md:text-4xl ${
                key === "total" ? "text-foreground" : "text-gold-400"
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
            <span className="text-2xl leading-none" aria-hidden>
              👥
            </span>
            {t("membersTitle")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("membersHint")}</p>
          <p className="mt-2 text-xs text-silver-300">
            {t("fairShareLabel")}:{" "}
            <span className="font-mono text-gold-400">
              {contributions.fairShare}
            </span>
            <span className="mx-2 text-night-600">·</span>
            {t("averageLabel")}:{" "}
            <span className="font-mono text-gold-400">
              {contributions.average.toLocaleString(locale, {
                maximumFractionDigits: 1,
              })}
            </span>
          </p>
        </div>

        {contributions.members.length === 0 ? (
          <p className="text-sm text-muted">{t("membersEmpty")}</p>
        ) : (
          <ul className="divide-y divide-gold-500/10 overflow-hidden rounded-md border border-gold-500/10">
            {contributions.members.map((row) => {
              const parts = [
                row.vault.beer > 0
                  ? `${row.vault.beer} ${t("beerShort")}`
                  : null,
                row.vault.soda > 0
                  ? `${row.vault.soda} ${t("sodaShort")}`
                  : null,
                row.vault.candy > 0
                  ? `${row.vault.candy} ${t("candyShort")}`
                  : null,
                row.vault.photo > 0
                  ? `${row.vault.photo} ${t("photoShort")}`
                  : null,
              ].filter(Boolean);

              return (
                <li
                  key={row.userId}
                  className="flex flex-col gap-3 bg-night-900/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar
                      name={row.displayName}
                      src={row.avatarUrl}
                      size="md"
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {row.displayName}
                        {row.userId === session!.userId ? (
                          <span className="ml-2 text-xs font-normal text-muted">
                            {t("youSuffix")}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {t("paidUnits", { count: row.total })}
                        {parts.length > 0 ? ` · ${parts.join(" · ")}` : null}
                      </p>
                      {row.recentPhotos.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {row.recentPhotos.map((url) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={url}
                              src={url}
                              alt=""
                              className="h-12 w-12 rounded-md border border-gold-500/20 object-cover"
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    {row.stillDue > 0 ? (
                      <span className="inline-flex rounded-md border border-danger/30 bg-danger/10 px-2.5 py-1 font-mono text-sm text-danger">
                        {t("dueUnits", { count: row.stillDue })}
                      </span>
                    ) : (
                      <span className="inline-flex rounded-md border border-success/30 bg-success/10 px-2.5 py-1 text-sm text-success">
                        {t("dueZero")}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
          <span className="text-2xl leading-none" aria-hidden>
            💰
          </span>
          {t("jackpotPreview")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {preview.standings.map((row) => {
            const medal =
              row.rank === 1 ? "🥇" : row.rank === 2 ? "🥈" : row.rank === 3 ? "🥉" : null;
            return (
            <li key={row.userId} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span className="inline-flex w-8 justify-center text-xl leading-none">
                  {medal ?? `${row.rank}.`}
                </span>
                <Avatar name={row.displayName} src={row.avatarUrl} size="md" />
                <span className="truncate text-base">{row.displayName}</span>
              </span>
              <span className="shrink-0 font-mono text-base text-gold-400">
                {row.units} {t("units")}
              </span>
            </li>
            );
          })}
          {preview.standings.length === 0 ? (
            <li className="text-muted">{t("noStandings")}</li>
          ) : null}
        </ul>
        <p className="mt-3 text-xs text-muted">{t("jackpotHint")}</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
            <span className="text-2xl leading-none" aria-hidden>
              ➕
            </span>
            {t("depositTitle")}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {isKid ? t("depositHintKid") : t("depositHintAdult")}
          </p>
          <form
            action={depositAction}
            encType="multipart/form-data"
            className="mt-4 space-y-3"
          >
            <ContributionFields
              options={typeOptions}
              defaultType={typeOptions[0]!.value}
              amountLabel={t("amount")}
              photoLabel={t("photo")}
              photoHint={t("photoHint")}
              typeLabel={t("drinkType")}
            />
            <button
              type="submit"
              className="min-h-11 w-full rounded-md bg-gold-500 text-sm font-semibold text-night-950 hover:bg-gold-400"
            >
              {t("depositCta")}
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
            <span className="text-2xl leading-none" aria-hidden>
              🛟
            </span>
            {t("bailoutTitle")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("bailoutHint")}</p>
          {bailout.eligible ? (
            <form
              action={bailoutAction}
              encType="multipart/form-data"
              className="mt-4 space-y-3"
            >
              <label className="block space-y-1">
                <span className="text-xs text-muted">{t("matchday")}</span>
                <select
                  name="matchDay"
                  className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
                >
                  {bailout.daysAvailable.map((d) => (
                    <option key={d.matchDay} value={d.matchDay}>
                      MD {d.matchDay} → ~{d.avgPoints} {t("points")}
                    </option>
                  ))}
                </select>
              </label>
              <ContributionFields
                options={typeOptions}
                defaultType={typeOptions[0]!.value}
                amountLabel={t("amount")}
                photoLabel={t("photo")}
                photoHint={t("photoHint")}
                typeLabel={t("drinkType")}
                hideAmount
              />
              <button
                type="submit"
                className="min-h-11 w-full rounded-md border border-gold-500/30 text-sm text-gold-400 hover:bg-night-700/50"
              >
                {t("bailoutCta", { cost: bailout.cost })}
              </button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-silver-300">
              {bailout.used ? t("bailoutUsed") : t("bailoutNotEligible")}
            </p>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
          <span className="text-2xl leading-none" aria-hidden>
            🎯
          </span>
          {t("bountyTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("bountyHint")}</p>
        {bounties.length > 0 ? (
          <ul className="mt-3 space-y-1 text-sm text-silver-300">
            {bounties.map((bounty) => (
              <li key={bounty.id} className="flex items-center gap-2">
                <Avatar
                  name={bounty.creator.displayName}
                  src={bounty.creator.avatarUrl}
                  size="md"
                />
                <span>
                  MD {bounty.matchDay} · {bounty.creator.displayName}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <form
          action={bountyAction}
          encType="multipart/form-data"
          className="mt-4 space-y-3"
        >
          <select
            name="matchDay"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm"
          >
            {upcomingDays.map((d) => (
              <option key={d.matchDay} value={d.matchDay ?? 0}>
                MD {d.matchDay}
              </option>
            ))}
          </select>
          <ContributionFields
            options={typeOptions}
            defaultType={typeOptions[0]!.value}
            amountLabel={t("amount")}
            photoLabel={t("photo")}
            photoHint={t("photoHint")}
            typeLabel={t("drinkType")}
            hideAmount
          />
          <button
            type="submit"
            className="min-h-11 rounded-md border border-gold-500/30 px-4 text-sm text-gold-400 hover:bg-night-700/50"
          >
            {t("bountyCta")}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-gold-400 uppercase">
          <span className="text-2xl leading-none" aria-hidden>
            📋
          </span>
          {t("feedTitle")}
        </h2>
        {feed.length === 0 ? (
          <p className="text-sm text-muted">{t("feedEmpty")}</p>
        ) : (
          <ul className="divide-y divide-gold-500/10 rounded-lg border border-gold-500/15 bg-surface/60">
            {feed.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar
                    name={tx.user.displayName}
                    src={tx.user.avatarUrl}
                    size="md"
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <p className="text-foreground">
                      <span className="mr-1 text-lg leading-none" aria-hidden>
                        {reasonEmoji(tx.reason)}
                      </span>
                      {tx.user.displayName} · {reasonLabel(tx.reason)}
                    </p>
                    <p className="text-xs text-muted">
                      {new Intl.DateTimeFormat(locale, {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(tx.createdAt)}
                    </p>
                    {tx.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tx.photoUrl}
                        alt=""
                        className="mt-2 max-h-24 rounded-md border border-gold-500/20"
                      />
                    ) : null}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-base text-gold-400">
                  +{tx.amount}{" "}
                  <span className="text-xl leading-none" aria-hidden>
                    {typeShort(tx.drinkType)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
