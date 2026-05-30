import type { FastifyInstance } from "fastify";
import type { SaveProjectStateInput } from "@cv-upgrader/shared";
import { loadProjectState, saveProjectState } from "../lib/project-store";

export async function registerProjectStateRoutes(server: FastifyInstance) {
  server.get("/api/project-state/:projectId", async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const { userId } = request.query as { userId?: string };

    if (!userId) {
      return reply.status(400).send({
        error: "userId is required."
      });
    }

    const result = await loadProjectState(projectId, userId);

    return {
      item: result.item,
      persistence: result.persistence
    };
  });

  server.put("/api/project-state/:projectId", async (request, reply) => {
    const { projectId } = request.params as { projectId: string };
    const body = request.body as Omit<SaveProjectStateInput, "projectId">;

    if (!body.userId) {
      return reply.status(400).send({
        error: "userId is required."
      });
    }

    const result = await saveProjectState({
      ...body,
      projectId
    });

    server.log.info(
      {
        persistence: result.persistence,
        projectId,
        userId: body.userId
      },
      "Saved project state"
    );

    return {
      item: result.item,
      persistence: result.persistence
    };
  });
}
