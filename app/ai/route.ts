import { getServerSessionCookieHeader, getServerSessionToken } from "@/app/_lib/auth-server";

export async function POST(request: Request) {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiBaseUrl) {
    return Response.json(
      { error: "API URL nao configurada." },
      { status: 500 },
    );
  }

  const requestHeaders = new Headers();
  const cookieHeader = await getServerSessionCookieHeader();
  const sessionToken = await getServerSessionToken();

  requestHeaders.set("content-type", "application/json");
  requestHeaders.set("accept", request.headers.get("accept") ?? "*/*");

  if (cookieHeader) {
    requestHeaders.set("cookie", cookieHeader);
  }

  if (sessionToken) {
    requestHeaders.set("Authorization", `Bearer ${sessionToken}`);
    requestHeaders.set("x-better-auth-session-token", sessionToken);
  }

  const apiResponse = await fetch(new URL("/ai/", apiBaseUrl), {
    method: "POST",
    headers: requestHeaders,
    body: await request.text(),
  });

  return new Response(apiResponse.body, {
    status: apiResponse.status,
    statusText: apiResponse.statusText,
    headers: {
      "content-type":
        apiResponse.headers.get("content-type") ?? "text/plain; charset=utf-8",
    },
  });
}
