import { cvTemplates } from "@cv-upgrader/shared";
import { Card } from "../../components/ui/card";

export function TemplateSelectionPageView() {
  const visibleTemplates = cvTemplates.slice(0, 2);

  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Templates</p>
          <h1 className="hero-card__title">Switch the look without losing the content.</h1>
          <p className="hero-card__text">
            The architecture supports all five planned templates. The first UI pass intentionally
            shows two while we validate the content and rendering contract.
          </p>
        </div>
      </section>

      <div className="card-grid">
        {visibleTemplates.map((template) => (
          <Card key={template.id} title={template.name}>
            <p className="card__text">{template.description}</p>
            <div className="badge-row">
              <span className="cost-badge">{template.layoutType}</span>
              <span className="cost-badge">{template.supportsPhoto ? "Supports photo" : "No photo"}</span>
            </div>
          </Card>
        ))}
      </div>
    </main>
  );
}

