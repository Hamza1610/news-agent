"use client";

import { useState } from "react";
import { Loader2, Lock, RefreshCw, Search, Sparkles } from "lucide-react";

interface ExplorerBarProps {
  isRunning: boolean;
  requiresDemoCode: boolean;
  demoCode: string;
  onDemoCodeChange: (value: string) => void;
  onExplore: (query: string) => void;
  onRunDaily: () => void;
}

const SUGGESTED_TOPICS = [
  "Latest AI breakthroughs & model releases",
  "Global markets & central bank policy",
  "Quantum computing & fusion energy",
  "Cybersecurity incidents this week",
];

export function ExplorerBar({
  isRunning,
  requiresDemoCode,
  demoCode,
  onDemoCodeChange,
  onExplore,
  onRunDaily,
}: ExplorerBarProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isRunning) return;
    onExplore(trimmed);
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask the agents to investigate any topic online (e.g., 'EU AI regulation updates')..."
            disabled={isRunning}
            className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:bg-white focus:outline-none disabled:opacity-60"
          />
        </div>

        {requiresDemoCode && (
          <div className="relative md:w-44">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="password"
              value={demoCode}
              onChange={(e) => onDemoCodeChange(e.target.value)}
              placeholder="Demo passcode"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2.5 pl-8 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isRunning || !query.trim()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-400" />
            )}
            Explore Online
          </button>

          <button
            type="button"
            onClick={onRunDaily}
            disabled={isRunning}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRunning ? "animate-spin" : ""}`}
            />
            Run Daily Research
          </button>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-stone-400">Try:</span>
        {SUGGESTED_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            disabled={isRunning}
            onClick={() => {
              setQuery(topic);
              onExplore(topic);
            }}
            className="cursor-pointer rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs text-stone-600 transition hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50"
          >
            {topic}
          </button>
        ))}
      </div>
    </section>
  );
}
