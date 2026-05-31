import type { CvEducationItem, CvExperienceItem, CvSkillGroup, CvPortfolioItem } from "./cv";

export interface GenerateQuestionsInput {
  fullName: string;
  cvLanguage: string;
  spokenLanguages: string;
  targetRole: string;
  roleContext: string;
  jobDescription: string;
  oldCvText: string;
  linkedInText: string;
  cvGoals: string;
  cvHighlights: string;
  missingDetails: string;
}

export interface GeneratedCvQuestion {
  id: string;
  prompt: string;
  helperText: string;
  exampleAnswer: string;
  suggestedAnswer: string;
  category:
    | "achievements"
    | "tools"
    | "leadership"
    | "keywords"
    | "gaps"
    | "responsibilities"
    | "customer_impact"
    | "summary"
    | "languages"
    | "education"
    | "motivation";
  required: boolean;
  whyThisMatters: string;
}

export interface GeneratedQuestionSet {
  version?: number;
  focusArea: string;
  roleSummary: string;
  questions: GeneratedCvQuestion[];
  source: "openai" | "fallback";
}

export interface QuestionAnswer {
  questionId: string;
  answer: string;
  roleTags: string[];
  roleDetails?: Record<string, string>;
  skipped: boolean;
}

export interface GenerateCvDraftInput extends GenerateQuestionsInput {
  questions: GeneratedCvQuestion[];
  answers: QuestionAnswer[];
}

export interface GeneratedCvDraft {
  personalInfo: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    linkedin?: string;
    website?: string;
  };
  summary: string;
  experience: CvExperienceItem[];
  education: CvEducationItem[];
  skills: CvSkillGroup[];
  languages: string[];
  projects: CvPortfolioItem[];
  certifications: string[];
  notes: string[];
  source: "openai" | "fallback";
}
