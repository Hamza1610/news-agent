"use client";

import {
  CheckCircle2,
  Compass,
  FileText,
  Loader2,
  Microscope,
  AlertTriangle,
} from "lucide-react";
import type { AgentName, AgentStepEvent } from "@/agents/types";

interface AgentTraceProps {
  events: AgentStepEvent[];
  isRunning: boolean;
}

const AGENT_META: Record<
  AgentName,
  { label: string; role: string; icon: typeof Compass }
> = {
  explorer: {
    label: "Explorer Agent",
    role: "Live RSS & Google Search discovery",
    icon: Compass,
  },
  analyst: {
    label: "Analyst Agent",
    role: "Clustering, fact extraction & source verification",
    icon: Microscope,
  },
  editor: {
    label: "Editor Agent",
    role: "Executive synthesis & editorial briefing",
    icon: FileText,
  },
};

const AGENT_ORDER: AgentName[] = ["explorer", "analyst", "editor"];

export function AgentTrace({ events, isRunning }: AgentTraceProps) {
  if (events.length === 0 && !isRunning) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          )}
          <h2 className="text-sm font-semibold tracking-tight text-stone-900">
            {isRunning
              ? "AI Agents Investigating Online..."
              : "Latest Agent Pipeline Trace"}
          </h2>
        </div>
        <span className="text-xs text-stone-500">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {AGENT_ORDER.map((agentKey) => {
          const meta = AGENT_META[agentKey];
          const Icon = meta.icon;
          const agentEvents = events.filter((e) => e.agent === agentKey);
          const latest = agentEvents[agentEvents.length - 1];
          const status = latest?.status ?? "pending";

          return (
            <div
              key={agentKey}
              className={`rounded-xl border p-3.5 transition-colors ${
                status === "running"
                  ? "border-amber-300 bg-amber-50/50"
                  : status === "done"
                    ? "border-emerald-200 bg-emerald-50/40"
                    : status === "warning"
                      ? "border-amber-200 bg-amber-50/30"
                      : "border-stone-200 bg-stone-50/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-stone-700" />
                  <span className="text-xs font-semibold text-stone-900">
                    {meta.label}
                  </span>
                </div>
                {status === "running" && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                )}
                {status === "done" && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                {status === "warning" && (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                )}
              </div>

              <p className="mt-1 text-[11px] text-stone-500">{meta.role}</p>

              <div className="mt-2.5 space-y-1">
                {agentEvents.length === 0 ? (
                  <p className="text-xs italic text-stone-400">Waiting...</p>
                ) : (
                  agentEvents.slice(-2).map((evt, idx) => (
                    <div key={idx} className="text-xs text-stone-700">
                      <p className="font-medium leading-snug">{evt.message}</p>
                      {evt.detail && (
                        <p className="text-[11px] text-stone-500">
                          {evt.detail}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
