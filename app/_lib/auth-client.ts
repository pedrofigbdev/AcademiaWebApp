"use client";

import { createAuthClient } from "better-auth/react";

const serverBaseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const authClient = createAuthClient({
  baseURL: new URL(
    "/api/auth",
    typeof window === "undefined" ? serverBaseUrl : window.location.origin,
  ).toString(),
});
