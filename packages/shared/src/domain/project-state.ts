import type { GeneratedCvDraft, GeneratedQuestionSet, QuestionAnswer } from "./cv-draft";

export type PersistedLlmModule =
  | "question-generation"
  | "question-assist"
  | "draft-generation";

export interface PersistedLlmUsageByModule {
  llmCalls: number;
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
}

export interface PersistedProjectLlmUsage {
  llmCalls: number;
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
  byModule: Record<PersistedLlmModule, PersistedLlmUsageByModule>;
}

export interface PersistedLlmUsageEvent {
  module: PersistedLlmModule;
  step: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status: "success" | "error";
  error: string | null;
  timestamp: string;
}

export interface PersistedOnboardingDraft {
  fullName: string;
  cvLanguage: string;
  spokenLanguages: string;
  oldCvText: string;
  linkedInText: string;
  targetRole: string;
  roleContext: string;
  jobDescription: string;
  cvGoals: string;
  cvHighlights: string;
  missingDetails: string;
  uploadedFileName: string;
}

export interface PersistedProjectState {
  projectId: string;
  userId: string;
  onboardingDraft: PersistedOnboardingDraft | null;
  questionSet: GeneratedQuestionSet | null;
  questionAnswers: QuestionAnswer[];
  generatedDraft: GeneratedCvDraft | null;
  aiUsage: PersistedProjectLlmUsage;
  llmEvents: PersistedLlmUsageEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface SaveProjectStateInput {
  projectId: string;
  userId: string;
  onboardingDraft?: PersistedOnboardingDraft | null;
  questionSet?: GeneratedQuestionSet | null;
  questionAnswers?: QuestionAnswer[];
  generatedDraft?: GeneratedCvDraft | null;
  aiUsage?: PersistedProjectLlmUsage;
  llmEvents?: PersistedLlmUsageEvent[];
}
