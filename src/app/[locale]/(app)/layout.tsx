import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/auth/session";
import { getUserPublicProfile } from "@/lib/auth/avatar";
import { getActiveGroupId, listUserGroups } from "@/lib/groups/service";
import { redirect } from "@/i18n/navigation";
import { setRequestLocale } from "next-intl/server";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function AppLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getSession();
  if (!session) {
    redirect({ href: "/login", locale });
  }

  const [groups, activeGroupId, profile] = await Promise.all([
    listUserGroups(session!.userId),
    getActiveGroupId(session!.userId),
    getUserPublicProfile(session!.userId),
  ]);

  const user = {
    ...session!,
    displayName: profile?.displayName ?? session!.displayName,
    avatarUrl: profile?.avatarUrl ?? session!.avatarUrl ?? null,
  };

  return (
    <AppShell user={user} groups={groups} activeGroupId={activeGroupId}>
      {children}
    </AppShell>
  );
}
