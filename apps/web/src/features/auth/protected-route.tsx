"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "./auth-provider";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isReady, user } = useAuth();

  useEffect(() => {
    if (isReady && !user) {
      router.replace("/login");
    }
  }, [isReady, router, user]);

  if (!isReady || !user) {
    return (
      <main className="simple-page">
        <section className="hero-card hero-card--compact">
          <div className="hero-card__content">
            <p className="eyebrow">Checking session</p>
            <h1 className="hero-card__title">Loading your workspace</h1>
          </div>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
