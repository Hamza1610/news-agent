import fs from "node:fs/promises";
import path from "node:path";
import type { Briefing } from "../agents/types";
import { SAMPLE_BRIEFING } from "./seed-briefing";

const MAX_STORED_BRIEFINGS = 20;
const REDIS_KEY = "news-agent:briefings";
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "briefings.json");

// In-memory fallback for read-only serverless environments without Redis configured.
let memoryStore: Briefing[] | null = null;

function hasUpstashConfig(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function upstashRequest<T>(command: unknown[]): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis error (${res.status})`);
  }

  const data = (await res.json()) as { result?: T };
  return data.result ?? null;
}

async function readLocalBriefings(): Promise<Briefing[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Briefing[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // File does not exist yet or filesystem is read-only.
  }

  if (memoryStore && memoryStore.length > 0) {
    return memoryStore;
  }

  return [SAMPLE_BRIEFING];
}

async function writeLocalBriefings(briefings: Briefing[]): Promise<void> {
  memoryStore = briefings;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(briefings, null, 2), "utf8");
  } catch {
    // Ignore write errors on read-only serverless filesystems; memoryStore remains updated.
  }
}

export async function listBriefings(): Promise<Briefing[]> {
  if (hasUpstashConfig()) {
    try {
      const raw = await upstashRequest<string>(["GET", REDIS_KEY]);
      if (raw) {
        const parsed = JSON.parse(raw) as Briefing[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error("Failed reading from Upstash Redis, falling back:", err);
    }
  }

  return readLocalBriefings();
}

export async function saveBriefing(briefing: Briefing): Promise<Briefing[]> {
  const existing = await listBriefings();
  const filtered = existing.filter(
    (item) => item.id !== briefing.id && item.id !== SAMPLE_BRIEFING.id
  );
  const updated = [briefing, ...filtered].slice(0, MAX_STORED_BRIEFINGS);

  if (hasUpstashConfig()) {
    try {
      await upstashRequest(["SET", REDIS_KEY, JSON.stringify(updated)]);
      memoryStore = updated;
      return updated;
    } catch (err) {
      console.error("Failed writing to Upstash Redis, falling back:", err);
    }
  }

  await writeLocalBriefings(updated);
  return updated;
}

export function getStorageMode(): "upstash" | "local-or-memory" {
  return hasUpstashConfig() ? "upstash" : "local-or-memory";
}
