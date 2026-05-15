import { cookies } from "next/headers";
import { getAuth } from "./auth";

const BETTER_AUTH_SESSION_COOKIE_PATTERN =
  /^(?:__Secure-)?better-auth\.session_token(?:\.\d+)?$/;

async function getServerSessionCookies() {
  const cookieStore = await cookies();

  return cookieStore
    .getAll()
    .filter((cookie) =>
      BETTER_AUTH_SESSION_COOKIE_PATTERN.test(cookie.name),
    );
}

export async function hasServerSessionCookie() {
  const sessionCookies = await getServerSessionCookies();

  return sessionCookies.length > 0;
}

export async function getServerSessionCookieHeader() {
  const sessionCookies = await getServerSessionCookies();

  if (sessionCookies.length === 0) {
    return null;
  }

  return sessionCookies
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
}

export async function getServerSessionToken() {
  const sessionCookies = await getServerSessionCookies();

  if (sessionCookies.length === 0) {
    return null;
  }

  // O valor do cookie better-auth.session_token é o próprio token.
  return sessionCookies[0].value;
}

export async function getServerSession() {
  const cookieHeader = await getServerSessionCookieHeader();
  const sessionToken = await getServerSessionToken();

  if (!cookieHeader && !sessionToken) return null;

  const headers = new Headers();
  if (cookieHeader) headers.set("cookie", cookieHeader);
  if (sessionToken) {
    headers.set("Authorization", `Bearer ${sessionToken}`);
    headers.set("x-better-auth-session-token", sessionToken);
  }

  const session = await getAuth().api.getSession({ headers });

  return session;
}
