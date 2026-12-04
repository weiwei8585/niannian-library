(() => {
  "use strict";

  const categories = ["全部", "团队搭建", "方法论", "电商带货", "视频制作", "提示词模板", "开源工具"];
  const all = categories[0];
  const byId = (id) => document.getElementById(id);
  const directory = byId("directory");
  const overview = byId("overview");
  const detail = byId("detail");
  const headerQuery = byId("header-query");
  const homeQuery = byId("home-query");
  const menu = byId("menu");
  const sidebar = byId("sidebar");
  const scrim = byId("scrim");
  const mobile = window.matchMedia("(max-width: 960px)");
  const siteTitle = document.title;
  const list = (value) => Array.isArray(value) ? value : [];
  const text = (value) => String(value ?? "");
  let episodes = [];
  let counts = new Map();
  let active = null;
  let category = all;
  let query = "";
  let toastTimer;
  let ready = false;

  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const child of children) node.append(child instanceof Node ? child : text(child));
    return node;
  }

  function button(label, className, onClick) {
    const node = el("button", className, label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function link(href, label, className) {
    const node = el("a", className, label);
    node.href = href;
    return node;
  }

  function safeUrl(value, image = false) {
    const path = text(value);
    if (image && /^(?:\.\/)?assets\/(?:[\w-]+\/)*[\w.-]+$/i.test(path)) return path;
    if (!image && /^#[a-z][\w-]*$/i.test(path) && episodes.some(({ id }) => "#" + id === path.toLowerCase())) return path.toLowerCase();
    try {
      const url = new URL(path);
      if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    } catch {
      return null;
    }
    return null;
  }

  function watchImage(image) {
    image.addEventListener("error", () => { image.hidden = true; });
    if (image.complete && !image.naturalWidth) image.hidden = true;
  }

  function cover(episode, labeled) {
    const number = el("span", "cover-number", episode.number);
    const art = el("div", "cover-art", number);
    art.setAttribute("aria-hidden", "true");
    const frame = el("div", "cover", art);
    frame.dataset.tone = String(/^ep\d+$/.test(episode.id) ? (Number(episode.id.slice(2)) + 3) % 4 : Array.from(episode.id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4);
    const source = safeUrl(episode.cover, true);
    if (source) {
      const image = el("img");
      image.alt = "";
      image.width = 1600;
      image.height = 900;
      image.decoding = "async";
      if (labeled) image.loading = "lazy";
      image.addEventListener("error", () => { image.hidden = true; }, { once: true });
      image.src = source;
      frame.append(image);
    }

    return frame;
  }

  function chips(tags, groups = []) {
    return el("div", "chips",
      ...groups.map((name) => el("span", "chip category", name)),
      ...tags.map((tag) => el("span", "chip", tag)));
  }

  function setDrawer(open, restoreFocus = false) {
    const show = mobile.matches && open;
    sidebar.classList.toggle("open", show);
    document.body.classList.toggle("drawer-open", show);
    menu.setAttribute("aria-expanded", String(show));
    menu.setAttribute("aria-label", show ? "关闭资料目录" : "打开资料目录");
    scrim.hidden = !show;
    if (show) directory.querySelector("a")?.focus();
    if (restoreFocus && mobile.matches) menu.focus();
  }

  function setCategory(value) {
    category = value;
    setDrawer(false);
    if (location.hash && location.hash !== "#") {
      location.hash = "#";
    } else {
      renderOverview();
      syncNavigation();
    }
  }

  function reset() {
    setQuery("");
    setCategory(all);
  }

  function renderNavigation() {
    const home = link("#", "全部资料总览", "nav-item nav-home");
    home.append(el("span", "nav-count", episodes.length));
    home.addEventListener("click", reset);
    const quick = el("div", "nav-group", el("h2", "nav-heading", "按分类浏览"));
    const tree = el("div", "nav-group", el("h2", "nav-heading", "资料目录"));
    const filters = byId("filters");
    for (const name of categories) {
      const navButton = button(name, "nav-item", () => setCategory(name));
      navButton.dataset.category = name;
      navButton.append(el("span", "nav-count", counts.get(name)));
      quick.append(navButton);
      const filter = button(name, "filter", () => setCategory(name));
      filter.dataset.category = name;
      filters.append(filter);
    }
    for (const episode of episodes) {
      const title = el("span", "nav-title", episode.title);
      const entry = link("#" + episode.id, el("span", "ep-label", episode.number), "nav-item episode-nav");
      entry.append(title);
      entry.title = text(episode.title);
      entry.dataset.episode = episode.id;
      entry.addEventListener("click", () => setDrawer(false));
      tree.append(entry);
    }
    directory.replaceChildren(home, quick, tree);
  }

  function syncNavigation() {
    const home = directory.firstElementChild;
    home.classList.toggle("active", !active && category === all);
    if (!active && category === all) home.setAttribute("aria-current", "page");
    else home.removeAttribute("aria-current");
    for (const node of document.querySelectorAll("[data-category]")) {
      const selected = !active && node.dataset.category === category;
      node.classList.toggle("active", selected);
      node.setAttribute("aria-pressed", String(selected));
    }
    for (const node of directory.querySelectorAll("[data-episode]")) {
      const selected = node.dataset.episode === active?.id;
      node.classList.toggle("active", selected);
      if (selected) node.setAttribute("aria-current", "page");
      else node.removeAttribute("aria-current");
    }
  }

  function renderStats() {
    const steps = episodes.reduce((total, episode) => total + episode.steps.length, 0);
    const prompts = episodes.reduce((total, episode) => total + episode.prompts.length, 0);
    byId("stats").replaceChildren(
      el("span", "stat", el("strong", "", episodes.length), "篇资料"),
      el("span", "stat", el("strong", "", steps), "实操步骤"),
      el("span", "stat", el("strong", "", prompts), "可复制模板"));
  }

  function badges(episode) {
    const out = [];
    if (episode.pinned) out.push(el("span", "badge pin-label", "📌 置顶"));
    if (episode.status) out.push(el("span", "badge status-label", episode.status));
    return out;
  }

  function card(episode) {
    const totals = [episode.roles.length ? episode.roles.length + " 个岗位" : "", episode.steps.length + " 步实操", episode.prompts.length + " 份模板"].filter(Boolean).join(" · ");
    const footer = el("div", "card-footer", totals, el("span", "card-cta", "查看完整工作流 →"));
    const date = el("time", "date-label", episode.date);
    date.dateTime = text(episode.date);
    const meta = el("div", "card-meta", el("span", "ep-label", episode.number), ...badges(episode), date);
    const body = el("div", "card-body", meta, el("h3", "", episode.title), el("p", "", episode.subtitle),
      chips(episode.tags), el("div", "card-footer-wrap", footer));
    const entry = link("#" + episode.id, cover(episode, true), "card" + (episode.pinned ? " pinned" : ""));
    entry.append(body);
    return entry;
  }

  function renderOverview() {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = episodes.filter((episode) =>
      (category === all || episode.categories.includes(category)) &&
      terms.every((term) => episode.searchText.includes(term)));
    byId("result-count").textContent = matches.length + " 篇资料";
    if (matches.length) {
      byId("cards").replaceChildren(...matches.map(card));
    } else {
      byId("cards").replaceChildren(el("div", "empty panel",
        el("h3", "", "没有找到匹配的资料"),
        el("p", "", "试试其他关键词，或清除分类筛选。"),
        button("重置筛选", "button", reset)));
    }
  }

  function setQuery(value) {
    query = value;
    if (headerQuery.value !== value) headerQuery.value = value;
    if (homeQuery.value !== value) homeQuery.value = value;
    if (ready && !active) renderOverview();
  }

  function showToast(message) {
    const toast = byId("toast");
    clearTimeout(toastTimer);
    toast.hidden = false;
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2100);
  }

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch {
        // Use the selection-based path when clipboard permissions are unavailable.
      }
    }
    const previous = document.activeElement;
    const field = el("textarea");
    field.value = value;
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none;";
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, field.value.length);
      if (!document.execCommand("copy")) throw new Error("Copy failed");
    } finally {
      field.remove();
      previous?.focus({ preventScroll: true });
    }
  }

  function copyButton(label, getValue, message, className = "button") {
    let timer;
    return button(label, className, async (event) => {
      const control = event.currentTarget;
      try {
        await copyText(getValue());
        clearTimeout(timer);
        control.textContent = "✓ 已复制";
        timer = setTimeout(() => { control.textContent = label; }, 2000);
        showToast(message);
      } catch {
        showToast("复制未成功，请手动选中并复制。");
      }
    });
  }

  function section(title, content) {
    return el("section", "section", el("h2", "", title), content);
  }

  function toolRow(tool) {
    const href = safeUrl(tool.url);
    const name = el("strong", "", tool.name, href?.startsWith("#") ? " →" : href ? " ↗" : "");
    const item = href ? link(href, name, "tool panel") : el("div", "tool panel", name);
    if (href && !href.startsWith("#")) {
      item.target = "_blank";
      item.rel = "noopener noreferrer";
    }
    item.append(el("p", "", tool.note));
    return el("li", "", item);
  }

  function promptPanel(prompt, index) {
    const value = text(prompt.content);
    const chars = Array.from(value).length;
    const lines = value ? value.split(/\r\n|\r|\n/).length : 0;
    const meta = el("div", "prompt-meta", el("span", "language", prompt.lang || "text"),
      el("span", "", lines + " 行 · " + chars + " 字符"),
      copyButton("一键复制", () => value, "已复制完整提示词", "button copy"));
    const pre = el("pre", "", el("code", "", value));
    pre.id = "prompt-" + index;
    const panel = el("div", "prompt panel", el("div", "prompt-head", el("h3", "", prompt.title), meta), pre);
    if (chars > 500) {
      pre.classList.add("collapsed");
      const toggle = button("展开全文", "button expand", () => {
        const expanded = !pre.classList.toggle("collapsed");
        toggle.textContent = expanded ? "收起" : "展开全文";
        toggle.setAttribute("aria-expanded", String(expanded));
        if (!expanded && toggle.getBoundingClientRect().top < 72) {
          panel.scrollIntoView({ block: "center" });
        }
      });
      toggle.setAttribute("aria-controls", pre.id);
      toggle.setAttribute("aria-expanded", "false");
      panel.append(toggle);
    }
    return panel;
  }

  function roleCard(role) {
    const rows = [["负责", role.duty], ["从谁接活", role.from], ["交给谁", role.to], ["铁规矩", role.rule]]
      .filter(([, value]) => value)
      .map(([label, value]) => el("p", "", el("strong", "", label + "："), value));
    return el("li", "role panel", el("h3", "", role.name), ...rows);
  }

  function figure(item) {
    const source = safeUrl(item.src, true);
    if (!source) return null;
    const image = el("img");
    image.src = source;
    image.alt = text(item.alt || item.caption);
    image.loading = "lazy";
    image.decoding = "async";
    if (item.width) image.width = item.width;
    if (item.height) image.height = item.height;
    image.addEventListener("click", () => window.open(source, "_blank", "noopener"));
    return el("figure", "figure", image, item.caption ? el("figcaption", "", item.caption) : "");
  }

  function optional(title, items, build) {
    return items.length ? section(title, build(items)) : null;
  }

  function renderDetail(episode) {
    const breadcrumb = el("nav", "breadcrumb",
      link("#", "← 返回资料库总览"),
      el("span", "", [episode.number, episode.date, episode.duration].filter(Boolean).join(" / ")),
      copyButton("复制本篇链接", () => location.href, "已复制本篇链接"));
    breadcrumb.setAttribute("aria-label", "当前位置");
    const heading = el("h1", "", episode.title);
    heading.tabIndex = -1;
    const header = el("header", "article-head", heading, el("p", "", episode.subtitle),
      chips(episode.tags, episode.categories), cover(episode, false), el("div", "summary", episode.summary));
    if (episode.status) header.insertBefore(el("p", "status-banner", "📣 " + episode.status + (episode.statusNote ? "：" + episode.statusNote : "")), header.querySelector(".summary"));
    const diagram = episode.diagram ? figure(episode.diagram) : null;
    if (diagram) diagram.classList.add("diagram");
    const highlights = el("ul", "highlights", ...episode.highlights.map((value) => {
      const check = el("span", "check", "✓");
      check.setAttribute("aria-hidden", "true");
      return el("li", "panel", check, el("span", "", value));
    }));
    const roles = el("ul", "roles", ...episode.roles.map(roleCard));
    const gallery = el("div", "gallery", ...episode.gallery.map(figure).filter(Boolean));
    const steps = el("ol", "steps", ...episode.steps.map((step, index) => el("li", "step panel",
      el("span", "step-label", step.step || "Step " + String(index + 1).padStart(2, "0")),
      el("h3", "", step.title), el("p", "", step.detail))));
    const tools = el("ul", "tools", ...episode.tools.map(toolRow));
    const prompts = el("div", "", ...episode.prompts.map(promptPanel));
    const pagination = el("nav", "episode-pagination");
    pagination.setAttribute("aria-label", "相邻期数");
    const index = episodes.indexOf(episode);
    const previous = episodes[index - 1];
    const next = episodes[index + 1];
    if (previous) pagination.append(link("#" + previous.id, "← 上一篇 · " + previous.number + " " + previous.title, "button"));
    if (next) pagination.append(link("#" + next.id, "下一篇 · " + next.number + " " + next.title + " →", "button"));
    detail.replaceChildren(...[breadcrumb, header,
      diagram ? section(episode.diagram.title || "流程图", diagram) : null,
      optional("岗位一览", episode.roles, () => roles),
      optional("本篇核心亮点", episode.highlights, () => highlights),
      optional(episode.stepsTitle || "完整实操步骤", episode.steps, () => steps),
      optional("成品预览", episode.gallery, () => gallery),
      optional("涉及的开源工具与链接", episode.tools, () => tools),
      optional(episode.promptsTitle || "完整提示词与命令（一键复制）", episode.prompts, () => prompts),
      episode.notes ? section("诚实边界与备注", el("div", "notes", episode.notes)) : null,
      pagination].filter(Boolean));
  }

  function route(navigate = false) {
    active = episodes.find(({ id }) => "#" + id === location.hash.toLowerCase()) ?? null;
    overview.hidden = Boolean(active);
    detail.hidden = !active;
    document.title = active ? active.number + " " + active.title + " · " + siteTitle : siteTitle;
    if (active) renderDetail(active);
    else {
      detail.replaceChildren();
      renderOverview();
    }
    syncNavigation();
    if (navigate) {
      setDrawer(false);
      window.scrollTo(0, 0);
      if (document.activeElement !== headerQuery) {
        const heading = active ? detail.querySelector("h1") : byId("home-title");
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  function rank(episode) {
    const order = episode.order ?? (/^ep\d+$/.test(episode.id) ? Number(episode.id.slice(2)) : 0);
    return (episode.pinned ? 1000 : 0) + Number(order);
  }

  function indexEpisode(episode) {
    const indexed = { ...episode };
    for (const key of ["categories", "tags", "highlights", "steps", "tools", "prompts", "roles", "gallery"]) {
      indexed[key] = list(episode[key]);
    }
    indexed.searchText = [
      episode.id, episode.number, episode.title, episode.subtitle, episode.summary,
      ...indexed.categories, ...indexed.tags, ...indexed.highlights,
      ...indexed.steps.flatMap((step) => [step.step, step.title, step.detail]),
      ...indexed.tools.flatMap((tool) => [tool.name, tool.note, tool.url]),
      ...indexed.prompts.flatMap((prompt) => [prompt.title, prompt.content]),
      ...indexed.roles.flatMap((role) => [role.name, role.duty, role.rule]),
      episode.status, episode.notes
    ].map(text).join("\n").toLowerCase();
    return indexed;
  }

  async function loadEpisodes() {
    try {
      const response = await fetch("./data/episodes.json");
      if (!response.ok) throw new Error("Data request failed");
      const result = await response.json();
      if (!Array.isArray(result)) throw new Error("Expected an episode array");
      return result;
    } catch {
      if (Array.isArray(window.NIANNIAN_EPISODES)) return window.NIANNIAN_EPISODES;
      throw new Error("Episode data unavailable");
    }
  }

  watchImage(document.querySelector(".avatar img"));
  headerQuery.addEventListener("input", () => {
    setQuery(headerQuery.value);
    if (ready && active) location.hash = "#";
  });
  homeQuery.addEventListener("input", () => setQuery(homeQuery.value));
  window.addEventListener("hashchange", () => { if (ready) route(true); });
  menu.addEventListener("click", () => setDrawer(scrim.hidden, !scrim.hidden));
  scrim.addEventListener("click", () => setDrawer(false, true));
  mobile.addEventListener("change", () => setDrawer(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !scrim.hidden) setDrawer(false, true);
    if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented ||
        event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    setDrawer(false);
    (active ? headerQuery : homeQuery).focus();
  });

  loadEpisodes().then((data) => {
    episodes = data.filter((episode) => episode && /^[a-z][\w-]*$/.test(episode.id))
      .map(indexEpisode)
      .sort((a, b) => rank(b) - rank(a));
    counts = new Map(categories.map((name) => [name,
      name === all ? episodes.length : episodes.filter((episode) => episode.categories.includes(name)).length]));
    renderNavigation();
    renderStats();
    ready = true;
    route();
  }).catch(() => {
    byId("cards").replaceChildren(el("div", "empty panel", el("h3", "", "资料暂时无法加载"),
      el("p", "", "请确认 data 目录内的资料文件齐全后刷新页面。")));
  });
})();
