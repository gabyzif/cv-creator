export type DesiredJobSource = "user" | "ai-inferred" | "both";

export type WorkflowStatus = "intake" | "questions" | "generating" | "editing" | "exported";

export type DraftGenerationStatus = "idle" | "queued" | "running" | "completed" | "failed";

export type DraftGenerationStepName =
  | "preprocessing"
  | "outline"
  | "sections"
  | "review"
  | "revision";

export type LlmModule = "question-generation" | "question-assist" | "draft-generation";

export type LlmEventStatus = "success" | "error";

export type DraftSnapshotTrigger = "generation" | "user-edit" | "export";

export type AudioReviewState = "pending" | "reviewed" | "rejected";

export type LanguageProficiency =
  | "native"
  | "fluent"
  | "professional"
  | "intermediate"
  | "basic";

export interface UserWritingStyle {
  tone: string;
  formality: string;
  bulletStyle: string;
  avgBulletLength: number;
}

export interface UserJobTargetHistoryItem {
  title: string;
  industry: string;
  date: Date;
}

export interface UserEditPattern {
  pattern: string;
  frequency: number;
}

export interface UserProfile {
  writingStyle: UserWritingStyle;
  domainExpertise: string[];
  jobTargetHistory: UserJobTargetHistoryItem[];
  editPatterns: UserEditPattern[];
  version: number;
  lastUpdated: Date;
}

export interface UserDocument {
  _id: string;
  email: string;
  name: string;
  activeProjectId: string | null;
  emailVerified: Date | null;
  auth?: {
    passwordHash: string;
    emailVerificationToken?: string | null;
    emailVerificationExpiresAt?: Date | null;
  };
  profile: UserProfile | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StructuredDraftLink {
  label: string;
  url: string;
}

export interface StructuredDraftHeader {
  name: string;
  email: string;
  phone: string;
  location: string;
  links: StructuredDraftLink[];
}

export interface StructuredDraftExperienceItem {
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface StructuredDraftEducationItem {
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  location: string;
  details: string | null;
}

export interface StructuredDraftLanguageItem {
  language: string;
  proficiency: LanguageProficiency;
}

export interface StructuredDraft {
  header: StructuredDraftHeader;
  summary: string;
  experience: StructuredDraftExperienceItem[];
  education: StructuredDraftEducationItem[];
  skills: {
    technical: string[];
    soft: string[];
  };
  languages: StructuredDraftLanguageItem[];
}

export interface LanguagesSpokenItem {
  language: string;
  proficiency: LanguageProficiency;
}

export interface DesiredJob {
  value: string;
  source: DesiredJobSource;
  confidence: number | null;
  jobPostingUrl: string | null;
  jobPostingExtracted: string | null;
}

export interface ProjectIntake {
  name: string;
  cvLanguage: string;
  cvFileRef: string | null;
  cvExtractedText: string | null;
  linkedinUrl: string | null;
  languagesSpoken: LanguagesSpokenItem[];
  desiredJob: DesiredJob | null;
}

export interface UpgradeQuestion {
  id: string;
  prompt: string;
  exampleAnswer: string;
  suggestedAnswer: string;
}

export interface UpgradeQuestionSet {
  version: number;
  immutable: true;
  generatedAt: Date;
  questions: UpgradeQuestion[];
}

export interface AudioAnswer {
  fileRef: string;
  transcript: string;
  confidence: number;
  reviewState: AudioReviewState;
}

export interface QuestionAnswerValue {
  answer: string;
  audioAnswer: AudioAnswer | null;
  updatedAt: Date;
}

export interface SourceBundleFact {
  sourceRef: string;
  content: string;
  sectionHint: string;
}

export interface SourceBundle {
  cvLanguage: string;
  normalizedDesiredJob: string;
  normalizedSummaryFacts: string[];
  normalizedExperienceFacts: SourceBundleFact[];
  rawInputRefs: string[];
}

export interface OutlineSection {
  key: "header" | "summary" | "experience" | "education" | "skills" | "languages";
  order: number;
  weight: number;
  rationale: string;
}

export interface ReviewIssue {
  section: string;
  severity: "low" | "medium" | "high";
  issue: string;
  suggestion: string;
}

export interface DraftGenerationArtifacts {
  sourceBundle: SourceBundle | null;
  outline: OutlineSection[] | null;
  sectionResults: Record<string, unknown>;
  reviewIssues: ReviewIssue[] | null;
}

export interface ProjectDraftState {
  current: StructuredDraft | null;
  manuallyEditedFields: string[];
  lastGeneratedAt: Date | null;
  profileOverride: Partial<UserProfile> | null;
}

export interface DraftGenerationStepState {
  name: DraftGenerationStepName;
  status: "idle" | "queued" | "running" | "completed" | "failed";
  startedAt: Date | null;
  completedAt: Date | null;
  error?: string;
}

export interface ProjectDraftGenerationState {
  status: DraftGenerationStatus;
  currentStep: DraftGenerationStepName | null;
  steps: DraftGenerationStepState[];
  retries: number;
  artifacts: DraftGenerationArtifacts;
}

export interface UpgradeProjectUsage {
  llmCalls: number;
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
}

export interface ProjectWorkflow {
  lastStep: string;
  status: WorkflowStatus;
}

export interface ProjectDocument {
  _id: string;
  userId: string;
  mode: "upgrade";
  workflow: ProjectWorkflow;
  intake: ProjectIntake;
  questionSet: UpgradeQuestionSet | null;
  questionAnswers: Record<string, QuestionAnswerValue>;
  draft: ProjectDraftState;
  draftGeneration: ProjectDraftGenerationState;
  usage: UpgradeProjectUsage;
  createdAt: Date;
  updatedAt: Date;
}

export interface LlmEventDocument {
  _id: string;
  projectId: string;
  userId: string;
  module: LlmModule;
  step: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  latencyMs: number;
  status: LlmEventStatus;
  error: string | null;
  timestamp: Date;
}

export interface DraftSnapshotDocument {
  _id: string;
  projectId: string;
  version: number;
  draft: StructuredDraft;
  trigger: DraftSnapshotTrigger;
  createdAt: Date;
}
