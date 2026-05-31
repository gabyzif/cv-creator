import type { FastifyInstance } from "fastify";
import type {
  GenerateCvDraftInput,
  GeneratedCvDraft,
  GenerateQuestionsInput,
  GeneratedCvQuestion
} from "@cv-upgrader/shared";
import {
  generateEnhancedAnswerWithOpenAi,
  generateCvDraftWithOpenAi,
  generateCvSectionWithOpenAi,
  generateQuestionsWithOpenAi,
  generateRoleOptionsWithOpenAi
} from "../lib/openai-service";

export async function registerAiRoutes(server: FastifyInstance) {
  server.post("/api/ai/questions", async (request, reply) => {
    const body = request.body as GenerateQuestionsInput & {
      projectId?: string;
      userId?: string;
    };
    const { projectId, userId, ...questionInput } = body;

    if (
      !questionInput.targetRole &&
      !questionInput.jobDescription &&
      !questionInput.oldCvText &&
      !questionInput.linkedInText
    ) {
      return reply.status(400).send({
        error: "At least one source input is required to generate questions."
      });
    }

    const questionSet = await generateQuestionsWithOpenAi(questionInput, {
      projectId,
      userId
    });
    server.log.info(
      { source: questionSet.source, count: questionSet.questions.length },
      "Generated question set"
    );

    return {
      item: questionSet
    };
  });

  server.post("/api/ai/cv-draft", async (request, reply) => {
    const body = request.body as GenerateCvDraftInput & {
      projectId?: string;
      userId?: string;
    };
    const { projectId, userId, ...draftInput } = body;

    if (!Array.isArray(draftInput.questions) || !Array.isArray(draftInput.answers)) {
      return reply.status(400).send({
        error: "Questions and answers are required to generate a CV draft."
      });
    }

    const draft = await generateCvDraftWithOpenAi(draftInput, {
      projectId,
      userId
    });
    server.log.info({ source: draft.source }, "Generated CV draft");

    return {
      item: draft
    };
  });

  server.post("/api/ai/role-options", async (request, reply) => {
    const body = request.body as GenerateQuestionsInput & {
      projectId?: string;
      userId?: string;
    };
    const { projectId, userId, ...roleInput } = body;

    if (
      !roleInput.targetRole &&
      !roleInput.oldCvText &&
      !roleInput.linkedInText &&
      !roleInput.roleContext
    ) {
      return reply.status(400).send({
        error: "At least one source input is required to detect roles."
      });
    }

    const roles = await generateRoleOptionsWithOpenAi(roleInput, {
      projectId,
      userId
    });
    server.log.info({ count: roles.length }, "Detected role options");

    return {
      item: roles
    };
  });

  server.post("/api/ai/answer-enhance", async (request, reply) => {
    const body = request.body as {
      questionnaire: GenerateQuestionsInput;
      question: GeneratedCvQuestion;
      currentAnswer: string;
      projectId?: string;
      userId?: string;
    };

    if (!body.question || typeof body.currentAnswer !== "string") {
      return reply.status(400).send({
        error: "Question and current answer are required to enhance a response."
      });
    }

    const answer = await generateEnhancedAnswerWithOpenAi({
      questionnaire: body.questionnaire,
      question: body.question,
      currentAnswer: body.currentAnswer,
      projectId: body.projectId,
      userId: body.userId
    });
    server.log.info("Enhanced questionnaire response");

    return {
      item: { answer }
    };
  });

  server.post("/api/ai/cv-section-enhance", async (request, reply) => {
    const body = request.body as {
      questionnaire: GenerateCvDraftInput;
      currentDraft: GeneratedCvDraft;
      sectionType: "headline" | "summary" | "experience";
      experienceItem?: GeneratedCvDraft["experience"][number];
      projectId?: string;
      userId?: string;
    };

    if (!body.questionnaire || !body.currentDraft || !body.sectionType) {
      return reply.status(400).send({
        error: "Questionnaire, current draft, and section type are required."
      });
    }

    const rewrittenSection = await generateCvSectionWithOpenAi({
      questionnaire: {
        fullName: body.questionnaire.fullName,
        cvLanguage: body.questionnaire.cvLanguage,
        spokenLanguages: body.questionnaire.spokenLanguages,
        targetRole: body.questionnaire.targetRole,
        roleContext: body.questionnaire.roleContext,
        jobDescription: body.questionnaire.jobDescription,
        oldCvText: body.questionnaire.oldCvText,
        linkedInText: body.questionnaire.linkedInText,
        cvGoals: body.questionnaire.cvGoals,
        cvHighlights: body.questionnaire.cvHighlights,
        missingDetails: body.questionnaire.missingDetails
      },
      questions: body.questionnaire.questions,
      answers: body.questionnaire.answers,
      currentDraft: body.currentDraft,
      sectionType: body.sectionType,
      experienceItem: body.experienceItem,
      projectId: body.projectId,
      userId: body.userId
    });

    return {
      item: rewrittenSection
    };
  });
}
