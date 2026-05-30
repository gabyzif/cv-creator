import { CostBadge } from "../../components/ui/cost-badge";
import { Card } from "../../components/ui/card";
import { FileUploadCard } from "../../components/ui/file-upload-card";

export function PhotoPageView() {
  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Photo</p>
          <h1 className="hero-card__title">Upload a photo if the template calls for it.</h1>
          <p className="hero-card__text">
            Basic crop and resize belong here. Background removal and professional photo editing
            are future paid add-ons.
          </p>
        </div>
      </section>

      <div className="card-grid">
        <Card title="Upload">
          <FileUploadCard title="Add headshot" text="Crop and resize tools will be added in a later phase." />
        </Card>
        <Card title="Future AI photo options">
          <div className="stack-list">
            <CostBadge action="photo_quality_check" />
            <CostBadge action="photo_background_removal" />
            <CostBadge action="photo_professional_edit" />
          </div>
        </Card>
      </div>
    </main>
  );
}

