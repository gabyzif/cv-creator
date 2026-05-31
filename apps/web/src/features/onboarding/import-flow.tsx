"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { GenerateQuestionsInput, GeneratedQuestionSet } from "@cv-upgrader/shared";
import { FileUploadCard } from "../../components/ui/file-upload-card";
import { SelectField } from "../../components/ui/select-field";
import { Stepper } from "../../components/ui/stepper";
import { TextArea } from "../../components/ui/text-area";
import { TextField } from "../../components/ui/text-field";
import {
  defaultOnboardingDraft,
  loadOnboardingDraft,
  loadQuestionSet,
  saveGeneratedCvDraft,
  saveOnboardingDraft,
  loadQuestionAnswers,
  saveQuestionAnswers,
  saveQuestionSet,
  type OnboardingDraft
} from "./onboarding-storage";
import { useAuth } from "../auth/auth-provider";
import {
  ACTIVE_PROJECT_ID,
  loadRemoteProjectState,
  saveRemoteProjectState
} from "../../lib/project-state-client";

const importSteps = [
  {
    title: "Bring in the source material",
    description: "Upload or paste the old CV and add LinkedIn or profile text if you have it."
  },
  {
    title: "Set the candidate identity",
    description: "Capture the name, the language of the CV, and any spoken languages we should surface."
  },
  {
    title: "Clarify the ideal job",
    description: "Capture the ideal role and any context that should shape the questions and the first CV draft."
  },
  {
    title: "Paste an example job offer",
    description: "Optional. If you have a real job description, it helps the backend ask much sharper questions."
  }
];

const cvLanguageOptions = [
  { label: "English", value: "English" },
  { label: "Spanish", value: "Spanish" },
  { label: "Catalan", value: "Catalan" },
  { label: "French", value: "French" },
  { label: "German", value: "German" },
  { label: "Italian", value: "Italian" },
  { label: "Portuguese", value: "Portuguese" }
];
const CURRENT_QUESTION_SET_VERSION = 2;

