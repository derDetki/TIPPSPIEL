import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isMinor } from "@/lib/auth/age";

export const SESSION_COOKIE = "tippspiel_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  userId: string;
  email: string;
  displayName: string;
  preferredLocale: string;
  birthYear: number;
  isMinor: boolean;
  avatarUrl: string | null;
  themeId: string;
};

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be set (min. 16 characters)");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser) {
  return new SignJWT({
    email: user.email,
    displayName: user.displayName,
    preferredLocale: user.preferredLocale,
    birthYear: user.birthYear,
    avatarUrl: user.avatarUrl,
    themeId: user.themeId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || typeof payload.email !== "string") return null;

    const birthYear =
      typeof payload.birthYear === "number"
        ? payload.birthYear
        : Number.parseInt(String(payload.birthYear ?? ""), 10);

    if (!Number.isFinite(birthYear)) return null;

    return {
      userId: payload.sub,
      email: payload.email,
      displayName:
        typeof payload.displayName === "string"
          ? payload.displayName
          : payload.email,
      preferredLocale:
        typeof payload.preferredLocale === "string"
          ? payload.preferredLocale
          : "de",
      birthYear,
      isMinor: isMinor(birthYear),
      avatarUrl:
        typeof payload.avatarUrl === "string" ? payload.avatarUrl : null,
      themeId:
        typeof payload.themeId === "string" ? payload.themeId : "cl-night",
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser) {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
