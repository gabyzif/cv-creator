import Link from "next/link";
import { BetaNotice } from "../../../../components/ui/beta-notice";
import { CostBadge } from "../../../../components/ui/cost-badge";

export default function NewProjectIntroPage() {
  return (
    <main className="flow-page">
      <section className="question-card question-card--intro">
        <p className="eyebrow">Start new CV</p>
        <h1 className="question-card__title">We’ll guide this one step at a time.</h1>
        <p className="question-card__text">
          First we collect your existing CV material, LinkedIn text, target role, and an example
          job offer. Then the app generates smarter follow-up questions before building the CV.
        </p>
        <div className="badge-row">
          <CostBadge action="cv_project" />
          <CostBadge action="cv_questions" />
        </div>
        <BetaNotice>
          Starting a project reserves one free beta spot in mock mode. Final export will consume
          it later.
        </BetaNotice>
        <div className="hero-card__actions">
          <Link className="button button--primary" href="/app/projects/new/import">
            Continue
          </Link>
          <Link className="button button--secondary" href="/app">
            Back
          </Link>
        </div>
      </section>
    </main>
  );
}
