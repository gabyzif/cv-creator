import Link from "next/link";

const modes = [
  {
    href: "/app/create/fast",
    title: "Fast mode",
    description:
      "A lightweight path with just 3 questions so you can reach a first CV draft quickly."
  },
  {
    href: "/app/create/expert",
    title: "Expert mode",
    description:
      "A fuller intake path that gathers richer source material before moving into deeper question logic."
  }
];

export function CreateChoicePageView() {
  return (
    <main className="dashboard-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Create your CV</p>
          <h1 className="hero-card__title">Choose how you want to start.</h1>
          <p className="hero-card__text">
            Fast mode gets you to a first draft quickly. Expert mode gives us more context before
            we shape the CV.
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

