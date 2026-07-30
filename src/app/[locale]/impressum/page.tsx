import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/layout/public-shell";
import { getLegalConfig } from "@/lib/legal/config";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ImpressumPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const legal = getLegalConfig();

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl space-y-6 px-5 pb-10 md:px-10">
        <h1 className="text-display text-3xl font-bold md:text-4xl">
          {t("impressumTitle")}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          {t("impressumIntro")}
        </p>

        {!legal.configured ? (
          <p className="rounded-md border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm text-gold-400">
            {t("placeholderNotice")}
          </p>
        ) : null}

        <section className="space-y-2 rounded-lg border border-gold-500/15 bg-surface/60 p-5 text-sm text-silver-300">
          <h2 className="text-base font-semibold text-gold-400">
            {t("provider")}
          </h2>
          <p className="whitespace-pre-line text-foreground">{legal.name}</p>
          <p className="whitespace-pre-line">{legal.address}</p>
          <p>
            {t("email")}:{" "}
            {legal.email !== "—" ? (
              <a
                href={`mailto:${legal.email}`}
                className="text-gold-400 hover:underline"
              >
                {legal.email}
              </a>
            ) : (
              legal.email
            )}
          </p>
          {legal.phone !== "—" ? (
            <p>
              {t("phone")}: {legal.phone}
            </p>
          ) : null}
        </section>

        <section className="space-y-2 rounded-lg border border-gold-500/15 bg-surface/60 p-5 text-sm text-silver-300">
          <h2 className="text-base font-semibold text-gold-400">
            {t("liabilityTitle")}
          </h2>
          <p className="leading-relaxed">{t("liabilityBody")}</p>
        </section>

        <section className="space-y-2 rounded-lg border border-gold-500/15 bg-surface/60 p-5 text-sm text-silver-300">
          <h2 className="text-base font-semibold text-gold-400">
            {t("disputeTitle")}
          </h2>
          <p className="leading-relaxed">{t("disputeBody")}</p>
        </section>
      </article>
    </PublicShell>
  );
}
