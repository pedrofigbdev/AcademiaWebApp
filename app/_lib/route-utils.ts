import { NextResponse } from "next/server";

import { requireUserFromHeaders } from "./auth";

export function jsonError(status: number, error: string, code: string) {
  return NextResponse.json({ error, code }, { status });
}

export async function getUserOrNull(request: Request) {
  return requireUserFromHeaders(request.headers);
}

