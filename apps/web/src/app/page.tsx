"use client";

import Link from "next/link";
import { CVPreviewCard } from "../components/ui/cv-preview-card";

export default function LandingPage() {
  return (
    <main className="landing-page">
      <section className="hero-card">
        <div className="hero-card__content">
          <p className="eyebrow">CV Upgrader</p>
          <h1 className="hero-card__title">Start your CV with a calmer, smarter workflow.</h1>
          <p className="hero-card__text">
            Sign in with Google or create your account with email and password to keep your
            projects, questions, and draft progress in the database from the start.
          </p>
          <div className="hero-card__actions">
            <Link className="button button--primary" href="/login">
              Login
            </Link>
            <Link className="button button--secondary" href="/register">
              Register
            </Link>
          </div>
        </div>
        <CVPreviewCard />
      </section>
    </main>
  );
}
