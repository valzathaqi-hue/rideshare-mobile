import type { NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authOptions, getNeonAuth } from "@/lib/auth";

const github = NextAuth(authOptions);
type Context = RouteContext<"/api/auth/[...path]">;

export async function GET(request: NextRequest, context: Context) {
  const auth = getNeonAuth();
  if (auth) return auth.handler().GET(request, context);
  return github(request, { params: { nextauth: (await context.params).path } });
}

export async function POST(request: NextRequest, context: Context) {
  const auth = getNeonAuth();
  if (auth) return auth.handler().POST(request, context);
  return github(request, { params: { nextauth: (await context.params).path } });
}
