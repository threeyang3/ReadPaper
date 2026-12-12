"use strict";
(() => {
  const C = ReadPaperCatalog;
  const main = document.getElementById("main");
  const progressBar = document.getElementById("read-progress");
  const toTopBtn = document.getElementById("to-top");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxOpen = document.getElementById("lightbox-open");
  const lightboxClose = document.getElementById("lightbox-close");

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
  const escRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem(key, val);
      } catch {
        /* Ignore storage quota or private-mode restrictions. */
      }
    },
  };

  function currentTheme() {
    return document.documentElement.dataset.theme || "light";
  }

  function applyTheme(theme, persist = false) {
    const valid = ["light", "sepia", "dark"].includes(theme) ? theme : "light";
    document.documentElement.dataset.theme = valid;
    if (persist) storage.set("readpaper-theme", valid);
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.theme === valid));
    });
    const prose = document.getElementById("prose");
    if (prose && prose.querySelector(".diagram")) {
      void diagrams(prose, true);
    }
  }

  function currentFont() {
    return document.documentElement.dataset.font || "md";
  }

  function applyFont(size, persist = false) {
    const valid = ["sm", "md", "lg"].includes(size) ? size : "md";
    document.documentElement.dataset.font = valid;
    if (persist) storage.set("readpaper-font", valid);
    document.querySelectorAll(".font-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.font === valid));
    });
  }

  // Initialize theme and font size immediately before content renders.
  (() => {
    const savedTheme = storage.get("readpaper-theme");
    const systemDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme || (systemDark ? "dark" : "light"), false);
    applyFont(storage.get("readpaper-font") || "md", false);
  })();

  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.theme, true));
  });

  // Lightbox controls
  let lastFocusedBeforeLightbox = null;
  function openLightbox(src, alt, original = src) {
    if (!lightbox || !lightboxImg) return;
    lastFocusedBeforeLightbox = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxCaption.textContent = alt || "插图预览";
    lightboxOpen.href = original;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose?.focus();
  }
  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.removeAttribute("src");
    document.body.style.overflow = "";
    lastFocusedBeforeLightbox?.focus?.();
    lastFocusedBeforeLightbox = null;
  }
  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox
    ?.querySelector(".lightbox-backdrop")
    ?.addEventListener("click", closeLightbox);

  // Scroll progress & Back-to-Top
  function updateScrollUI() {
    const scrollY = window.scrollY || 0;
    if (toTopBtn) toTopBtn.hidden = scrollY < 420;
    if (!progressBar) return;
    if (!renderedEntry) {
      progressBar.style.width = "0%";
      return;
    }
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (scrollY / maxScroll) * 100) : 0;
    progressBar.style.width = pct.toFixed(1) + "%";
  }
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  toTopBtn?.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }),
  );

  // Global keyboard shortcuts: Escape closes lightbox; "/" or Cmd/Ctrl+K focuses search
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) {
      e.preventDefault();
      closeLightbox();
      return;
    }
    const tag = e.target?.tagName;
    const inField =
      tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
      const input = document.getElementById("search");
      if (input) {
        e.preventDefault();
        input.focus();
        input.select();
      }
      return;
    }
    if (e.key === "/" && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const input = document.getElementById("search");
      if (input) {
        e.preventDefault();
        input.focus();
      }
    }
  });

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

  function renderMathText(raw, query) {
    const str = String(raw ?? "");
    if (typeof katex !== "object" || !str.includes("$")) {
      return highlightText(str, query);
    }
    const parts = str.split(/(\$[^$\n]{1,120}\$)/g);
    return parts
      .map((part, idx) => {
        if (idx % 2 === 1 && part.length > 2) {
          const expr = part.slice(1, -1).trim();
          if (expr && !/^\d[\d,.\s]*$/.test(expr)) {
            try {
              return katex.renderToString(expr, {
                output: "mathml",
                trust: false,
                throwOnError: true,
              });
            } catch {
              return highlightText(part, query);
            }
          }
        }
        return highlightText(part, query);
      })
      .join("");
  }

  function highlightText(text, query) {
    const raw = String(text ?? "");
    const terms = String(query || "")
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (!terms.length) return esc(raw);
    const re = new RegExp("(" + terms.map(escRegex).join("|") + ")", "gi");
    return raw
      .split(re)
      .map((part, i) => (i % 2 === 1 ? `<mark>${esc(part)}</mark>` : esc(part)))
      .join("");
  }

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

  let archive, diagramLoader, tocObserver;
  let returnScroll = 0;
  let searchTimer, disposeGallery;

  function disconnectTocObserver() {
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }
  }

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
        const cleanText = C.stripHeader(section.text).replace(
          /^\s*<a\s+(?:id|name)="[a-zA-Z][\w.-]*"><\/a>\s*$/gm,
          "",
        );
        const tokens = previewParser.parse(cleanText, {});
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
      item.text.slice(start, start + 144) +
      (item.text.length > start + 144 ? "…" : "");
    const label =
      item.heading && item.heading.length <= 12
        ? item.heading
        : kindName(entry.kind);
    return `<p class="excerpt"><b>${esc(label)}</b>${renderMathText(text, query)}</p>`;
  }

  function tagChips(tags, max = 4) {
    const list = (tags || []).filter(Boolean).slice(0, max);
    if (!list.length) return "";
    return `<div class="tag-list">${list
      .map(
        (tag) =>
          `<a class="tag-chip" href="${esc(route({ query: tag }))}">${esc(tag)}</a>`,
      )
      .join("")}</div>`;
  }

  function paperRow(p, kind, query) {
    const entries = p.entries.filter((e) => !kind || e.kind === kind);
    const k = [...new Set(entries.map((e) => e.kind))];
    const chosen = C.chooseEntry(p, kind, query);
    const authors = p.authors || [];
    const pdfBadge =
      p.pdf_state === "archived"
        ? '<span class="pdf-badge">已归档 PDF</span>'
        : "";
    return `<article class="paper-row"><div class="paper-year">${esc(p.year || "—")}</div><div class="paper-info">
      <div class="paper-caption">${esc(topicName(p))}<span class="sep"></span>${esc(p.paper_uid)}${pdfBadge}</div>
      <h3><a href="${esc(paperRoute(p, chosen))}">${renderMathText(p.title_zh || p.title, query)}</a></h3>
      ${p.title_zh ? `<p class="original-title" lang="en">${renderMathText(p.title, query)}</p>` : ""}
      ${excerpt(chosen, query)}
      <div class="row-meta">${k.map(pill).join("")}<span class="row-authors">${esc(authors.slice(0, 2).join("、"))}${authors.length > 2 ? " 等" : ""}</span></div>
      ${tagChips(p.tags, 4)}
      </div><a class="read-row" aria-label="${esc("阅读 " + (p.title_zh || p.title))}" href="${esc(paperRoute(p, chosen))}">↗</a></article>`;
  }

  function updateTabCounts(baseFilters) {
    const allMatching = C.filter(archive.papers, { ...baseFilters, kind: "" });
    document.querySelectorAll(".tab").forEach((tab) => {
      const k = tab.dataset.kind || "";
      const count = k
        ? allMatching.filter((p) => p.entries.some((e) => e.kind === k)).length
        : allMatching.length;
      const badge = tab.querySelector(".tab-count");
      if (badge) badge.textContent = String(count);
    });
  }

  function updateResults() {
    const s = filters(state());
    const results = C.filter(archive.papers, s);
    document.getElementById("result-count").textContent =
      results.length + " 篇";
    updateTabCounts(s);
    document.getElementById("results").innerHTML = results.length
      ? results.map((p) => paperRow(p, s.kind, s.query)).join("")
      : '<div class="empty"><h3>没有匹配的论文</h3><p>试试论文简称、作者、标签，或换一种内容类型。</p><a href="#">清除筛选</a></div>';
  }

  function library() {
    disconnectTocObserver();
    document.title = "论文阅览室 · ReadPaper";
    const s = filters(state());
    const types = [
      ...new Set(archive.papers.flatMap((p) => p.entries.map((e) => e.kind))),
    ];
    const topics = [
      ...new Set(archive.papers.map((p) => p.category).filter(Boolean)),
    ];
    const tab = (k, label) =>
      `<a class="tab ${s.kind === k ? "selected" : ""}" data-kind="${esc(k)}" ${s.kind === k ? 'aria-current="true"' : ""} href="${esc(route({ ...s, kind: k }))}">${esc(label)}<span class="tab-count"></span></a>`;
    const opt = (key, label, value) =>
      `<option value="${esc(key)}" ${key === value ? "selected" : ""}>${esc(label)}</option>`;
    main.innerHTML = `<div class="intro"><div><h1>论文阅览室</h1><p><b>${archive.papers.length}</b> 篇论文 <span>/</span> <b>${archive.records}</b> 份分析与笔记</p></div>
      <label class="search"><i aria-hidden="true"></i><input id="search" type="search" aria-label="搜索论文和分析正文" placeholder="搜索论文、作者、标签或分析正文" value="${esc(s.query)}"><button type="button" class="search-clear" id="search-clear" aria-label="清空搜索" ${s.query ? "" : "hidden"}>✕</button><kbd class="search-kbd" aria-hidden="true">/</kbd></label></div>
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
    updateScrollUI();

    const searchInput = document.getElementById("search");
    const clearBtn = document.getElementById("search-clear");
    const applyQuery = (value) => {
      const current = { ...filters(state()), query: value };
      history.replaceState(null, "", route(current));
      clearBtn.hidden = !value;
      document.querySelectorAll(".tab").forEach((a) => {
        const k = a.dataset.kind || "";
        a.href = route({ ...current, kind: k });
      });
      document.getElementById("featured").hidden = Boolean(
        current.query || current.kind || current.topic,
      );
      updateResults();
    };
    searchInput.addEventListener("input", (e) => {
      const val = e.target.value;
      clearBtn.hidden = !val;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (searchInput.isConnected && !state().paper) applyQuery(val);
      }, 70);
    });
    clearBtn.addEventListener("click", () => {
      clearTimeout(searchTimer);
      searchInput.value = "";
      applyQuery("");
      searchInput.focus();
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

    const inlineText = (inlineToken) => {
      if (!inlineToken) return "";
      if (Array.isArray(inlineToken.children) && inlineToken.children.length) {
        const joined = inlineToken.children
          .filter((c) =>
            ["text", "code_inline", "softbreak", "hardbreak", "math_inline"].includes(
              c.type,
            ),
          )
          .map((c) => c.content || " ")
          .join("");
        return C.cleanHeadingText(joined);
      }
      return C.cleanHeadingText(inlineToken.content || "");
    };

    md.renderer.rules.heading_open = (tokens, i, opts, env, self) => {
      const t = tokens[i],
        name = inlineText(tokens[i + 1]),
        id = headingID(name);
      t.attrSet("id", "section-" + id);
      if (t.tag === "h1" || t.tag === "h2" || t.tag === "h3") {
        const level = Number(t.tag.slice(1));
        const isGenericDocTitle =
          level === 1 && /^(?:论文精读|论文讨论与更新日志)$/.test(name);
        if (!isGenericDocTitle && C.isValidTocHeading(name, level)) {
          toc.push({ id, name, level });
        }
      }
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
      // Remote Markdown images must not bypass the gallery's opt-in.
      if (!repoPath(u)) return openLink(t.content || "查看外部图片", u.href);
      return `<a class="figure-link" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer" data-lightbox="true"><img loading="lazy" alt="${esc(t.content)}" src="${esc(u.href)}"></a>`;
    };

    const fence = md.renderer.rules.fence;
    md.renderer.rules.fence = (ts, i, ...args) => {
      const info = ts[i].info.trim();
      const lang = info.split(/\s+/)[0] || "";
      if (lang === "mermaid") {
        const src = ts[i].content;
        return `<div class="diagram" data-mermaid="${esc(src)}"><pre><code>${esc(src)}</code></pre></div>`;
      }
      const rendered = fence(ts, i, ...args);
      return `<div class="code-block"><div class="code-bar"><span>${esc(lang || "code")}</span><button type="button" class="copy-code">复制</button></div>${rendered}</div>`;
    };

    const native = e.kind === "reading-note" || e.kind === "discussion";
    const html = e.sections
      .map((s) => {
        const text = C.stripHeader(s.text).replace(
          /^\s*<!--\s*paperflow-turn:[0-9a-f]+\s*-->\s*$/gm,
          "",
        );
        const heading = C.headings[s.heading] || s.heading;
        if (native && e.sections.length === 1) return md.render(text);
        const id = headingID(heading);
        toc.push({ id, name: heading, level: 2 });
        return `<h2 id="section-${esc(id)}">${esc(heading)}</h2>${md.render(text)}`;
      })
      .join("");
    return { html, toc };
  }

  let diagramId = 0,
    renderedEntry = "";

  async function diagrams(node, rerender = false) {
    const blocks = [...node.querySelectorAll(".diagram")];
    if (!blocks.length) return;
    if (!diagramLoader)
      diagramLoader = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "web/vendor/mermaid.min.js";
        s.onload = () => resolve();
        s.onerror = () => reject(Error("流程图组件加载失败"));
        document.head.append(s);
      });
    try {
      await diagramLoader;
    } catch {
      return;
    }
    const mermaidTheme = currentTheme() === "dark" ? "dark" : "neutral";
    try {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        htmlLabels: false,
        theme: mermaidTheme,
        suppressErrorRendering: true,
      });
    } catch {
      return;
    }
    for (const b of blocks) {
      if (!b.isConnected) return;
      const source = b.dataset.mermaid || b.textContent.trim();
      if (!source || (!rerender && b.querySelector("svg"))) continue;
      try {
        const { svg } = await mermaid.render("diagram-" + ++diagramId, source);
        if (b.isConnected) b.innerHTML = svg;
      } catch {
        /* The source diagram remains readable when its syntax is unsupported. */
      }
    }
  }

  function setupTocSpy(prose, toc) {
    disconnectTocObserver();
    if (!toc.length || typeof IntersectionObserver !== "function") return;
    const links = new Map();
    document.querySelectorAll(".toc a[data-section]").forEach((a) => {
      links.set(a.dataset.section, a);
    });
    const setActive = (id) => {
      links.forEach((a, key) => a.classList.toggle("active", key === id));
    };
    const headings = toc
      .map((h) => document.getElementById("section-" + h.id))
      .filter(Boolean);
    if (!headings.length) return;
    setActive(toc[0].id);
    tocObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          setActive(visible[0].target.id.replace(/^section-/, ""));
        }
      },
      { rootMargin: "-84px 0px -70% 0px", threshold: 0 },
    );
    headings.forEach((el) => tocObserver.observe(el));
  }

  function enhanceProseInteractions(prose) {
    prose.querySelectorAll(".copy-code").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const code = btn.closest(".code-block")?.querySelector("pre code");
        if (!code) return;
        try {
          await navigator.clipboard.writeText(code.textContent || "");
          btn.textContent = "已复制 ✓";
          setTimeout(() => {
            if (btn.isConnected) btn.textContent = "复制";
          }, 1600);
        } catch {
          btn.textContent = "复制失败";
        }
      });
    });
    prose.querySelectorAll('a.figure-link[data-lightbox="true"]').forEach((a) => {
      a.addEventListener("click", (ev) => {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
        ev.preventDefault();
        const img = a.querySelector("img");
        openLightbox(a.href, img?.alt || "");
      });
    });
  }

  function cleanElementText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone
      .querySelectorAll("annotation, annotation-xml, script, style")
      .forEach((n) => n.remove());
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function parseArxivHtml(htmlText, ref) {
    // Inert template content is never attached to the reader. Only validated
    // edition-specific image URLs and caption text leave this fragment.
    const template = document.createElement("template");
    template.innerHTML = htmlText;
    const doc = template.content;
    // Extract top-level paper figures with original captions (no raw English prose dump).
    const seenUrls = new Set();
    const figures = [];
    for (const fig of doc.querySelectorAll("figure.ltx_figure")) {
      if (fig.parentElement?.closest("figure.ltx_figure")) continue;
      const capEl =
        fig.querySelector(":scope > figcaption") ||
        fig.querySelector("figcaption");
      const caption = cleanElementText(capEl);
      const numMatch = /^(?:Figure|Fig\.?)\s*([0-9]+[a-zA-Z]?)/i.exec(caption);
      if (!numMatch) continue;
      const figNum = numMatch[1];
      const src = [...fig.querySelectorAll("img")]
        .map((img) => C.arxivImageURL(ref, img.getAttribute("src")))
        .find(Boolean);
      if (!src || seenUrls.has(src)) continue;
      seenUrls.add(src);
      const { score, kind } = C.scoreFigure(figNum, caption);
      figures.push({
        number: figNum,
        caption,
        src,
        sourceUrl: ref.url,
        sourceLabel: `arXiv 原图 · ${ref.id}${ref.version}`,
        kind,
        score,
      });
    }
    figures.sort(
      (a, b) =>
        b.score - a.score ||
        Number.parseInt(a.number, 10) - Number.parseInt(b.number, 10),
    );
    return figures;
  }

  async function fetchArxivResource(url, image = false) {
    const response = await fetch(url, {
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: globalThis.AbortSignal?.timeout?.(12000),
    });
    const type = (response.headers.get("content-type") || "").split(";")[0].trim();
    const validType = image ? /^image\/(png|jpeg|webp|gif)$/i.test(type) : type === "text/html";
    if (!response.ok || response.url !== url || !validType) {
      throw Error("无法核验当前论文版本的配图来源");
    }
    return image ? response.blob() : response.text();
  }

  function firstCleanParagraph(markdown) {
    const cleaned = C.stripHeader(markdown || "").replace(
      /^\s*<a\s+(?:id|name)="[a-zA-Z][\w.-]*"><\/a>\s*$/gm,
      "",
    );
    const tokens = previewParser.parse(cleaned, {});
    for (let i = 1; i < tokens.length; i++) {
      if (tokens[i].type !== "inline" || tokens[i - 1].type !== "paragraph_open")
        continue;
      const text = tokens[i].children
        .filter((t) =>
          ["text", "code_inline", "softbreak", "hardbreak"].includes(t.type),
        )
        .map((t) => t.content || " ")
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      if (
        text.length >= 24 &&
        !/^(?:首轮阅读|来源[：:]|中文题目|原文[：:]|\*?资料来源|PDF\s+v\d)/.test(
          text,
        )
      ) {
        return text.length > 260 ? text.slice(0, 260) + "…" : text;
      }
    }
    return "";
  }

  function extractLocalOverview(p, currentEntry) {
    const ordered = [
      ...(currentEntry ? [currentEntry] : []),
      ...p.entries.filter((x) => x !== currentEntry),
    ];
    let methodText = "";
    let problemText = "";
    let resultsText = "";
    let contributions = [];
    const qaTopics = [];
    const highlights = [];
    const localFigures = [];
    const seen = new Set();

    for (const entry of ordered) {
      if (entry.kind === "community") {
        for (const sec of entry.sections || []) {
          const text = C.stripHeader(sec.text || "").trim();
          if (!text) continue;
          highlights.push({
            kind: sec.heading || "highlight",
            label: C.headings[sec.heading] || sec.heading || "高光标注",
            text,
            date: entry.analyzed_at?.slice(0, 10) || "",
            entry,
          });
        }
        continue;
      }
      for (const sec of entry.sections || []) {
        const key = String(sec.heading || "").toLowerCase();
        if (!methodText && key === "method") {
          methodText = firstCleanParagraph(sec.text);
        }
        if (!problemText && key === "problem") {
          problemText = firstCleanParagraph(sec.text);
        }
        if (!resultsText && key === "results") {
          resultsText = firstCleanParagraph(sec.text);
        }
        if (!contributions.length && key === "contributions") {
          contributions = C.stripHeader(sec.text)
            .split(/\r?\n/)
            .map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
            .filter((line) => line.length >= 10)
            .slice(0, 3);
        }
        if (entry.kind === "reading-note") {
          for (const m of (sec.text || "").matchAll(/^##\s+追问\s*·\s*(.+)$/gm)) {
            const topic = C.cleanHeadingText(m[1]);
            if (topic && !qaTopics.includes(topic)) qaTopics.push(topic);
          }
          if (!problemText && !/^##\s+追问\s*·/m.test(sec.text || "")) {
            const lead = firstCleanParagraph(sec.text);
            if (lead) problemText = lead;
          }
        }
        const imgRe = /!\[([^\]]*)\]\(([^\s)]+)\)/g;
        let match;
        while ((match = imgRe.exec(sec.text || ""))) {
          const resolved = C.url(match[2], pathURL(entry.path), root);
          if (!resolved || !repoPath(resolved) || seen.has(resolved.href))
            continue;
          seen.add(resolved.href);
          localFigures.push({
            caption: match[1] || "仓库图解",
            src: resolved.href,
            sourceUrl: pathURL(entry.path).href,
            sourceLabel: /自绘|原创/.test(match[1]) ? "仓库自绘图" : "仓库示意图",
          });
        }
      }
    }
    return {
      methodText,
      problemText,
      resultsText,
      contributions,
      qaTopics,
      highlights,
      localFigures,
    };
  }

  function kindLabel(kind) {
    return (
      { architecture: "架构 / 方法", result: "实验结果", figure: "论文配图" }[
        kind
      ] || "论文配图"
    );
  }

  function renderFigureCards(figures) {
    return figures.map((fig) => {
      const original = Boolean(fig.number);
      const label = original ? `Figure ${fig.number}` : fig.sourceLabel;
      const caption = original ? fig.caption : `${label} · ${fig.caption}`;
      return `<figure class="figure-card">
        <a class="figure-card-media" href="${esc(fig.src)}" target="_blank" rel="noopener noreferrer" data-caption="${esc(caption)}">
          <img loading="lazy" ${original ? "data-arxiv" : `src="${esc(fig.src)}"`} alt="${esc(fig.caption)}">
        </a>
        <figcaption class="figure-card-info">
          <div class="figure-card-tag"><span>${esc(label)}</span>${original ? `<span class="figure-card-kind">${esc(kindLabel(fig.kind))}</span>` : ""}</div>
          <p class="figure-card-cap">${esc(fig.caption)}</p>
          ${openLink(original ? fig.sourceLabel : "查看图解出处", fig.sourceUrl)}
        </figcaption>
      </figure>`;
    }).join("");
  }

  function setupGallery(localFigures, ref) {
    const gallery = document.getElementById("overview-figures");
    if (!gallery) return;
    if (!localFigures.length && !ref) {
      document.getElementById("overview-figures-wrap").hidden = true;
      return;
    }
    const hint = document.getElementById("figure-count-hint");
    const toggle = document.getElementById("toggle-figures");
    const load = document.getElementById("load-arxiv");
    const figures = localFigures.slice();
    const images = new Map();
    let expanded = false, disposed = false;

    // Browser image requests follow redirects implicitly. Fetch the visible
    // edition's images with the same checks as its HTML, then display blobs.
    async function loadImage(link, img) {
      const src = link.href;
      if (!images.has(src)) {
        images.set(src, fetchArxivResource(src, true).then((blob) =>
          disposed ? null : URL.createObjectURL(blob),
        ));
      }
      try {
        const url = await images.get(src);
        if (!disposed && url) img.src = url;
      } catch {
        if (!disposed) link.textContent = "预览不可用，打开 arXiv 原图 ↗";
      }
    }

    function renderGallery() {
      const visible = expanded ? figures : figures.slice(0, 4);
      gallery.innerHTML = renderFigureCards(visible);
      toggle.hidden = figures.length <= 4;
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? "收起多余配图" : `展开全部 ${figures.length} 张配图`;
      gallery.querySelectorAll(".figure-card-media").forEach((link) => {
        const img = link.querySelector("img");
        if (img.hasAttribute("data-arxiv")) void loadImage(link, img);
        link.addEventListener("click", (ev) => {
          if (!img.getAttribute("src") || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0)
            return;
          ev.preventDefault();
          openLightbox(img.src, link.dataset.caption, link.href);
        });
      });
    }

    toggle.addEventListener("click", () => {
      expanded = !expanded;
      renderGallery();
    });
    hint.textContent = figures.length ? `仓库图解 ${figures.length} 张` : "";
    renderGallery();
    load?.addEventListener("click", async () => {
      load.disabled = true;
      hint.textContent = "正在从 arXiv 加载原图…";
      try {
        const html = await fetchArxivResource(ref.url);
        if (disposed) return;
        const originals = parseArxivHtml(html, ref);
        figures.push(...originals);
        hint.textContent = originals.length
          ? `仓库图解 ${localFigures.length} 张 · arXiv 原图 ${originals.length} 张`
          : "当前版本没有可核验图注的原图";
        load.hidden = true;
        renderGallery();
      } catch {
        if (disposed) return;
        hint.textContent = "当前版本原图暂不可用";
        load.disabled = false;
      }
    });
    return () => {
      disposed = true;
      for (const image of images.values()) {
        image.then((url) => { if (url) URL.revokeObjectURL(url); }, () => {});
      }
      images.clear();
    };
  }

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
    disposeGallery?.();
    renderedEntry = e?.path || "";
    document.title = (p.title_zh || p.title) + " · ReadPaper";
    const { html, toc } = e
      ? renderRecord(p, e)
      : { html: "<p>这篇论文尚无已索引的分析。</p>", toc: [] };
    const stats = e ? C.readingStats(e) : { chars: 0, minutes: 0 };
    const statLabel = stats.chars
      ? `约 ${stats.minutes} 分钟 · ${stats.chars.toLocaleString("zh-CN")} 字`
      : "";
    const pdf =
      pathURL(p.pdf_path) || C.url(p.source_pdf || p.source_url, root, root);
    const otherEntries = p.entries.filter((x) => x !== e);
    const activeFont = currentFont();
    const fontBtn = (key, label) =>
      `<button type="button" class="font-btn" data-font="${key}" aria-pressed="${String(activeFont === key)}">${label}</button>`;
    const localOverview = extractLocalOverview(p, e);
    const arxivRef = C.arxivHtmlRef(p, e);
    const methodToc = toc.find((h) => /方法|method|框架/i.test(h.name));
    const resultToc = toc.find((h) => /结果|实验|result|experiment/i.test(h.name));
    const hasHighlights = localOverview.highlights.length > 0 && e?.kind !== "community";
    if (hasHighlights) {
      toc.push({ id: "highlights", name: `高光与批注（${localOverview.highlights.length}）`, level: 2 });
    }

    const overviewCards = [];
    if (localOverview.problemText) {
      overviewCards.push(`<div class="overview-card">
        <div class="overview-card-head"><span>研究问题与核心定位</span><span class="overview-card-source">中文分析</span></div>
        <p>${renderMathText(localOverview.problemText, "")}</p>
      </div>`);
    }
    if (localOverview.methodText) {
      overviewCards.push(`<div class="overview-card">
        <div class="overview-card-head"><span>方法核心分析</span><span class="overview-card-source">核心思路</span></div>
        <p>${renderMathText(localOverview.methodText, "")}</p>
        ${methodToc ? `<a class="overview-jump" href="${esc(paperRoute(p, e, methodToc.id))}">查看完整方法 ↓</a>` : ""}
      </div>`);
    }
    if (localOverview.contributions.length) {
      overviewCards.push(`<div class="overview-card">
        <div class="overview-card-head"><span>核心贡献要点</span><span class="overview-card-source">${localOverview.contributions.length} 项</span></div>
        <ul>${localOverview.contributions.map((item) => `<li>${renderMathText(item, "")}</li>`).join("")}</ul>
        ${resultToc ? `<a class="overview-jump" href="${esc(paperRoute(p, e, resultToc.id))}">直达实验与结果 ↓</a>` : ""}
      </div>`);
    } else if (localOverview.resultsText) {
      overviewCards.push(`<div class="overview-card">
        <div class="overview-card-head"><span>关键实验结论</span><span class="overview-card-source">中文分析</span></div>
        <p>${renderMathText(localOverview.resultsText, "")}</p>
        ${resultToc ? `<a class="overview-jump" href="${esc(paperRoute(p, e, resultToc.id))}">直达实验与结果 ↓</a>` : ""}
      </div>`);
    }

    const qaOnlyBanner =
      !overviewCards.length && localOverview.qaTopics.length
        ? `<div class="overview-note-banner"><strong>当前收录：</strong>本篇目前已收录围绕 <strong>${esc(localOverview.qaTopics.join("、"))}</strong> 的中文追问解析，尚未导入首轮完整论文 AI 精读（可在 Zotero 右键「使用 GPT Pro 分析…」生成包含全文定位、方法总览与核心配图导读的完整中文分析）。</div>`
        : "";

    const highlightsHtml = hasHighlights
      ? `<section class="highlights-panel" id="section-highlights" aria-label="高光与批注">
          <div class="highlights-head">
            <h2>高光与批注 <small>${localOverview.highlights.length} 条公开记录</small></h2>
          </div>
          <div class="highlights-list">
            ${localOverview.highlights
              .map(
                (item) => `<div class="highlight-card" data-note-kind="${esc(item.kind)}">
                <div class="highlight-card-meta">
                  <span class="highlight-badge">${esc(item.label)}</span>
                  <span>${esc(item.date)}${item.entry ? ` · <a class="source-link" href="${esc(paperRoute(p, item.entry))}">单独查看</a>` : ""}</span>
                </div>
                <div class="highlight-card-body">${renderMathText(item.text, "")}</div>
              </div>`,
              )
              .join("")}
          </div>
        </section>`
      : "";

    const communityContextBanner =
      e?.kind === "community" && otherEntries.length
        ? `<div class="overview-body"><div class="overview-note-banner">这是一条单独的公开标注记录，可结合本篇完整分析阅读：${otherEntries
            .filter((x) => x.kind !== "community")
            .slice(0, 2)
            .map(
              (x) =>
                ` <a class="source-link" href="${esc(paperRoute(p, x))}">${esc(kindName(x.kind))}：${esc(C.recordTitle(x))} →</a>`,
            )
            .join(" · ")}</div></div>`
        : "";

    const showOverview =
      e?.kind !== "community" &&
      (overviewCards.length || qaOnlyBanner || localOverview.localFigures.length || arxivRef);

    const overviewHtml = showOverview
      ? `<details open class="paper-overview" id="paper-overview">
      <summary class="overview-summary">
        <span class="overview-summary-title"><span class="overview-dot" aria-hidden="true"></span>论文速览（中文核心分析与论文配图）</span>
        <span class="overview-summary-hint">点击折叠或展开</span>
      </summary>
      <div class="overview-body">
        ${overviewCards.length ? `<div class="overview-grid">${overviewCards.join("")}</div>` : qaOnlyBanner}
        <div id="overview-figures-wrap">
          <div class="figure-gallery-head">
            <span class="figure-gallery-title">核心配图 <small id="figure-count-hint" role="status"></small></span>
            <div id="figure-gallery-actions">
              ${arxivRef ? `<button type="button" class="figure-toggle-btn" id="load-arxiv">从 arXiv 加载原图 · ${esc(arxivRef.version)}</button>` : ""}
              <button type="button" class="figure-toggle-btn" id="toggle-figures" aria-controls="overview-figures" hidden></button>
            </div>
          </div>
          <div class="figure-gallery" id="overview-figures"></div>
        </div>
      </div>
    </details>`
      : communityContextBanner;

    main.innerHTML = `<div class="reader-top"><a class="back" href="${esc(libraryRoute())}">← 论文目录</a><div>${esc(topicName(p))} <span>/</span> ${esc(p.paper_uid)}</div></div>
      <header class="paper-header"><p>${esc([p.year, ...(p.authors || []).slice(0, 4)].filter(Boolean).join(" · "))}${p.authors?.length > 4 ? " 等" : ""}</p>
      <h1>${renderMathText(p.title_zh || p.title, "")}</h1>${p.title_zh ? `<p class="english" lang="en">${renderMathText(p.title, "")}</p>` : ""}
      ${p.analysis_scope ? `<p class="paper-scope">${esc(p.analysis_scope)}</p>` : ""}
      ${tagChips(p.tags, 6)}
      <div class="paper-actions"><span>${p.entries.length} 份记录</span>${p.pdf_state === "archived" ? '<span class="pdf-badge">已归档 PDF</span>' : ""}${hasHighlights ? `<a class="source-link" href="${esc(paperRoute(p, e, "highlights"))}">${localOverview.highlights.length} 条高光/批注 ↓</a>` : ""}${openLink(p.pdf_path ? "仓库 PDF" : "论文原文", pdf)}</div></header>
      <div class="reading-layout"><aside class="side"><h2>本篇内容</h2><nav aria-label="本篇内容">${p.entries.map((x) => `<a class="record-choice ${x === e ? "current" : ""}" href="${esc(paperRoute(p, x))}" ${x === e ? 'aria-current="page"' : ""}>${pill(x.kind)}<span>${esc(C.recordTitle(x))}</span></a>`).join("")}</nav>
      ${toc.length ? `<details open class="toc"><summary>章节目录</summary><nav aria-label="章节目录">${toc.map((h) => `<a class="${h.level >= 3 ? "toc-sub" : ""}" data-section="${esc(h.id)}" href="${esc(paperRoute(p, e, h.id))}">${esc(h.name)}</a>`).join("")}</nav></details>` : ""}</aside>
      <div class="sheet"><div class="sheet-meta"><div class="sheet-meta-left">${e ? pill(e.kind) : ""} <span>${esc([e?.model || e?.provider, e?.analyzed_at?.slice(0, 10)].filter(Boolean).join(" · "))}</span>${statLabel ? `<span class="reading-stat">· ${esc(statLabel)}</span>` : ""}</div>
      <div class="sheet-meta-right"><div class="font-controls" role="group" aria-label="正文字号">${fontBtn("sm", "A-")}${fontBtn("md", "标准")}${fontBtn("lg", "A+")}</div>${e ? openLink("记录原文", pathURL(e.path)) : ""}</div></div>
      ${overviewHtml}
      <article class="prose" id="prose">${html}</article>
      ${highlightsHtml}
      <footer class="sheet-foot"><button type="button" class="foot-btn" id="sheet-top">↑ 回到顶部</button><div class="sheet-foot-links">${otherEntries
        .slice(0, 3)
        .map(
          (x) =>
            `<a class="foot-btn" href="${esc(paperRoute(p, x))}">${esc(kindName(x.kind))}：${esc(C.recordTitle(x))} →</a>`,
        )
        .join("")}</div></footer></div></div>`;

    document.querySelectorAll(".font-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyFont(btn.dataset.font, true));
    });
    document.getElementById("sheet-top")?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    disposeGallery = setupGallery(localOverview.localFigures, arxivRef);

    const prose = document.getElementById("prose");
    enhanceProseInteractions(prose);
    setupTocSpy(prose, toc);
    void diagrams(prose);
    scrollSection(section);
    updateScrollUI();
  }

  function draw() {
    clearTimeout(searchTimer);
    closeLightbox();
    const s = state(),
      p = archive.byId.get(s.paper);
    if (!s.paper) {
      const returning = Boolean(renderedEntry);
      disposeGallery?.();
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
      disconnectTocObserver();
      disposeGallery?.();
      renderedEntry = "";
      main.innerHTML = `<div class="empty"><h1>未找到这份记录</h1><a href="${esc(libraryRoute())}">返回论文目录</a></div>`;
      updateScrollUI();
    }
  }

  async function start() {
    try {
      const remote =
        location.protocol === "file:" ||
        document.querySelector('meta[name="readpaper-archive"]').content ===
          "github-main";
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
