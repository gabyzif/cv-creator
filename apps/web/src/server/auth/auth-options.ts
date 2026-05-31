import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { compare } from "bcryptjs";
import { findUserByEmail, findUserById, upsertGoogleUser } from "../users/user-store";

const AUTH_PAGES = {
  signIn: "/login"
} satisfies NextAuthOptions["pages"];

const googleProvider =
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? GoogleProvider({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET
      })
    : null;

export const authOptions: NextAuthOptions = {
  pages: AUTH_PAGES,
  secret: process.env.NEXTAUTH_SECRET ?? "cv-upgrader-dev-secret-change-me",
  session: {
    strategy: "jwt"
  },
  providers: [
    ...(googleProvider ? [googleProvider] : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {
          label: "Email",
          type: "email"
        },
        password: {
          label: "Password",
          type: "password"
        }
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";

        if (!email || !password) {
          return null;
        }

        const user = await findUserByEmail(email);

        if (!user?.auth?.passwordHash) {
          return null;
        }

        const passwordMatches = await compare(password, user.auth.passwordHash);

        if (!passwordMatches) {
          return null;
        }

        if (!user.emailVerified) {
          throw new Error("Please verify your email before logging in.");
        }

        return {
          id: user._id,
          email: user.email,
          name: user.name
        };
      }
    })
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") {
        return true;
      }

      const email = typeof profile?.email === "string" ? profile.email.trim().toLowerCase() : "";
      const name = typeof profile?.name === "string" ? profile.name : email.split("@")[0] || "User";
      const isEmailVerified =
        typeof profile === "object" &&
        profile !== null &&
        "email_verified" in profile &&
        (profile as { email_verified?: boolean }).email_verified === true;

      if (!email || !isEmailVerified) {
        return false;
      }

      await upsertGoogleUser({
        email,
        name
      });

      return true;
    },
    async jwt({ token, user, account, trigger, session }) {
      const nextToken = { ...token };

      if (trigger === "update" && session) {
        const sessionWithProject = session as { activeProjectId?: string | null };
        nextToken.activeProjectId =
          typeof sessionWithProject.activeProjectId === "string"
            ? sessionWithProject.activeProjectId
            : sessionWithProject.activeProjectId === null
              ? null
              : nextToken.activeProjectId;
      }

      if (user?.id) {
        nextToken.sub = user.id;
      }

      if (account?.provider === "google" && typeof nextToken.email === "string") {
        const appUserFromGoogle = await findUserByEmail(nextToken.email);

        if (appUserFromGoogle) {
          nextToken.sub = appUserFromGoogle._id;
        }
      }

      if (nextToken.sub) {
        const appUser = await findUserById(nextToken.sub);

        if (appUser) {
          nextToken.name = appUser.name;
          nextToken.email = appUser.email;
          nextToken.activeProjectId = appUser.activeProjectId;
        }
      }

      return nextToken;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.activeProjectId =
          typeof token.activeProjectId === "string" ? token.activeProjectId : null;
      }

      return session;
    }
  }
};
