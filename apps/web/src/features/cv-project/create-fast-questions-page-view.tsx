"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { GeneratedCvDraft, GeneratedCvQuestion, QuestionAnswer } from "@cv-upgrader/shared";
import { Stepper } from "../../components/ui/stepper";
import { TextArea } from "../../components/ui/text-area";
import {
  loadCreateFastQuestionAnswers,
  loadOnboardingDraft,
  saveCreateFastQuestionAnswers,
  saveGeneratedCvDraft
} from "../onboarding/onboarding-storage";

const fastQuestions: GeneratedCvQuestion[] = [
  {
    id: "fast-1",
    prompt: "What ideal job are you targeting right now?",
    helperText: "Be as concrete as you can about title, level, and direction.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "keywords",
    required: true,
    whyThisMatters: "It helps shape the angle and wording of the whole CV."
  },
  {
    id: "fast-2",
    prompt: "What experience or strengths should this CV highlight most?",
    helperText: "Focus on the things that will make a recruiter pay attention quickly.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "achievements",
    required: true,
    whyThisMatters: "It tells the draft what should stand out instead of burying your strongest points."
  },
  {
    id: "fast-3",
    prompt: "What is missing or weak in the current CV that we should improve?",
    helperText: "Examples: unclear achievements, weak summary, missing leadership, poor structure, missing tools.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "gaps",
    required: true,
    whyThisMatters: "It helps the new draft fix the right problems first."
  }
];

export function CreateFastQuestionsPageView() {
  const router = useRouter();
  const onboardingDraft = useMemo(() => loadOnboardingDraft(), []);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionAnswer[]>(() => loadCreateFastQuestionAnswers());
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);

  const currentQuestion = fastQuestions[questionIndex];
  const isLastQuestion = questionIndex === fastQuestions.length - 1;

  useEffect(() => {
    const existingAnswer = answers.find((answer) => answer.questionId === currentQuestion.id);
    setCurrentAnswer(existingAnswer?.answer ?? "");
  }, [answers, currentQuestion.id]);

  const saveAnswer = (answerValue: string = currentAnswer) => {
    const nextAnswer: QuestionAnswer = {
      questionId: currentQuestion.id,
      answer: answerValue,
      roleTags: [],
      skipped: false
    };

    const nextAnswers = [
      ...answers.filter((answer) => answer.questionId !== currentQuestion.id),
      nextAnswer
    ];

    setAnswers(nextAnswers);
    saveCreateFastQuestionAnswers(nextAnswers);
    return nextAnswers;
  };

  const handleNext = () => {
    saveAnswer();
    setQuestionIndex((value) => Math.min(fastQuestions.length - 1, value + 1));
  };

  const handleBack = () => {
    if (questionIndex === 0) {
      router.push("/app/create/fast");
      return;
    }

    setQuestionIndex((value) => Math.max(0, value - 1));
  };

  const handleGenerateDraft = async () => {
    const persistedAnswers = saveAnswer();

    setIsGeneratingDraft(true);
    setErrorMessage("");

    try {
      const response = await fetch("http://localhost:4000/api/ai/cv-draft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName: onboardingDraft.fullName,
          cvLanguage: onboardingDraft.cvLanguage,
          spokenLanguages: onboardingDraft.spokenLanguages,
          targetRole: onboardingDraft.targetRole,
          roleContext: onboardingDraft.roleContext,
          jobDescription: onboardingDraft.jobDescription,
          oldCvText: onboardingDraft.oldCvText,
          linkedInText: onboardingDraft.linkedInText,
          cvGoals: onboardingDraft.cvGoals,
          cvHighlights: onboardingDraft.cvHighlights,
          missingDetails: onboardingDraft.missingDetails,
          questions: fastQuestions,
          answers: persistedAnswers
        })
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error("OpenAI is rate-limited right now. Your progress is saved, so please retry in a moment.");
        }

        throw new Error("Fast draft generation failed");
      }

      const data = (await response.json()) as { item: GeneratedCvDraft };
      saveGeneratedCvDraft(data.item);
      router.push("/app/projects/project-1/edit");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not generate the fast CV draft right now. Your progress is saved, so you can retry."
      );
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  return (
    <main className="flow-page">
      <section className="question-card">
        <Stepper currentStep={questionIndex + 1} label="Fast mode" totalSteps={fastQuestions.length} />
        <p className="eyebrow">Fast question {questionIndex + 1}</p>
        <h1 className="question-card__title">{currentQuestion.prompt}</h1>
        <p className="question-card__text">{currentQuestion.helperText}</p>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
        <TextArea
          label="Your answer"
          onChange={(event) => {
            const nextValue = event.target.value;
            setCurrentAnswer(nextValue);
            saveAnswer(nextValue);
          }}
          placeholder="Write the clearest answer you can."
          rows={8}
          value={currentAnswer}
        />
      </section>

      <div className="bottom-action-bar">
        <button
          className="button button--secondary"
          disabled={isGeneratingDraft}
          onClick={handleBack}
          type="button"
        >
          Back
        </button>
        {isLastQuestion ? (
          <button
            className="button button--primary"
            disabled={!currentAnswer.trim() || isGeneratingDraft}
            onClick={() => {
              void handleGenerateDraft();
            }}
            type="button"
          >
            {isGeneratingDraft ? "Generating CV draft..." : "Generate CV draft"}
          </button>
        ) : (
          <button
            className="button button--primary"
            disabled={!currentAnswer.trim()}
            onClick={handleNext}
            type="button"
          >
            Continue
          </button>
        )}
      </div>
    </main>
  );
}
