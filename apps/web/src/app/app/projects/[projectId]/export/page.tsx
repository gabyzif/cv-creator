import { ExportPageView } from "../../../../../features/export/export-page-view";

export default async function ExportPage({
  params
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <ExportPageView projectId={projectId} />;
}
