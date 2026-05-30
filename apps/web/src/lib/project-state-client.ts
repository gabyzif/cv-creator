import type {
  GeneratedCvDraft,
  GeneratedQuestionSet,
  PersistedOnboardingDraft,
  PersistedProjectState,
  QuestionAnswer
} from "@cv-upgrader/shared";

export const ACTIVE_PROJECT_ID = "project-1";
const API_BASE_URL = "http://localhost:4000";

export interface SaveProjectStatePayload {
  userId: string;
  onboardingDraft?: PersistedOnboardingDraft | null;
  questionSet?: GeneratedQuestionSet | null;
  questionAnswers?: QuestionAnswer[];
  generatedDraft?: GeneratedCvDraft | null;
}

export async function loadRemoteProjectState(projectId: string, userId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/project-state/${projectId}?userId=${encodeURIComponent(userId)}`
  );

  if (!response.ok) {
    throw new Error("Could not load project state");
  }

  return (await response.json()) as {
    item: PersistedProjectState | null;
    persistence: "mongo" | "memory";
  };
}

export async function saveRemoteProjectState(
  projectId: string,
  payload: SaveProjectStatePayload
) {
  const response = await fetch(`${API_BASE_URL}/api/project-state/${projectId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Could not save project state");
  }

  return (await response.json()) as {
    item: PersistedProjectState;
    persistence: "mongo" | "memory";
  };
}
