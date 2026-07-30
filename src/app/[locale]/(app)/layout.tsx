import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/auth/session";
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

  const groups = await listUserGroups(session!.userId);
  const activeGroupId = await getActiveGroupId(session!.userId);

  return (
    <AppShell user={session!} groups={groups} activeGroupId={activeGroupId}>
      {children}
    </AppShell>
  );
}
