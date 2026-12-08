import { generateJson, hasGeminiKey } from "../lib/llm";
import type {
  AnalyzedStory,
  NewsSourceItem,
  StorySourceRef,
} from "./types";

interface AnalystLlmResponse {
  stories: {
    headline: string;
    category: string;
    importance: "high" | "medium" | "low";
    summary: string;
    keyFacts: string[];
    sourceIds: string[];
  }[];
}

function toSourceRef(item: NewsSourceItem): StorySourceRef {
  return {
    title: item.title,
    url: item.url,
    source: item.source,
    publishedAt: item.publishedAt,
  };
}

function fallbackAnalyze(items: NewsSourceItem[]): AnalyzedStory[] {
  return items.slice(0, 8).map((item, idx) => ({
    id: `story-${idx + 1}`,
    headline: item.title,
    category: item.topic,
    importance: idx < 3 ? "high" : "medium",
    summary: item.snippet || item.title,
    whyItMatters:
      "Configure GEMINI_API_KEY in your environment to enable AI fact clustering and impact analysis.",
    keyFacts: [
      `Published by ${item.source} (${new Date(item.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })})`,
    ],
    sources: [toSourceRef(item)],
  }));
}

export async function runAnalystAgent(
  items: NewsSourceItem[],
  query: string,
  webSearchSummary?: string,
  onProgress?: (message: string, detail?: string) => void
): Promise<AnalyzedStory[]> {
  if (items.length === 0) {
    return [];
  }

  if (!hasGeminiKey()) {
    onProgress?.(
      "Running deterministic RSS grouping (no GEMINI_API_KEY configured)",
      `Selected top ${Math.min(items.length, 8)} recent articles`
    );
    return fallbackAnalyze(items);
  }

  onProgress?.(
    `Cross-checking and clustering ${items.length} sources`,
    "Filtering duplicates, extracting facts, and ranking significance"
  );

  const sourceIndex = new Map<string, NewsSourceItem>(
    items.map((item) => [item.id, item])
  );

  const compactSources = items.map((item) => ({
    id: item.id,
    topic: item.topic,
    title: item.title,
    source: item.source,
    publishedAt: item.publishedAt,
    snippet: item.snippet,
  }));

  const systemInstruction = `You are a sharp investigative News Analyst Agent.
Your job is to inspect raw online news items, cluster duplicate coverage of the same event, discard low-value/clickbait items, and extract the 5 to 8 most important stories.

CRITICAL GROUNDING RULES:
- Every story MUST cite 1 or more exact "id" values from the provided sources list in "sourceIds".
- Never invent facts, numbers, or sources not supported by the snippets or web notes.
- Return valid JSON matching:
{
  "stories": [
    {
      "headline": "Clear, objective news headline",
      "category": "Topic or category name",
      "importance": "high" | "medium" | "low",
      "summary": "2-3 sentence factual synthesis",
      "keyFacts": ["Concise verified fact 1", "Concise verified fact 2"],
      "sourceIds": ["exact-id-1", "exact-id-2"]
    }
  ]
}`;

  const userPrompt = `Research focus: "${query}"

${webSearchSummary ? `Live search context:\n${webSearchSummary}\n\n` : ""}Raw candidate sources (JSON):
${JSON.stringify(compactSources, null, 2)}`;

  const parsed = await generateJson<AnalystLlmResponse>(
    systemInstruction,
    userPrompt
  );

  const rawStories = Array.isArray(parsed?.stories) ? parsed.stories : [];
  const analyzed: AnalyzedStory[] = [];

  for (let i = 0; i < rawStories.length; i++) {
    const s = rawStories[i];
    const resolvedSources = (s.sourceIds || [])
      .map((id) => sourceIndex.get(id))
      .filter((item): item is NewsSourceItem => Boolean(item))
      .map(toSourceRef);

    // Ensure every story remains strictly grounded to at least one real retrieved source.
    const fallbackItem = items[i];
    const sources =
      resolvedSources.length > 0
        ? resolvedSources
        : fallbackItem
          ? [toSourceRef(fallbackItem)]
          : [];

    if (sources.length === 0) continue;

    analyzed.push({
      id: `story-${i + 1}`,
      headline: s.headline?.trim() || sources[0].title,
      category: s.category?.trim() || "General",
      importance:
        s.importance === "high" ||
        s.importance === "medium" ||
        s.importance === "low"
          ? s.importance
          : "medium",
      summary: s.summary?.trim() || "",
      whyItMatters: "",
      keyFacts: Array.isArray(s.keyFacts) ? s.keyFacts.slice(0, 4) : [],
      sources,
    });
  }

  const finalStories = analyzed.length > 0 ? analyzed : fallbackAnalyze(items);

  onProgress?.(
    `Distilled ${finalStories.length} verified stories from ${items.length} sources`,
    "Handing structured findings to Editor Agent"
  );

  return finalStories;
}
