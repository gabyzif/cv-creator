"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { FriendCreditsBadge } from "../ui/friend-credits-badge";
import { useAuth } from "../../features/auth/auth-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-shell__header">
        <Link className="app-shell__brand" href="/app">
          CV Upgrader
        </Link>
        <div className="app-shell__meta">
          <FriendCreditsBadge />
          <div className="app-shell__user">
            <span>{user?.name ?? "User"}</span>
            <button
              className="button button--secondary button--small"
              onClick={() => {
                void signOut();
              }}
              type="button"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
