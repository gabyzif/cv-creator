import type { FastifyInstance } from "fastify";
import type { GenerateCvDraftInput, GenerateQuestionsInput } from "@cv-upgrader/shared";
import { generateCvDraftWithOpenAi, generateQuestionsWithOpenAi } from "../lib/openai-service";

export async function registerAiRoutes(server: FastifyInstance) {
  server.post("/api/ai/questions", async (request, reply) => {
    const body = request.body as GenerateQuestionsInput;

    if (!body.targetRole && !body.jobDescription && !body.oldCvText && !body.linkedInText) {
      return reply.status(400).send({
        error: "At least one source input is required to generate questions."
      });
    }

    const questionSet = await generateQuestionsWithOpenAi(body);
    server.log.info(
      { source: questionSet.source, count: questionSet.questions.length },
      "Generated question set"
    );

    return {
      item: questionSet
    };
  });

  server.post("/api/ai/cv-draft", async (request, reply) => {
    const body = request.body as GenerateCvDraftInput;

    if (!Array.isArray(body.questions) || !Array.isArray(body.answers)) {
      return reply.status(400).send({
        error: "Questions and answers are required to generate a CV draft."
      });
    }

    const draft = await generateCvDraftWithOpenAi(body);
    server.log.info({ source: draft.source }, "Generated CV draft");

    return {
      item: draft
    };
  });
}
