import { NextResponse } from "next/server";
import { DEFAULT_DAILY_TOPICS } from "@/agents/orchestrator";
import { requiresDemoAccessCode } from "@/lib/auth";
import { getModelName, hasGeminiKey } from "@/lib/llm";
import { getStorageMode, listBriefings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const briefings = await listBriefings();
    return NextResponse.json({
      briefings,
      activeBriefing: briefings[0] ?? null,
      config: {
        hasAiKey: hasGeminiKey(),
        modelName: hasGeminiKey() ? getModelName() : null,
        storageMode: getStorageMode(),
        defaultTopics: DEFAULT_DAILY_TOPICS,
        requiresDemoCode: requiresDemoAccessCode(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to load briefings: ${String(err)}` },
      { status: 500 }
    );
  }
}
