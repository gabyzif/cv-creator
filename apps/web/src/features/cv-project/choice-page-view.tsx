"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/auth-provider";
import {
  ACTIVE_PROJECT_ID,
  loadRemoteProjectState
} from "../../lib/project-state-client";

export function ChoicePageView() {
  const { user } = useAuth();
  const [hasRemoteProgress, setHasRemoteProgress] = useState(false);
  const [continueHref, setContinueHref] = useState("/app/create");

  useEffect(() => {
    let isMounted = true;

    if (!user?.id) {
      setHasRemoteProgress(false);
      setContinueHref("/app/create");
      return () => {
        isMounted = false;
      };
    }

    void loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id)
      .then((response) => {
        if (!isMounted) {
          return;
        }

        const item = response.item;
        const hasMeaningfulProgress = Boolean(
          item?.onboardingDraft ||
            item?.questionSet ||
            item?.questionAnswers?.some((answer) => answer.answer.trim() || !answer.skipped) ||
            item?.generatedDraft
        );

        setHasRemoteProgress(hasMeaningfulProgress);
        setContinueHref(getContinueHref(user.activeProjectId ?? ACTIVE_PROJECT_ID, item));
      })
      .catch(() => {
        if (isMounted) {
          setHasRemoteProgress(false);
          setContinueHref(user.activeProjectId ? "/app/projects/new/import" : "/app/create");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const activeProjectId = user?.activeProjectId ?? (hasRemoteProgress ? ACTIVE_PROJECT_ID : null);
  const hasActiveProject = Boolean(activeProjectId);
  const continueTitle = hasActiveProject ? "Continue session" : "Start your CV";
  const continueText = hasActiveProject
    ? "Pick up exactly where you left off. Your latest active project should come back first."
    : "Start a new upgrade project with a minimal intake and guided questions.";
  const secondaryChoices = hasActiveProject
    ? [
        {
          href: "/app/create",
          title: "Start a new CV",
          description:
            "Begin a fresh upgrade project without affecting the session already in progress."
        }
      ]
    : [
        {
          href: "/app/create",
          title: "Upgrade your CV",
          description:
            "Upload or paste your source material, answer the guided questions, and move toward a stronger draft."
        }
      ];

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

function getContinueHref(
  projectId: string,
  item: Awaited<ReturnType<typeof loadRemoteProjectState>>["item"]
) {
  if (item?.generatedDraft) {
    return `/app/projects/${projectId}/edit`;
  }

  if (item?.questionSet) {
    return "/app/projects/new/questions";
  }

  if (item?.onboardingDraft) {
    return "/app/projects/new/import";
  }

  return "/app/create";
}
