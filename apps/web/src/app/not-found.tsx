import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="simple-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Not found</p>
          <h1 className="hero-card__title">That page does not exist in this MVP.</h1>
          <p className="hero-card__text">
            The route may be planned for a later phase, or the project ID may not exist in the
            current mock data.
          </p>
          <div className="hero-card__actions">
            <Link className="button button--primary" href="/app">
              Go to dashboard
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

