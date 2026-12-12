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
    "cs.RO": "机器人学",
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
  function readingStats(entry) {
    if (!entry || !Array.isArray(entry.sections)) return { chars: 0, minutes: 0 };
    let cjk = 0;
    let words = 0;
    for (const s of entry.sections) {
      const plain = stripHeader(s.text || "")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[#>*_`|~]/g, " ");
      const cjkMatches = plain.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
      cjk += cjkMatches ? cjkMatches.length : 0;
      const latin = plain.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, " ").trim();
      if (latin) words += latin.split(/\s+/).length;
    }
    const chars = cjk + words;
    const minutes = chars ? Math.max(1, Math.round(cjk / 420 + words / 220)) : 0;
    return { chars, minutes };
  }
  function arxivHtmlRef(paper, entry) {
    const uid = String(paper?.paper_uid || "");
    const m = /^arxiv:(\d{4}\.\d{4,5})(?:v(\d+))?$/i.exec(uid);
    if (!m || (entry?.paper_uid && entry.paper_uid !== uid)) return null;
    const versions = [m[2], paper.arxiv_version, entry?.source_version]
      .filter((v) => v != null && v !== "")
      .map((v) => String(v).replace(/^v/i, ""));
    const [number] = versions;
    if (!/^[1-9]\d*$/.test(number) || versions.some((v) => v !== number))
      return null;
    const id = m[1], version = "v" + number;
    return { id, version, url: "https://arxiv.org/html/" + id + version };
  }
  function arxivImageURL(ref, src) {
    // Relative arXiv figure filenames belong under this exact HTML edition.
    if (!ref || !src) return null;
    try {
      const prefix = ref.url + "/";
      const url = new URL(src, prefix);
      if (!url.href.startsWith(prefix) || url.search || url.hash) return null;
      const file = url.href.slice(prefix.length);
      return /^[a-z0-9_.\/-]+\.(?:png|jpe?g|webp|gif)$/i.test(file) ? url.href : null;
    } catch {
      return null;
    }
  }
  function scoreFigure(figureNumber, caption) {
    const text = String(caption || "").toLowerCase();
    const num = Number.parseInt(String(figureNumber || ""), 10);
    let score = 0;
    let kind = "figure";
    if (num === 1) score += 26;
    else if (num === 2) score += 18;
    else if (num === 3) score += 10;
    if (
      /\b(overview|architecture|framework|pipeline|system|method|approach|workflow|diagram|illustration|teaser)\b/.test(
        text,
      )
    ) {
      score += 34;
      kind = "architecture";
    } else if (
      /\b(result|comparison|ablation|performance|evaluation|benchmark|success rate|quantitative|qualitative)\b/.test(
        text,
      )
    ) {
      score += 20;
      kind = "result";
    }
    if (text.length >= 40) score += 6;
    return { score, kind };
  }
  function cleanHeadingText(raw) {
    return String(raw ?? "")
      .replace(/\\([.\\`*_{}[\]()#+\-!~])/g, "$1")
      .replace(/\s*\[src-\d+\]/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  function isValidTocHeading(text, level = 2) {
    const clean = cleanHeadingText(text);
    if (!clean) return false;
    if (level >= 3) {
      // Reject standalone KPI numbers / durations / percentages like "100%" or "1–2.5 h".
      const cjkCount = (clean.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
      const latinWord = /[a-zA-Z]{3,}/.test(clean);
      if (cjkCount < 2 && !latinWord) return false;
    }
    return true;
  }
  return {
    kinds,
    topics,
    headings,
    stripHeader,
    recordTitle,
    readingStats,
    arxivHtmlRef,
    arxivImageURL,
    scoreFigure,
    cleanHeadingText,
    isValidTocHeading,
    load,
    filter,
    chooseEntry,
    archiveSource,
    url,
  };
})();
if (typeof module !== "undefined") module.exports = ReadPaperCatalog;
