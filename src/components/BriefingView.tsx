"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  Newspaper,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { AnalyzedStory, Briefing } from "@/agents/types";

interface BriefingViewProps {
  briefing: Briefing;
}

const IMPORTANCE_STYLES: Record<
  AnalyzedStory["importance"],
  { label: string; badgeClass: string }
> = {
  high: {
    label: "Top Story",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  medium: {
    label: "Key Update",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  low: {
    label: "Notable",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
  },
};

export function BriefingView({ briefing }: BriefingViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = useMemo(() => {
    const set = new Set<string>(
      briefing.stories.map((s) => s.category || "General")
    );
    return ["All", ...Array.from(set)];
  }, [briefing.stories]);

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : "All";

  const visibleStories = useMemo(() => {
    if (activeCategory === "All") return briefing.stories;
    return briefing.stories.filter(
      (s) => (s.category || "General") === activeCategory
    );
  }, [briefing.stories, activeCategory]);

  const formattedDate = new Date(briefing.generatedAt).toLocaleString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  );

  return (
    <article className="space-y-6">
      {/* Executive Summary Banner */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-medium text-white">
              <Newspaper className="h-3.5 w-3.5" />
              {briefing.mode === "daily"
                ? "Daily Research Briefing"
                : `Exploration: ${briefing.query}`}
            </span>
            {briefing.usedAi ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <Sparkles className="h-3 w-3" />
                {briefing.modelName || "Gemini AI"} + Grounding
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                {briefing.id.startsWith("sample-")
                  ? "Starter Sample Briefing"
                  : "RSS-Only Mode"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
            <span>•</span>
            <span>{briefing.rawSourceCount} sources scanned</span>
            {briefing.durationMs > 0 && (
              <>
                <span>•</span>
                <span>{(briefing.durationMs / 1000).toFixed(1)}s</span>
              </>
            )}
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Today in 60 Seconds
          </p>
          <p className="mt-2 text-base leading-relaxed text-stone-800">
            {briefing.executiveSummary}
          </p>
        </div>

        {briefing.trends.length > 0 && (
          <div className="mt-5 rounded-xl border border-stone-100 bg-stone-50/80 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-600">
              <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
              Key Patterns &amp; Signals
            </div>
            <ul className="space-y-1.5 text-sm text-stone-700">
              {briefing.trends.map((trend, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                  <span>{trend}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Category Filter */}
      {categories.length > 2 && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeCategory === cat
                  ? "bg-stone-900 text-white"
                  : "border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Stories Feed */}
      <div className="grid gap-4 md:grid-cols-2">
        {visibleStories.map((story) => {
          const imp = IMPORTANCE_STYLES[story.importance];
          return (
            <section
              key={story.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-stone-300"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-stone-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-700">
                    {story.category}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${imp.badgeClass}`}
                  >
                    {imp.label}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold leading-snug text-stone-900">
                  {story.headline}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {story.summary}
                </p>

                {story.whyItMatters && (
                  <div className="mt-3 rounded-lg border-l-2 border-amber-500 bg-amber-50/50 px-3 py-2 text-xs text-stone-700">
                    <span className="font-semibold text-stone-900">
                      Why it matters:{" "}
                    </span>
                    {story.whyItMatters}
                  </div>
                )}

                {story.keyFacts.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-stone-600">
                    {story.keyFacts.map((fact, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stone-400" />
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                {story.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-100"
                    title={src.title}
                  >
                    <span className="max-w-[160px] truncate">{src.source}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-stone-400" />
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </article>
  );
}
