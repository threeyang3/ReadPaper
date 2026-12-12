"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const catalog = require("../web/catalog.js");
const a = catalog.load(
  require("../catalog.json"),
  require("../analysis-index.json"),
);

test("a public refresh follows main and keeps index and paper URLs on the same revision", async () => {
  for (const hash of ["a".repeat(40), "b".repeat(40)]) {
    const source = await catalog.archiveSource("https://example.com/", true, async (url, options) => {
      assert.equal(new URL(url).pathname, "/repos/threeyang3/ReadPaper/commits/main");
      assert.equal(options.cache, "no-store");
      return new Response(hash);
    });
    for (const path of ["catalog.json", "analysis-index.json", "papers/example/notes.md"]) {
      assert.equal(new URL(path, source.root).href,
        "https://raw.githubusercontent.com/threeyang3/ReadPaper/" + hash + "/" + path);
    }
  }
});

test("local archives stay local and GitHub API rate limits fall back to live main", async () => {
  const local = await catalog.archiveSource("http://localhost:8765/test/", false, () => assert.fail());
  assert.equal(local.root.href, "http://localhost:8765/test/");
  const fallback = await catalog.archiveSource("file:///index.html", true,
    async () => new Response(null, { status: 403 }));
  assert.equal(fallback.root.href, "https://raw.githubusercontent.com/threeyang3/ReadPaper/main/");
  assert.match(fallback.refresh, /^\d+$/);
});

test("all indexed records can be opened under their exact paper and by content type", () => {
  for (const { paper, entry } of a.byPath.values()) {
    assert.equal(a.byId.get(entry.paper_uid), paper);
    assert.ok(catalog.filter([paper], { kind: entry.kind }).includes(paper));
    assert.ok(catalog.recordTitle(entry));
  }
  assert.equal(a.byPath.size, a.records);
});

test("body search selects the matching discussion even when a paper has another primary record", () => {
  const paper = {
    paper_uid: "local:sample",
    title: "Fixture",
    authors: [],
    tags: [],
  };
  const record = (kind, path, text) => ({
    paper_uid: paper.paper_uid,
    kind,
    path: "papers/sample/" + path,
    sections: [{ heading: "method", text }],
  });
  const note = record(
    "reading-note",
    "notes/explainer.zh-CN.md",
    "First reading",
  );
  const dialogue = record(
    "discussion",
    "notes/dialogue.md",
    "A later follow-up about multiple cameras.",
  );
  const { papers } = catalog.load(
    { schema_version: 1, papers: [paper] },
    { schema_version: 1, entries: [note, dialogue] },
  );
  assert.equal(catalog.filter(papers, { query: "fixture cameras" }).length, 1);
  assert.equal(catalog.chooseEntry(papers[0], "", "fixture CAMERAS"), dialogue);
  assert.equal(
    catalog.filter(papers, { kind: "reading-note", query: "cameras" }).length,
    0,
  );
});

test("relative diagrams resolve at the original paper under a site subdirectory", () => {
  const root = new URL("https://example.org/ReadPaper/");
  const base = new URL("papers/example/notes/explainer.md", root);
  assert.equal(
    catalog.url("../assets/figure.svg", base, root).pathname,
    "/ReadPaper/papers/example/assets/figure.svg",
  );
  assert.equal(catalog.url("javascript:alert(1)", base, root), null);
  assert.equal(catalog.url("/unrelated", base, root), null);
});

test("readingStats estimates Chinese and English reading length and maps cs.RO topic", () => {
  assert.equal(catalog.topics["cs.RO"], "机器人学");
  const stats = catalog.readingStats({
    sections: [
      {
        heading: "method",
        text: "---\ntitle: demo\n---\n# 标题\n这是一段用于测试中文阅读时长统计的示例内容，包含 English words 和 `code`。",
      },
    ],
  });
  assert.ok(stats.chars > 20);
  assert.equal(stats.minutes, 1);
  assert.deepEqual(catalog.readingStats(null), { chars: 0, minutes: 0 });
});

test("arxivHtmlRef and scoreFigure identify arXiv HTML URLs and prioritize overview figures", () => {
  assert.deepEqual(
    catalog.arxivHtmlRef({ paper_uid: "arxiv:2410.21845", arxiv_version: "v1" }),
    {
      id: "2410.21845",
      version: "v1",
      url: "https://arxiv.org/html/2410.21845v1",
      fallbackUrl: "https://arxiv.org/html/2410.21845",
    },
  );
  assert.equal(catalog.arxivHtmlRef({ paper_uid: "doi:10.1109/tro.2025.3562484" }), null);
  const arch = catalog.scoreFigure("1", "Figure 1: Overview of our framework and system pipeline.");
  const other = catalog.scoreFigure("7", "Figure 7: Additional workspace photos.");
  assert.equal(arch.kind, "architecture");
  assert.ok(arch.score > other.score);
});

test("cleanHeadingText and isValidTocHeading strip markdown escapes and reject bare metric headings", () => {
  assert.equal(
    catalog.cleanHeadingText("1\\. 消融实验：验证人工干预的必要性 [src-79]"),
    "1. 消融实验：验证人工干预的必要性",
  );
  assert.equal(catalog.isValidTocHeading("1–2.5 h", 3), false);
  assert.equal(catalog.isValidTocHeading("100%", 3), false);
  assert.equal(catalog.isValidTocHeading("5.4 s", 3), false);
  assert.equal(catalog.isValidTocHeading("1. 消融实验：验证人工干预的必要性", 3), true);
  assert.equal(catalog.isValidTocHeading("Method Summary", 3), true);
  assert.equal(catalog.isValidTocHeading("追问 · 实验设计", 2), true);
});
