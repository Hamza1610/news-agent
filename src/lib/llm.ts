import { GoogleGenAI } from "@google/genai";
import type { NewsSourceItem } from "../agents/types";

const DEFAULT_MODEL = "gemini-2.5-flash";

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenAI({ apiKey });
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function generateJson<T>(
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Empty response from Gemini");
  }

  return JSON.parse(stripJsonFences(text)) as T;
}

export async function searchWebWithGemini(
  query: string
): Promise<{ summary: string; items: NewsSourceItem[] }> {
  const ai = getClient();
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: `Today is ${today}. Search the live web for the latest major news and developments on: "${query}". Summarize the key verified events from the last 48-72 hours concisely.`,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.2,
    },
  });

  const summary = response.text?.trim() || "";
  const chunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

  const items: NewsSourceItem[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const web = chunks[i]?.web;
    if (!web?.uri || !web.uri.startsWith("http")) continue;

    let hostname = "Web Search";
    try {
      hostname = new URL(web.uri).hostname.replace(/^www\./, "");
    } catch {
      // keep fallback hostname
    }

    const title = web.title?.trim() || hostname;
    items.push({
      id: `web-${i + 1}-${Buffer.from(web.uri).toString("base64url").slice(0, 10)}`,
      title,
      url: web.uri,
      source: web.domain?.trim() || hostname,
      publishedAt: new Date().toISOString(),
      snippet: title,
      topic: query,
      origin: "web-search",
    });
  }

  return { summary, items };
}
