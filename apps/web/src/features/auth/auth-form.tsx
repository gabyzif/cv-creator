"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { TextField } from "../../components/ui/text-field";
import { useAuth } from "./auth-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { registerWithPassword, signInWithGoogle, signInWithPassword } = useAuth();
  const [email, setEmail] = useState(mode === "login" ? "maya@example.com" : "");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = mode === "login";
  const callbackUrl = searchParams.get("callbackUrl") || "/app";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    const result = isLogin
      ? await signInWithPassword(email, password, callbackUrl)
      : await registerWithPassword(email, password);

    if (result.error) {
      setErrorMessage(result.error);
      setIsSubmitting(false);
      return;
    }

    router.push(isLogin ? callbackUrl : "/register/confirm");
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorMessage("");

    const result = await signInWithGoogle(callbackUrl);

    if (result.error) {
      setErrorMessage(result.error);
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-card-wrap">
      <Card className="auth-card">
        <p className="eyebrow">{isLogin ? "Log in" : "Create account"}</p>
        <h1 className="card__hero-title">
          {isLogin ? "Open your CV workspace." : "Create your account to start."}
        </h1>
        <p className="card__text">
          Use Google or email and password. Both routes now land in the same Mongo-based account
          model.
        </p>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
        <div className="form-stack">
          <Button disabled={isSubmitting} onClick={handleGoogleSignIn} type="button" variant="secondary">
            Continue with Google
          </Button>
        </div>
        <div className="auth-divider">
          <span>or</span>
        </div>
        <form className="form-stack" onSubmit={handleSubmit}>
          <TextField
            autoComplete="email"
            label="Email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
          <TextField
            autoComplete={isLogin ? "current-password" : "new-password"}
            label="Password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            required
            type="password"
            value={password}
          />
          <Button disabled={isSubmitting} type="submit">
            {isLogin ? "Log in" : "Create account"}
          </Button>
        </form>
        <p className="switch-copy">
          {isLogin ? "Need an account?" : "Already have an account?"}{" "}
          <Link href={isLogin ? "/register" : "/login"}>{isLogin ? "Register" : "Log in"}</Link>
        </p>
      </Card>
    </section>
  );
}
