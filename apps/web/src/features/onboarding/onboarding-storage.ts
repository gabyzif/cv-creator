"use client";

import type {
  GeneratedCvDraft,
  GeneratedQuestionSet,
  QuestionAnswer
} from "@cv-upgrader/shared";

export interface OnboardingDraft {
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

const STORAGE_KEY = "cv-upgrader-onboarding-draft";
const QUESTION_SET_STORAGE_KEY = "cv-upgrader-question-set";
const QUESTION_ANSWERS_STORAGE_KEY = "cv-upgrader-question-answers";
const CV_DRAFT_STORAGE_KEY = "cv-upgrader-cv-draft";
const CREATE_FAST_QUESTION_ANSWERS_STORAGE_KEY = "cv-upgrader-create-fast-question-answers";
const UPDATE_FAST_QUESTION_ANSWERS_STORAGE_KEY = "cv-upgrader-update-fast-question-answers";
const STORAGE_MIGRATION_KEY = "cv-upgrader-storage-migrated";

export const defaultOnboardingDraft: OnboardingDraft = {
  fullName: "",
  cvLanguage: "English",
  spokenLanguages: "",
  oldCvText: "",
  linkedInText: "",
  targetRole: "",
  roleContext: "",
  jobDescription: "",
  cvGoals: "",
  cvHighlights: "",
  missingDetails: "",
  uploadedFileName: ""
};

function migrateSessionStorageToLocalStorage() {
  if (typeof window === "undefined") {
    return;
  }

  if (window.localStorage.getItem(STORAGE_MIGRATION_KEY) === "true") {
    return;
  }

  const keys = [
    STORAGE_KEY,
    QUESTION_SET_STORAGE_KEY,
    QUESTION_ANSWERS_STORAGE_KEY,
    CV_DRAFT_STORAGE_KEY
  ];

  for (const key of keys) {
    const existingLocalValue = window.localStorage.getItem(key);
    const sessionValue = window.sessionStorage.getItem(key);

    if (!existingLocalValue && sessionValue) {
      window.localStorage.setItem(key, sessionValue);
    }
  }

  window.localStorage.setItem(STORAGE_MIGRATION_KEY, "true");
}

export function loadOnboardingDraft(): OnboardingDraft {
  if (typeof window === "undefined") {
    return defaultOnboardingDraft;
  }

  migrateSessionStorageToLocalStorage();
  const storedValue = window.localStorage.getItem(STORAGE_KEY);

  if (!storedValue) {
    return defaultOnboardingDraft;
  }

  try {
    return {
      ...defaultOnboardingDraft,
      ...(JSON.parse(storedValue) as Partial<OnboardingDraft>)
    };
  } catch {
    return defaultOnboardingDraft;
  }
}

export function saveOnboardingDraft(draft: OnboardingDraft) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

export function loadQuestionSet(): GeneratedQuestionSet | null {
  if (typeof window === "undefined") {
    return null;
  }

  migrateSessionStorageToLocalStorage();
  const storedValue = window.localStorage.getItem(QUESTION_SET_STORAGE_KEY);

  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue) as GeneratedQuestionSet;
  } catch {
    return null;
  }
}

export function saveQuestionSet(questionSet: GeneratedQuestionSet) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(QUESTION_SET_STORAGE_KEY, JSON.stringify(questionSet));
}

export function loadQuestionAnswers(): QuestionAnswer[] {
  if (typeof window === "undefined") {
    return [];
  }

  migrateSessionStorageToLocalStorage();
  const storedValue = window.localStorage.getItem(QUESTION_ANSWERS_STORAGE_KEY);

  if (!storedValue) {
    return [];
  }

  try {
    return JSON.parse(storedValue) as QuestionAnswer[];
  } catch {
    return [];
  }
}

export function saveQuestionAnswers(answers: QuestionAnswer[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(QUESTION_ANSWERS_STORAGE_KEY, JSON.stringify(answers));
}

export function loadGeneratedCvDraft(): GeneratedCvDraft | null {
  if (typeof window === "undefined") {
    return null;
  }

  migrateSessionStorageToLocalStorage();
  const storedValue = window.localStorage.getItem(CV_DRAFT_STORAGE_KEY);

  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue) as GeneratedCvDraft;
  } catch {
    return null;
  }
}

export function saveGeneratedCvDraft(draft: GeneratedCvDraft | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (!draft) {
    window.localStorage.removeItem(CV_DRAFT_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(CV_DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

export function loadCreateFastQuestionAnswers(): QuestionAnswer[] {
  if (typeof window === "undefined") {
    return [];
  }

  const storedValue = window.localStorage.getItem(CREATE_FAST_QUESTION_ANSWERS_STORAGE_KEY);

  if (!storedValue) {
    return [];
  }

  try {
    return JSON.parse(storedValue) as QuestionAnswer[];
  } catch {
    return [];
  }
}

export function saveCreateFastQuestionAnswers(answers: QuestionAnswer[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    CREATE_FAST_QUESTION_ANSWERS_STORAGE_KEY,
    JSON.stringify(answers)
  );
}

export function loadUpdateFastQuestionAnswers(): QuestionAnswer[] {
  if (typeof window === "undefined") {
    return [];
  }

  const storedValue = window.localStorage.getItem(UPDATE_FAST_QUESTION_ANSWERS_STORAGE_KEY);

  if (!storedValue) {
    return [];
  }

  try {
    return JSON.parse(storedValue) as QuestionAnswer[];
  } catch {
    return [];
  }
}

export function saveUpdateFastQuestionAnswers(answers: QuestionAnswer[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    UPDATE_FAST_QUESTION_ANSWERS_STORAGE_KEY,
    JSON.stringify(answers)
  );
}

export function loadAnySavedQuestionAnswers(): QuestionAnswer[] {
  const expertAnswers = loadQuestionAnswers().filter((answer) => answer.answer.trim().length > 0);

  if (expertAnswers.length) {
    return expertAnswers;
  }

  const createFastAnswers = loadCreateFastQuestionAnswers().filter(
    (answer) => answer.answer.trim().length > 0
  );

  if (createFastAnswers.length) {
    return createFastAnswers;
  }

  return loadUpdateFastQuestionAnswers().filter((answer) => answer.answer.trim().length > 0);
}
