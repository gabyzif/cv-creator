import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { findUserByEmail, findUserById } from "../users/user-store";

const AUTH_PAGES = {
  signIn: "/login"
} satisfies NextAuthOptions["pages"];

export const authOptions: NextAuthOptions = {
  pages: AUTH_PAGES,
  secret: process.env.NEXTAUTH_SECRET ?? "cv-upgrader-dev-secret-change-me",
  session: {
    strategy: "jwt"
  },
  providers: [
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
    async jwt({ token, user }) {
      const nextToken = { ...token };

      if (user?.id) {
        nextToken.sub = user.id;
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
