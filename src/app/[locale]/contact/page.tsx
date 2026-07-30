import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/layout/public-shell";
import { contactAction } from "@/app/actions/contact";
import { getSession } from "@/lib/auth/session";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ sent?: string; error?: string }>;
};

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const session = await getSession();

  const banner =
    query.sent === "1"
      ? t("sent")
      : query.error === "missing"
        ? t("errorMissing")
        : query.error === "invalid"
          ? t("errorInvalid")
          : query.error === "tooLong"
            ? t("errorTooLong")
            : null;

  return (
    <PublicShell>
      <div className="mx-auto max-w-xl space-y-6 px-5 pb-10 md:px-10">
        <div>
          <h1 className="text-display flex items-center gap-3 text-3xl font-bold md:text-4xl">
            <span className="text-4xl leading-none" aria-hidden>
              ✉️
            </span>
            {t("title")}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t("intro")}
          </p>
        </div>

        {banner ? (
          <p
            className={`rounded-md px-4 py-3 text-sm ${
              query.error
                ? "border border-danger/30 bg-danger/10 text-danger"
                : "border border-success/30 bg-success/10 text-success"
            }`}
          >
            {banner}
          </p>
        ) : null}

        <form
          action={contactAction}
          className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5"
        >
          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {t("name")}
            </span>
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={session?.displayName ?? ""}
              className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {t("email")}
            </span>
            <input
              name="email"
              type="email"
              required
              maxLength={120}
              defaultValue={session?.email ?? ""}
              className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {t("topic")}
            </span>
            <select
              name="topic"
              required
              defaultValue="question"
              className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            >
              <option value="question">{t("topicQuestion")}</option>
              <option value="idea">{t("topicIdea")}</option>
              <option value="feedback">{t("topicFeedback")}</option>
              <option value="other">{t("topicOther")}</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {t("message")}
            </span>
            <textarea
              name="body"
              required
              rows={6}
              maxLength={4000}
              placeholder={t("messagePlaceholder")}
              className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
          </label>

          <p className="text-xs text-muted">{t("privacyNote")}</p>

          <button
            type="submit"
            className="min-h-11 w-full rounded-md bg-gold-500 text-sm font-semibold text-night-950 hover:bg-gold-400"
          >
            {t("submit")}
          </button>
        </form>
      </div>
    </PublicShell>
  );
}
