"use strict";
(() => {
  const C = ReadPaperCatalog;
  const main = document.getElementById("main");
  let root;
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const kindName = (kind) => C.kinds[kind] || kind;
  const topicName = (p) => C.topics[p.category] || p.category || "";
  const route = (params) =>
    "#" +
    new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null && v !== ""),
    ).toString();
  const state = () =>
    Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  const filters = (s) => ({
    query: s.query || "",
    kind: s.kind || "",
    topic: s.topic || "",
    sort: s.sort || "",
  });
  const pill = (k) =>
    `<span class="pill" data-kind="${esc(k)}">${esc(kindName(k))}</span>`;
  const openLink = (text, url) =>
    url
      ? `<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`
      : "";
  const pathURL = (path) =>
    typeof path === "string" && path.startsWith("papers/")
      ? C.url(path, root, root)
      : null;
  function repoPath(url) {
    if (
      url.origin !== root.origin ||
      !url.pathname.startsWith(root.pathname + "papers/")
    )
      return "";
    try {
      return decodeURIComponent(url.pathname.slice(root.pathname.length));
    } catch {
      return "";
    }
  }
  let archive, diagramLoader;
  let returnScroll = 0;
  function paperRoute(p, entry, section = "") {
    return route({
      ...filters(state()),
      paper: p.paper_uid,
      entry: entry?.path,
      section,
    });
  }
  const libraryRoute = () => route(filters(state()));
  function stateSelect(key, value) {
    const next = { ...filters(state()), [key]: value };
    location.hash = route(next);
  }
  const firstFigure = (e) =>
    e.sections
      .map((s) => /!\[([^\]]*)\]\(([^\s)]+)\)/.exec(s.text))
      .find(Boolean);
  function feature() {
    const papers = [...archive.papers].sort((a, b) =>
      (b.first_read || "").localeCompare(a.first_read || ""),
    );
    for (const p of papers) {
      const entry = p.entries.find(
        (e) =>
          e.kind === "reading-note" &&
          e.path.endsWith("/explainer.zh-CN.md") &&
          firstFigure(e),
      );
      if (!entry) continue;
      const [, caption, src] = firstFigure(entry);
      const image = C.url(src, pathURL(entry.path), root);
      if (!image || !repoPath(image)) continue;
      const link = esc(paperRoute(p, entry));
      const [name, ...subtitle] = (p.title_zh || p.title).split(/[：:]/);
      return `<section class="feature" aria-label="图解精读">
        <div class="feature-text"><div class="feature-type"><span class="feature-dot"></span>图解精读 <span>/</span> ${esc(topicName(p))}</div>
        <h2><a href="${link}">${esc(name)}</a></h2>
        ${subtitle.length ? `<p>${esc(subtitle.join("："))}</p>` : ""}
        <a class="read-feature" href="${link}">阅读精读 <span aria-hidden="true">↗</span></a></div>
        <a class="feature-image" href="${link}"><figure><img src="${esc(image.href)}" alt="${esc(caption)}"><figcaption>${esc(caption)}</figcaption></figure></a></section>`;
    }
    return "";
  }
  const previewParser = markdownit({ html: false });
  const previewCache = new WeakMap();
  function excerpt(entry, query) {
    if (!entry) return "";
    if (!previewCache.has(entry)) {
      const passages = [];
      for (const section of entry.sections) {
        let heading = C.headings[section.heading] || "";
        const tokens = previewParser.parse(C.stripHeader(section.text), {});
        for (let i = 1; i < tokens.length; i++) {
          const token = tokens[i];
          if (token.type !== "inline") continue;
          if (tokens[i - 1].type === "heading_open") {
            heading = token.content;
            continue;
          }
          if (tokens[i - 1].type !== "paragraph_open") continue;
          const text = token.children
            .filter((t) =>
              ["text", "code_inline", "softbreak", "hardbreak"].includes(
                t.type,
              ),
            )
            .map((t) => t.content || " ")
            .join("")
            .replace(/\s+/g, " ")
            .trim();
          if (
            text.length >= 18 &&
            !/^(?:首轮阅读|来源[：:]|中文题目|原文[：:]|\*?资料来源)/.test(text)
          )
            passages.push({ heading, text });
        }
      }
      previewCache.set(entry, passages);
    }
    const passages = previewCache.get(entry);
    const terms = (query || "")
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const item =
      passages.find((p) =>
        terms.some((t) => p.text.toLowerCase().includes(t)),
      ) ||
      passages.find((p) => p.heading === "关键结果") ||
      passages.find((p) => /核心|结论|定义与边界|为什么/.test(p.heading)) ||
      passages[0];
    if (!item) return "";
    const found =
      terms
        .map((t) => item.text.toLowerCase().indexOf(t))
        .find((i) => i >= 0) ?? 0;
    const start = Math.max(0, found - 32);
    const text =
      (start ? "…" : "") +
      item.text.slice(start, start + 138) +
      (item.text.length > start + 138 ? "…" : "");
    const label =
      item.heading && item.heading.length <= 12
        ? item.heading
        : kindName(entry.kind);
    return `<p class="excerpt"><b>${esc(label)}</b>${esc(text)}</p>`;
  }
  function paperRow(p, kind, query) {
    const entries = p.entries.filter((e) => !kind || e.kind === kind);
    const k = [...new Set(entries.map((e) => e.kind))];
    const chosen = C.chooseEntry(p, kind, query);
    const authors = p.authors || [];
    return `<article class="paper-row"><div class="paper-year">${esc(p.year || "—")}</div><div class="paper-info">
      <div class="paper-caption">${esc(topicName(p))}<span></span>${esc(p.paper_uid)}</div>
      <h3><a href="${esc(paperRoute(p, chosen))}">${esc(p.title_zh || p.title)}</a></h3>
      ${p.title_zh ? `<p class="original-title" lang="en">${esc(p.title)}</p>` : ""}
      ${excerpt(chosen, query)}
      <div class="row-meta">${k.map(pill).join("")}<span>${esc(authors.slice(0, 2).join("、"))}${authors.length > 2 ? " 等" : ""}</span></div>
      </div><a class="read-row" aria-label="${esc("阅读 " + (p.title_zh || p.title))}" href="${esc(paperRoute(p, chosen))}">↗</a></article>`;
  }
  function updateResults() {
    const s = state(),
      results = C.filter(archive.papers, filters(s));
    document.getElementById("result-count").textContent =
      results.length + " 篇";
    document.getElementById("results").innerHTML = results.length
      ? results.map((p) => paperRow(p, s.kind, s.query)).join("")
      : '<div class="empty"><h3>没有匹配的论文</h3><p>试试论文简称、作者，或换一种内容类型。</p><a href="#">清除筛选</a></div>';
  }
  function library() {
    document.title = "论文阅览室 · ReadPaper";
    const s = filters(state());
    const types = [
      ...new Set(archive.papers.flatMap((p) => p.entries.map((e) => e.kind))),
    ];
    const topics = [
      ...new Set(archive.papers.map((p) => p.category).filter(Boolean)),
    ];
    const tab = (k, label) =>
      `<a class="tab ${s.kind === k ? "selected" : ""}" ${s.kind === k ? 'aria-current="true"' : ""} href="${esc(route({ ...s, kind: k }))}">${esc(label)}</a>`;
    const opt = (key, label, value) =>
      `<option value="${esc(key)}" ${key === value ? "selected" : ""}>${esc(label)}</option>`;
    main.innerHTML = `<div class="intro"><div><h1>论文阅览室</h1><p><b>${archive.papers.length}</b> 篇论文 <span>/</span> <b>${archive.records}</b> 份分析与笔记</p></div>
      <label class="search"><i aria-hidden="true"></i><input id="search" type="search" aria-label="搜索论文和分析正文" placeholder="搜索论文、作者或分析正文" value="${esc(s.query)}"></label></div>
      <div id="featured" ${s.query || s.kind || s.topic ? "hidden" : ""}>${feature()}</div>
      <section class="directory" aria-labelledby="library-title"><div class="directory-head"><h2 id="library-title">馆藏目录 <small id="result-count" role="status"></small></h2>
      <div class="choices"><select id="topic" aria-label="研究方向">${opt("", "全部方向", s.topic)}${topics.map((t) => opt(t, C.topics[t] || t, s.topic)).join("")}</select>
      <select id="sort" aria-label="排列顺序">${opt("", "最近记录", s.sort)}${opt("year", "发表年份", s.sort)}${opt("title", "按题名", s.sort)}</select></div></div>
      <nav class="tabs" aria-label="内容类型">${tab("", "全部论文")}${Object.keys(
        C.kinds,
      )
        .filter((k) => types.includes(k))
        .concat(types.filter((k) => !C.kinds[k]))
        .map((k) => tab(k, kindName(k)))
        .join("")}</nav>
      <div id="results"></div></section>`;
    updateResults();
    document.getElementById("search").addEventListener("input", (e) => {
      const current = { ...filters(state()), query: e.target.value };
      history.replaceState(null, "", route(current));
      // Keep links in the type bar in step with a query typed after page load.
      document.querySelectorAll(".tab").forEach((a) => {
        const k = new URLSearchParams(a.hash.slice(1)).get("kind") || "";
        a.href = route({ ...current, kind: k });
      });
      document.getElementById("featured").hidden = Boolean(
        current.query || current.kind || current.topic,
      );
      updateResults();
    });
    for (const key of ["topic", "sort"])
      document
        .getElementById(key)
        .addEventListener("change", (e) => stateSelect(key, e.target.value));
  }
  function slug(text) {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s+/g, "-");
  }
  // Only the repository's indices and referenced reading assets are fetched.
  // Raw Markdown HTML remains text. Relative links are rooted at the note.
  function renderRecord(p, e) {
    const md = markdownit({ html: false, linkify: false }).use(texmath, {
      engine: katex,
      delimiters: ["dollars", "brackets"],
      katexOptions: { output: "mathml", trust: false },
    });
    const source = pathURL(e.path);
    const safeURL = (raw) => C.url(raw, source, root);
    const toc = [],
      used = new Set();
    // ReadPaper notes use named anchors for links to earlier discussions.
    // Recognize this one form without enabling raw HTML from a note.
    md.block.ruler.before(
      "paragraph",
      "note_anchor",
      (st, line, end, silent) => {
        const raw = st.src
          .slice(st.bMarks[line] + st.tShift[line], st.eMarks[line])
          .trim();
        const m = /^<a (?:id|name)="([a-zA-Z][\w.-]*)"><\/a>$/.exec(raw);
        if (!m) return false;
        if (!silent) {
          const t = st.push("note_anchor", "span", 0);
          t.attrSet("id", "section-" + m[1]);
          st.line = line + 1;
        }
        return true;
      },
    );
    md.renderer.rules.note_anchor = (ts, i) =>
      `<span id="${esc(ts[i].attrGet("id"))}"></span>`;
    const headingID = (text) => {
      const stem = slug(text) || "section";
      let id = stem,
        i = 1;
      while (used.has(id)) id = stem + "-" + i++;
      used.add(id);
      return id;
    };
    md.renderer.rules.heading_open = (tokens, i, opts, env, self) => {
      const t = tokens[i],
        name = tokens[i + 1]?.content || "",
        id = headingID(name);
      t.attrSet("id", "section-" + id);
      if (t.tag === "h1" || t.tag === "h2") toc.push({ id, name });
      return self.renderToken(tokens, i, opts);
    };
    md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
      const t = tokens[i],
        raw = t.attrGet("href") || "";
      const u = safeURL(raw);
      if (!u) {
        t.attrSet("href", "");
        return self.renderToken(tokens, i, opts);
      }
      const target = archive.byPath.get(repoPath(u));
      let anchor = "";
      try {
        anchor = decodeURIComponent(u.hash.slice(1));
      } catch {}
      if (raw.startsWith("#")) t.attrSet("href", paperRoute(p, e, anchor));
      else if (target)
        t.attrSet("href", paperRoute(target.paper, target.entry, anchor));
      else {
        t.attrSet("href", u.href);
        t.attrSet("target", "_blank");
        t.attrSet("rel", "noopener noreferrer");
      }
      return self.renderToken(tokens, i, opts);
    };
    md.renderer.rules.image = (tokens, i) => {
      const t = tokens[i],
        u = safeURL(t.attrGet("src"));
      if (!u) return esc(t.content);
      return `<a class="figure-link" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" alt="${esc(t.content)}" src="${esc(u.href)}"></a>`;
    };
    const fence = md.renderer.rules.fence;
    md.renderer.rules.fence = (ts, i, ...args) =>
      ts[i].info.trim() === "mermaid"
        ? `<div class="diagram"><pre><code>${esc(ts[i].content)}</code></pre></div>`
        : fence(ts, i, ...args);
    const native = e.kind === "reading-note" || e.kind === "discussion";
    const html = e.sections
      .map((s) => {
        const text = C.stripHeader(s.text);
        const heading = C.headings[s.heading] || s.heading;
        if (native && e.sections.length === 1) return md.render(text);
        const id = headingID(heading);
        toc.push({ id, name: heading });
        return `<h2 id="section-${esc(id)}">${esc(heading)}</h2>${md.render(text)}`;
      })
      .join("");
    return { html, toc };
  }
  async function diagrams(node) {
    const blocks = [...node.querySelectorAll(".diagram")];
    if (!blocks.length) return;
    if (!diagramLoader)
      diagramLoader = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "web/vendor/mermaid.min.js";
        s.onload = () => {
          try {
            mermaid.initialize({
              startOnLoad: false,
              securityLevel: "strict",
              htmlLabels: false,
              theme: "neutral",
              suppressErrorRendering: true,
            });
            resolve();
          } catch (err) {
            reject(err);
          }
        };
        s.onerror = () => reject(Error("流程图组件加载失败"));
        document.head.append(s);
      });
    try {
      await diagramLoader;
    } catch {
      return;
    }
    for (const b of blocks) {
      if (!b.isConnected) return;
      try {
        const { svg } = await mermaid.render(
          "diagram-" + ++diagramId,
          b.textContent.trim(),
        );
        if (b.isConnected) b.innerHTML = svg;
      } catch {
        /* The source diagram remains readable when its syntax is unsupported. */
      }
    }
  }
  let diagramId = 0,
    renderedEntry = "";
  function scrollSection(id) {
    if (id)
      document
        .getElementById("section-" + id)
        ?.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }
  function reader(p, e, section) {
    if (renderedEntry && e && renderedEntry === e.path) {
      scrollSection(section);
      return;
    }
    renderedEntry = e?.path || "";
    document.title = (p.title_zh || p.title) + " · ReadPaper";
    const { html, toc } = e
      ? renderRecord(p, e)
      : { html: "<p>这篇论文尚无已索引的分析。</p>", toc: [] };
    const pdf =
      pathURL(p.pdf_path) || C.url(p.source_pdf || p.source_url, root, root);
    main.innerHTML = `<div class="reader-top"><a class="back" href="${esc(libraryRoute())}">← 论文目录</a><div>${esc(topicName(p))} <span>/</span> ${esc(p.paper_uid)}</div></div>
      <header class="paper-header"><p>${esc([p.year, ...(p.authors || []).slice(0, 3)].filter(Boolean).join(" · "))}${p.authors?.length > 3 ? " 等" : ""}</p>
      <h1>${esc(p.title_zh || p.title)}</h1>${p.title_zh ? `<p class="english" lang="en">${esc(p.title)}</p>` : ""}
      <div class="paper-actions"><span>${p.entries.length} 份记录</span>${openLink(p.pdf_path ? "仓库 PDF" : "论文原文", pdf)}</div></header>
      <div class="reading-layout"><aside class="side"><h2>本篇内容</h2><nav aria-label="本篇内容">${p.entries.map((x) => `<a class="record-choice ${x === e ? "current" : ""}" href="${esc(paperRoute(p, x))}" ${x === e ? 'aria-current="page"' : ""}>${pill(x.kind)}<span>${esc(C.recordTitle(x))}</span></a>`).join("")}</nav>
      ${toc.length ? `<details open class="toc"><summary>章节目录</summary><nav aria-label="章节目录">${toc.map((h) => `<a href="${esc(paperRoute(p, e, h.id))}">${esc(h.name)}</a>`).join("")}</nav></details>` : ""}</aside>
      <div class="sheet"><div class="sheet-meta"><div>${e ? pill(e.kind) : ""} ${esc([e?.model || e?.provider, e?.analyzed_at?.slice(0, 10)].filter(Boolean).join(" · "))}</div>${e ? openLink("记录原文", pathURL(e.path)) : ""}</div>
      <article class="prose" id="prose">${html}</article></div></div>`;
    void diagrams(document.getElementById("prose"));
    scrollSection(section);
  }
  function draw() {
    const s = state(),
      p = archive.byId.get(s.paper);
    if (!s.paper) {
      const returning = Boolean(renderedEntry);
      renderedEntry = "";
      library();
      if (returning) window.scrollTo(0, returnScroll);
    } else if (p && (!s.entry || p.entries.some((e) => e.path === s.entry))) {
      if (!renderedEntry) returnScroll = window.scrollY;
      reader(
        p,
        p.entries.find((e) => e.path === s.entry) || p.entries[0],
        s.section,
      );
    } else {
      renderedEntry = "";
      main.innerHTML = `<div class="empty"><h1>未找到这份记录</h1><a href="${esc(libraryRoute())}">返回论文目录</a></div>`;
    }
  }
  async function start() {
    try {
      const remote = location.protocol === "file:" ||
        document.querySelector('meta[name="readpaper-archive"]').content === "github-main";
      const source = await C.archiveSource(location.href, remote);
      root = source.root;
      const fetchIndex = async (name) => {
        const url = new URL(name, root);
        if (source.refresh) url.searchParams.set("refresh", source.refresh);
        const r = await fetch(url, { cache: "no-cache" });
        if (!r.ok) throw Error(name + " · HTTP " + r.status);
        return r.json();
      };
      archive = C.load(
        ...(await Promise.all([
          fetchIndex("catalog.json"),
          fetchIndex("analysis-index.json"),
        ])),
      );
      draw();
    } catch (error) {
      main.innerHTML = `<div class="empty"><h1>未能打开阅览室</h1><p>${esc(error.message)}</p><button id="retry">重新读取</button></div>`;
      document.getElementById("retry").onclick = start;
    }
  }
  window.addEventListener("hashchange", () => {
    if (archive) draw();
  });
  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
  });
  start();
})();
