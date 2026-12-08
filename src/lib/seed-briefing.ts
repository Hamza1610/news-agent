import type { Briefing } from "../agents/types";

export const SAMPLE_BRIEFING: Briefing = {
  id: "sample-daily-briefing",
  mode: "daily",
  query: "Daily Research Briefing",
  topics: ["AI & Tech", "World News", "Business & Markets", "Science"],
  generatedAt: "2026-12-08T07:00:00.000Z",
  executiveSummary:
    "This is a starter sample briefing so you can preview the editorial layout immediately. Click \"Run Daily Research Now\" or explore any topic above to dispatch the live Explorer, Analyst, and Editor agents across real-time internet sources.",
  trends: [
    "Multi-agent workflows shifting from monolithic chatbots to lightweight, observable tool pipelines",
    "Real-time search grounding replacing static knowledge cutoffs in production news apps",
    "Low-latency flash models enabling sub-15-second live research briefings",
  ],
  stories: [
    {
      id: "sample-story-1",
      headline: "Live AI News Agents Replace Static Morning Newsletters",
      category: "AI & Tech",
      importance: "high",
      summary:
        "Lightweight web applications combining RSS discovery with search-grounded language models are making personalized daily briefings practical to deploy on a single serverless stack.",
      whyItMatters:
        "Shows how simple, transparent agent pipelines can deliver verifiable citations without complex scraping infrastructure.",
      keyFacts: [
        "Three-stage Explorer, Analyst, and Editor architecture separates discovery from synthesis.",
        "Strict source grounding ensures every link maps directly to a retrieved online article.",
      ],
      sources: [
        {
          title: "Google News RSS Search",
          url: "https://news.google.com/",
          source: "Google News",
          publishedAt: "2026-12-08T06:30:00.000Z",
        },
      ],
    },
    {
      id: "sample-story-2",
      headline: "Ready for Live Online Exploration",
      category: "Science",
      importance: "medium",
      summary:
        "Use the exploration bar at the top of this page to investigate any breaking topic—from semiconductor supply chains to fusion milestones—and watch the agents trace their research live.",
      whyItMatters:
        "Live exploration demonstrates autonomous source gathering, cross-checking, and synthesis on demand.",
      keyFacts: [
        "Real-time RSS and web search grounding run in parallel for fast discovery.",
        "Briefings persist locally or in Upstash Redis when deployed.",
      ],
      sources: [
        {
          title: "Google AI for Developers",
          url: "https://ai.google.dev/",
          source: "Google AI",
          publishedAt: "2026-12-08T06:00:00.000Z",
        },
      ],
    },
  ],
  rawSourceCount: 2,
  usedAi: false,
  durationMs: 0,
};
