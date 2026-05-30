"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { GeneratedCvDraft, GeneratedQuestionSet, QuestionAnswer } from "@cv-upgrader/shared";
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
  const { user } = useAuth();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionSet, setQuestionSet] = useState<GeneratedQuestionSet | null>(null);
  const [answers, setAnswers] = useState<QuestionAnswer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const hydrate = async () => {
      const localQuestionSet = loadQuestionSet();
      const localAnswers = loadQuestionAnswers();

      if (!user || user.sessionType !== "authenticated") {
        if (isMounted) {
          setQuestionSet(localQuestionSet);
          setAnswers(localAnswers);
        }

        return;
      }

      try {
        const response = await loadRemoteProjectState(ACTIVE_PROJECT_ID, user.id);

        if (isMounted) {
          setQuestionSet(response.item?.questionSet ?? localQuestionSet);
          setAnswers(response.item?.questionAnswers ?? localAnswers);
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
  }, [user]);

  useEffect(() => {
    if (!questionSet) {
      return;
    }

    const existingAnswer = findAnswerForQuestion(
      answers,
      questionSet.questions[questionIndex]?.id,
      questionIndex
    );

    setCurrentAnswer(existingAnswer?.answer ?? "");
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
    const onboardingDraft = loadOnboardingDraft();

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
          answers: persistedAnswers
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

  return (
    <main className="flow-page">
      <section className="question-card">
        <Stepper currentStep={questionIndex + 1} label="AI questions" totalSteps={questionSet.questions.length} />
        <p className="eyebrow">Question {questionIndex + 1}</p>
        <h1 className="question-card__title">{currentQuestion.prompt}</h1>
        <p className="question-card__text">
          {questionSet.roleSummary} {currentQuestion.helperText}
        </p>
        <p className="question-meta">
          {currentQuestion.required ? "Required question" : "Optional question"} ·{" "}
          {currentQuestion.whyThisMatters}
        </p>
        <div className="button-row">
          <button
            className="button button--secondary"
            disabled={isGeneratingDraft}
            onClick={() => {
              void handleGenerateDraft(true);
            }}
            type="button"
          >
            Skip questions and generate CV
          </button>
        </div>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
        <TextArea
          label="Your answer"
          onChange={(event) => setCurrentAnswer(event.target.value)}
          placeholder="Add the clearest details you can. Numbers, tools, team size, and business impact all help."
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
