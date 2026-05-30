"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useMemo } from "react";
import { SessionProvider, signIn, signOut, useSession } from "next-auth/react";
import { registerWithPasswordAction } from "../../app/actions/auth-actions";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  projectIds: string[];
  activeProjectId: string | null;
  sessionType: "authenticated";
}

interface AuthContextValue {
  user: AuthUser | null;
  isReady: boolean;
  errorMessage: string;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  registerWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
function AuthProviderInner({ children }: { children: ReactNode }) {
  const { data, status } = useSession();
  const isReady = status !== "loading";
  const user = data?.user
    ? {
        id: data.user.id,
        name: data.user.name ?? "User",
        email: data.user.email ?? "",
        projectIds: data.user.activeProjectId ? [data.user.activeProjectId] : [],
        activeProjectId: data.user.activeProjectId ?? null,
        sessionType: "authenticated" as const
      }
    : null;

  const signInWithPassword = async (email: string, password: string) => {
    const response = await signIn("credentials", {
      email,
      password,
      redirect: false
    });

    if (response?.error) {
      return {
        error: "We could not log you in."
      };
    }

    return {};
  };

  const registerWithPassword = async (email: string, password: string) => {
    const name = email.split("@")[0] || "User";
    const result = await registerWithPasswordAction({
      email,
      password,
      name
    });

    if (result.error) {
      return {
        error: result.error
      };
    }

    return {};
  };

  const signOutUser = async () => {
    await signOut({
      redirect: false
    });
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      errorMessage: "",
      signInWithPassword,
      registerWithPassword,
      signOut: signOutUser
    }),
    [isReady, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthProviderInner>{children}</AuthProviderInner>
    </SessionProvider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
