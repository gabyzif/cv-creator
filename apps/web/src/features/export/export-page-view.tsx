import { CostBadge } from "../../components/ui/cost-badge";
import { Card } from "../../components/ui/card";

export function ExportPageView() {
  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Export</p>
          <h1 className="hero-card__title">PDF first, Canva-ready later.</h1>
          <p className="hero-card__text">
            This MVP prioritizes polished PDF output. Canva-ready export will prepare clean
            structured content for manual transfer later.
          </p>
        </div>
      </section>

      <div className="card-grid">
        <Card title="PDF export">
          <p className="card__text">Primary export format for the MVP. Final visual rendering comes next.</p>
          <CostBadge action="pdf_export" />
        </Card>
        <Card title="Canva-ready export">
          <p className="card__text">Future-friendly content package for manual copy and paste into Canva.</p>
          <CostBadge action="canva_ready_export" />
        </Card>
      </div>
    </main>
  );
}

