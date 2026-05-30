import Link from "next/link";

export function UpdateExpertPageView() {
  return (
    <main className="flow-page">
      <section className="question-card">
        <p className="eyebrow">Update CV · Expert mode</p>
        <h1 className="question-card__title">Use the fuller upgrade path.</h1>
        <p className="question-card__text">
          Expert update mode uses the richer intake so we can understand the current CV, the target
          role, what should be improved, and what should stay strong before rewriting it.
        </p>
        <div className="form-stack">
          <article className="card">
            <h2 className="card__title">What expert update mode will collect</h2>
            <p className="card__text">
              Existing CV upload, pasted CV or profile text, ideal job, update priorities, missing
              details, and an optional example job offer before the deeper question flow.
            </p>
          </article>
        </div>
      </section>

      <div className="bottom-action-bar">
        <Link className="button button--secondary" href="/app/update">
          Back
        </Link>
        <Link className="button button--primary" href="/app/projects/new/import">
          Open expert update intake
        </Link>
      </div>
    </main>
  );
}
