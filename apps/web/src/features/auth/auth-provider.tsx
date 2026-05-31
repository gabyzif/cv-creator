"use client";

import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useMemo } from "react";
import { getSession, SessionProvider, signIn, signOut, useSession } from "next-auth/react";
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
  sessionStatus: "loading" | "authenticated" | "unauthenticated";
  errorMessage: string;
  signInWithPassword: (
    email: string,
    password: string,
    callbackUrl?: string
  ) => Promise<{ error?: string }>;
  registerWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: (callbackUrl?: string) => Promise<{ error?: string }>;
  setActiveProjectId: (activeProjectId: string | null) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function waitForSession(timeoutMs = 5000, intervalMs = 150) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const session = await getSession();

    if (session?.user?.id) {
      return session;
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  return null;
}

function AuthProviderInner({ children }: { children: ReactNode }) {
  const { data, status, update } = useSession();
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

  const currentActiveProjectId = data?.user?.activeProjectId ?? null;

  const signInWithPassword = useCallback(async (email: string, password: string, callbackUrl = "/app") => {
    const response = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl
    });

    if (response?.error || !response?.ok) {
      return {
        error: "We could not log you in."
      };
    }

    const session = await waitForSession();

    if (!session?.user?.id) {
      return {
        error: "We could not restore your session."
      };
    }

    return {};
  }, []);

  const registerWithPassword = useCallback(async (email: string, password: string) => {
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
  }, []);

  const signInWithGoogle = useCallback(async (callbackUrl = "/app") => {
    const response = await signIn("google", {
      callbackUrl
    });

    if (response?.error) {
      return {
        error: "We could not start Google sign-in."
      };
    }

    return {};
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut({
      redirect: false
    });
  }, []);

  const setActiveProjectId = useCallback(async (activeProjectId: string | null) => {
    if (currentActiveProjectId === activeProjectId) {
      return;
    }

    await fetch("/api/app-user/active-project", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        activeProjectId
      })
    });

    await update({
      activeProjectId
    });
  }, [currentActiveProjectId, update]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      sessionStatus: status,
      errorMessage: "",
      signInWithPassword,
      registerWithPassword,
      signInWithGoogle,
      setActiveProjectId,
      signOut: signOutUser
    }),
    [isReady, registerWithPassword, setActiveProjectId, signInWithGoogle, signInWithPassword, signOutUser, status, user]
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
