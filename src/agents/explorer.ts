import {
  deduplicateNewsItems,
  fetchNewsAcrossTopics,
} from "../lib/news-sources";
import { hasGeminiKey, searchWebWithGemini } from "../lib/llm";
import type { NewsSourceItem } from "./types";

export interface ExplorerResult {
  items: NewsSourceItem[];
  webSearchSummary?: string;
  warnings: string[];
}

export async function runExplorerAgent(
  topics: string[],
  mode: "daily" | "explore",
  onProgress?: (message: string, detail?: string) => void
): Promise<ExplorerResult> {
  const warnings: string[] = [];
  const searchQuery =
    mode === "daily"
      ? `Latest major news today across: ${topics.join(", ")}`
      : topics[0] ?? "latest global news";

  onProgress?.(
    "Scanning live RSS feeds & online news endpoints",
    `Topics: ${topics.join(", ")}`
  );

  const rssPromise = fetchNewsAcrossTopics(
    topics,
    mode === "daily" ? 6 : 12
  );

  const webSearchPromise = hasGeminiKey()
    ? searchWebWithGemini(searchQuery).catch((err) => {
        warnings.push(`Web search grounding skipped: ${String(err)}`);
        return { summary: "", items: [] as NewsSourceItem[] };
      })
    : Promise.resolve({ summary: "", items: [] as NewsSourceItem[] });

  const [rssResult, webResult] = await Promise.all([
    rssPromise,
    webSearchPromise,
  ]);

  if (rssResult.errors.length > 0) {
    warnings.push(...rssResult.errors);
  }

  const combined = deduplicateNewsItems([
    ...webResult.items,
    ...rssResult.items,
  ]).slice(0, 24);

  onProgress?.(
    `Discovered ${combined.length} unique recent sources`,
    `${rssResult.items.length} RSS articles, ${webResult.items.length} search-grounded links`
  );

  return {
    items: combined,
    webSearchSummary: webResult.summary || undefined,
    warnings,
  };
}
