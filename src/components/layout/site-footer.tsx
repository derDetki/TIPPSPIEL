import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const h = await getTranslations("home");

  return (
    <footer className="mt-auto border-t border-gold-500/10 bg-night-950/40">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-display text-xs font-semibold tracking-[0.18em] text-gold-400 uppercase">
            {h("brand")}
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted">
            {t("tagline")}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <Link href="/rules" className="text-silver-300 hover:text-gold-400">
            {t("rules")}
          </Link>
          <Link href="/contact" className="text-silver-300 hover:text-gold-400">
            {t("contact")}
          </Link>
          <Link
            href="/impressum"
            className="text-silver-300 hover:text-gold-400"
          >
            {t("impressum")}
          </Link>
          <Link href="/privacy" className="text-silver-300 hover:text-gold-400">
            {t("privacy")}
          </Link>
          <Link href="/terms" className="text-silver-300 hover:text-gold-400">
            {t("terms")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
