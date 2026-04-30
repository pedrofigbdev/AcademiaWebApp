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

const getUrl = (contextUrl: string): string => {
  const newUrl = new URL(`${process.env.NEXT_PUBLIC_API_URL}${contextUrl}`);
  const requestUrl = new URL(`${newUrl}`);
  return requestUrl.toString();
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
  const requestUrl = getUrl(url);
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
