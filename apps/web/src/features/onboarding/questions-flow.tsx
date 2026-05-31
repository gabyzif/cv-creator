"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type {
  GeneratedCvDraft,
  GeneratedQuestionSet,
  PersistedProjectLlmUsage,
  QuestionAnswer
} from "@cv-upgrader/shared";
import { Stepper } from "../../components/ui/stepper";
import { TextArea } from "../../components/ui/text-area";
import {
  loadOnboardingDraft,
  loadQuestionAnswers,
  loadQuestionSet,
  saveGeneratedCvDraft,
  saveQuestionAnswers
} from "./onboarding-storage";
import { useAuth } from "../auth/auth-provider";
import {
  ACTIVE_PROJECT_ID,
  loadRemoteProjectState,
  saveRemoteProjectState
} from "../../lib/project-state-client";

export function QuestionsFlow() {
  const router = useRouter();
  const { user, setActiveProjectId } = useAuth();
  const onboardingDraft = loadOnboardingDraft();
  const isDevelopment = process.env.NODE_ENV !== "production";
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionSet, setQuestionSet] = useState<GeneratedQuestionSet | null>(null);
  const [answers, setAnswers] = useState<QuestionAnswer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [aiUsage, setAiUsage] = useState<PersistedProjectLlmUsage | null>(null);
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [isRegeneratingQuestions, setIsRegeneratingQuestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const hydrate = async () => {
      const localQuestionSet = loadQuestionSet();
      const localAnswers = loadQuestionAnswers();

      if (!user?.id) {
        if (isMounted) {
          setQuestionSet(localQuestionSet);
          setAnswers(localAnswers);
        }

        return;
      }

      try {
        const response = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);
        const nextQuestionSet = response.item?.questionSet ?? localQuestionSet;
        const nextAnswers = response.item?.questionAnswers ?? localAnswers;

        if (isMounted) {
          setQuestionSet(nextQuestionSet);
          setAnswers(nextAnswers);
          setAiUsage(response.item?.aiUsage ?? null);
        }
      } catch {
        if (isMounted) {
          setQuestionSet(localQuestionSet);
          setAnswers(localAnswers);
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
    if (!questionSet) {
      return;
    }

    const existingAnswer = findAnswerForQuestion(
      answers,
      questionSet.questions[questionIndex]?.id,
      questionIndex
    );

    setCurrentAnswer(
      existingAnswer?.answer ??
        questionSet.questions[questionIndex]?.suggestedAnswer ??
        questionSet.questions[questionIndex]?.exampleAnswer ??
        ""
    );
  }, [answers, questionIndex, questionSet]);

  if (!questionSet) {
    return null;
  }

  const currentQuestion = questionSet.questions[questionIndex];
  const isLastQuestion = questionIndex === questionSet.questions.length - 1;

  if (!currentQuestion) {
    return null;
  }

  const persistAnswer = (skipped: boolean) => {
    const nextAnswer: QuestionAnswer = {
      questionId: currentQuestion.id,
      answer: skipped ? "" : currentAnswer,
      roleTags: [],
      skipped
    };

    const nextAnswers = [
      ...answers.filter((item) => item.questionId !== currentQuestion.id),
      nextAnswer
    ];

    setAnswers(nextAnswers);
    saveQuestionAnswers(nextAnswers);

    if (user && user.sessionType === "authenticated") {
      void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
        userId: user.id,
        questionAnswers: nextAnswers
      });
    }

    return nextAnswers;
  };

  const persistSpecificAnswer = (answerValue: string, skipped: boolean) => {
    const nextAnswer: QuestionAnswer = {
      questionId: currentQuestion.id,
      answer: skipped ? "" : answerValue,
      roleTags: [],
      skipped
    };

    const nextAnswers = [
      ...answers.filter((item) => item.questionId !== currentQuestion.id),
      nextAnswer
    ];

    setAnswers(nextAnswers);
    saveQuestionAnswers(nextAnswers);

    if (user && user.sessionType === "authenticated") {
      void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
        userId: user.id,
        questionAnswers: nextAnswers
      });
    }

    return nextAnswers;
  };

  const buildSkippedAnswersForRemainingQuestions = (baseAnswers: QuestionAnswer[]) => {
    const existingIds = new Set(baseAnswers.map((answer) => answer.questionId));
    const remainingSkippedAnswers = questionSet.questions
      .filter((question) => !existingIds.has(question.id))
      .map((question) => ({
        questionId: question.id,
        answer: "",
        roleTags: [],
        skipped: true
      }));

    const nextAnswers = [...baseAnswers, ...remainingSkippedAnswers];
    setAnswers(nextAnswers);
    saveQuestionAnswers(nextAnswers);

    if (user && user.sessionType === "authenticated") {
      void saveRemoteProjectState(ACTIVE_PROJECT_ID, {
        userId: user.id,
        questionAnswers: nextAnswers
      });
    }

    return nextAnswers;
  };

  const handleNext = (skipped: boolean) => {
    persistAnswer(skipped);
    setQuestionIndex((value) => Math.min(questionSet.questions.length - 1, value + 1));
  };

  const handleBack = () => {
    if (questionIndex === 0) {
      router.push("/app/projects/new/import");
      return;
    }

    setQuestionIndex((value) => Math.max(0, value - 1));
  };

  const handleGenerateDraft = async (skipRemainingQuestions = false) => {
    const persistedAnswers = skipRemainingQuestions
      ? buildSkippedAnswersForRemainingQuestions(
          currentAnswer.trim() || currentQuestion.required ? persistAnswer(false) : persistAnswer(true)
        )
      : persistAnswer(false);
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
          questions: questionSet.questions,
          answers: persistedAnswers,
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === "authenticated" ? user.id : undefined
        })
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error("OpenAI is rate-limited right now. Your progress is saved, so please retry in a moment.");
        }

        throw new Error("Draft generation failed");
      }

      const data = (await response.json()) as { item: GeneratedCvDraft };
      saveGeneratedCvDraft(data.item);

      if (user && user.sessionType === "authenticated") {
        await saveRemoteProjectState(ACTIVE_PROJECT_ID, {
          userId: user.id,
          generatedDraft: data.item,
          questionAnswers: persistedAnswers
        });

        const refreshedState = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);
        setAiUsage(refreshedState.item?.aiUsage ?? null);
      }

      router.push("/app/projects/project-1/edit");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not generate the CV draft right now. Your progress is saved, so you can retry."
      );
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  const handleRegenerateQuestions = async () => {
    setIsRegeneratingQuestions(true);
    setErrorMessage("");

    try {
      const response = await fetch("http://localhost:4000/api/ai/answer-enhance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          questionnaire: {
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
            missingDetails: onboardingDraft.missingDetails
          },
          question: currentQuestion,
          currentAnswer,
          projectId: ACTIVE_PROJECT_ID,
          userId: user?.sessionType === "authenticated" ? user.id : undefined
        })
      });

      if (!response.ok) {
        throw new Error("Response regeneration failed");
      }

      const data = (await response.json()) as { item: { answer: string } };
      const nextAnswer = data.item.answer || currentAnswer;
      setCurrentAnswer(nextAnswer);
      persistSpecificAnswer(nextAnswer, false);

      if (user && user.sessionType === "authenticated") {
        const refreshedState = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);
        setAiUsage(refreshedState.item?.aiUsage ?? null);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not regenerate the response right now."
      );
    } finally {
      setIsRegeneratingQuestions(false);
    }
  };

  return (
    <main className="flow-page">
      <section className="question-card">
        <Stepper currentStep={questionIndex + 1} label="AI questions" totalSteps={questionSet.questions.length} />
        <p className="eyebrow">Question {questionIndex + 1}</p>
        <h1 className="question-card__title">{currentQuestion.prompt}</h1>
        <p className="question-meta">
          {currentQuestion.required ? "Required" : "Optional"} · {currentQuestion.helperText}
        </p>
        <div className="button-row">
          <button
            className="button button--secondary"
            disabled={isGeneratingDraft || isRegeneratingQuestions}
            onClick={() => {
              void handleRegenerateQuestions();
            }}
            type="button"
          >
            {isRegeneratingQuestions ? "Regenerating response..." : "Regenerate response with new AI"}
          </button>
        </div>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
        {isDevelopment && aiUsage ? (
          <div className="dev-usage-panel">
            <p className="dev-usage-panel__title">Dev token tracking</p>
            <p className="dev-usage-panel__text">
              {aiUsage.llmCalls} calls · {aiUsage.tokensIn.toLocaleString()} in ·{" "}
              {aiUsage.tokensOut.toLocaleString()} out · $
              {aiUsage.estimatedCostUsd.toFixed(4)} estimated
            </p>
          </div>
        ) : null}
        <TextArea
          label="Your answer"
          onChange={(event) => setCurrentAnswer(event.target.value)}
          placeholder="Write the answer naturally and mention the role or company inline when needed, e.g. '~5 tickets/day resolved in Soctic' or '420+ devices managed in Emas IT'."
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

        <div className="button-row">
          <button
            className="button button--secondary"
            disabled={currentQuestion.required || isGeneratingDraft}
            onClick={() => handleNext(true)}
            type="button"
          >
            Skip
          </button>

          {isLastQuestion ? (
            <button
              className="button button--primary"
              disabled={isGeneratingDraft || (!currentAnswer.trim() && currentQuestion.required)}
              onClick={() => {
                void handleGenerateDraft();
              }}
              type="button"
            >
              {isGeneratingDraft ? "Generating CV draft..." : "Generate CV draft"}
            </button>
          ) : (
            <>
              <button
                className="button button--secondary"
                disabled={isGeneratingDraft}
                onClick={() => {
                  void handleGenerateDraft(true);
                }}
                type="button"
              >
                Generate CV now
              </button>
              <button
                className="button button--primary"
                disabled={!currentAnswer.trim() && currentQuestion.required}
                onClick={() => handleNext(false)}
                type="button"
              >
                Continue
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function findAnswerForQuestion(
  answers: QuestionAnswer[],
  questionId: string | undefined,
  questionIndex: number
) {
  if (!questionId) {
    return undefined;
  }

  return (
    answers.find((answer) => answer.questionId === questionId) ??
    answers.find((answer) => answer.questionId === String(questionIndex + 1))
  );
}
