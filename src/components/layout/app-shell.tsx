import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "./locale-switcher";
import { GroupSwitcher } from "./group-switcher";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { SiteFooter } from "@/components/layout/site-footer";
import type { SessionUser } from "@/lib/auth/session";
import type { GroupSummary } from "@/lib/groups/service";

const APP_LINKS = [
  { href: "/dashboard", key: "dashboard" as const },
  { href: "/groups", key: "groups" as const },
  { href: "/matches", key: "matches" as const },
  { href: "/specials", key: "specials" as const },
  { href: "/standings", key: "standings" as const },
  { href: "/bank", key: "bank" as const },
  { href: "/chat", key: "chat" as const },
  { href: "/rules", key: "rules" as const },
] as const;

export async function AppShell({
  children,
  user,
  groups,
  activeGroupId,
}: {
  children: React.ReactNode;
  user: SessionUser;
  groups: GroupSummary[];
  activeGroupId: string | null;
}) {
  const t = await getTranslations("nav");
  const g = await getTranslations("groups");
  const h = await getTranslations("home");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-gold-500/10 bg-night-900/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/dashboard"
            className="text-display text-sm font-bold tracking-[0.18em] text-gold-400 uppercase"
          >
            {h("brand")}
          </Link>
          <div className="flex items-center gap-2">
            <GroupSwitcher
              groups={groups}
              activeGroupId={activeGroupId}
              label={g("switcher")}
            />
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-night-700/50"
            >
              <Avatar
                name={user.displayName}
                src={user.avatarUrl}
                size="md"
              />
              <span className="hidden text-xs text-silver-300 sm:inline">
                {user.displayName}
              </span>
            </Link>
            <LocaleSwitcher persist />
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md px-2 py-1.5 text-xs text-muted hover:text-gold-400"
              >
                {t("logout")}
              </button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2">
          {APP_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md px-3 py-2 text-sm text-silver-300 transition hover:bg-night-700/60 hover:text-gold-400"
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
      <SiteFooter />
    </div>
  );
}
