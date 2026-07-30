import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { getSession } from "@/lib/auth/session";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function RulesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rules");
  const n = await getTranslations("nav");
  const h = await getTranslations("home");
  const session = await getSession();

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between gap-3 px-5 py-5 md:px-10">
        <Link
          href={session ? "/dashboard" : "/"}
          className="text-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase"
        >
          {h("brand")}
        </Link>
        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          {session ? (
            <Link
              href="/dashboard"
              className="rounded-md px-3 py-2 text-sm text-silver-300 hover:text-foreground"
            >
              {n("dashboard")}
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-sm text-silver-300 hover:text-foreground"
            >
              {n("login")}
            </Link>
          )}
        </div>
      </header>

      <article className="mx-auto max-w-3xl space-y-6 px-5 pb-16 md:px-10">
        <div>
          <h1 className="text-display text-3xl font-bold text-foreground md:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">
            {t("intro")}
          </p>
        </div>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {t("pointsTitle")}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-silver-300">
            <li>{t("pointsExact")}</li>
            <li>{t("pointsDiff")}</li>
            <li>{t("pointsTrend")}</li>
            <li>{t("pointsDeadline")}</li>
          </ul>
        </section>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {t("vaultTitle")}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-silver-300">
            <li>{t("vaultBooster")}</li>
            <li>{t("vaultBailout")}</li>
            <li>{t("vaultBounty")}</li>
            <li>{t("vaultPayout")}</li>
            <li>{t("vaultKids")}</li>
          </ul>
        </section>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {t("specialsTitle")}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-silver-300">
            <li>{t("specialsAdvance")}</li>
            <li>{t("specialsChamp")}</li>
            <li>{t("specialsFinalist")}</li>
          </ul>
        </section>

        <section className="rounded-lg border border-gold-500/15 bg-surface/60 p-5">
          <h2 className="text-lg font-semibold text-gold-400">
            {t("groupsTitle")}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-silver-300">
            <li>{t("groupsInvite")}</li>
            <li>{t("groupsChat")}</li>
          </ul>
        </section>
      </article>
    </div>
  );
}
