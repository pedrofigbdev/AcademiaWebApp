import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { bearer, openAPI } from "better-auth/plugins";

import { getPrisma } from "./db";

const configuredOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  ...(process.env.ALLOWED_ORIGINS?.split(",") ?? []),
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",") ?? []),
]
  .map((origin) => origin.trim())
  .filter(Boolean);

const betterAuthBaseUrl =
  process.env.BETTER_AUTH_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

let authInstance: ReturnType<typeof betterAuth> | null = null;

export function getAuth() {
  if (authInstance) {
    return authInstance;
  }

  const secret = process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is required");
  }

  authInstance = betterAuth({
    secret,
    trustedOrigins: (request) => {
      const requestUrl = request ? new URL(request.url) : null;
      const forwardedHost = request?.headers.get("x-forwarded-host");
      const host = forwardedHost ?? request?.headers.get("host");
      const protocol =
        request?.headers.get("x-forwarded-proto") ??
        requestUrl?.protocol ??
        "http:";
      const normalizedProtocol = protocol.replace(/:$/, "");
      const sameHostOrigin = host ? `${normalizedProtocol}://${host}` : null;
      const requestOrigin = request?.headers.get("origin");

      return Array.from(
        new Set(
          [requestOrigin, sameHostOrigin, ...configuredOrigins].filter(
            (origin): origin is string => Boolean(origin),
          ),
        ),
      );
    },
    baseURL: betterAuthBaseUrl,
    database: prismaAdapter(getPrisma(), {
      provider: "postgresql",
    }),
    socialProviders: {
      google: {
        prompt: "select_account",
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      },
    },
    plugins: [bearer(), openAPI()],
  });

  return authInstance;
}

export async function requireUserFromHeaders(headers: Headers) {
  const session = await getAuth().api.getSession({ headers });
  return session?.user ?? null;
}
