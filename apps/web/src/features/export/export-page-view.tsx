'use client';

import { cvTemplates, type CvTemplateDefinition, type GeneratedCvDraft } from '@cv-upgrader/shared';
import { useEffect, useMemo, useState } from 'react';
import { Card } from '../../components/ui/card';
import { CostBadge } from '../../components/ui/cost-badge';
import { loadGeneratedCvDraft, loadOnboardingDraft } from '../onboarding/onboarding-storage';

const TEMPLATE_STORAGE_PREFIX = 'cv-upgrader-export-template';

function formatDateRange(startDate: string, endDate: string, current: boolean) {
  const start = startDate || 'Start';
  const end = current ? 'Present' : endDate || 'End';

  return `${start} - ${end}`;
}

function flattenSkills(draft: GeneratedCvDraft) {
  return Array.from(
    new Set(
      (draft.skills ?? []).flatMap((group) =>
        Array.isArray(group.items) ? group.items.map((item) => item.trim()).filter(Boolean) : []
      )
    )
  );
}

function getTemplateCardClassName(template: CvTemplateDefinition, selectedTemplateId: string) {
  return [
    'resume-template-card',
    template.id === selectedTemplateId ? 'resume-template-card--selected' : ''
  ]
    .filter(Boolean)
    .join(' ');
}

function getResumeClassName(template: CvTemplateDefinition) {
  return [
    'resume-preview-sheet',
    template.layoutType === 'two-column' ? 'resume-preview-sheet--two-column' : '',
    template.layoutType === 'photo-header' ? 'resume-preview-sheet--photo-header' : ''
  ]
    .filter(Boolean)
    .join(' ');
}

