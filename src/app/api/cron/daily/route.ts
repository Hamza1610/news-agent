import { NextRequest, NextResponse } from "next/server";
import { runNewsAgentPipeline } from "@/agents/orchestrator";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  const authHeader = req.headers.get("authorization")?.trim();
  return authHeader === `Bearer ${secret}`;
}

async function handleDailyCron(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const briefing = await runNewsAgentPipeline({
      mode: "daily",
      persist: true,
    });
    return NextResponse.json({
      ok: true,
      briefingId: briefing.id,
      generatedAt: briefing.generatedAt,
      storyCount: briefing.stories.length,
      briefing,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String(err) },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleDailyCron(req);
}

export async function POST(req: NextRequest) {
  return handleDailyCron(req);
}
