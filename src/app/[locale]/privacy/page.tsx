import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/layout/public-shell";
import { getLegalConfig } from "@/lib/legal/config";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const legal = getLegalConfig();

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-5 pb-10 md:px-10">
        <h1 className="text-display text-3xl font-bold md:text-4xl">
          {t("privacyTitle")}
        </h1>
        <p className="text-sm leading-relaxed text-muted">{t("privacyIntro")}</p>

        {!legal.configured ? (
          <p className="rounded-md border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm text-gold-400">
            {t("placeholderNotice")}
          </p>
        ) : null}

        {(
          [
            ["privacyController", "privacyControllerBody"],
            ["privacyData", "privacyDataBody"],
            ["privacyPurpose", "privacyPurposeBody"],
            ["privacyLegal", "privacyLegalBody"],
            ["privacyStorage", "privacyStorageBody"],
            ["privacyRights", "privacyRightsBody"],
            ["privacyCookies", "privacyCookiesBody"],
            ["privacyContact", "privacyContactBody"],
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
            {titleKey === "privacyController" && legal.email !== "—" ? (
              <p className="pt-1">
                {t("email")}:{" "}
                <a
                  href={`mailto:${legal.email}`}
                  className="text-gold-400 hover:underline"
                >
                  {legal.email}
                </a>
              </p>
            ) : null}
          </section>
        ))}
      </article>
    </PublicShell>
  );
}
