import Link from "next/link";
import { notFound } from "next/navigation";
import { CostBadge } from "../../../../components/ui/cost-badge";
import { cvTemplates, getProjectAccess, mockProjects } from "@cv-upgrader/shared";

interface Props {
  params: Promise<{
    projectId: string;
  }>;
}

export default async function ProjectOverviewPage({ params }: Props) {
  const { projectId } = await params;
  const project = mockProjects.find((item) => item.id === projectId);

  if (!project) {
    notFound();
  }

  const template = cvTemplates.find((item) => item.id === project.templateId);
  const access = getProjectAccess(project.id);

  return (
    <main className="project-page">
      <section className="hero-card hero-card--compact">
        <div className="hero-card__content">
          <p className="eyebrow">Project overview</p>
          <h1 className="hero-card__title">{project.name}</h1>
          <p className="hero-card__text">
            Structured content, design selection, export readiness, and billing access can all stay
            separate from each other in the final product.
          </p>
          <div className="badge-row">
            <span className={`status-pill status-pill--${project.status}`}>
              {project.status.replaceAll("_", " ")}
            </span>
            <CostBadge action="pdf_export" />
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-card__row">
            <span>Access</span>
            <strong>{access.accessType.replaceAll("_", " ")}</strong>
          </div>
          <div className="summary-card__row">
            <span>Template</span>
            <strong>{template?.name ?? "Unknown"}</strong>
          </div>
          <div className="summary-card__row">
            <span>AI assists</span>
            <strong>{project.usage.aiAssistRuns}</strong>
          </div>
        </div>
      </section>

      <section className="card-grid">
        <article className="card">
          <h2 className="card__title">Next steps</h2>
          <div className="stack-list">
            <Link className="button button--secondary" href={`/app/projects/${project.id}/edit`}>
              Open editor
            </Link>
            <Link className="button button--secondary" href={`/app/projects/${project.id}/templates`}>
              Choose template
            </Link>
            <Link className="button button--secondary" href={`/app/projects/${project.id}/photo`}>
              Add photo
            </Link>
            <Link className="button button--primary" href={`/app/projects/${project.id}/export`}>
              Prepare export
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}

