"use client";

import Link from "next/link";
import { useAuth } from "../auth/auth-provider";

const secondaryChoices = [
  {
    href: "/app/create",
    title: "Upgrade your CV",
    description:
      "Upload or paste your source material, answer the guided questions, and move toward a stronger draft."
  }
];

export function ChoicePageView() {
  const { user } = useAuth();
  const hasActiveProject = Boolean(user?.activeProjectId);
  const continueHref = user?.activeProjectId
    ? `/app/projects/${user.activeProjectId}/edit`
    : "/app/create";
  const continueTitle = hasActiveProject ? "Continue session" : "Start your CV";
  const continueText = hasActiveProject
    ? "Pick up exactly where you left off. Your latest active project should come back first."
    : "Start a new upgrade project with a minimal intake and guided questions.";

  return (
    <main className="dashboard-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Upgrade workflow</p>
          <h1 className="hero-card__title">Continue your CV work with less friction.</h1>
          <p className="hero-card__text">
            Your session is ready. The next cut will keep progress in the database and bring you
            back into the exact step.
          </p>
        </div>
      </section>

      <section className="dashboard-section">
        <article className="card choice-card choice-card--primary">
          <div className="choice-card__content">
            <h2 className="card__title">{continueTitle}</h2>
            <p className="card__text">{continueText}</p>
          </div>
          <Link className="button button--primary choice-card__button" href={continueHref}>
            Continue
          </Link>
        </article>
      </section>

      <section className="dashboard-section">
        <div className="card-grid card-grid--secondary">
          {secondaryChoices.map((choice) => (
            <article className="card choice-card" key={choice.href}>
              <div className="choice-card__content">
                <h2 className="card__title">{choice.title}</h2>
                <p className="card__text">{choice.description}</p>
              </div>
              <Link className="button button--secondary choice-card__button" href={choice.href}>
                Continue
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