function ResumePreview({
  draft,
  template,
  onboardingDraft
}: {
  draft: GeneratedCvDraft;
  template: CvTemplateDefinition;
  onboardingDraft: ReturnType<typeof loadOnboardingDraft>;
}) {
  const personalInfo = draft.personalInfo;
  const skills = flattenSkills(draft);
  const languages = draft.languages?.length
    ? draft.languages
    : onboardingDraft.spokenLanguages
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
  const asideContent = (
    <>
      <section className="resume-preview-section">
        <h3 className="resume-preview-section__title">Contact</h3>
        <ul className="resume-preview-meta-list">
          {personalInfo.location ? <li>{personalInfo.location}</li> : null}
          {personalInfo.email ? <li>{personalInfo.email}</li> : null}
          {personalInfo.phone ? <li>{personalInfo.phone}</li> : null}
          {personalInfo.linkedin ? <li>{personalInfo.linkedin}</li> : null}
          {personalInfo.website ? <li>{personalInfo.website}</li> : null}
        </ul>
      </section>

      {skills.length ? (
        <section className="resume-preview-section">
          <h3 className="resume-preview-section__title">Skills</h3>
          <div className="resume-preview-skill-list">
            {skills.map((skill) => (
              <span className="resume-preview-skill" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {languages.length ? (
        <section className="resume-preview-section">
          <h3 className="resume-preview-section__title">Languages</h3>
          <ul className="resume-preview-meta-list">
            {languages.map((language) => (
              <li key={language}>{language}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {draft.education.length ? (
        <section className="resume-preview-section">
          <h3 className="resume-preview-section__title">Education</h3>
          <div className="resume-preview-stack">
            {draft.education.map((item) => (
              <article className="resume-preview-entry" key={item.id}>
                <div className="resume-preview-entry__topline">
                  <strong>{item.degree || 'Degree'}</strong>
                  {(item.startDate || item.endDate) && (
                    <span>{formatDateRange(item.startDate, item.endDate, false)}</span>
                  )}
                </div>
                <p className="resume-preview-entry__meta">{item.school}</p>
                {item.details.length ? (
                  <ul className="resume-preview-bullets">
                    {item.details.map((detail, index) => (
                      <li key={`${item.id}-detail-${index}`}>{detail}</li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );

  return (
    <article
      className={getResumeClassName(template)}
      style={{ ['--resume-accent' as string]: template.themeTokens.accentColor }}
    >
      <header className="resume-preview-header">
        <div>
          <h1 className="resume-preview-name">{personalInfo.fullName || onboardingDraft.fullName || 'Candidate'}</h1>
          <p className="resume-preview-role">{personalInfo.headline || onboardingDraft.targetRole || 'Target role'}</p>
        </div>
        <div className="resume-preview-accent" />
      </header>

      <div className="resume-preview-layout">
        {template.layoutType === 'single-column' ? null : (
          <aside className="resume-preview-aside">{asideContent}</aside>
        )}

        <div className="resume-preview-main">
          {template.layoutType === 'single-column' ? (
            <section className="resume-preview-section">
              <div className="resume-preview-contact-line">
                {[personalInfo.location, personalInfo.email, personalInfo.phone, personalInfo.linkedin]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </section>
          ) : null}

          {draft.summary ? (
            <section className="resume-preview-section">
              <h2 className="resume-preview-section__headline">Profile</h2>
              <p className="resume-preview-summary">{draft.summary}</p>
            </section>
          ) : null}

          {draft.experience.length ? (
            <section className="resume-preview-section">
              <h2 className="resume-preview-section__headline">Experience</h2>
              <div className="resume-preview-stack">
                {draft.experience.map((item) => (
                  <article className="resume-preview-entry" key={item.id}>
                    <div className="resume-preview-entry__topline">
                      <strong>
                        {item.role || 'Role'}
                        {item.company ? ` at ${item.company}` : ''}
                      </strong>
                      <span>{formatDateRange(item.startDate, item.endDate, item.current)}</span>
                    </div>
                    {item.location ? <p className="resume-preview-entry__meta">{item.location}</p> : null}
                    {item.achievements.length ? (
                      <ul className="resume-preview-bullets">
                        {item.achievements.map((achievement, index) => (
                          <li key={`${item.id}-achievement-${index}`}>{achievement}</li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {template.layoutType === 'single-column' ? (
            <>
              {skills.length ? (
                <section className="resume-preview-section">
                  <h2 className="resume-preview-section__headline">Skills</h2>
                  <div className="resume-preview-skill-list">
                    {skills.map((skill) => (
                      <span className="resume-preview-skill" key={skill}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {draft.education.length ? (
                <section className="resume-preview-section">
                  <h2 className="resume-preview-section__headline">Education</h2>
                  <div className="resume-preview-stack">
                    {draft.education.map((item) => (
                      <article className="resume-preview-entry" key={item.id}>
                        <div className="resume-preview-entry__topline">
                          <strong>{item.degree || 'Degree'}</strong>
                          {(item.startDate || item.endDate) && (
                            <span>{formatDateRange(item.startDate, item.endDate, false)}</span>
                          )}
                        </div>
                        <p className="resume-preview-entry__meta">{item.school}</p>
                        {item.details.length ? (
                          <ul className="resume-preview-bullets">
                            {item.details.map((detail, index) => (
                              <li key={`${item.id}-detail-inline-${index}`}>{detail}</li>
                            ))}
                          </ul>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </section>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ExportPageView({ projectId }: { projectId: string }) {
  const onboardingDraft = loadOnboardingDraft();
  const storageKey = `${TEMPLATE_STORAGE_PREFIX}:${projectId}`;
  const [draft, setDraft] = useState<GeneratedCvDraft | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('ats-clean');

  useEffect(() => {
    setDraft(loadGeneratedCvDraft());

    if (typeof window === 'undefined') {
      return;
    }

    const savedTemplateId = window.localStorage.getItem(storageKey);

    if (savedTemplateId && cvTemplates.some((template) => template.id === savedTemplateId)) {
      setSelectedTemplateId(savedTemplateId);
    }
  }, [storageKey]);

  const selectedTemplate = useMemo(
    () => cvTemplates.find((template) => template.id === selectedTemplateId) ?? cvTemplates[0],
    [selectedTemplateId]
  );

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, templateId);
    }
  };

  const handleDownloadPdf = () => {
    if (typeof window === 'undefined') {
      return;
    }

    window.print();
  };

  return (
    <main className="project-page resume-export-page">
      <section className="hero-card hero-card--compact print-hidden">
        <div className="hero-card__content">
          <p className="eyebrow">Export</p>
          <h1 className="hero-card__title">Choose a layout, then export your resume as PDF.</h1>
          <p className="hero-card__text">
            Resume.io is a great reference, so this flow now starts with a template choice and a live
            preview before export.
          </p>
          <div className="button-row">
            <button className="button button--primary" onClick={handleDownloadPdf} type="button">
              Download PDF
            </button>
            <CostBadge action="pdf_export" />
          </div>
        </div>
      </section>

      {!draft ? (
        <Card className="print-hidden" title="No draft yet">
          <p className="card__text">Generate or save a CV draft first, then come back here to choose the layout.</p>
        </Card>
      ) : (
        <div className="resume-export-layout">
          <section className="resume-export-sidebar print-hidden">
            <Card title="Template & layout">
              <p className="card__text">
                Pick the resume style first. The content stays the same, only the visual system changes.
              </p>
              <div className="resume-template-list">
                {cvTemplates.map((template) => (
                  <button
                    className={getTemplateCardClassName(template, selectedTemplateId)}
                    key={template.id}
                    onClick={() => handleSelectTemplate(template.id)}
                    type="button"
                  >
                    <div className="resume-template-card__swatches">
                      {template.previewPalette.map((color) => (
                        <span
                          className="resume-template-card__swatch"
                          key={`${template.id}-${color}`}
                          style={{ background: color }}
                        />
                      ))}
                    </div>
                    <div className="resume-template-card__body">
                      <strong>{template.name}</strong>
                      <span>{template.description}</span>
                    </div>
                    <div className="badge-row">
                      <span className="cost-badge">{template.layoutType}</span>
                      <span className="cost-badge">{template.atsFriendly ? 'ATS' : 'Visual'}</span>
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          </section>

          <section className="resume-export-preview">
            <div className="resume-preview-shell">
              <ResumePreview draft={draft} onboardingDraft={onboardingDraft} template={selectedTemplate} />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
