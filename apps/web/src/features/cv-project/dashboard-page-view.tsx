"use client";

import Link from "next/link";
import { getFriendCreditBalance, mockProjects } from "@cv-upgrader/shared";
import { BetaNotice } from "../../components/ui/beta-notice";
import { CostBadge } from "../../components/ui/cost-badge";
import { useAuth } from "../auth/auth-provider";

export function DashboardPageView() {
  const { user } = useAuth();
  const projects = mockProjects.filter((project) => user?.projectIds.includes(project.id));
  const balance = getFriendCreditBalance();
  const hasProjects = projects.length > 0;

  return (
    <main className="dashboard-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Dashboard</p>
          <h1 className="hero-card__title">Your CV projects</h1>
          <p className="hero-card__text">
            Start new CVs, come back to active ones, and keep track of your remaining free beta
            spots.
          </p>
        </div>
        <div className="summary-card">
          <div className="summary-card__row">
            <span>Available spots</span>
            <strong>{balance.availableCredits}</strong>
          </div>
          <div className="summary-card__row">
            <span>Reserved</span>
            <strong>{balance.reservedCredits}</strong>
          </div>
          <div className="summary-card__row">
            <span>Consumed</span>
            <strong>{balance.consumedCredits}</strong>
          </div>
        </div>
      </section>

      {balance.availableCredits === 0 ? (
        <BetaNotice>
          The free friend beta credits are used up. Cost-based billing will be added soon.
        </BetaNotice>
      ) : null}

      <section className="dashboard-section">
        <div className="section-topline">
          <div>
            <p className="eyebrow">Projects</p>
            <h2 className="section-title">{hasProjects ? "Loaded CVs" : "No CVs yet"}</h2>
          </div>
          <Link className="button button--primary" href="/app/projects/new">
            Start new CV
          </Link>
        </div>

        {!hasProjects ? (
          <article className="empty-state-card">
            <h3 className="empty-state-card__title">Start your CV</h3>
            <p className="empty-state-card__text">
              Import an old CV, add your role context, and answer guided AI questions to build a
              stronger final version.
            </p>
            <div className="badge-row">
              <CostBadge action="cv_project" />
              <CostBadge action="job_tailoring" />
            </div>
          </article>
        ) : (
          <div className="card-grid">
            {projects.map((project) => (
              <article className="card" key={project.id}>
                <div className="badge-row">
                  <span className={`status-pill status-pill--${project.status}`}>
                    {project.status.replaceAll("_", " ")}
                  </span>
                </div>
                <h3 className="card__title">{project.name}</h3>
                <p className="card__text">
                  {project.inputSources.length} inputs gathered. {project.usage.aiAssistRuns} AI
                  assists used. Current template: {project.templateId}.
                </p>
                <Link className="button button--secondary" href={`/app/projects/${project.id}`}>
                  Open project
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

