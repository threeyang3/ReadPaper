/* ReadPaper's two versioned indexes are the source of truth for the reader. */
"use strict";
const ReadPaperCatalog = (() => {
  const kinds = {
    "reading-note": "精读笔记",
    discussion: "讨论日志",
    "feed-analysis": "历史 AI 分析",
    "web-analysis": "网页分析",
    community: "公开批注",
  };
  const topics = {
    "robotics/active-perception": "主动感知",
    "robotics/grasping": "机器人抓取",
    "robotics/pose-estimation": "位姿估计",
    "robotics/reinforcement-learning": "强化学习",
    "paperflow/arxiv": "PaperFlow 归档",
  };
  const headings = {
    problem: "研究问题",
    contributions: "主要贡献",
    method: "研究方法",
    experiments: "实验设计",
    results: "关键结果",
    limitations: "局限性",
    "passage-comment": "段落批注",
    highlight: "高光标注",
  };
  const normalize = (value) =>
    String(value ?? "")
      .normalize("NFKC")
      .toLocaleLowerCase()
      .trim();
  const stripHeader = (text) =>
    text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "").trim();
  function recordTitle(entry) {
    const section = entry.sections[0];
    const h1 = stripHeader(section?.text ?? "").match(/^#\s+(.+?)\s*$/m)?.[1];
    if (entry.kind === "reading-note" || entry.kind === "discussion") {
      return (
        h1 ||
        (entry.kind === "discussion" ? "讨论日志" : section?.heading) ||
        "精读笔记"
      );
    }
    if (entry.kind === "community")
      return headings[section?.heading] || section?.heading || kinds.community;
    return [kinds[entry.kind] || entry.kind, entry.model || entry.provider]
      .filter(Boolean)
      .join(" · ");
  }
  function load(catalog, index) {
    if (
      catalog?.schema_version !== 1 ||
      !Array.isArray(catalog.papers) ||
      index?.schema_version !== 1 ||
      !Array.isArray(index.entries)
    )
      throw Error("无法识别这份仓库索引。");
    const papers = catalog.papers.map((row) => ({ ...row, entries: [] }));
    const byId = new Map(papers.map((p) => [p.paper_uid, p]));
    const byPath = new Map();
    for (const entry of index.entries) {
      const paper = byId.get(entry.paper_uid);
      if (
        !paper ||
        !entry.path?.startsWith("papers/") ||
        !Array.isArray(entry.sections)
      ) {
        throw Error("目录与分析索引不一致，请更新两份索引再重试。");
      }
      paper.entries.push(entry);
      byPath.set(entry.path, { paper, entry });
    }
    for (const p of papers) {
      p.entries.sort(
        (a, b) =>
          Number(b.path.endsWith("/explainer.zh-CN.md")) -
          Number(a.path.endsWith("/explainer.zh-CN.md")),
      );
      const dates = [
        p.first_read,
        ...p.entries.map((e) => e.analyzed_at),
      ].filter(Boolean);
      p.latest = Math.max(0, ...dates.map((d) => Date.parse(d) || 0));
      p.search = normalize(
        [
          p.paper_uid,
          p.title,
          p.title_zh,
          p.year,
          p.category,
          topics[p.category],
          ...(p.authors || []),
          ...(p.tags || []),
        ].join(" "),
      );
      p.recordSearch = p.entries.map((e) =>
        normalize(
          [
            recordTitle(e),
            e.provider,
            e.model,
            ...e.sections.flatMap((s) => [
              headings[s.heading] || s.heading,
              s.text,
            ]),
          ].join(" "),
        ),
      );
    }
    return { papers, byId, byPath, records: index.entries.length };
  }
  function filter(
    papers,
    { query = "", kind = "", topic = "", sort = "" } = {},
  ) {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return papers
      .filter((p) => {
        if (topic && topic !== p.category) return false;
        const matching = p.entries.flatMap((e, i) =>
          !kind || e.kind === kind ? [p.recordSearch[i]] : [],
        );
        return (
          (!kind || matching.length) &&
          terms.every(
            (t) => p.search.includes(t) || matching.some((s) => s.includes(t)),
          )
        );
      })
      .sort((a, b) => {
        if (sort === "title")
          return (a.title_zh || a.title).localeCompare(
            b.title_zh || b.title,
            "zh-CN",
          );
        const n =
          sort === "year" ? (b.year || 0) - (a.year || 0) : b.latest - a.latest;
        return n || a.title.localeCompare(b.title);
      });
  }
  function chooseEntry(paper, kind, query) {
    const terms = normalize(query)
      .split(/\s+/)
      .filter((t) => t && !paper.search.includes(t));
    let best = null,
      bestScore = -1;
    paper.entries.forEach((entry, i) => {
      if (kind && entry.kind !== kind) return;
      const score = terms.filter((t) =>
        paper.recordSearch[i].includes(t),
      ).length;
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    });
    return best;
  }
  async function archiveSource(pageURL, remote, request = fetch) {
    if (!remote) return { root: new URL("./", pageURL) };
    const repo = "threeyang3/ReadPaper";
    const raw = "https://raw.githubusercontent.com/" + repo + "/";
    const refresh = String(Date.now());
    try {
      const response = await request(
        "https://api.github.com/repos/" + repo + "/commits/main?refresh=" + refresh,
        { cache: "no-store", headers: { Accept: "application/vnd.github.sha" } },
      );
      if (response.ok) {
        const sha = (await response.text()).trim();
        if (/^[a-f0-9]{40}$/.test(sha)) return { root: new URL(sha + "/", raw) };
      }
    } catch {
      // The public raw endpoint also works when the GitHub API is unavailable.
    }
    return { root: new URL("main/", raw), refresh };
  }
  function url(value, base, root) {
    if (!value) return null;
    try {
      const link = new URL(value, base);
      if (
        !["https:", "http:"].includes(link.protocol) ||
        link.username ||
        link.password
      )
        return null;
      if (
        link.origin === root.origin &&
        !link.pathname.startsWith(root.pathname + "papers/")
      )
        return null;
      return link;
    } catch {
      return null;
    }
  }
  return {
    kinds,
    topics,
    headings,
    stripHeader,
    recordTitle,
    load,
    filter,
    chooseEntry,
    archiveSource,
    url,
  };
})();
if (typeof module !== "undefined") module.exports = ReadPaperCatalog;
