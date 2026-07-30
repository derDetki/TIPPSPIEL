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
  listActiveBounties,
} from "@/lib/bank/service";
import {
  bailoutAction,
  bountyAction,
  depositAction,
} from "@/app/actions/bank";
import { ContributionFields } from "@/components/bank/contribution-fields";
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

  const isKid = session!.isMinor;
  const typeOptions = isKid
    ? [
        { value: "candy", label: t("candy") },
        { value: "photo", label: t("photo") },
      ]
    : [
        { value: "beer", label: t("beer") },
        { value: "soda", label: t("soda") },
      ];

  const [preview, feed, booster, bailout, bounties, upcomingDays] =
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
        <h1 className="text-display text-3xl font-bold">{t("title")}</h1>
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
            ["beer", preview.vault.beer],
            ["soda", preview.vault.soda],
            ["candy", preview.vault.candy],
            ["photo", preview.vault.photo],
            ["total", preview.total],
          ] as const
        ).map(([key, value]) => (
          <div
            key={key}
            className="rounded-lg border border-gold-500/15 bg-surface/60 p-5"
          >
            <p className="text-xs tracking-wide text-muted uppercase">
              {t(key)}
            </p>
            <p
              className={`mt-2 font-mono text-3xl ${
                key === "total" ? "text-foreground" : "text-gold-400"
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("jackpotPreview")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {preview.standings.map((row) => (
            <li key={row.userId} className="flex justify-between">
              <span>
                {row.rank}. {row.displayName}
              </span>
              <span className="font-mono text-gold-400">
                {row.units} {t("units")}
              </span>
            </li>
          ))}
          {preview.standings.length === 0 ? (
            <li className="text-muted">{t("noStandings")}</li>
          ) : null}
        </ul>
        <p className="mt-3 text-xs text-muted">{t("jackpotHint")}</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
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
          <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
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
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
          {t("bountyTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("bountyHint")}</p>
        {bounties.length > 0 ? (
          <ul className="mt-3 space-y-1 text-sm text-silver-300">
            {bounties.map((bounty) => (
              <li key={bounty.id}>
                MD {bounty.matchDay} · {bounty.creator.displayName}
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
        <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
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
                <div className="min-w-0">
                  <p className="text-foreground">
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
                <span className="shrink-0 font-mono text-gold-400">
                  +{tx.amount} {typeShort(tx.drinkType)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
