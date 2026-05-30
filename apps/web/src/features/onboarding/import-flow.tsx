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
    title: "Bring in the old CV",
    description: "Upload or paste the resume content your friend already has, even if it feels outdated."
  },
  {
    title: "Set the candidate identity",
    description: "Capture the name, the language of the CV, and any spoken languages we should surface."
  },
  {
    title: "Add LinkedIn or profile text",
    description: "The user pastes their own LinkedIn or profile content. We are not scraping anything."
  },
  {
    title: "Clarify the ideal job",
    description: "Capture the ideal role and any context that should shape the questions and the first CV draft."
  },
  {
    title: "Say what should matter most",
    description: "This lighter step lets you directly say what should be emphasized, changed, or added in the new CV."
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

export function ImportFlow() {
  const router = useRouter();
  const { user } = useAuth();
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

      if (!user || user.sessionType !== "authenticated") {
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
  }, [user]);

  useEffect(() => {
    if (!hasHydratedDraft) {
      return;
    }

    saveOnboardingDraft(draft);

    if (!user || user.sessionType !== "authenticated") {
      return;
    }

    void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
      userId: user.id,
      onboardingDraft: draft
    });
  }, [draft, hasHydratedDraft, user]);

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

    if (existingLocalQuestionSet) {
      saveQuestionSet(existingLocalQuestionSet);
      saveQuestionAnswers(existingLocalAnswers);
      setIsGeneratingQuestions(false);
      router.push("/app/projects/new/questions");
      return;
    }

    if (user && user.sessionType === "authenticated") {
      try {
        const existingRemoteState = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);

        if (existingRemoteState.item?.questionSet) {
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
        body: JSON.stringify(payload)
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
            <TextArea
              hint="El usuario pega su propio LinkedIn o una descripción de lo que hace."
              label="LinkedIn or profile content"
              onChange={(event) => updateDraft("linkedInText", event.target.value)}
              placeholder="Pega aquí el contenido de LinkedIn o una descripción del perfil..."
              rows={10}
              value={draft.linkedInText}
            />
          ) : null}

          {stepIndex === 3 ? (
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

          {stepIndex === 4 ? (
            <>
              <TextArea
                hint="Describe the kind of result you want from this CV."
                label="What are they aiming for?"
                onChange={(event) => updateDraft("cvGoals", event.target.value)}
                placeholder="e.g. Move into a stronger operations role in a larger company..."
                rows={6}
                value={draft.cvGoals}
              />
              <TextArea
                hint="Call out the wins, strengths, or positioning that must stand out."
                label="What should this CV emphasize?"
                onChange={(event) => updateDraft("cvHighlights", event.target.value)}
                placeholder="e.g. Process improvement, team leadership, KPI ownership..."
                rows={6}
                value={draft.cvHighlights}
              />
              <TextArea
                hint="Use this if important experience is missing or too weak in the old CV."
                label="Anything important missing from the old CV?"
                onChange={(event) => updateDraft("missingDetails", event.target.value)}
                placeholder="e.g. Managed 12 people, reduced delivery delays, worked with SAP..."
                rows={6}
                value={draft.missingDetails}
              />
            </>
          ) : null}

          {stepIndex === 5 ? (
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
