export interface MockAiModelConfig {
  id: string;
  label: string;
  purpose: "intake_questions" | "content_rewrite" | "job_alignment";
  enabled: boolean;
  mockLatencyMs: number;
}

export const MOCK_AI_MODELS: MockAiModelConfig[] = [
  {
    id: "coach-lite",
    label: "Coach Lite",
    purpose: "intake_questions",
    enabled: true,
    mockLatencyMs: 600
  },
  {
    id: "rewriter-pro",
    label: "Rewriter Pro",
    purpose: "content_rewrite",
    enabled: true,
    mockLatencyMs: 900
  },
  {
    id: "match-score",
    label: "Match Score",
    purpose: "job_alignment",
    enabled: true,
    mockLatencyMs: 750
  }
];

