"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { GeneratedCvDraft, GeneratedCvQuestion, QuestionAnswer } from "@cv-upgrader/shared";
import { Stepper } from "../../components/ui/stepper";
import { TextArea } from "../../components/ui/text-area";
import {
  loadOnboardingDraft,
  loadUpdateFastQuestionAnswers,
  saveGeneratedCvDraft,
  saveUpdateFastQuestionAnswers
} from "../onboarding/onboarding-storage";

const fastQuestions: GeneratedCvQuestion[] = [
  {
    id: "update-fast-1",
    prompt: "What ideal job should this updated CV target now?",
    helperText: "This helps the update aim at the right direction instead of only polishing old content.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "keywords",
    required: true,
    whyThisMatters: "The update should align to the next opportunity, not just the past one."
  },
  {
    id: "update-fast-2",
    prompt: "What parts of the current CV are already strong and should definitely stay visible?",
    helperText: "Call out the strongest experience, wins, scope, or positioning already present.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "achievements",
    required: true,
    whyThisMatters: "This avoids losing strong material while we improve the weaker parts."
  },
  {
    id: "update-fast-3",
    prompt: "What feels weakest or most outdated in the current CV?",
    helperText: "Examples: weak summary, unclear dates, no metrics, missing tools, too generic wording.",
    exampleAnswer: "",
    suggestedAnswer: "",
    category: "gaps",
    required: true,
    whyThisMatters: "It tells the update draft exactly what needs attention first."
  }
];

export function UpdateFastQuestionsPageView() {
  const router = useRouter();
  const onboardingDraft = useMemo(() => loadOnboardingDraft(), []);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionAnswer[]>(() => loadUpdateFastQuestionAnswers());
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
    saveUpdateFastQuestionAnswers(nextAnswers);
    return nextAnswers;
  };

  const handleNext = () => {
    saveAnswer();
    setQuestionIndex((value) => Math.min(fastQuestions.length - 1, value + 1));
  };

  const handleBack = () => {
    if (questionIndex === 0) {
      router.push("/app/update/fast");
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

        throw new Error("Update fast draft generation failed");
      }

      const data = (await response.json()) as { item: GeneratedCvDraft };
      saveGeneratedCvDraft(data.item);
      router.push("/app/projects/project-1/edit");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not generate the updated CV draft right now. Your progress is saved, so you can retry."
      );
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  return (
    <main className="flow-page">
      <section className="question-card">
        <Stepper currentStep={questionIndex + 1} label="Fast update" totalSteps={fastQuestions.length} />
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
            {isGeneratingDraft ? "Generating updated CV..." : "Generate updated CV"}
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