export function ImportFlow() {
  const router = useRouter();
  const { user, setActiveProjectId } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedCvFile, setSelectedCvFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft>(defaultOnboardingDraft);
  const [hasHydratedDraft, setHasHydratedDraft] = useState(false);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const step = importSteps[stepIndex];
  const isLastStep = stepIndex === importSteps.length - 1;

  useEffect(() => {
    let isMounted = true;

    const hydrate = async () => {
      const localDraft = loadOnboardingDraft();

      if (!user?.id) {
        if (isMounted) {
          setDraft(localDraft);
          setHasHydratedDraft(true);
        }

        return;
      }

      try {
        const response = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);
        const remoteDraft = response.item?.onboardingDraft;

        if (isMounted) {
          setDraft(remoteDraft ? { ...defaultOnboardingDraft, ...remoteDraft } : localDraft);
          setHasHydratedDraft(true);
        }
      } catch {
        if (isMounted) {
          setDraft(localDraft);
          setHasHydratedDraft(true);
        }
      }
    };

    void hydrate();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || user.activeProjectId === ACTIVE_PROJECT_ID) {
      return;
    }

    void setActiveProjectId(ACTIVE_PROJECT_ID);
  }, [setActiveProjectId, user?.activeProjectId, user?.id]);

  useEffect(() => {
    if (!hasHydratedDraft) {
      return;
    }

    saveOnboardingDraft(draft);

    if (!user?.id) {
      return;
    }

    void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
      userId: user.id,
      onboardingDraft: draft
    });
  }, [draft, hasHydratedDraft, user?.id]);

  const updateDraft = <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => {
    setDraft((current) => ({
      ...current,
      [key]: value
    }));
  };

  const handleFileSelect = (file: File | null) => {
    setSelectedCvFile(file);
    updateDraft("uploadedFileName", file?.name ?? "");
  };

  const handleGenerateQuestions = async () => {
    setIsGeneratingQuestions(true);
    setErrorMessage("");

    const existingLocalQuestionSet = loadQuestionSet();
    const existingLocalAnswers = loadQuestionAnswers();

    if (
      existingLocalQuestionSet &&
      shouldReuseQuestionSet(existingLocalQuestionSet, existingLocalAnswers)
    ) {
      saveQuestionSet(existingLocalQuestionSet);
      saveQuestionAnswers(existingLocalAnswers);
      setIsGeneratingQuestions(false);
      router.push("/app/projects/new/questions");
      return;
    }

    if (user && user.sessionType === "authenticated") {
      try {
        const existingRemoteState = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);

        if (
          existingRemoteState.item?.questionSet &&
          shouldReuseQuestionSet(
            existingRemoteState.item.questionSet,
            existingRemoteState.item.questionAnswers ?? []
          )
        ) {
          saveQuestionSet(existingRemoteState.item.questionSet);
          saveQuestionAnswers(existingRemoteState.item.questionAnswers ?? []);
          if (existingRemoteState.item.generatedDraft) {
            saveGeneratedCvDraft(existingRemoteState.item.generatedDraft);
          }

          setIsGeneratingQuestions(false);
          router.push("/app/projects/new/questions");
          return;
        }
      } catch {
        // If remote state cannot be read, continue with generation instead of blocking the flow.
      }
    }

    const payload: GenerateQuestionsInput = {
      fullName: draft.fullName,
      cvLanguage: draft.cvLanguage,
      spokenLanguages: draft.spokenLanguages,
      targetRole: draft.targetRole,
      roleContext: draft.roleContext,
      jobDescription: draft.jobDescription,
      oldCvText: draft.oldCvText,
      linkedInText: draft.linkedInText,
      cvGoals: draft.cvGoals,
      cvHighlights: draft.cvHighlights,
      missingDetails: draft.missingDetails
    };

    try {
      const response = await fetch("http://localhost:4000/api/ai/questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...payload,
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === "authenticated" ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error("Question generation failed");
      }

      const data = (await response.json()) as { item: GeneratedQuestionSet };

      saveQuestionSet(data.item);
      saveQuestionAnswers([]);
      saveGeneratedCvDraft(null);

      if (user && user.sessionType === "authenticated") {
        await saveRemoteProjectState(ACTIVE_PROJECT_ID, {
          userId: user.id,
          onboardingDraft: draft,
          questionSet: data.item,
          questionAnswers: [],
          generatedDraft: null
        });
      }

      router.push("/app/projects/new/questions");
    } catch {
      setErrorMessage("No pudimos generar las preguntas ahora mismo. Intenta otra vez.");
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  return (
    <main className="flow-page">
      <section className="question-card">
        <Stepper currentStep={stepIndex + 1} label="Import" totalSteps={importSteps.length} />
        <p className="eyebrow">Import step</p>
        <h1 className="question-card__title">{step.title}</h1>
        <p className="question-card__text">{step.description}</p>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}

        <div className="form-stack">
          {stepIndex === 0 ? (
            <>
              <FileUploadCard
                accept=".pdf,.doc,.docx,.txt"
                fileName={selectedCvFile?.name ?? draft.uploadedFileName}
                onFileSelect={handleFileSelect}
                text="El parsing del archivo sigue siendo básico, pero ya puedes adjuntar el CV viejo aquí."
                title="Upload old CV"
              />
              <TextArea
                hint="Si es más fácil, pega aquí el texto del CV antiguo."
                label="Old CV content"
                onChange={(event) => updateDraft("oldCvText", event.target.value)}
                placeholder="Pega aquí el CV viejo..."
                rows={8}
                value={draft.oldCvText}
              />
              <TextArea
                hint="Optional, but very useful. Paste LinkedIn text or a short profile summary here."
                label="LinkedIn or profile content"
                onChange={(event) => updateDraft("linkedInText", event.target.value)}
                placeholder="Paste LinkedIn text or profile content..."
                rows={8}
                value={draft.linkedInText}
              />
            </>
          ) : null}

          {stepIndex === 1 ? (
            <>
              <TextField
                hint="We use this when the uploaded CV or pasted text does not clearly show the candidate's name."
                label="Full name"
                onChange={(event) => updateDraft("fullName", event.target.value)}
                placeholder="e.g. Gabriela Zifferman"
                value={draft.fullName}
              />
              <SelectField
                hint="This controls the language of the generated CV draft."
                label="CV language"
                onChange={(event) => updateDraft("cvLanguage", event.target.value)}
                options={cvLanguageOptions}
                value={draft.cvLanguage}
              />
              <TextField
                hint="Optional, but useful when the source material does not list them clearly."
                label="Languages spoken"
                onChange={(event) => updateDraft("spokenLanguages", event.target.value)}
                placeholder="e.g. Spanish, Catalan, English"
                value={draft.spokenLanguages}
              />
            </>
          ) : null}

          {stepIndex === 2 ? (
            <>
              <TextField
                label="Ideal job"
                onChange={(event) => updateDraft("targetRole", event.target.value)}
                placeholder="e.g. Operations Manager"
                value={draft.targetRole}
              />
              <TextArea
                hint="Incluye seniority, sector, tipo de empresa o cualquier matiz importante."
                label="Role context"
                onChange={(event) => updateDraft("roleContext", event.target.value)}
                placeholder="¿Qué trabajo ideal busca esta persona?"
                rows={7}
                value={draft.roleContext}
              />
            </>
          ) : null}

          {stepIndex === 3 ? (
            <TextArea
              hint="Opcional. Si tienes una vacante real o una job description parecida, pégala aquí. Si no, seguimos solo con el trabajo ideal."
              label="Example job offer (optional)"
              onChange={(event) => updateDraft("jobDescription", event.target.value)}
              placeholder="Pega aquí la oferta de trabajo si la tienes..."
              rows={10}
              value={draft.jobDescription}
            />
          ) : null}
        </div>
      </section>

      <div className="bottom-action-bar">
        <button
          className="button button--secondary"
          disabled={stepIndex === 0 || isGeneratingQuestions}
          onClick={() => setStepIndex((value) => Math.max(0, value - 1))}
          type="button"
        >
          Back
        </button>
        {isLastStep ? (
          <button
            className="button button--primary"
            disabled={isGeneratingQuestions}
            onClick={handleGenerateQuestions}
            type="button"
          >
            {isGeneratingQuestions ? "Generating questions..." : "Continue to questions"}
          </button>
        ) : (
          <button
            className="button button--primary"
            onClick={() => setStepIndex((value) => Math.min(importSteps.length - 1, value + 1))}
            type="button"
          >
            Continue
          </button>
        )}
      </div>
    </main>
  );
}

function questionSetSupportsExamples(questionSet: GeneratedQuestionSet) {
  return questionSet.questions.every(
    (question) =>
      typeof question.exampleAnswer === "string" &&
      question.exampleAnswer.trim().length > 0
  );
}

function questionSetIsCurrent(questionSet: GeneratedQuestionSet) {
  return (questionSet.version ?? 1) >= CURRENT_QUESTION_SET_VERSION;
}

function hasMeaningfulAnswers(questionAnswers: { answer: string; skipped: boolean }[]) {
  return questionAnswers.some(
    (answer) => answer.answer.trim().length > 0 || answer.skipped
  );
}

function shouldReuseQuestionSet(
  questionSet: GeneratedQuestionSet,
  questionAnswers: { answer: string; skipped: boolean }[]
) {
  if (hasMeaningfulAnswers(questionAnswers)) {
    return true;
  }

  return questionSetSupportsExamples(questionSet) && questionSetIsCurrent(questionSet);
}
