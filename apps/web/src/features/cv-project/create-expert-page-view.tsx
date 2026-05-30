import Link from "next/link";

export function CreateExpertPageView() {
  return (
    <main className="flow-page">
      <section className="question-card">
        <p className="eyebrow">Create your CV · Expert mode</p>
        <h1 className="question-card__title">Start with the fuller intake.</h1>
        <p className="question-card__text">
          Expert mode uses the richer intake path with old CV, LinkedIn or profile text, ideal
          job, optional job offer, and free-text emphasis before the deeper question flow.
        </p>
        <div className="form-stack">
          <article className="card">
            <h2 className="card__title">What expert mode will collect</h2>
            <p className="card__text">
              Old CV, LinkedIn or profile text, ideal job, what should be emphasized, missing
              details, and an optional example job offer. You can also upload a PDF, DOC, DOCX,
              or TXT version of the current CV in that intake.
            </p>
          </article>
        </div>
      </section>

      <div className="bottom-action-bar">
        <Link className="button button--secondary" href="/app/create">
          Back
        </Link>
        <Link className="button button--primary" href="/app/projects/new/import">
          Open expert intake
        </Link>
      </div>
    </main>
  );
}
