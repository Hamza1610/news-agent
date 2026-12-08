import { DEFAULT_DAILY_TOPICS } from "@/agents/orchestrator";
import { NewsroomClient } from "@/components/NewsroomClient";
import { requiresDemoAccessCode } from "@/lib/auth";
import { getModelName, hasGeminiKey } from "@/lib/llm";
import { getStorageMode, listBriefings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const briefings = await listBriefings();

  return (
    <NewsroomClient
      initialBriefings={briefings}
      config={{
        hasAiKey: hasGeminiKey(),
        modelName: hasGeminiKey() ? getModelName() : null,
        storageMode: getStorageMode(),
        defaultTopics: DEFAULT_DAILY_TOPICS,
        requiresDemoCode: requiresDemoAccessCode(),
      }}
    />
  );
}
