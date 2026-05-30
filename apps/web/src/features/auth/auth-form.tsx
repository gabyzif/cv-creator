"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { TextField } from "../../components/ui/text-field";
import { useAuth } from "./auth-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { registerWithPassword, signInWithPassword } = useAuth();
  const [email, setEmail] = useState(mode === "login" ? "maya@example.com" : "");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = mode === "login";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    const result = isLogin
      ? await signInWithPassword(email, password)
      : await registerWithPassword(email, password);

    if (result.error) {
      setErrorMessage(result.error);
      setIsSubmitting(false);
      return;
    }

    router.push(isLogin ? "/app" : "/register/confirm");
  };

  return (
    <section className="auth-card-wrap">
      <Card className="auth-card">
        <p className="eyebrow">{isLogin ? "Log in" : "Create account"}</p>
        <h1 className="card__hero-title">
          {isLogin ? "Open your CV workspace." : "Create your account to start."}
        </h1>
        <p className="card__text">
          Use email and password for this first Mongo-based auth pass. Social sign-in can come
          back after the foundation is stable.
        </p>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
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
