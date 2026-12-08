import { generateJson, hasGeminiKey } from "../lib/llm";
import type { AnalyzedStory } from "./types";

interface EditorLlmResponse {
  executiveSummary: string;
  trends: string[];
  storyEdits: {
    id: string;
    headline: string;
    summary: string;
    whyItMatters: string;
  }[];
}

export interface EditorOutput {
  executiveSummary: string;
  trends: string[];
  stories: AnalyzedStory[];
}

export async function runEditorAgent(
  stories: AnalyzedStory[],
  query: string,
  mode: "daily" | "explore",
  onProgress?: (message: string, detail?: string) => void
): Promise<EditorOutput> {
  if (stories.length === 0) {
    return {
      executiveSummary:
        "No recent news articles were found for this query. Try broadening the topic or checking network connectivity.",
      trends: [],
      stories: [],
    };
  }

  if (!hasGeminiKey()) {
    onProgress?.(
      "Compiled RSS briefing without AI synthesis",
      "Add GEMINI_API_KEY to enable executive summaries and trend detection"
    );
    return {
      executiveSummary: `Collected ${stories.length} live headlines for "${query}". Add GEMINI_API_KEY in your environment variables to enable full AI synthesis, cross-source reasoning, and Google Search grounding.`,
      trends: [
        "Live RSS discovery active",
        "AI synthesis paused until GEMINI_API_KEY is configured",
      ],
      stories,
    };
  }

  onProgress?.(
    "Drafting executive briefing & 'Why It Matters' takeaways",
    `Editing ${stories.length} stories for ${mode === "daily" ? "Daily Briefing" : "Topic Exploration"}`
  );

  const compactStories = stories.map((s) => ({
    id: s.id,
    category: s.category,
    importance: s.importance,
    headline: s.headline,
    summary: s.summary,
    keyFacts: s.keyFacts,
  }));

  const systemInstruction = `You are a Chief News Editor Agent preparing an executive intelligence briefing for a busy reader.
Given analyzed stories, write:
1. "executiveSummary": A crisp, insightful 2-3 sentence overview ("Today in 60 Seconds").
2. "trends": 2 to 4 overarching patterns or themes connecting the stories.
3. "storyEdits": Polished headline, tight 2-sentence summary, and a sharp 1-sentence "whyItMatters" takeaway for each story id.

Keep the tone objective, clear, and concise. Return valid JSON matching:
{
  "executiveSummary": "...",
  "trends": ["..."],
  "storyEdits": [
    {
      "id": "story-1",
      "headline": "...",
      "summary": "...",
      "whyItMatters": "..."
    }
  ]
}`;

  const userPrompt = `Mode: ${mode}
Topic/Query: "${query}"

Analyzed stories:
${JSON.stringify(compactStories, null, 2)}`;

  const parsed = await generateJson<EditorLlmResponse>(
    systemInstruction,
    userPrompt
  );

  const editsById = new Map(
    (parsed?.storyEdits || []).map((edit) => [edit.id, edit])
  );

  const polishedStories = stories.map((story) => {
    const edit = editsById.get(story.id);
    if (!edit) return story;
    return {
      ...story,
      headline: edit.headline?.trim() || story.headline,
      summary: edit.summary?.trim() || story.summary,
      whyItMatters: edit.whyItMatters?.trim() || story.whyItMatters,
    };
  });

  onProgress?.(
    "Briefing ready for publication",
    `${polishedStories.length} stories edited with verified citations`
  );

  return {
    executiveSummary:
      parsed?.executiveSummary?.trim() ||
      `Compiled ${polishedStories.length} top developments for "${query}".`,
    trends: Array.isArray(parsed?.trends) ? parsed.trends.slice(0, 4) : [],
    stories: polishedStories,
  };
}
