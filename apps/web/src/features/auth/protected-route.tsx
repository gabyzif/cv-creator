"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "./auth-provider";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isReady, sessionStatus, user } = useAuth();

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      const timeoutId = window.setTimeout(() => {
        const callbackUrl = pathname || "/app";
        router.replace(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      }, 300);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }

    return undefined;
  }, [pathname, router, sessionStatus]);

  if (!isReady || sessionStatus === "loading") {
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

  if (!user) {
    return (
      <main className="simple-page">
        <section className="hero-card hero-card--compact">
          <div className="hero-card__content">
            <p className="eyebrow">Session required</p>
            <h1 className="hero-card__title">Redirecting to login</h1>
            <p className="hero-card__text">
              We could not restore your workspace session on this page.
            </p>
            <Link
              className="button button--primary"
              href={`/login?callbackUrl=${encodeURIComponent(pathname || "/app")}`}
            >
              Log in again
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
