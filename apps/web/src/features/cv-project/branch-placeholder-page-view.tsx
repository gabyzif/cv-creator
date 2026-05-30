import Link from "next/link";

interface Props {
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export function BranchPlaceholderPageView({ eyebrow, title, description, ctaLabel }: Props) {
  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="hero-card__title">{title}</h1>
          <p className="hero-card__text">{description}</p>
          <div className="hero-card__actions">
            <Link className="button button--secondary" href="/app">
              Back to choices
            </Link>
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-card__row">
            <span>Status</span>
            <strong>{ctaLabel}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

