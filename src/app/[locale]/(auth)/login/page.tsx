import { Link } from "@/i18n/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { loginAction } from "@/app/actions/auth";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; deactivated?: string; next?: string }>;
};

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const n = await getTranslations("nav");

  const errorMessage =
    query.error === "invalid"
      ? t("errorInvalid")
      : query.error === "missing"
        ? t("errorMissing")
        : null;

  const registerHref = query.next
    ? `/register?next=${encodeURIComponent(query.next)}`
    : "/register";

  return (
    <div className="rounded-lg border border-gold-500/15 bg-surface/70 p-6 shadow-[0_0_40px_-20px_rgba(201,162,39,0.35)]">
      <h1 className="text-display text-2xl font-bold">{t("loginTitle")}</h1>
      {query.deactivated === "1" ? (
        <p className="mt-2 text-sm text-gold-400">{t("deactivatedHint")}</p>
      ) : null}
      {errorMessage ? (
        <p className="mt-2 text-sm text-danger">{errorMessage}</p>
      ) : null}
      <form action={loginAction} className="mt-6 space-y-4">
        {query.next ? (
          <input type="hidden" name="next" value={query.next} />
        ) : null}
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
            placeholder="you@email.com"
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
            autoComplete="current-password"
            className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </label>
        <button
          type="submit"
          className="flex min-h-11 w-full items-center justify-center rounded-md bg-gold-500 text-sm font-semibold text-night-950 transition hover:bg-gold-400"
        >
          {n("login")}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {t("noAccount")}{" "}
        <Link href={registerHref} className="text-gold-400 hover:underline">
          {n("register")}
        </Link>
      </p>
    </div>
  );
}
