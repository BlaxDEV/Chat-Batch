(() => {
  const { platform } = chatHistory;
  if (!platform) return;
  if (location.hostname !== "x.com") {
    mountChatBatch();
    return;
  }

  let unmount;
  function updateRoute() {
    if (platform.historyPath.test(location.pathname)) {
      if (!unmount) unmount = mountChatBatch();
    } else if (unmount) {
      unmount();
      unmount = null;
    }
  }
  updateRoute();
  // X changes routes without reloading the document.
  if (window.navigation) window.navigation.addEventListener("currententrychange", updateRoute);
  else {
    window.addEventListener("popstate", updateRoute);
    setInterval(updateRoute, 450);
  }

})();

function mountChatBatch() {
  const { platform, loadMoreChats, remove } = chatHistory;
  const nativeX = location.hostname === "x.com";
  const host = document.createElement("div");
  host.id = "chat-batch-extension";
  const shadow = host.attachShadow({ mode: "closed" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host { all:initial; position:fixed; z-index:2147483000; right:20px; bottom:76px;
      color-scheme:light; font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;
      --surface:#fff; --ink:#171719; --soft:#f5f5f6; --line:#e5e5e8; --muted:#60616a;
      --hover:#eeeef0; --success:#137454; color:var(--ink); }
    :host([data-dark]) { color-scheme:dark; --surface:#1b1b1e; --ink:#f8f8f9; --soft:#242427;
      --line:#38383d; --muted:#b2b2bb; --hover:#303035; --success:#58d6aa; }
    * { box-sizing:border-box }
    [hidden] {display:none!important}
    button, input, a {font:inherit; color:inherit}
    button {cursor:pointer; padding:9px 15px; border-radius:11px; background:var(--surface);
      border:1px solid var(--line); font-weight:550; transition:background .16s,transform .16s,opacity .16s}
    button:hover:enabled,li:hover {background:var(--hover)}
    button:active:enabled {transform:scale(.96)}
    button:disabled {opacity:.45;cursor:default}
    :focus-visible {outline:2px solid #678af1;outline-offset:2px}
    svg {flex:none;display:block}
    .open {display:grid;place-items:center;width:50px;height:50px;padding:0;border-radius:50%;
      color:white;background:#101012;border:1px solid #ffffff50;box-shadow:0 3px 10px #0002,0 7px 23px #0002;
      animation:appear .28s ease-out;transition:transform .22s,opacity .18s,background .18s}
    .open:hover:enabled {background:#28282b;transform:translateY(-3px) scale(1.05)}
    .open svg {transition:transform .2s}
    .open:hover svg {transform:rotate(-9deg)}
    .open[aria-expanded="true"] {opacity:0;transform:translateY(6px) scale(.68);pointer-events:none}
    dialog {position:fixed;z-index:1;inset:0;margin:auto;color:var(--ink);background:var(--surface);
      width:min(510px, calc(100vw - 28px));max-height:calc(100dvh - 32px);padding:22px;
      border-radius:22px;border:1px solid var(--line);box-shadow:0 22px 85px #0004,0 3px 9px #0001;overflow:auto}
    dialog[open] {animation:appear .21s cubic-bezier(.18,.8,.24,1)}
    .shade {display:none;position:fixed;inset:0;background:#0c0c1275;backdrop-filter:blur(3px)}
    dialog[open]:not([data-running]) + .shade {display:block;animation:fade .18s ease-out}
    dialog[data-closing],dialog[data-closing] + .shade {animation:fade .15s ease-in reverse both;pointer-events:none}
    dialog[data-closing] {animation-name:appear}
    dialog[data-running] {inset:auto 16px 16px auto;margin:0;width:min(388px,calc(100vw - 32px))}
    @keyframes appear {from{opacity:0;transform:translateY(12px) scale(.965)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes fade {from{opacity:0}to{opacity:1}}
    @media(prefers-reduced-motion:reduce) { *,dialog[open],.shade {animation:none!important;transition:none!important} }
    header,.actions,.toolbar,.progress-head,footer {display:flex;align-items:center;justify-content:space-between;gap:10px}
    header {justify-content:start; margin-bottom:17px}
    .mark {display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:white;background:#101012;border:1px solid #ffffff50}
    h2 {font-size:19px;line-height:1.25;letter-spacing:-.4px;margin:0;font-weight:650}
    small,footer,#summary,#hint,#status,#result {font-size:12.5px;color:var(--muted)}
    small {font-size:12px}
    .actions {justify-content:end;flex-wrap:wrap;margin-top:16px}
    .toolbar {margin:12px 0 8px;flex-wrap:wrap;font-size:13px}
    .toolbar label {font-weight:600}
    #settings {margin-left:auto}
    #settings, #refresh {background:transparent;padding:8px;border-color:transparent;color:var(--muted)}
    #settings:hover,#refresh:hover {background:var(--soft)}
    #language-list {display:grid;gap:4px;max-height:min(55vh,454px);overflow:auto;scrollbar-width:thin}
    #language-list label {border-radius:11px;border:1px solid transparent;padding:10px 12px}
    #language-list label:hover {background:var(--hover)}
    #language-list label:has(:checked) {border-color:var(--success);background:var(--soft)}
    #language-list input {margin:0 0 0 auto;accent-color:var(--success);width:17px;height:17px}
    #language-list small {font-variant-numeric:tabular-nums}
    .flag {border-radius:3px;outline:1px solid var(--line)}
    #language-panel {animation:appear .18s ease-out}
    #groups {display:flex;gap:3px;background:var(--soft);border-radius:12px;padding:4px;margin-bottom:12px}
    #groups button {flex:1;white-space:nowrap;background:transparent;font-size:13px;padding:7px 3px;border:none;color:var(--muted)}
    #groups button[aria-pressed="true"] {background:var(--surface);color:var(--ink);box-shadow:0 1px 4px #0002;border-radius:9px}
    #groups button span {font-variant-numeric:tabular-nums;font-size:11px;margin-left:5px;opacity:.82}
    #query {width:100%;padding:10px 12px 10px 36px;border:1px solid var(--line);border-radius:11px;background:var(--surface)}
    .search {position:relative}
    .search svg {position:absolute;left:12px;top:12px;color:var(--muted)}
    p {margin:9px 0 0;overflow-wrap:anywhere}
    ul {list-style:none;margin:0;padding:0;overflow:auto;max-height:min(37vh,335px);overscroll-behavior:contain;
      border-radius:13px;border:1px solid var(--line);scrollbar-width:thin}
    ul:empty {display:none}
    li {overflow-wrap:anywhere;border-bottom:1px solid var(--line);transition:background .14s}
    li:last-child {border-bottom:none}
    li:has(:checked) {background:var(--soft)}
    label {display:flex;align-items:center;gap:11px;cursor:pointer;padding:11px 12px}
    #pending li {padding:10px 12px}
    input[type=checkbox] {flex:none;accent-color:var(--ink);margin:0;width:16px;height:16px}
    .danger,.danger:hover:enabled {background:var(--ink);color:var(--surface);border-color:transparent}
    .danger:hover:enabled {opacity:.86}
    #progress-count {font-variant-numeric:tabular-nums}
    progress {display:block;width:100%;height:7px;background:var(--soft);border:none;border-radius:20px;overflow:hidden;margin-top:9px}
    progress::-moz-progress-bar {background:var(--success);border-radius:20px;transition:width .2s}
    #scan-source, .source {display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;color:var(--muted);font-size:12px;margin-top:3px}
    #scan-source {margin-top:9px}
    label > span {min-width:0}
    #scan-count {color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
    #scan-progress {height:7px;border-radius:8px;margin-top:11px;background:var(--line);overflow:hidden}
    #scan-progress::before {content:"";display:block;width:38%;height:100%;border-radius:inherit;
      background:var(--success);animation:scan 1.45s ease-in-out infinite alternate}
    @keyframes scan {from{transform:translateX(0)}to{transform:translateX(164%)}}
    @media(prefers-reduced-motion:reduce) {
      #scan-progress::before {animation:none;width:100%;background:repeating-linear-gradient(115deg,var(--success) 0 6px,transparent 6px 11px)}
    }
    dialog:has(#language-panel:not([hidden])) :is(#settings,#refresh,#selection,#status),
    dialog:has(:is(#review,#progress-box,#scan-box):not([hidden])) #settings {display:none}
    #selection[aria-busy="true"] > :not(.actions), #selection[aria-busy="true"] #review-button {display:none}
    footer {margin-top:17px;border-top:1px solid var(--line);padding-top:12px;font-size:11.5px}
    footer b {color:var(--ink);font-weight:650}
    #history {display:inline-block;margin-top:8px;font-size:12.5px}
    #result {font-size:14px;color:var(--ink)}
    #status {max-height:6em;overflow:auto}
    @media(max-width:420px) {dialog {padding:14px} #groups button {font-size:12px} .actions button{padding:8px}}
  `);
  shadow.adoptedStyleSheets = [styles];
  shadow.innerHTML = `
    <button class="open" type="button" aria-label="Manage chats" title="Manage chats"
        aria-haspopup="dialog" aria-controls="batch-panel" aria-expanded="false">
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18M9 6V4a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4v2M5.5 6l.9 13a2 2 0 0 0 2 2h7.2a2 2 0 0 0 2-2l.9-13M10 10v7m4-7v7"/>
      </svg>
    </button>
    <dialog id="batch-panel" aria-labelledby="batch-title">
      <header>
        <div class="mark">      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18M9 6V4a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4v2M5.5 6l.9 13a2 2 0 0 0 2 2h7.2a2 2 0 0 0 2-2l.9-13M10 10v7m4-7v7"/>
      </svg></div>
        <div><h2 id="batch-title"></h2><small>Chat Batch</small></div>
        <button type="button" id="settings" aria-label="Settings" title="Settings">
          <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="1.8">
            <path d="M10 2h4l.7 2.5 2 .9 2.3-1.1 2.7 3.5-1.8 2 .2 2.4 2 1.8-1.8 4-2.7-.5-1.9 1.4-.5 2.7h-5l-.7-2.5-2-1.2-2.7.6-2.1-3.8 1.9-2.1-.1-2.2-2-1.9 2.3-3.8 2.6.8 2.1-1z"/><circle cx="12" cy="12" r="3.4"/>
          </svg>
        </button>
        <button type="button" id="refresh" title="Refresh history" aria-label="Refresh history">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2 7M20 4v7h-7"/></svg>
        </button>
      </header>
      <section id="language-panel" hidden>
        <div id="language-list" role="radiogroup" aria-labelledby="batch-title"></div>
        <div class="actions">
          <button id="language-cancel"></button>
          <button id="language-save" class="danger"></button>
        </div>
      </section>
      <div id="scan-box" hidden>
        <div class="progress-head">
          <strong id="scan-label">Scanning history…</strong>
          <span id="scan-count" role="status" aria-live="polite"></span>
        </div>
        <div id="scan-progress" role="progressbar" aria-labelledby="scan-label" aria-describedby="scan-count"></div>
        <div id="scan-source" hidden></div>
      </div>
      <div id="selection">
        <div id="groups" role="group" aria-label="Chat category" hidden></div>
        <div class="search">
          <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/></svg>
          <input id="query" type="search" placeholder="Search by title" aria-label="Search by title">
        </div>
        <div class="toolbar">
          <label><input id="all" type="checkbox"> Select all</label>
          <span id="summary"></span>
        </div>
        <ul id="chats" aria-label="Loaded chats"></ul>
        <p id="hint"></p>
        <a id="history" hidden>Open full history</a>
        <div class="actions">
          <button id="cancel">Cancel</button>
          <button class="danger" id="review-button">Delete</button>
        </div>
      </div>
      <div id="review" hidden>
        <p id="question"></p>
        <ul id="pending" aria-label="Selected chats"></ul>
        <div class="actions">
          <button id="back">Cancel</button>
          <button class="danger" id="confirm">Delete permanently</button>
        </div>
      </div>
      <div id="progress-box" hidden>
        <div class="progress-head">
          <strong id="progress-label">Chats deleted</strong>
          <span id="progress-count">0 of 0</span>
        </div>
        <progress id="progress" aria-labelledby="progress-label" value="0" max="1"></progress>
      </div>
      <p id="status" role="status" aria-live="polite" hidden></p>
      <p id="result" role="status" aria-live="polite" hidden></p>
      <div id="result-actions" class="actions" hidden>
        <button id="stop">Stop batch</button>
        <button id="close" hidden>Close</button>
      </div>
      <footer><span><a href="https://ko-fi.com/blaxdev" target="_blank" rel="noopener noreferrer">Buy me a Ko-Fi</a> · <b>BlaxDev</b></span><span id="batch-version"></span></footer>
    </dialog>
    <div class="shade" aria-hidden="true"></div>
  `;
  document.documentElement.append(host);

  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const bg = [document.body, document.documentElement].map(node => getComputedStyle(node).backgroundColor)
      .find(value => value.startsWith("rgb("));
    const rgb = bg?.match(/[0-9.]+/g)?.map(Number);
    host.toggleAttribute("data-dark", rgb ? rgb[0]*.299 + rgb[1]*.587 + rgb[2]*.114 < 131 : systemDark.matches);
  }
  const theme = new MutationObserver(applyTheme);
  for (const node of [document.documentElement, document.body]) {
    theme.observe(node, { attributes:true, attributeFilter:["class","style","data-theme","data-color-mode"] });
  }
  systemDark.addEventListener("change", applyTheme);
  applyTheme();

  const get = id => shadow.getElementById(id);
  const launch = shadow.querySelector(".open");
  const panel = get("batch-panel");
  const selection = get("selection");
  const review = get("review");
  const stop = get("stop");
  const status = get("status");
  const selected = new Set();
  let chats = [];
  let reviewed = [];
  let reviewUrl;
  let listedUrl;
  let historyReady = false;
  let historyNotice = null;
  let libraryTabId;
  let group = "regular";
  let shown = [];
  const grouped = !!platform.categories;
  const query = get("query");
  const groups = get("groups");
  const { normalize } = chatHistory.dom;
  groups.hidden = !grouped;
  for (const type of platform.categories || []) {
    const button = document.createElement("button");
    button.dataset.group = type;
    button.append(type[0].toUpperCase() + type.slice(1), document.createElement("span"));
    button.addEventListener("click", () => {
      if (group === type || loadingJob || busy) return;
      group = type;
      query.value = "";
      selected.clear();
      renderChats();
    });
    groups.append(button);
  }
  query.addEventListener("input", () => {
    selected.clear();
    renderChats();
  });
  let loadingJob = null;
  let busy = false;
  let halt = false;

  get("batch-title").textContent = platform.name + " chats";
  get("batch-version").textContent = "v" + browser.runtime.getManifest().version;
  get("hint").textContent = platform.hint;
  if (platform.historyUrl && !platform.historyPath.test(location.pathname)) {
    const historyLink = get("history");
    historyLink.href = platform.historyUrl;
    historyLink.hidden = false;
  }

  const picker = get("language-panel");
  let code = "en-US", t = chatLanguages.translator(code), initial = false;
  const collectionType = platform.name === "Gemini" ? "notebooks" : "projects";
  function translate(value) {
    code = value || "en-US";
    t = chatLanguages.translator(code);
    panel.lang = code;
    get("batch-title").textContent = t("title",platform.name);
    for (const [node,key] of [[launch,"manage"],[get("settings"),"settings"],[get("refresh"),"refresh"]]) {
      node.title = t(key);
      node.setAttribute("aria-label",t(key));
    }
    for (const [id,key] of Object.entries({cancel:"cancel",back:"cancel",history:"history",confirm:"confirm",
      "progress-label":"deleted",stop:"stop",close:"close"})) get(id).textContent = t(key);
    get("all").parentElement.lastChild.textContent = " " + t("all");
    query.placeholder = t("search");
    query.setAttribute("aria-label",t("search"));
    groups.setAttribute("aria-label",t("category"));
    get("chats").setAttribute("aria-label",t("loaded"));
    get("pending").setAttribute("aria-label",t("pending"));
    shadow.querySelector("footer a").textContent = t("donate");
    for (const button of groups.children) button.firstChild.textContent = t(button.dataset.group);
  }
  for (const [value,name] of Object.entries(chatLanguages.options)) {
    const label = document.createElement("label");
    label.lang = value;
    label.append(chatLanguages.flag(value));
    const region = document.createElement("small");
    region.textContent = value;
    const radio = document.createElement("input");
    radio.name = "language";
    radio.type = "radio";
    radio.value = value;
    radio.addEventListener("change", () => previewLanguage(value));
    label.append(document.createTextNode(name),region,radio);
    get("language-list").append(label);
  }
  function previewLanguage(value) {
    const tr = chatLanguages.translator(value);
    get("batch-title").textContent = initial ? tr("choose") : tr("settings") + " · " + tr("language");
    get("language-save").textContent = tr(initial ? "continue" : "save");
    get("language-cancel").textContent = tr("cancel");
    shadow.querySelector("footer a").textContent = tr("donate");
    panel.lang = value;
  }
  function chooseLanguage(first) {
    initial = first;
    picker.hidden = false;
    previewLanguage(code);
    const radio = get("language-list").querySelector('input[value="'+code+'"]');
    radio.checked = true;
    if (!panel.open) {
      panel.show();
      launch.setAttribute("aria-expanded","true");
      launch.tabIndex = -1;
    }
    radio.focus();
  }
  function hideLanguage() {
    picker.hidden = true;
    translate(code);
    if (!initial) {
      renderChats();
      showHistoryNotice();
      get("settings").focus();
    }
  }
  get("settings").addEventListener("click", () => chooseLanguage(false));
  get("language-cancel").addEventListener("click", () => initial ? closePanel() : hideLanguage());
  get("language-save").addEventListener("click", async event => {
    if (!event.isTrusted || picker.hidden) return;
    const language = get("language-list").querySelector("input:checked").value;
    try { await browser.storage.local.set({language}); }
    catch { get("batch-title").textContent = chatLanguages.translator(language)("saveFailed"); return; }
    if (picker.hidden || !panel.open) return;
    code = language;
    hideLanguage();
    if (initial) {
      panel.close();
      launch.tabIndex = 0;
      launch.setAttribute("aria-expanded","false");
      await beginHistory();
    }
  });
  chatLanguages.read().then(value => { if (!panel.open) translate(value); }).catch(()=>translate());
  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function showHistoryNotice() {
    if (!historyNotice) {
      showStatus("");
      return;
    }
    const {key, warnings = []} = historyNotice;
    const names = warnings.map(name => name || t(collectionType));
    const list = new Intl.ListFormat(code).format([...new Set(names)]);
    showStatus(list ? t(key) + " " + t("unavailable",list) : t(key));
  }

  function setScanning(scanning) {
    get("scan-box").hidden = !scanning;
    selection.setAttribute("aria-busy", String(scanning));
    get("refresh").disabled = scanning;
    query.disabled = scanning;
    if (scanning) {
      showStatus("");
      get("scan-count").textContent = t("starting");
      get("scan-label").textContent = t("scanning");
      get("scan-source").hidden = true;
    }
  }

  function counts() {
    get("summary").textContent = t("selected",selected.size,shown.length);
    const action = get("review-button");
    action.disabled = !!loadingJob || !selected.size;
    const count = selected.size;
    let key = "delete";
    if (count === 1) key = nativeX ? "actionPermanentOne" : "actionOne";
    else if (count > 1) key = nativeX ? "actionPermanent" : "action";
    action.textContent = t(key,count);
    const all = get("all");
    all.disabled = !!loadingJob || !shown.length;
    all.checked = shown.length > 0 && count === shown.length;
    all.indeterminate = count > 0 && count < shown.length;
  }

  function describeChat(chat) {
    const text = document.createElement("span");
    text.textContent = chat.title;
    if (chat.sourceName) {
      const source = document.createElement("small");
      source.className = "source";
      source.textContent = chat.sourceName;
      source.title = chat.sourceName;
      text.append(source);
    }
    return text;
  }

  function renderChats() {
    const search = normalize(query.value);
    shown = chats.filter(chat => (!grouped || chat.group === group) && normalize(chat.title + " " + (chat.sourceName || "")).includes(search));
    for (const button of groups.children) {
      const type = button.dataset.group;
      button.setAttribute("aria-pressed", String(type === group));
      button.lastChild.textContent = chats.filter(chat => chat.group === type).length.toLocaleString(code);
      button.disabled = !!loadingJob;
    }
    const rows = shown.map(chat => {
      const {id} = chat;
      const row = document.createElement("li");
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selected.has(id);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selected.add(id);
        else selected.delete(id);
        counts();
      });
      label.append(checkbox, describeChat(chat));
      row.append(label);
      return row;
    });
    get("chats").replaceChildren(...rows);
    get("chats").scrollTop = 0;
    get("hint").hidden = !!loadingJob || shown.length > 0;
    get("hint").textContent = search ? t("noMatch") : chats.length ? t("empty") : t("hint");
    counts();
  }

  async function updateHistory() {
    if (loadingJob || busy || panel.hasAttribute("data-closing")) return;
    const job = {};
    loadingJob = job;
    setScanning(true);
    historyReady = false;
    selected.clear();
    chats = [];
    listedUrl = location.href;
    get("history").hidden = !platform.historyUrl || platform.historyPath.test(location.pathname);
    renderChats();
    const cancelled = () => loadingJob !== job;
    const onCount = count => {
      if (!cancelled()) {
        const label = t(count === 1 ? "foundOne" : "found",count);
        if (get("scan-count").textContent !== label) get("scan-count").textContent = label;
      }
    };
    let notice = null;
    try {
      if (nativeX) panel.dataset.running = "";
      const found = new Map();
      const snapshot = () => chatCollections.collect(found);
      snapshot();
      let result = nativeX ? await grokXHistory.discover(() => {
        if (cancelled() || location.href !== listedUrl) throw new Error("History scan interrupted.");
      }, onCount) : await loadMoreChats(onCount, cancelled, null, snapshot);
      const stopped = () => cancelled() || location.href !== listedUrl;
      if (!nativeX) result = await chatCollections.scan(result, found, job, stopped, ({count,current,total,name}) => {
        if (stopped()) return;
        const notebooks = collectionType === "notebooks";
        const key = current ? (notebooks ? "scanningNotebook" : "scanningProject") :
          (notebooks ? "findingNotebooks" : "findingProjects");
        get("scan-label").textContent = t(key,current,total);
        get("scan-source").textContent = name || "";
        get("scan-source").hidden = !name;
        onCount(count);
      });
      if (location.href !== listedUrl) throw Error("The page changed. Refresh the list.");
      if (!cancelled()) {
        chats = result.chats;
        historyReady = true;
      }
      if (result.note || result.warnings?.length) notice = {key:"partial",warnings:result.warnings};
    } catch (error) {
      const key = location.href !== listedUrl ? "pageChanged" :
        /search field|search in X/.test(error.message) ? "clearSiteSearch" : "scanFailed";
      notice = {key};
    } finally {
      if (!cancelled()) {
        loadingJob = null;
        setScanning(false);
        renderChats();
        historyNotice = notice;
        showHistoryNotice();
        if (nativeX) delete panel.dataset.running;
      }
    }
  }

  function openPanel() {
    if (panel.open || busy || loadingJob) return;
    panel.show();
    launch.tabIndex = -1;
    group = "regular";
    query.value = "";
    launch.setAttribute("aria-expanded", "true");
    get("cancel").focus();
    if (historyReady && listedUrl === location.href) {
      renderChats();
      showHistoryNotice();
    } else {
      updateHistory();
    }
  }

  launch.addEventListener("click", async event => {
    if (!event.isTrusted || panel.open || launch.disabled) return;
    const saved = await chatLanguages.read().catch(() => null);
    if (panel.open || !host.isConnected) return;
    translate(saved);
    if (!saved) return chooseLanguage(true);
    await beginHistory();
  });
  async function beginHistory() {
    if (platform.historyUrl && !platform.historyPath.test(location.pathname)) {
      const fullHistory = [...document.querySelectorAll("a[href]")].some(link =>
        link.origin === location.origin && link.pathname.replace(/\/$/, "") === platform.historyUrl &&
        !link.search && link.closest(platform.sidebar) && !link.closest("article"));
      if (fullHistory) {
        launch.disabled = true;
        try {
          const tabId = await browser.runtime.sendMessage({type:"open-history", tabId:libraryTabId});
          if (Number.isInteger(tabId)) {
            libraryTabId = tabId;
            return;
          }
        } catch { /* Scan the current sidebar if opening the history view failed. */ }
        finally { launch.disabled = false; }
      }
    }
    openPanel();
  }
  if (platform.historyUrl && platform.historyPath.test(location.pathname)) {
    browser.runtime.onMessage.addListener((message, sender) => {
      if (sender.id === browser.runtime.id && message.type === "scan-library" &&
          message.url === location.origin + location.pathname.replace(/\/$/, "")) {
        return chatLanguages.read().then(saved => {
          if (panel.open) return true;
          translate(saved);
          if (saved) openPanel(); else chooseLanguage(true);
          return true;
        });
      }
    });
  }

  async function closePanel() {
    if (busy || panel.hasAttribute("data-closing")) return;
    panel.dataset.closing = "";
    if (!picker.hidden) { picker.hidden = true; translate(code); }
    panel.inert = true;
    loadingJob?.cancel?.();
    loadingJob = null;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await new Promise(resolve => setTimeout(resolve, 160));
    }
    panel.close();
    panel.inert = false;
    delete panel.dataset.closing;
    get("refresh").hidden = false;
    setScanning(false);
    delete panel.dataset.running;
    review.hidden = true;
    selection.hidden = false;
    get("progress-box").hidden = true;
    get("result-actions").hidden = true;
    const result = get("result");
    result.hidden = true;
    result.replaceChildren();
    showStatus("");
    selected.clear();
    reviewed = [];
    shown = [];
    get("chats").replaceChildren();
    get("pending").replaceChildren();
    launch.tabIndex = 0;
    launch.setAttribute("aria-expanded", "false");
    launch.focus();
  }
  get("cancel").addEventListener("click", closePanel);
  get("close").addEventListener("click", closePanel);
  panel.addEventListener("keydown", event => {
    if (event.key !== "Escape" || busy) return;
    event.preventDefault();
    event.stopPropagation();
    if (!picker.hidden && !initial) hideLanguage(); else closePanel();
  });
  get("refresh").addEventListener("click", updateHistory);
  get("all").addEventListener("change", event => {
    selected.clear();
    if (event.target.checked) for (const chat of shown) selected.add(chat.id);
    for (const box of get("chats").querySelectorAll("input")) box.checked = event.target.checked;
    counts();
  });
  get("review-button").addEventListener("click", event => {
    if (!event.isTrusted || busy || loadingJob) return;
    if (!selected.size || location.href !== listedUrl) {
      selected.clear();
      renderChats();
      showStatus(t("pageChanged"));
      return;
    }
    reviewUrl = location.href;
    reviewed = shown.filter(chat => selected.has(chat.id));
    const activeId = platform.path.exec(location.pathname)?.[1];
    // Deleting the open conversation can navigate away from the batch page.
    reviewed.sort((first, second) => Number(first.id === activeId) - Number(second.id === activeId));
    if (nativeX) {
      startBatch();
      return;
    }
    const titles = reviewed.map(chat => {
      const item = document.createElement("li");
      item.append(describeChat(chat));
      return item;
    });
    get("pending").replaceChildren(...titles);
    get("question").textContent = t(reviewed.length === 1 ? "questionOne" : "question",reviewed.length);
    get("refresh").hidden = true;
    if (platform.name === "Gemini") {
      get("question").textContent += " " + t("canvas");
    }
    selection.hidden = true;
    review.hidden = false;
    showStatus("");
    get("back").focus();
  });
  get("back").addEventListener("click", () => {
    review.hidden = true;
    selection.hidden = false;
    get("refresh").hidden = false;
    renderChats();
    get("review-button").focus();
  });
  stop.addEventListener("click", () => {
    halt = true;
    stop.disabled = true;
    showStatus(t("stopping"));
  });

  function setProgress(deleted) {
    const total = reviewed.length;
    get("progress").max = total;
    get("progress").value = deleted;
    get("progress-count").textContent = t("progress",deleted,total);
  }

  async function runBatch(port) {
    let deleted = 0;
    let message = "";
    const session = { dialog: null, removed: new Set() };
    const check = () => {
      if (halt || location.href !== reviewUrl) throw new Error("The batch was interrupted.");
    };
    try {
      for (const chat of reviewed) {
        if (halt || location.href !== reviewUrl) {
          message = t("stopped");
          break;
        }
        showStatus(t("deleting") + " " + t("progress",deleted+1,reviewed.length) + " · " + chat.title);
        try {
          if (nativeX) {
            session.last = deleted + 1 === reviewed.length;
            await grokXHistory.remove(session, chat, check);
            session.removed.add(chat.id);
          } else if (chat.collection) await chatCollections.remove(port,chat,() => halt || location.href !== reviewUrl);
          else await remove(chat, reviewUrl, () => halt);
          selected.delete(chat.id);
          chats = chats.filter(item => item.id !== chat.id);
          deleted += 1;
          setProgress(deleted);
          if (!halt && deleted < reviewed.length) port.postMessage({ progress: deleted });
        } catch (error) {
          if (nativeX && session.removed.size < deleted) {
            deleted = session.removed.size;
            setProgress(deleted);
          }
          let reason = "unverified";
          if (/file deletion|unfamiliar option/.test(error.message)) reason = "files";
          else if (/bulk action|single-chat confirmation|unfamiliar confirmation|individual chat\. Nothing was confirmed/.test(error.message)) reason = "unsafeConfirm";
          else if (/changed|moved|category|belongs in/.test(error.message)) reason = "changed";
          message = halt ? t("stopped") : [t("stoppedAt",chat.title),t(reason),t("check")].join(" ");
          break;
        }
      }
    } finally {
      if (session.dialog) grokXHistory.close(session.dialog);
    }
    return deleted === reviewed.length ? t("complete") : message || t("stopped");
  }

  get("confirm").addEventListener("click", event => {
    if (!event.isTrusted || review.hidden) return;
    startBatch();
  });

  function startBatch() {
    if (busy || reviewed.length === 0) return;
    busy = true;
    halt = false;
    get("refresh").hidden = true;
    selection.hidden = true;
    review.hidden = true;
    // Keep the panel open and let native menus and confirmations run alongside it.
    panel.dataset.running = "";
    setProgress(0);
    get("progress-box").hidden = false;
    get("result-actions").hidden = false;
    stop.hidden = false;
    stop.disabled = false;
    get("close").hidden = true;
    stop.focus();
    let finished = false;
    function finish(outcome) {
      if (finished) return;
      finished = true;
      busy = false;
      stop.hidden = true;
      get("close").hidden = false;
      status.hidden = true;
      const result = get("result");
      result.replaceChildren(document.createTextNode(outcome));
      result.hidden = false;
      get("close").focus();
    }
    try {
      const port = browser.runtime.connect({ name: "chat-batch" });
      let started = false;
      const connectionTimeout = setTimeout(() => {
        finish(t("browserTimeout"));
        port.disconnect();
      }, 4000);
      port.onDisconnect.addListener(() => {
        clearTimeout(connectionTimeout);
        if (finished) return;
        halt = true;
        if (!started) finish(t("stopped")+" "+t("check"));
      });
      port.onMessage.addListener(async ({ acquired, error, collectionReply }) => {
        if (collectionReply) return;
        clearTimeout(connectionTimeout);
        started = acquired;
        try {
          // A long scan for a recycled row may outlive the event page idle timeout.
          const heartbeat = acquired && setInterval(() => {
            try { port.postMessage({ running: true }); } catch { halt = true; }
          }, 12000);
          try {
            finish(error ? t("batchStartFailed") : acquired ? await runBatch(port) : t("batchBusy"));
          } finally { if (heartbeat) clearInterval(heartbeat); }
        } catch {
          finish(t("stopped")+" "+t("check"));
        } finally {
          port.disconnect();
        }
      });
      port.postMessage({ request: true });
    } catch {
      finish(t("batchStartFailed"));
    }
  }
  return () => {
    halt = true;
    loadingJob?.cancel?.();
    loadingJob = null;
    if (panel.open) panel.close();
    theme.disconnect();
    systemDark.removeEventListener("change", applyTheme);
    host.remove();
  };
}
