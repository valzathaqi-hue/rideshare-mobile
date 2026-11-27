import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { getServerSession, type DefaultSession, type NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";

// GitHub verifikon identitetin. Roli lexohet veçmas nga Neon.
export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt", maxAge: 2 * 60 * 60 },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
};

declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

export function getNeonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) return null;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET mungon.");
  return createNeonAuth({ baseUrl, cookies: { secret } });
}

export async function perdoruesiIm() {
  const auth = getNeonAuth();
  if (auth) {
    const { data, error } = await auth.getSession();
    if (error) throw new Error("Sesioni Neon Auth nuk u verifikua.");
    return data?.user ? { id: `neon:${data.user.id}`, name: data.user.name } : null;
  }

  const session = await getServerSession(authOptions);
  const user = session?.user;
  return user?.id && /^\d+$/.test(user.id) ? user : null;
}
