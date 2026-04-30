import { cookies } from "next/headers";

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

  // O valor do cookie better-auth.session_token é o próprio token
  return sessionCookies[0].value;
}

import { authClient } from "./auth-client";

export async function getServerSession() {
  const cookieHeader = await getServerSessionCookieHeader();
  const sessionToken = await getServerSessionToken();

  if (!cookieHeader && !sessionToken) return null;

  const headers: Record<string, string> = {};
  if (cookieHeader) headers.cookie = cookieHeader;
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
    headers["x-better-auth-session-token"] = sessionToken;
  }

  const { data } = await authClient.getSession({
    fetchOptions: {
      headers,
    },
  });

  return data;
}
