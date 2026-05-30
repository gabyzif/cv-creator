import { DraftEditorPageView } from "../../../../../features/cv-project/draft-editor-page-view";

interface Props {
  params: Promise<{
    projectId: string;
  }>;
}

export default async function EditProjectPage({ params }: Props) {
  const { projectId } = await params;

  return <DraftEditorPageView projectId={projectId} />;
}
