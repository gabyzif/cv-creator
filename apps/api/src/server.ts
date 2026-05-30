import "./load-env";
import Fastify from "fastify";
import {
  AI_TASK_CONFIGS,
  FRIEND_CREDITS_CONFIG,
  MOCK_AI_MODELS,
  getFriendCreditBalance,
  mockProjects
} from "@cv-upgrader/shared";
import { hasOpenAiKeyConfigured } from "./lib/openai-service";
import { isMongoConfigured } from "./lib/project-store";
import { registerAiRoutes } from "./routes/ai";
import { registerProjectStateRoutes } from "./routes/project-state";

const server = Fastify({
  logger: true
});

server.log.info(
  {
    openAiConfigured: hasOpenAiKeyConfigured(),
    openAiModel: process.env.OPENAI_MODEL ?? "gpt-5.4-mini",
    mongoConfigured: isMongoConfigured()
  },
  "AI configuration loaded"
);

server.addHook("onRequest", async (request, reply) => {
  reply.header("Access-Control-Allow-Origin", "http://localhost:3000");
  reply.header("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
  reply.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (request.method === "OPTIONS") {
    return reply.status(204).send();
  }
});

server.get("/health", async () => ({
  status: "ok",
  service: "cv-upgrader-api"
}));

server.get("/api/config", async () => ({
  billing: FRIEND_CREDITS_CONFIG,
  friendCredits: getFriendCreditBalance(),
  aiModels: MOCK_AI_MODELS,
  aiTasks: AI_TASK_CONFIGS
}));

server.get("/api/projects", async () => ({
  items: mockProjects.map((project) => ({
    id: project.id,
    name: project.name,
    status: project.status,
    updatedAt: project.updatedAt,
    templateId: project.templateId
  }))
}));

server.get("/api/projects/:projectId", async (request) => {
  const { projectId } = request.params as { projectId: string };
  const project = mockProjects.find((item) => item.id === projectId);

  if (!project) {
    return {
      error: "Project not found"
    };
  }

  return {
    item: project
  };
});

registerAiRoutes(server);
registerProjectStateRoutes(server);

const start = async () => {
  try {
    await server.listen({
      host: "0.0.0.0",
      port: 4000
    });
  } catch (error) {
    server.log.error(error);
    process.exit(1);
  }
};

start();
