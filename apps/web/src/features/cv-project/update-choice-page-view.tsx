import Link from "next/link";

const modes = [
  {
    href: "/app/update/fast",
    title: "Fast mode",
    description:
      "A short update path with 3 questions to quickly improve the strongest parts of an existing CV."
  },
  {
    href: "/app/update/expert",
    title: "Expert mode",
    description:
      "A fuller upgrade path that gathers more context before rewriting and improving the existing CV."
  }
];

export function UpdateChoicePageView() {
  return (
    <main className="dashboard-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Update CV</p>
          <h1 className="hero-card__title">Choose how you want to improve it.</h1>
          <p className="hero-card__text">
            Fast mode is for quick strengthening. Expert mode gives us more input before upgrading
            the existing CV.
          </p>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="card-grid">
          {modes.map((mode) => (
            <article className="card choice-card" key={mode.href}>
              <h2 className="card__title">{mode.title}</h2>
              <p className="card__text">{mode.description}</p>
              <div className="hero-card__actions">
                <Link className="button button--primary" href={mode.href}>
                  Continue
                </Link>
                <Link className="button button--secondary" href="/app">
                  Back
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

