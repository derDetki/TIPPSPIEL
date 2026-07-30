import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { SiteFooter } from "@/components/layout/site-footer";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ deleted?: string }>;
};

export default async function HomePage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tNav = await getTranslations("nav");
  const f = await getTranslations("footer");

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden
        className="stadium-grid pointer-events-none absolute inset-0 opacity-70"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 md:px-10">
        <span className="text-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase">
          {t("brand")}
        </span>
        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <Link
            href="/contact"
            className="rounded-md px-3 py-2 text-sm text-silver-300 transition hover:text-foreground"
          >
            {f("contact")}
          </Link>
          <Link
            href="/login"
            className="rounded-md px-3 py-2 text-sm text-silver-300 transition hover:text-foreground"
          >
            {tNav("login")}
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 pb-16 pt-8 md:px-10">
        {query.deleted === "1" ? (
          <p className="mb-6 rounded-md border border-gold-500/20 bg-night-800/60 px-4 py-3 text-sm text-silver-300">
            {t("accountDeleted")}
          </p>
        ) : null}
        <p className="text-display mb-4 text-5xl font-bold tracking-tight text-foreground md:text-7xl">
          <span className="gold-text">{t("brand")}</span>
        </p>
        <h1 className="text-display max-w-xl text-2xl font-semibold leading-tight text-silver-300 md:text-3xl">
          {t("headline")}
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted md:text-lg">
          {t("sub")}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-12 items-center justify-center rounded-md bg-gold-500 px-6 text-sm font-semibold text-night-950 transition hover:bg-gold-400"
          >
            {t("ctaPrimary")}
          </Link>
          <Link
            href="/rules"
            className="inline-flex min-h-12 items-center justify-center rounded-md border border-gold-500/30 px-6 text-sm font-medium text-gold-400 transition hover:border-gold-400/60 hover:bg-night-700/50"
          >
            {t("ctaSecondary")}
          </Link>
        </div>
      </section>

      <div className="relative z-10">
        <SiteFooter />
      </div>
    </main>
  );
}
