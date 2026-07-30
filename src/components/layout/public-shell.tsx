import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { SiteFooter } from "@/components/layout/site-footer";
import { getSession } from "@/lib/auth/session";

export async function PublicShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const h = await getTranslations("home");
  const n = await getTranslations("nav");
  const f = await getTranslations("footer");
  const session = await getSession();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 px-5 py-5 md:px-10">
        <Link
          href={session ? "/dashboard" : "/"}
          className="text-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase"
        >
          {h("brand")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <LocaleSwitcher />
          <Link
            href="/contact"
            className="rounded-md px-3 py-2 text-sm text-silver-300 hover:text-foreground"
          >
            {f("contact")}
          </Link>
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
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
