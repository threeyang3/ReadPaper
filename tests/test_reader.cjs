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
