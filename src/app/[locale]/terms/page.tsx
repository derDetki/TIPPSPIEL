import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/layout/public-shell";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-5 pb-10 md:px-10">
        <h1 className="text-display text-3xl font-bold md:text-4xl">
          {t("termsTitle")}
        </h1>
        <p className="text-sm leading-relaxed text-muted">{t("termsIntro")}</p>

        {(
          [
            ["termsScope", "termsScopeBody"],
            ["termsAccount", "termsAccountBody"],
            ["termsPlay", "termsPlayBody"],
            ["termsVault", "termsVaultBody"],
            ["termsConduct", "termsConductBody"],
            ["termsLiability", "termsLiabilityBody"],
          ] as const
        ).map(([titleKey, bodyKey]) => (
          <section
            key={titleKey}
            className="space-y-2 rounded-lg border border-gold-500/15 bg-surface/60 p-5 text-sm text-silver-300"
          >
            <h2 className="text-base font-semibold text-gold-400">
              {t(titleKey)}
            </h2>
            <p className="leading-relaxed whitespace-pre-line">{t(bodyKey)}</p>
          </section>
        ))}
      </article>
    </PublicShell>
  );
}
