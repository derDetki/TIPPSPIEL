import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/layout/public-shell";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function RulesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rules");

  const examples = [
    { tip: t("ex1Tip"), result: t("ex1Result"), points: t("ex1Points") },
    { tip: t("ex2Tip"), result: t("ex2Result"), points: t("ex2Points") },
    { tip: t("ex3Tip"), result: t("ex3Result"), points: t("ex3Points") },
    { tip: t("ex4Tip"), result: t("ex4Result"), points: t("ex4Points") },
  ];

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-8 px-5 pb-10 md:px-10">
        <div>
          <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
            <span className="text-4xl leading-none" aria-hidden>
              📜
            </span>
            {t("title")}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t("intro")}
          </p>
        </div>

        <section className="rounded-lg border border-gold-500/25 bg-gold-500/5 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {t("quickTitle")}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-silver-300 md:text-base">
            <li>{t("quick1")}</li>
            <li>{t("quick2")}</li>
            <li>{t("quick3")}</li>
            <li>{t("quick4")}</li>
          </ol>
        </section>

        <section className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            ⚽ {t("pointsTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-muted">{t("pointsIntro")}</p>
          <div className="overflow-hidden rounded-md border border-gold-500/15">
            <table className="w-full text-sm">
              <thead className="bg-night-800/80 text-left text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-3 py-2">{t("tableWhat")}</th>
                  <th className="px-3 py-2 text-right">{t("tablePoints")}</th>
                </tr>
              </thead>
              <tbody className="text-silver-300">
                <tr className="border-t border-gold-500/10">
                  <td className="px-3 py-2.5">{t("pointsExact")}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-gold-400">
                    4
                  </td>
                </tr>
                <tr className="border-t border-gold-500/10">
                  <td className="px-3 py-2.5">{t("pointsDiff")}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-gold-400">
                    3
                  </td>
                </tr>
                <tr className="border-t border-gold-500/10">
                  <td className="px-3 py-2.5">{t("pointsTrend")}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-gold-400">
                    2
                  </td>
                </tr>
                <tr className="border-t border-gold-500/10">
                  <td className="px-3 py-2.5">{t("pointsNone")}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-gold-400">
                    0
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted">{t("pointsDeadline")}</p>
          <p className="text-sm text-muted">{t("pointsScope")}</p>

          <h3 className="pt-2 text-sm font-semibold text-foreground">
            {t("examplesTitle")}
          </h3>
          <ul className="space-y-3">
            {examples.map((ex) => (
              <li
                key={ex.tip}
                className="rounded-md border border-gold-500/10 bg-night-800/40 px-3 py-3 text-sm"
              >
                <p className="text-silver-300">
                  <span className="text-muted">{t("examplesTip")}:</span> {ex.tip}
                </p>
                <p className="mt-1 text-silver-300">
                  <span className="text-muted">{t("examplesResult")}:</span>{" "}
                  {ex.result}
                </p>
                <p className="mt-1 font-medium text-gold-400">{ex.points}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            🍻 {t("vaultTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-muted">{t("vaultIntro")}</p>

          <div className="space-y-3">
            <div className="rounded-md border border-gold-500/10 bg-night-800/40 p-3">
              <h3 className="font-semibold text-foreground">
                ⚡ {t("boosterName")}
              </h3>
              <p className="mt-1 text-sm text-silver-300">{t("boosterWhat")}</p>
              <p className="mt-1 text-sm text-muted">{t("boosterCost")}</p>
              <p className="mt-1 text-sm text-muted">{t("boosterLimit")}</p>
            </div>
            <div className="rounded-md border border-gold-500/10 bg-night-800/40 p-3">
              <h3 className="font-semibold text-foreground">
                🛟 {t("bailoutName")}
              </h3>
              <p className="mt-1 text-sm text-silver-300">{t("bailoutWhat")}</p>
              <p className="mt-1 text-sm text-muted">{t("bailoutCost")}</p>
              <p className="mt-1 text-sm text-muted">{t("bailoutWhen")}</p>
            </div>
            <div className="rounded-md border border-gold-500/10 bg-night-800/40 p-3">
              <h3 className="font-semibold text-foreground">
                🎯 {t("bountyName")}
              </h3>
              <p className="mt-1 text-sm text-silver-300">{t("bountyWhat")}</p>
              <p className="mt-1 text-sm text-muted">{t("bountyCost")}</p>
              <p className="mt-1 text-sm text-muted">{t("bountyWho")}</p>
            </div>
            <div className="rounded-md border border-gold-500/10 bg-night-800/40 p-3">
              <h3 className="font-semibold text-foreground">
                💰 {t("payoutName")}
              </h3>
              <p className="mt-1 text-sm text-silver-300">{t("payoutWhat")}</p>
            </div>
          </div>
          <p className="text-sm text-muted">{t("vaultKids")}</p>
        </section>

        <section className="space-y-3 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            🏅 {t("specialsTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            {t("specialsIntro")}
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-silver-300">
            <li>{t("specialsAdvance")}</li>
            <li>{t("specialsChamp")}</li>
            <li>{t("specialsFinalist")}</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            👥 {t("groupsTitle")}
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-silver-300">
            <li>{t("groupsInvite")}</li>
            <li>{t("groupsChat")}</li>
            <li>{t("groupsAdmin")}</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            ❓ {t("faqTitle")}
          </h2>
          <div className="space-y-4 text-sm">
            <div>
              <p className="font-medium text-foreground">{t("faq1Q")}</p>
              <p className="mt-1 text-muted">{t("faq1A")}</p>
            </div>
            <div>
              <p className="font-medium text-foreground">{t("faq2Q")}</p>
              <p className="mt-1 text-muted">{t("faq2A")}</p>
            </div>
            <div>
              <p className="font-medium text-foreground">{t("faq3Q")}</p>
              <p className="mt-1 text-muted">{t("faq3A")}</p>
            </div>
          </div>
        </section>
      </article>
    </PublicShell>
  );
}
