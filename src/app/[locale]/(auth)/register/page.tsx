import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { registerAction } from "@/app/actions/auth";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function RegisterPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const n = await getTranslations("nav");

  const currentYear = new Date().getFullYear();

  const errorMessage =
    query.error === "exists"
      ? t("errorExists")
      : query.error === "weak"
        ? t("errorWeak")
        : query.error === "missing"
          ? t("errorMissing")
          : query.error === "birthYear"
            ? t("errorBirthYear")
            : null;

  const loginHref = query.next
    ? `/login?next=${encodeURIComponent(query.next)}`
    : "/login";

  return (
    <div className="rounded-lg border border-gold-500/15 bg-surface/70 p-6 shadow-[0_0_40px_-20px_rgba(201,162,39,0.35)]">
      <h1 className="text-display text-2xl font-bold">{t("registerTitle")}</h1>
      {errorMessage ? (
        <p className="mt-2 text-sm text-danger">{errorMessage}</p>
      ) : null}
      <form action={registerAction} className="mt-6 space-y-4">
        {query.next ? (
          <input type="hidden" name="next" value={query.next} />
        ) : null}
        <label className="block space-y-1.5">
          <span className="text-xs tracking-wide text-silver-300 uppercase">
            {t("displayName")}
          </span>
          <input
            name="displayName"
            type="text"
            required
            minLength={2}
            autoComplete="nickname"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs tracking-wide text-silver-300 uppercase">
            {t("birthYear")}
          </span>
          <input
            name="birthYear"
            type="number"
            required
            min={currentYear - 120}
            max={currentYear}
            placeholder="2012"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </label>
        <p className="text-xs text-muted">{t("birthYearHint")}</p>
        <label className="block space-y-1.5">
          <span className="text-xs tracking-wide text-silver-300 uppercase">
            {t("email")}
          </span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs tracking-wide text-silver-300 uppercase">
            {t("password")}
          </span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </label>
        <p className="text-xs text-muted">{t("passwordHint")}</p>
        <button
          type="submit"
          className="flex min-h-11 w-full items-center justify-center rounded-md bg-gold-500 text-sm font-semibold text-night-950 transition hover:bg-gold-400"
        >
          {n("register")}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {t("hasAccount")}{" "}
        <Link href={loginHref} className="text-gold-400 hover:underline">
          {n("login")}
        </Link>
      </p>
    </div>
  );
}
