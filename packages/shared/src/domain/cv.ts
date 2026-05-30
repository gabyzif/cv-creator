export type ProjectStatus =
  | "draft"
  | "intake"
  | "structuring"
  | "design"
  | "ready_to_export";

export type InputSource = "uploaded_cv" | "pasted_cv" | "linkedin" | "job_description";

export interface CvProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  inputSources: InputSource[];
  templateId: string;
  usage: ProjectUsage;
  content: CvContent;
  design: CvDesignSelection;
}

export interface ProjectUsage {
  aiAssistRuns: number;
  exportsUsed: number;
  billingState: "free_tier" | "paid_plan" | "internal";
}

export interface CvContent {
  basics: CvBasics;
  summary: string;
  experience: CvExperienceItem[];
  education: CvEducationItem[];
  skills: CvSkillGroup[];
  projects: CvPortfolioItem[];
  customSections: CvCustomSection[];
  sourceDocuments: SourceDocument[];
  intakeAnswers: IntakeAnswer[];
}

export interface CvBasics {
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website?: string;
  linkedin?: string;
  photoAssetId?: string;
}

export interface CvExperienceItem {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  current: boolean;
  location: string;
  achievements: string[];
}

export interface CvEducationItem {
  id: string;
  school: string;
  degree: string;
  startDate: string;
  endDate: string;
  details: string[];
}

export interface CvSkillGroup {
  id: string;
  name: string;
  items: string[];
}

export interface CvPortfolioItem {
  id: string;
  name: string;
  description: string;
  url?: string;
}

export interface CvCustomSection {
  id: string;
  title: string;
  items: string[];
}

export interface SourceDocument {
  id: string;
  source: InputSource;
  label: string;
  content: string;
}

export interface IntakeAnswer {
  id: string;
  question: string;
  answer: string;
  generatedWith: "user" | "mock_ai";
}

export interface CvDesignSelection {
  templateId: string;
  accentTone: "slate" | "ocean" | "forest";
  density: "comfortable" | "compact";
  typography: "modern" | "editorial";
}

export interface CvTemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  supportsPhoto: boolean;
  atsFriendly: boolean;
  recommendedFor: string[];
  layoutType: "single-column" | "two-column" | "photo-header";
  previewPalette: string[];
  isRecommendedDefault?: boolean;
  previewImage?: string;
  themeTokens: {
    fontFamily: string;
    spacing: "compact" | "balanced" | "airy";
    headingScale: "tight" | "balanced" | "expressive";
    borderRadius: "soft" | "structured";
    accentColor: string;
  };
}
