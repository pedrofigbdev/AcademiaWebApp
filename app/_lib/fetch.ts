import { getServerSessionCookieHeader, getServerSessionToken } from "./auth-server";

const getBody = <T>(c: Response | Request): Promise<T> => {
  const contentType = c.headers.get("content-type") ?? "";

  if ("status" in c && c.status === 204) {
    return Promise.resolve(null as T);
  }

  if (!contentType.includes("application/json")) {
    return Promise.resolve(null as T);
  }

  return c.json() as Promise<T>;
};

const normalizeApiPath = (contextUrl: string) => {
  if (
    contextUrl.startsWith("/home/") ||
    contextUrl.startsWith("/stats") ||
    contextUrl.startsWith("/workout-plans") ||
    contextUrl.startsWith("/me")
  ) {
    return `/api${contextUrl}`;
  }

  return contextUrl;
};

const getUrl = async (contextUrl: string): Promise<string> => {
  const normalizedUrl = normalizeApiPath(contextUrl);

  if (typeof window !== "undefined") {
    return normalizedUrl;
  }

  const baseUrlFromEnv =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null);
  if (baseUrlFromEnv) {
    return new URL(normalizedUrl, baseUrlFromEnv).toString();
  }

  const { headers } = await import("next/headers");
  const requestHeaders = await headers();
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const fallbackBaseUrl = host ? `${protocol}://${host}` : "http://localhost:3000";

  return new URL(normalizedUrl, fallbackBaseUrl).toString();
};

const getHeaders = async (headers?: HeadersInit): Promise<HeadersInit> => {
  const requestHeaders = new Headers(headers);
  const sessionCookieHeader = await getServerSessionCookieHeader();
  const sessionToken = await getServerSessionToken();

  if (sessionCookieHeader) {
    requestHeaders.set("cookie", sessionCookieHeader);
  }

  if (sessionToken) {
    requestHeaders.set("Authorization", `Bearer ${sessionToken}`);
    requestHeaders.set("x-better-auth-session-token", sessionToken);
  }

  if (!requestHeaders.has("accept")) {
    requestHeaders.set("accept", "application/json");
  }

  return requestHeaders;
};

export const customFetch = async <T>(
  url: string,
  options: RequestInit
): Promise<T> => {
  const requestUrl = await getUrl(url);
  const requestHeaders = await getHeaders(options.headers);

  const requestInit: RequestInit = {
    ...options,
    headers: requestHeaders,
    credentials: "include",
  };

  const response = await fetch(requestUrl, requestInit);
  const data = await getBody<T>(response);

  return { status: response.status, data, headers: response.headers } as T;
};
