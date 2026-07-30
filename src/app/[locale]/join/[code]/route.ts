import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { joinGroupByCode } from "@/lib/groups/service";

type Params = { params: Promise<{ locale: string; code: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { locale, code } = await params;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const login = new URL(`/${locale}/login`, request.url);
    login.searchParams.set("next", `/join/${code}`);
    return NextResponse.redirect(login);
  }

  const result = await joinGroupByCode({
    userId: session.userId,
    inviteCode: code,
  });

  const targetGroupId = result.ok
    ? result.groupId
    : result.error === "alreadyMember"
      ? result.groupId
      : undefined;

  let destination: string;
  if (result.ok) {
    destination = `/${locale}/groups/${result.groupId}?joined=1`;
  } else if (result.error === "alreadyMember" && result.groupId) {
    destination = `/${locale}/groups/${result.groupId}?already=1`;
  } else {
    destination = `/${locale}/groups?error=${result.error}`;
  }

  const response = NextResponse.redirect(new URL(destination, request.url));

  if (targetGroupId) {
    response.cookies.set("tippspiel_active_group", targetGroupId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}
