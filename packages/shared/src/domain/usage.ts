import type { AiProvider } from "./ai-tasks";
import type { BillableAction, EstimatedCostCategory } from "./billing";

export interface UsageEvent {
  projectId: string;
  action: BillableAction;
  provider: AiProvider | "none";
  model: string;
  inputTokensEstimate: number;
  outputTokensEstimate: number;
  imageRuns: number;
  estimatedCostCategory: EstimatedCostCategory;
  createdAt: string;
}

export const estimateActionCost = (action: BillableAction): EstimatedCostCategory => {
  switch (action) {
    case "photo_professional_edit":
      return "high";
    case "photo_background_removal":
    case "cv_rewrite":
    case "job_tailoring":
      return "medium";
    case "pdf_export":
      return "low";
    default:
      return "free";
  }
};

export const canRunAction = (_projectId: string, _action: BillableAction): boolean => true;

export const logUsage = (event: UsageEvent): UsageEvent => event;
