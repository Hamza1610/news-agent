"use client";

import { useEffect, useState } from "react";
import { AlertCircle, History, Radio } from "lucide-react";
import type {
  AgentEvent,
  AgentStepEvent,
  Briefing,
} from "@/agents/types";
import { AgentTrace } from "./AgentTrace";
import { BriefingView } from "./BriefingView";
import { ExplorerBar } from "./ExplorerBar";

interface RuntimeConfig {
  hasAiKey: boolean;
  modelName: string | null;
  storageMode: "upstash" | "local-or-memory";
  defaultTopics: string[];
  requiresDemoCode: boolean;
}

interface NewsroomClientProps {
  initialBriefings: Briefing[];
  config: RuntimeConfig;
}

const LOCAL_STORAGE_KEY = "pulsewire:briefings:v1";

function mergeBriefings(primary: Briefing[], secondary: Briefing[]): Briefing[] {
  const seen = new Set<string>();
  const merged: Briefing[] = [];

  for (const item of [...primary, ...secondary]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }

  return merged
    .filter((b) => !(b.id.startsWith("sample-") && merged.length > 1))
    .slice(0, 15);
}

export function NewsroomClient({
  initialBriefings,
  config,
}: NewsroomClientProps) {
  const [briefings, setBriefings] = useState<Briefing[]>(initialBriefings);
  const [activeId, setActiveId] = useState<string>(
    initialBriefings[0]?.id ?? ""
  );
  const [events, setEvents] = useState<AgentStepEvent[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState("");

  useEffect(() => {
    try {
      const cachedRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!cachedRaw) return;
      const cached = JSON.parse(cachedRaw) as Briefing[];
      if (Array.isArray(cached) && cached.length > 0) {
        setBriefings((prev) => {
          const merged = mergeBriefings(prev, cached);
          if (merged[0] && prev[0]?.id.startsWith("sample-")) {
            setActiveId(merged[0].id);
          }
          return merged;
        });
      }
    } catch {
      // Ignore invalid localStorage payload
    }
  }, []);

  const persistLocalBriefings = (next: Briefing[]) => {
    try {
      const nonSample = next.filter((b) => !b.id.startsWith("sample-"));
      window.localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(nonSample.slice(0, 12))
      );
    } catch {
      // Ignore quota errors
    }
  };

  const runPipeline = async (mode: "daily" | "explore", query?: string) => {
    setIsRunning(true);
    setErrorMessage(null);
    setEvents([]);

    try {
      const response = await fetch("/api/explore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(demoCode ? { "x-demo-code": demoCode } : {}),
        },
        body: JSON.stringify({
          mode,
          query,
          topics: mode === "daily" ? config.defaultTopics : undefined,
          demoCode: demoCode || undefined,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errPayload.error || `Request failed with status ${response.status}`
        );
      }

      if (!response.body) {
        throw new Error("Empty response stream from server");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const chunk of parts) {
          const line = chunk
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;

          const event = JSON.parse(line.slice(6)) as AgentEvent;
          if (event.type === "step") {
            setEvents((prev) => [...prev, event]);
          } else if (event.type === "result") {
            setBriefings((prev) => {
              const updated = mergeBriefings([event.briefing], prev);
              persistLocalBriefings(updated);
              return updated;
            });
            setActiveId(event.briefing.id);
          } else if (event.type === "error") {
            setErrorMessage(event.message);
          }
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to run news agents"
      );
    } finally {
      setIsRunning(false);
    }
  };

  const activeBriefing =
    briefings.find((b) => b.id === activeId) ?? briefings[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-6 flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-700">
            <Radio className="h-3.5 w-3.5" />
            Autonomous AI Newsroom
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">
            PulseWire News Agent
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Daily internet research &amp; live topic exploration powered by
            Explorer, Analyst, and Editor agents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
              config.hasAiKey
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                config.hasAiKey ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {config.hasAiKey
              ? `Live AI (${config.modelName})`
              : "RSS Mode (Add GEMINI_API_KEY for AI)"}
          </span>

          <span className="rounded-full border border-stone-200 bg-white px-3 py-1 text-stone-600">
            Daily Topics: {config.defaultTopics.join(" · ")}
          </span>
        </div>
      </header>

      <div className="space-y-6">
        <ExplorerBar
          isRunning={isRunning}
          requiresDemoCode={config.requiresDemoCode}
          demoCode={demoCode}
          onDemoCodeChange={setDemoCode}
          onExplore={(q) => runPipeline("explore", q)}
          onRunDaily={() => runPipeline("daily")}
        />

        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">Agent run interrupted</p>
              <p className="text-xs text-rose-700">{errorMessage}</p>
            </div>
          </div>
        )}

        <AgentTrace events={events} isRunning={isRunning} />

        {/* Briefing History Switcher */}
        {briefings.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
              <History className="h-3.5 w-3.5" />
              Recent Briefings:
            </span>
            {briefings.slice(0, 6).map((b) => {
              const label =
                b.mode === "daily"
                  ? `Daily (${new Date(b.generatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })})`
                  : b.query.slice(0, 32) + (b.query.length > 32 ? "…" : "");

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveId(b.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                    activeBriefing?.id === b.id
                      ? "bg-stone-900 text-white"
                      : "border border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {activeBriefing && <BriefingView briefing={activeBriefing} />}
      </div>
    </div>
  );
}
