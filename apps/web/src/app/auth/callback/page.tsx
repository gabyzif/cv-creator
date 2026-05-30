"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../../../features/auth/auth-provider";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { isReady, user } = useAuth();

  useEffect(() => {
    if (isReady && user) {
      router.replace("/app");
    }
  }, [isReady, router, user]);

  return (
    <main className="simple-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Auth callback</p>
          <h1 className="hero-card__title">Finishing sign-in</h1>
          <p className="hero-card__text">
            We are completing your session and redirecting you into the app.
          </p>
        </div>
      </section>
    </main>
  );
}

