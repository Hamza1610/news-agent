import { NextRequest, NextResponse } from "next/server";
import { runNewsAgentPipeline } from "@/agents/orchestrator";
import type { AgentEvent } from "@/agents/types";
import { checkRateLimit, verifyDemoAccessCode } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ExplorePayload {
  mode?: "daily" | "explore";
  query?: string;
  topics?: string[];
  demoCode?: string;
}

export async function POST(req: NextRequest) {
  let body: ExplorePayload = {};
  try {
    body = (await req.json()) as ExplorePayload;
  } catch {
    body = {};
  }

  if (!verifyDemoAccessCode(req, body.demoCode)) {
    return NextResponse.json(
      { error: "Invalid or missing demo access code." },
      { status: 401 }
    );
  }

  const rate = checkRateLimit(req);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Try again in ${rate.retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  const mode = body.mode === "daily" ? "daily" : "explore";
  const query = body.query?.trim();

  if (mode === "explore" && !query) {
    return NextResponse.json(
      { error: "Please enter a topic or question to explore." },
      { status: 400 }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentEvent) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
        );
      };

      try {
        await runNewsAgentPipeline({
          mode,
          query,
          topics: body.topics,
          persist: true,
          onEvent: send,
        });
      } catch (err) {
        send({
          type: "error",
          message:
            err instanceof Error
              ? err.message
              : "Unexpected error running news agents.",
          timestamp: new Date().toISOString(),
        });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
