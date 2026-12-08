import { getModelName, hasGeminiKey } from "../lib/llm";
import { saveBriefing } from "../lib/storage";
import { runAnalystAgent } from "./analyst";
import { runEditorAgent } from "./editor";
import { runExplorerAgent } from "./explorer";
import type { AgentEvent, Briefing } from "./types";

export const DEFAULT_DAILY_TOPICS = (
  process.env.DAILY_TOPICS ||
  "AI & Tech,World News,Business & Markets,Science"
)
  .split(",")
  .map((t) => t.trim())
  .filter(Boolean);

export interface RunPipelineOptions {
  mode: "daily" | "explore";
  query?: string;
  topics?: string[];
  persist?: boolean;
  onEvent?: (event: AgentEvent) => void;
}

export async function runNewsAgentPipeline(
  options: RunPipelineOptions
): Promise<Briefing> {
  const startedAt = Date.now();
  const emit = (event: AgentEvent) => {
    options.onEvent?.(event);
  };

  const topics =
    options.mode === "daily"
      ? options.topics && options.topics.length > 0
        ? options.topics
        : DEFAULT_DAILY_TOPICS
      : [options.query?.trim() || "Latest breaking technology and world news"];

  const queryLabel =
    options.mode === "daily" ? "Daily Research Briefing" : topics[0];

  // 1. Explorer Agent
  emit({
    type: "step",
    agent: "explorer",
    status: "running",
    message: `Starting online exploration for "${queryLabel}"`,
    timestamp: new Date().toISOString(),
  });

  const explorerResult = await runExplorerAgent(
    topics,
    options.mode,
    (message, detail) => {
      emit({
        type: "step",
        agent: "explorer",
        status: "running",
        message,
        detail,
        timestamp: new Date().toISOString(),
      });
    }
  );

  emit({
    type: "step",
    agent: "explorer",
    status: explorerResult.warnings.length > 0 ? "warning" : "done",
    message: `Collected ${explorerResult.items.length} online sources`,
    detail:
      explorerResult.warnings.length > 0
        ? explorerResult.warnings[0]
        : undefined,
    timestamp: new Date().toISOString(),
  });

  // 2. Analyst Agent
  emit({
    type: "step",
    agent: "analyst",
    status: "running",
    message: "Analyzing, clustering, and verifying claims",
    timestamp: new Date().toISOString(),
  });

  const analyzedStories = await runAnalystAgent(
    explorerResult.items,
    queryLabel,
    explorerResult.webSearchSummary,
    (message, detail) => {
      emit({
        type: "step",
        agent: "analyst",
        status: "running",
        message,
        detail,
        timestamp: new Date().toISOString(),
      });
    }
  );

  emit({
    type: "step",
    agent: "analyst",
    status: "done",
    message: `Verified ${analyzedStories.length} distinct stories`,
    timestamp: new Date().toISOString(),
  });

  // 3. Editor Agent
  emit({
    type: "step",
    agent: "editor",
    status: "running",
    message: "Synthesizing executive briefing & citations",
    timestamp: new Date().toISOString(),
  });

  const editorOutput = await runEditorAgent(
    analyzedStories,
    queryLabel,
    options.mode,
    (message, detail) => {
      emit({
        type: "step",
        agent: "editor",
        status: "running",
        message,
        detail,
        timestamp: new Date().toISOString(),
      });
    }
  );

  emit({
    type: "step",
    agent: "editor",
    status: "done",
    message: "Published briefing",
    timestamp: new Date().toISOString(),
  });

  const briefing: Briefing = {
    id: `${options.mode}-${Date.now()}`,
    mode: options.mode,
    query: queryLabel,
    topics,
    generatedAt: new Date().toISOString(),
    executiveSummary: editorOutput.executiveSummary,
    trends: editorOutput.trends,
    stories: editorOutput.stories,
    rawSourceCount: explorerResult.items.length,
    usedAi: hasGeminiKey(),
    modelName: hasGeminiKey() ? getModelName() : undefined,
    durationMs: Date.now() - startedAt,
  };

  if (options.persist !== false) {
    await saveBriefing(briefing);
  }

  emit({
    type: "result",
    briefing,
    timestamp: new Date().toISOString(),
  });

  return briefing;
}
