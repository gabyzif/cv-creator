export function CVPreviewCard() {
  return (
    <article className="cv-preview-card" aria-label="CV preview mockup">
      <div className="cv-preview-card__sheet">
        <div className="cv-preview-card__header">
          <div>
            <div className="cv-preview-card__name">Maya Torres</div>
            <div className="cv-preview-card__role">Senior Product Marketing Manager</div>
          </div>
          <div className="cv-preview-card__badge">ATS Clean</div>
        </div>
        <div className="cv-preview-card__section">
          <span className="cv-preview-card__label">Summary</span>
          <div className="cv-preview-card__line cv-preview-card__line--wide" />
          <div className="cv-preview-card__line" />
        </div>
        <div className="cv-preview-card__section">
          <span className="cv-preview-card__label">Experience</span>
          <div className="cv-preview-card__block" />
          <div className="cv-preview-card__block cv-preview-card__block--short" />
        </div>
      </div>
    </article>
  );
}

