import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  deactivateAction,
  deleteAccountAction,
  logoutAction,
  removeAvatarAction,
  updateAvatarAction,
  updatePreferencesAction,
} from "@/app/actions/auth";
import { getSession } from "@/lib/auth/session";
import { getUserPublicProfile } from "@/lib/auth/avatar";
import { redirect } from "@/i18n/navigation";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Avatar } from "@/components/ui/avatar";
import { ThemePicker } from "@/components/profile/theme-picker";
import { locales, type Locale } from "@/i18n/routing";
import { resolveThemeId, THEME_IDS, type ThemeId } from "@/lib/themes";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    avatar?: string;
    avatarRemoved?: string;
    prefs?: string;
    error?: string;
  }>;
};

const LOCALE_NATIVE: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  it: "Italiano",
  fr: "Français",
  hr: "Hrvatski",
  bs: "Bosanski",
  "sr-Cyrl": "Српски",
  tr: "Türkçe",
};

export default async function ProfilePage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const profile = await getUserPublicProfile(session!.userId);
  const t = await getTranslations("nav");
  const p = await getTranslations("profile");

  const avatarUrl = profile?.avatarUrl ?? session!.avatarUrl;
  const displayName = profile?.displayName ?? session!.displayName;
  const preferredLocale = (profile?.preferredLocale ??
    session!.preferredLocale ??
    locale) as Locale;
  const themeId = resolveThemeId(profile?.themeId ?? session!.themeId);

  const themeLabels = Object.fromEntries(
    THEME_IDS.map((id) => [id, p(`theme_${id}` as "theme_cl-night")]),
  ) as Record<ThemeId, string>;

  const banner =
    query.prefs === "1"
      ? p("prefsSaved")
      : query.avatar === "1"
        ? p("avatarUpdated")
        : query.avatarRemoved === "1"
          ? p("avatarRemoved")
          : query.error === "missing"
            ? p("errorAvatarMissing")
            : query.error === "type"
              ? p("errorAvatarType")
              : query.error === "size"
                ? p("errorAvatarSize")
                : query.error === "invalid"
                  ? p("errorPrefsInvalid")
                  : null;

  const isError = Boolean(query.error);

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-display text-3xl font-bold">{t("profile")}</h1>

      {banner ? (
        <p
          className={`rounded-md px-4 py-3 text-sm ${
            isError
              ? "border border-danger/30 bg-danger/10 text-danger"
              : "border border-success/30 bg-success/10 text-success"
          }`}
        >
          {banner}
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={displayName} src={avatarUrl} size="xl" />
          <div className="min-w-0 space-y-1">
            <p className="truncate text-lg font-semibold text-foreground">
              {displayName}
            </p>
            <p className="truncate text-sm text-muted">{session!.email}</p>
          </div>
        </div>

        <form
          action={updateAvatarAction}
          encType="multipart/form-data"
          className="space-y-3 border-t border-gold-500/10 pt-4"
        >
          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {p("avatar")}
            </span>
            <input
              type="file"
              name="avatar"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              className="block w-full text-sm text-silver-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-500/15 file:px-3 file:py-2 file:text-sm file:font-medium file:text-gold-400"
            />
          </label>
          <p className="text-xs text-muted">{p("avatarHint")}</p>
          <button
            type="submit"
            className="min-h-11 rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950 hover:bg-gold-400"
          >
            {p("avatarUpload")}
          </button>
        </form>
        {avatarUrl ? (
          <form action={removeAvatarAction}>
            <ConfirmButton
              confirmMessage={p("avatarRemoveConfirm")}
              className="min-h-11 rounded-md border border-danger/40 px-4 text-sm text-danger hover:bg-danger/10"
            >
              {p("avatarRemove")}
            </ConfirmButton>
          </form>
        ) : null}

        <div className="space-y-3 border-t border-gold-500/10 pt-4">
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">{p("name")}</p>
            <p className="text-foreground">{displayName}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">{p("email")}</p>
            <p className="text-foreground">{session!.email}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted uppercase">
              {p("birthYear")}
            </p>
            <p className="text-foreground">{session!.birthYear}</p>
          </div>
          <p className="text-sm text-gold-400">
            {session!.isMinor ? p("modeKid") : p("modeAdult")}
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <div>
          <h2 className="text-sm font-medium tracking-wide text-gold-400 uppercase">
            {p("settingsTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{p("settingsHint")}</p>
        </div>

        <form action={updatePreferencesAction} className="space-y-5">
          <label className="block space-y-1.5">
            <span className="text-xs tracking-wide text-muted uppercase">
              {p("language")}
            </span>
            <select
              name="preferredLocale"
              defaultValue={preferredLocale}
              className="w-full rounded-md border border-gold-500/20 bg-night-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            >
              {locales.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_NATIVE[code]}
                </option>
              ))}
            </select>
            <span className="block text-xs text-muted">{p("languageHint")}</span>
          </label>

          <div className="space-y-2">
            <p className="text-xs tracking-wide text-muted uppercase">
              {p("theme")}
            </p>
            <p className="text-xs text-muted">{p("themeHint")}</p>
            <ThemePicker
              name="themeId"
              value={themeId}
              labels={themeLabels}
            />
          </div>

          <button
            type="submit"
            className="min-h-11 w-full rounded-md bg-gold-500 text-sm font-semibold text-night-950 hover:bg-gold-400"
          >
            {p("saveSettings")}
          </button>
        </form>
      </section>

      <div className="flex flex-wrap gap-3">
        <form action={logoutAction}>
          <button
            type="submit"
            className="min-h-11 rounded-md border border-gold-500/30 px-4 text-sm text-gold-400 hover:bg-night-700/50"
          >
            {t("logout")}
          </button>
        </form>
        <form action={deactivateAction}>
          <ConfirmButton
            confirmMessage={p("deactivateConfirm")}
            className="min-h-11 rounded-md border border-danger/40 px-4 text-sm text-danger hover:bg-danger/10"
          >
            {p("deactivate")}
          </ConfirmButton>
        </form>
      </div>
      <p className="text-sm text-muted">{p("deactivateHint")}</p>

      <section className="space-y-3 rounded-lg border border-danger/25 bg-danger/5 p-5">
        <h2 className="text-sm font-medium text-danger">{p("deleteTitle")}</h2>
        <p className="text-sm text-muted">{p("deleteHint")}</p>
        <form action={deleteAccountAction}>
          <ConfirmButton
            confirmMessage={p("deleteConfirm")}
            className="min-h-11 rounded-md bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90"
          >
            {p("delete")}
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
