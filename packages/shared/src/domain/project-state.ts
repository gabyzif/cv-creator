import type { GeneratedCvDraft, GeneratedQuestionSet, QuestionAnswer } from "./cv-draft";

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
}
