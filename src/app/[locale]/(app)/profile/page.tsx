import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  deactivateAction,
  deleteAccountAction,
  logoutAction,
} from "@/app/actions/auth";
import { getSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { ConfirmButton } from "@/components/ui/confirm-button";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ProfilePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const t = await getTranslations("nav");
  const p = await getTranslations("profile");

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-display text-3xl font-bold">{t("profile")}</h1>
      <section className="space-y-3 rounded-lg border border-gold-500/15 bg-surface/60 p-5">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">{p("name")}</p>
          <p className="text-foreground">{session!.displayName}</p>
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
