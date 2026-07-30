"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import { persistLocaleAction } from "@/app/actions/preferences";

const LABELS: Record<Locale, string> = {
  de: "DE",
  en: "EN",
  es: "ES",
  it: "IT",
  fr: "FR",
  hr: "HR",
  bs: "BS",
  "sr-Cyrl": "СР",
  tr: "TR",
};

export function LocaleSwitcher({ persist = false }: { persist?: boolean }) {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        onChange={(e) => {
          const next = e.target.value as Locale;
          if (persist) {
            void persistLocaleAction(next);
          }
          router.replace(pathname, { locale: next });
        }}
        className="appearance-none rounded-md border border-gold-500/20 bg-night-800/80 py-1.5 pr-7 pl-2 text-xs font-medium tracking-wide text-silver-300 outline-none transition hover:border-gold-500/40 focus:ring-2 focus:ring-[var(--ring)]"
      >
        {locales.map((code) => (
          <option key={code} value={code}>
            {LABELS[code]}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute right-2 text-[10px] text-muted"
      >
        ▾
      </span>
    </label>
  );
}
