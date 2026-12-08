import assert from "node:assert/strict";
import test from "node:test";
import {
  deduplicateNewsItems,
  parseGoogleNewsRss,
  stripHtml,
} from "./news-sources.ts";

test("stripHtml removes tags and decodes common entities", () => {
  const cleaned = stripHtml(
    '<a href="https://example.com">AI &amp; Robotics &quot;Breakthrough&quot;</a>&nbsp;Today'
  );
  assert.equal(cleaned, 'AI & Robotics "Breakthrough" Today');
});

test("parseGoogleNewsRss extracts clean title, source, url, and filters stale items", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0">
    <channel>
      <item>
        <title>Open Models Reach New Milestone - TechDaily</title>
        <link>https://example.com/ai-milestone?utm_source=gn</link>
        <pubDate>Tue, 08 Dec 2026 08:00:00 GMT</pubDate>
        <description>&lt;p&gt;New open-weight benchmarks released today.&lt;/p&gt;</description>
        <source url="https://example.com">TechDaily</source>
      </item>
      <item>
        <title>Quantum Chip Update - ScienceWire</title>
        <link>https://example.com/quantum-chip</link>
        <pubDate>Mon, 07 Dec 2026 14:00:00 GMT</pubDate>
        <description>Error correction drops below threshold.</description>
        <source url="https://example.com">ScienceWire</source>
      </item>
      <item>
        <title>Battery Density Doubles in Lab - EnergyNews</title>
        <link>https://example.com/battery</link>
        <pubDate>Sun, 06 Dec 2026 10:00:00 GMT</pubDate>
        <description>Solid-state prototype tested.</description>
        <source url="https://example.com">EnergyNews</source>
      </item>
      <item>
        <title>Old Archive Story - OldNews</title>
        <link>https://example.com/old</link>
        <pubDate>Mon, 01 Nov 2026 10:00:00 GMT</pubDate>
        <description>Last month news.</description>
        <source url="https://example.com">OldNews</source>
      </item>
    </channel>
  </rss>`;

  const items = parseGoogleNewsRss(sampleXml, "AI & Tech", now);
  assert.equal(items.length, 3);
  assert.equal(items[0].title, "Open Models Reach New Milestone");
  assert.equal(items[0].source, "TechDaily");
  assert.equal(items[0].snippet, "New open-weight benchmarks released today.");
  assert.equal(items[0].origin, "rss");
});

test("deduplicateNewsItems removes duplicate URLs and near-identical headlines", () => {
  const deduped = deduplicateNewsItems([
    {
      id: "1",
      title: "Global Markets Rally After Inflation Report",
      url: "https://example.com/markets?ref=1",
      source: "Reuters",
      publishedAt: "2026-12-08T10:00:00Z",
      snippet: "Markets up.",
      topic: "Business",
      origin: "rss",
    },
    {
      id: "2",
      title: "Global Markets Rally After Inflation Report",
      url: "https://example.com/markets?ref=2",
      source: "Reuters",
      publishedAt: "2026-12-08T10:05:00Z",
      snippet: "Markets up.",
      topic: "Business",
      origin: "rss",
    },
    {
      id: "3",
      title: "New Fusion Reactor Passes Stability Test",
      url: "https://example.com/fusion",
      source: "ScienceDaily",
      publishedAt: "2026-12-08T09:00:00Z",
      snippet: "Fusion milestone.",
      topic: "Science",
      origin: "rss",
    },
  ]);

  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].id, "1");
  assert.equal(deduped[1].id, "3");
});
