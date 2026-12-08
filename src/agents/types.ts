export type AgentName = "explorer" | "analyst" | "editor";

export interface NewsSourceItem {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet: string;
  topic: string;
  origin: "rss" | "web-search";
}

export interface StorySourceRef {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
}

export interface AnalyzedStory {
  id: string;
  headline: string;
  category: string;
  summary: string;
  whyItMatters: string;
  importance: "high" | "medium" | "low";
  keyFacts: string[];
  sources: StorySourceRef[];
}

export interface Briefing {
  id: string;
  mode: "daily" | "explore";
  query: string;
  topics: string[];
  generatedAt: string;
  executiveSummary: string;
  trends: string[];
  stories: AnalyzedStory[];
  rawSourceCount: number;
  usedAi: boolean;
  modelName?: string;
  durationMs: number;
}

export interface AgentStepEvent {
  type: "step";
  agent: AgentName;
  status: "running" | "done" | "warning";
  message: string;
  detail?: string;
  timestamp: string;
}

export interface AgentResultEvent {
  type: "result";
  briefing: Briefing;
  timestamp: string;
}

export interface AgentErrorEvent {
  type: "error";
  message: string;
  timestamp: string;
}

export type AgentEvent = AgentStepEvent | AgentResultEvent | AgentErrorEvent;
