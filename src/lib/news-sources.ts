import { XMLParser } from "fast-xml-parser";
import type { NewsSourceItem } from "../agents/types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
});

const DEFAULT_TIMEOUT_MS = 6000;
const MAX_AGE_MS = 72 * 60 * 60 * 1000; // 72 hours

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanGoogleNewsTitle(rawTitle: string, sourceName: string): string {
  if (!sourceName) return rawTitle.trim();
  const suffix = ` - ${sourceName}`;
  if (rawTitle.endsWith(suffix)) {
    return rawTitle.slice(0, -suffix.length).trim();
  }
  return rawTitle.trim();
}

function extractText(val: unknown): string {
  if (typeof val === "string") return val;
  if (val && typeof val === "object" && "#text" in val) {
    const text = (val as { "#text"?: unknown })["#text"];
    return typeof text === "string" ? text : "";
  }
  return "";
}

export function parseGoogleNewsRss(
  xml: string,
  topic: string,
  nowMs: number = Date.now()
): NewsSourceItem[] {
  const parsed = xmlParser.parse(xml) as {
    rss?: { channel?: { item?: unknown } };
  };
  const rawItems = parsed?.rss?.channel?.item;
  if (!rawItems) return [];

  const itemList = Array.isArray(rawItems) ? rawItems : [rawItems];
  const results: NewsSourceItem[] = [];

  for (let i = 0; i < itemList.length; i++) {
    const item = itemList[i] as Record<string, unknown>;
    const rawTitle = stripHtml(extractText(item.title));
    const url = extractText(item.link).trim();
    const source = stripHtml(extractText(item.source)) || "Web News";
    const pubDateStr = extractText(item.pubDate).trim();
    const description = stripHtml(extractText(item.description));

    if (!rawTitle || !url || !url.startsWith("http")) continue;

    const parsedDate = pubDateStr ? Date.parse(pubDateStr) : NaN;
    const publishedAt = Number.isNaN(parsedDate)
      ? new Date(nowMs).toISOString()
      : new Date(parsedDate).toISOString();

    const title = cleanGoogleNewsTitle(rawTitle, source);
    const snippet =
      description && description !== rawTitle ? description.slice(0, 320) : title;

    results.push({
      id: `rss-${Buffer.from(url).toString("base64url").slice(0, 16)}`,
      title,
      url,
      source,
      publishedAt,
      snippet,
      topic,
      origin: "rss",
    });
  }

  // Prefer recent items within 72h; fall back to all parsed items if too few match.
  const recent = results.filter((item) => {
    const age = nowMs - Date.parse(item.publishedAt);
    return Number.isNaN(age) || age <= MAX_AGE_MS;
  });

  return recent.length >= 3 ? recent : results;
}

export function deduplicateNewsItems(items: NewsSourceItem[]): NewsSourceItem[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const deduped: NewsSourceItem[] = [];

  for (const item of items) {
    const cleanUrl = item.url.split("?")[0].trim();
    const normTitle = normalizeTitle(item.title);
    const titlePrefix = normTitle.split(" ").slice(0, 8).join(" ");

    if (seenUrls.has(cleanUrl)) continue;
    if (titlePrefix && seenTitles.has(titlePrefix)) continue;

    seenUrls.add(cleanUrl);
    if (titlePrefix) seenTitles.add(titlePrefix);
    deduped.push(item);
  }

  return deduped;
}

export async function fetchGoogleNewsForTopic(
  topic: string,
  limit: number = 8
): Promise<NewsSourceItem[]> {
  const query = encodeURIComponent(`${topic} when:3d`);
  const rssUrl = `https://news.google.com/rss/search?q=${query}&hl=en-US&gl=US&ceid=US:en`;

  const response = await fetch(rssUrl, {
    headers: {
      "User-Agent": "NewsAgentDemo/1.0 (+https://vercel.com)",
      Accept: "application/rss+xml, application/xml, text/xml",
    },
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`RSS fetch failed (${response.status}) for topic "${topic}"`);
  }

  const xml = await response.text();
  const parsed = parseGoogleNewsRss(xml, topic);
  return parsed.slice(0, limit);
}

export async function fetchNewsAcrossTopics(
  topics: string[],
  perTopicLimit: number = 6
): Promise<{ items: NewsSourceItem[]; errors: string[] }> {
  const errors: string[] = [];
  const settled = await Promise.allSettled(
    topics.map((topic) => fetchGoogleNewsForTopic(topic, perTopicLimit))
  );

  const collected: NewsSourceItem[] = [];
  settled.forEach((result, idx) => {
    if (result.status === "fulfilled") {
      collected.push(...result.value);
    } else {
      errors.push(`${topics[idx]}: ${String(result.reason)}`);
    }
  });

  return {
    items: deduplicateNewsItems(collected),
    errors,
  };
}
