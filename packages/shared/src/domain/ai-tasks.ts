import type { EstimatedCostCategory } from "./billing";

export type AiTaskId =
  | "extractCandidateProfile"
  | "generateCvQuestions"
  | "rewriteCvSummary"
  | "rewriteExperienceBullets"
  | "tailorCvToJobDescription"
  | "reviewFinalCv"
  | "evaluatePhotoQuality"
  | "removePhotoBackground"
  | "professionalizePhoto";

export type AiProvider = "mock-openrouter" | "mock-openai" | "mock-image-provider";

export interface AiTaskConfig {
  id: AiTaskId;
  provider: AiProvider;
  model: string;
  fallbackModel: string;
  maxInputLength: number;
  estimatedCostCategory: EstimatedCostCategory;
  enabledInMvp: boolean;
  requiresFuturePayment: boolean;
}

export const AI_TASK_CONFIGS: AiTaskConfig[] = [
  {
    id: "extractCandidateProfile",
    provider: "mock-openrouter",
    model: "textCheapModel",
    fallbackModel: "textQualityModel",
    maxInputLength: 16000,
    estimatedCostCategory: "free",
    enabledInMvp: true,
    requiresFuturePayment: false
  },
  {
    id: "generateCvQuestions",
    provider: "mock-openrouter",
    model: "textQualityModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 18000,
    estimatedCostCategory: "free",
    enabledInMvp: true,
    requiresFuturePayment: false
  },
  {
    id: "rewriteCvSummary",
    provider: "mock-openrouter",
    model: "textQualityModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 10000,
    estimatedCostCategory: "low",
    enabledInMvp: true,
    requiresFuturePayment: false
  },
  {
    id: "rewriteExperienceBullets",
    provider: "mock-openrouter",
    model: "textQualityModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 14000,
    estimatedCostCategory: "medium",
    enabledInMvp: true,
    requiresFuturePayment: false
  },
  {
    id: "tailorCvToJobDescription",
    provider: "mock-openrouter",
    model: "textQualityModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 18000,
    estimatedCostCategory: "medium",
    enabledInMvp: true,
    requiresFuturePayment: false
  },
  {
    id: "reviewFinalCv",
    provider: "mock-openai",
    model: "textQualityModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 16000,
    estimatedCostCategory: "low",
    enabledInMvp: false,
    requiresFuturePayment: false
  },
  {
    id: "evaluatePhotoQuality",
    provider: "mock-image-provider",
    model: "textCheapModel",
    fallbackModel: "textCheapModel",
    maxInputLength: 2000,
    estimatedCostCategory: "free",
    enabledInMvp: false,
    requiresFuturePayment: false
  },
  {
    id: "removePhotoBackground",
    provider: "mock-image-provider",
    model: "imageBackgroundRemovalModel",
    fallbackModel: "imageBackgroundRemovalModel",
    maxInputLength: 2000,
    estimatedCostCategory: "medium",
    enabledInMvp: false,
    requiresFuturePayment: true
  },
  {
    id: "professionalizePhoto",
    provider: "mock-image-provider",
    model: "imageProfessionalModel",
    fallbackModel: "imageProfessionalModel",
    maxInputLength: 2000,
    estimatedCostCategory: "high",
    enabledInMvp: false,
    requiresFuturePayment: true
  }
];
