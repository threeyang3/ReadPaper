"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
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

test("arXiv figures require the same paper and an explicit, consistent edition", () => {
  const paper = { paper_uid: "arxiv:2410.21845", arxiv_version: "v3" };
  const ref = catalog.arxivHtmlRef(paper, { source_version: 3 });
  assert.equal(catalog.arxivHtmlRef({ paper_uid: paper.paper_uid }), null);
  assert.equal(catalog.arxivHtmlRef(paper, { source_version: 2 }), null);
  assert.equal(catalog.arxivHtmlRef(paper, { paper_uid: "arxiv:2503.03726" }), null);
  assert.equal(catalog.arxivImageURL(ref, "x1.png"), ref.url + "/x1.png");
  assert.equal(catalog.arxivImageURL(ref, ref.url + "/images/a.jpg"), ref.url + "/images/a.jpg");
  for (const bad of [
    "../2503.03726v3/x1.png", "/html/2410.21845v2/x1.png",
    "/html/2410.21845v30/x1.png", "https://example.com/x1.png", "//example.com/x1.png",
    "data:image/png;base64,foo", "x1.png?other=1", "x1.html",
  ]) assert.equal(catalog.arxivImageURL(ref, bad), null);
});

// Drive the real reader with in-memory controls, timers and a mock transport.
// No browser, server, external resources or installed npm packages are used.
async function localReader({ figures = [], request } = {}) {
  const requests = [], timers = new Set();
  const location = { protocol: "http:", href: "http://localhost/test/", hash: "" };
  const element = () => ({
    dataset: {}, style: {}, hidden: true, isConnected: true,
    addEventListener(name, fn) { this[name] = fn; },
    setAttribute() {}, querySelectorAll() { return []; }, focus() {},
  });
  const nodes = new Map();
  const get = (id) => nodes.get(id);
  const main = element();
  Object.defineProperty(main, "innerHTML", {
    set(html) {
      for (const node of nodes.values()) node.isConnected = false;
      nodes.clear();
      main.html = html;
      for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) nodes.set(id, element());
    },
  });
  const window = { ...element(), scrollTo() {} };
  const papers = [
    { paper_uid: "doi:10.1000/example", title: "Local" },
    { paper_uid: "arxiv:2410.21845", arxiv_version: "v3", title: "Preprint" },
  ];
  const entries = papers.map(({ paper_uid }, i) => ({
    paper_uid, kind: "reading-note", path: "papers/" + i + "/notes/explainer.zh-CN.md",
    sections: [{ heading: "method", text: i
      ? "![External](https://arxiv.org/html/2410.21845v3/x1.png)"
      : [1, 2, 3, 4, 5].map((n) => "![自绘图" + n + "](../assets/" + n + ".svg)").join("\n"),
    }],
  }));
  vm.runInNewContext(readFileSync(require.resolve("../web/reader.js"), "utf8"), {
    ReadPaperCatalog: catalog, window, location, URL, URLSearchParams,
    markdownit: require("../web/vendor/markdown-it.min.js"),
    texmath: require("../web/vendor/texmath.js"), katex: require("../web/vendor/katex.min.js"),
    document: {
      ...element(), documentElement: element(),
      getElementById: (id) => id === "main" ? main : get(id),
      querySelector: () => ({ ...element(), content: "local" }),
      createElement(tag) {
        assert.equal(tag, "template");
        const data = figures.map(({ src, caption }) => ({
          querySelector: () => ({ cloneNode: () => ({ ...element(), textContent: caption }) }),
          querySelectorAll: () => [{ getAttribute: () => src }],
        }));
        return { content: { querySelectorAll: () => data } };
      },
    },
    history: { replaceState(_a, _b, hash) { location.hash = hash; } },
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    async fetch(url, options) {
      if (url.href === location.href + "catalog.json")
        return { ok: true, json: () => ({ schema_version: 1, papers }) };
      if (url.href === location.href + "analysis-index.json")
        return { ok: true, json: () => ({ schema_version: 1, entries }) };
      requests.push({ url, options });
      if (request) return request(url);
      return { ok: false, headers: new Headers(), url };
    },
  });
  await new Promise(setImmediate);
  function open(index) {
    location.hash = "#paper=" + papers[index].paper_uid;
    window.hashchange();
  }
  return { get, main, location, requests, open, timers };
}

test("local gallery expands beyond four, keeps its source and never invents Figure numbers", async () => {
  const { get, requests, open } = await localReader();
  open(0);
  const gallery = get("overview-figures");
  const toggle = get("toggle-figures");
  assert.equal(toggle.hidden, false);
  assert.equal(get("load-arxiv"), undefined);
  assert.doesNotMatch(gallery.innerHTML, /自绘图5|Figure \d/);
  toggle.click();
  assert.match(gallery.innerHTML, /自绘图5/);
  assert.match(gallery.innerHTML, /仓库自绘图/);
  assert.match(gallery.innerHTML, /papers\/0\/notes\/explainer.zh-CN.md/);
  toggle.click();
  assert.doesNotMatch(gallery.innerHTML, /自绘图5/);
  assert.deepEqual(requests, []);
});

test("arXiv loading is opt-in and never retries an unavailable edition against latest", async () => {
  const { get, main, open, requests } = await localReader();
  open(1);
  assert.equal(requests.length, 0);
  assert.doesNotMatch(main.html, /<img[^>]+arxiv\.org/);
  await get("load-arxiv").click();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "https://arxiv.org/html/2410.21845v3");
  assert.equal(requests[0].options.credentials, "omit");
  assert.equal(requests[0].options.referrerPolicy, "no-referrer");
  assert.equal(requests[0].options.redirect, "error");
  assert.match(get("figure-count-hint").textContent, /不可用/);
});

test("clearing or leaving search cancels pending input before it can overwrite the route", async () => {
  const { get, location, open, timers } = await localReader();
  const input = (value) => get("search").input({ target: { value } });
  input("local");
  assert.equal(timers.size, 1);
  get("search-clear").click();
  assert.equal(timers.size, 0);
  assert.equal(location.hash, "#");
  input("new");
  open(1);
  assert.equal(timers.size, 0);
  assert.equal(location.hash, "#paper=arxiv:2410.21845");
});

test("a verified HTML edition renders only its own attributed and captioned figures", async () => {
  const html = "https://arxiv.org/html/2410.21845v3";
  const { get, open, requests } = await localReader({
    figures: [
      { src: "x1.png", caption: "Figure 7: Comparison <A> & B." },
      { src: "x2.png", caption: "" },
      { src: "../2410.21845v2/x3.png", caption: "Figure 8: Previous version." },
    ],
    request: (url) => ({
      ok: true, url, headers: new Headers({ "content-type": "text/html; charset=utf-8" }),
      text: () => "<html></html>",
    }),
  });
  open(1);
  await get("load-arxiv").click();
  const gallery = get("overview-figures").innerHTML;
  assert.equal(requests[0].url, html);
  assert.ok(gallery.includes('href="' + html + '/x1.png"'));
  assert.ok(gallery.includes('href="' + html + '"'));
  assert.match(gallery, /Figure 7: Comparison &lt;A&gt; &amp; B\./);
  assert.match(gallery, /arXiv 原图 · 2410\.21845v3/);
  assert.doesNotMatch(gallery, /x2\.png|x3\.png|Previous version|<img[^>]+ src=/);
});
