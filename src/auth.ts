import NextAuth, { CredentialsSignin } from "next-auth";
import { connection } from "next/server";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";

export const DEMO_EMAIL = "demo@northvale.example";
export const demoEnabled = () => process.env.DEMO_MODE === "true";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
});

class InvalidLogin extends CredentialsSignin {
  code = "invalid_login";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/admin/login" },
  trustHost: true,
  providers: [
    Credentials({
      id: "credentials",
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        if (!user || user.role === "DEMO") throw new InvalidLogin();
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) throw new InvalidLogin();
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
    // One-click demo login for portfolio visitors. Works only when DEMO_MODE=true.
    Credentials({
      id: "demo",
      credentials: {},
      async authorize() {
        if (!demoEnabled()) return null;
        const user = await db.user.findUnique({ where: { email: DEMO_EMAIL } });
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = (user as { role?: string }).role ?? "DEMO";
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        (session.user as { role?: string }).role = (token.role as string) ?? "DEMO";
      }
      return session;
    },
  },
});

export type Viewer = { id: string; name: string; email: string; role: "ADMIN" | "DEMO" };

// Use in every admin page and server action. Returns null when not signed in.
export async function getViewer(): Promise<Viewer | null> {
  await connection(); // session depends on the request: never prerender it
  const session = await auth();
  if (!session?.user?.email) return null;
  const role = (session.user as { role?: string }).role === "ADMIN" ? "ADMIN" : "DEMO";
  return { id: session.user.id ?? "", name: session.user.name ?? "", email: session.user.email, role };
}
