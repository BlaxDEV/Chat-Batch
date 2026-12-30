const chatCollections = (() => {
  const {dom} = chatHistory;
  const {enabled, normalize, waitFor, unique} = dom;
  const gemini = location.hostname === "gemini.google.com";
  const supported = gemini || ["chatgpt.com", "claude.ai"].includes(location.hostname);
  const noun = gemini ? "notebook" : "project";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const label = node => normalize(node.getAttribute("aria-label") || node.textContent || "");
  const navigation = 'nav, aside, [role="navigation"], [role="complementary"], bard-sidenav, mat-sidenav, #stage-slideover-sidebar, #sidenav-section-content-notebooks, [data-sidebar-section="projects"]';
  const directory = 'main, [role="main"], [data-testid="projects-list"], notebook-list';
  const excluded = 'article, [data-message-id], [data-message-author-role], [role="menu"], [contenteditable="true"]';

  const keyOf = route => route.url.replace(/(\/g\/g-p-[a-f0-9]{32})-[^/]+\/project/i, "$1/project");
  const itemMarker = gemini ? '[data-test-id="notebook"], [data-test-id="notebook-item"]' : '[data-testid="project-item"]';

  function collect(found, index = false) {
    if (!supported) return;
    const inLibrary = location.hostname === "claude.ai" && /^\/(recents|library)/.test(location.pathname);
    const picker = gemini ? "a[href], [data-notebook-id]" : "a[href], [data-project-id]";
    for (const node of document.querySelectorAll(picker)) {
      if (node.closest(excluded)) continue;
      if (index && (!node.closest(directory) || node.closest(navigation))) continue;
      if (!node.closest(navigation) && !((index || inLibrary) && node.closest(directory)) &&
          !node.closest(itemMarker)) continue;
      let href = node.getAttribute("href");
      if (!href) {
        const id = node.dataset.notebookId || node.dataset.projectId;
        if (!id || !/^[\w-]+$/.test(id) || node.querySelector("a[href]")) continue;
        if (gemini) href = "/notebook/" + id;
        else if (location.hostname === "claude.ai") href = "/project/" + id;
        else if (id.startsWith("g-p-")) href = "/g/" + id + "/project";
      }
      if (!href) continue;
      if (!URL.canParse(href, location.href)) continue;
      const route = collectionRoute(location.href, href);
      if (!route || (index && route.index)) continue;
      const name = (node.getAttribute("title") || node.innerText || node.getAttribute("aria-label") || "").trim();
      const key = keyOf(route);
      if (!found.has(key)) found.set(key, {...route, name});
    }
  }

  async function expand(found, stopped, index = false) {
    const header = gemini ? dom.notebookWords : dom.projectWords;
    const more = gemini ? /^(?:show|load|see) more notebooks$|^(?:mostrar|ver|cargar) mas cuadernos$/ :
      /^(?:show|load|see) more projects$|^(?:mostrar|ver|cargar) mas proyectos$/;
    const controls = () => dom.allVisible('button, [role="button"]').filter(node =>
      node.closest(index ? directory : navigation) && !node.closest(excluded + ", a[href]") && enabled(node));
    const button = unique(controls().filter(node => node.matches('[aria-expanded="false"]') && header.test(label(node))));
    if (button && !stopped()) {
      button.click();
      await waitFor(() => stopped() || button.getAttribute("aria-expanded") === "true", 1100);
    }
    collect(found,index);
    while (!stopped()) {
      const load = unique(controls().filter(node => more.test(label(node)) ||
        node.matches('[data-testid="load-more-projects"], [data-test-id="show-more-notebooks"]') ||
        ((index || node.closest(gemini ? "#sidenav-section-content-notebooks" : '[data-sidebar-section="projects"], [data-testid="projects-list"]')) &&
          dom.moreChatsWords.test(label(node)))));
      if (!load) break;
      const count = found.size;
      load.click();
      if (!await waitFor(() => {
        collect(found,index);
        return stopped() || found.size > count;
      }, 2500)) return false;
    }
    return true;
  }

  async function readIndex(stopped) {
    const found = new Map();
    const empty = () => [...document.querySelectorAll(directory)].some(node =>
      /^(?:no projects yet|no notebooks yet|no projects|no notebooks|no hay proyectos|no hay cuadernos)[.!]?$/.test(normalize(node.innerText || "")));
    const read = () => {
      collect(found,true);
      return found.size || empty() || stopped();
    };
    await waitFor(read, 4000);
    let complete = await expand(found, stopped, true);
    const root = document.querySelector(directory);
    if (root) {
      const boxes = [root, ...root.querySelectorAll("div,section,ul")].filter(box =>
        box.clientHeight && box.scrollHeight > box.clientHeight + 2 &&
        /auto|scroll/.test(getComputedStyle(box).overflowY) && box.querySelector("a[href]"));
      boxes.push(document.scrollingElement);
      for (const box of boxes) {
        while (!stopped() && box.scrollTop + box.clientHeight < box.scrollHeight - 2) {
          const before = box.scrollTop;
          box.scrollBy({top:Math.max(1,box.clientHeight * .75), behavior:"instant"});
          await wait(box.scrollTop + box.clientHeight >= box.scrollHeight - 2 ? 850 : 160);
          read();
          if (before === box.scrollTop) { complete = false; break; }
        }
      }
      const next = () => unique(dom.allVisible('button, [role="button"]',root).filter(node =>
        enabled(node) && dom.nextPage.test(label(node))));
      while (!stopped() && next()) {
        const count = found.size;
        next().click();
        if (!await waitFor(() => { read(); return stopped() || found.size > count; },4000)) {
          complete = false;
          break;
        }
      }
    }
    return {links:[...found.values()], partial:!complete || (!found.size && !empty())};
  }

  async function serve(message, route) {
    const start = location.href;
    const stopped = () => location.href !== start;
    if (route.index) return readIndex(stopped);
    chatHistory.restrictToCollection();
    // Some sites first display the source/files tab. Only switch the
    // collection's own chat tab, never click a conversation or a file.
    const tab = () => unique(dom.allVisible('[role="tab"]').filter(node =>
      node.closest(directory + ", notebook-page") && !node.closest(excluded) &&
      (node.matches('[data-testid="chats-tab"],[data-test-id="chats-tab"]') ||
       dom.chatTabs.test(label(node).replace(/\s*\(?\d+\)?$/, "")))));
    const empty = () => [...document.querySelectorAll(directory + ", notebook-page")].some(root =>
      /^(?:no chats yet|no conversations yet|no chats|no conversations|no hay chats|sin conversaciones|aun no hay conversaciones)[.!]?$/.test(normalize(root.innerText || "")));
    await waitFor(() => stopped() || tab() || chatHistory.entries().length || empty(), 3000);
    const chatsTab = tab();
    if (!stopped() && chatsTab && chatsTab.getAttribute("aria-selected") === "false") chatsTab.click();
    if (stopped()) throw Error("The collection changed.");
    if (message.type === "collection-delete") {
      const chat = message.chat;
      if (!chat?.id || chat.id.startsWith("gemini-row:") || ![route.group,"pinned"].includes(chat.group))
        throw Error("This chat could not be identified safely.");
      await chatHistory.remove(chat, start, stopped);
      return {deleted:chat.id};
    }
    if (empty() && !chatHistory.entries().length) return {chats:[]};
    const result = await chatHistory.loadMoreChats(null, stopped);
    const stable = result.chats.filter(chat => !chat.id.startsWith("gemini-row:"));
    return {
      chats:stable.map(({id,title,group}) => ({id,title,group})),
      partial:!!result.note || stable.length !== result.chats.length || (!empty() && !stable.length)
    };
  }

  if (supported) browser.runtime.onMessage.addListener((message, sender) => {
    if (sender.id !== browser.runtime.id || !["collection-ready","collection-read","collection-delete"].includes(message.type)) return;
    const route = collectionRoute(location.href, location.href);
    const match = route && route.url === message.url;
    if (message.type === "collection-ready") return Promise.resolve(match ? "ready" : "redirect");
    if (!match) return Promise.resolve({error:"Collection changed."});
    return serve(message,route).catch(error => ({error:error.message}));
  });

  let sequence = 0;
  function request(port, url, chat, stopped) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const monitor = stopped && setInterval(() => {
        if (stopped()) { lost(); port.disconnect(); }
      },120);
      const lost = () => { clear(); reject(Error("Collection tab disconnected.")); };
      const response = reply => {
        if (reply.collectionReply !== id) return;
        clear();
        if (reply.error) reject(Error(reply.error));
        else resolve(reply.result);
      };
      function clear() {
        if (monitor) clearInterval(monitor);
        port.onMessage.removeListener(response);
        port.onDisconnect.removeListener(lost);
      }
      port.onMessage.addListener(response);
      port.onDisconnect.addListener(lost);
      try { port.postMessage({collectionRequest:id, url, chat}); } catch { lost(); }
    });
  }

  async function scan(result, found, job, stopped, progress) {
    if (!supported || stopped()) return result;
    const merged = new Map(result.chats.map(chat => [chat.id,chat]));
    const warnings = [];
    if (!await expand(found,stopped)) warnings.push("");
    // Claude's sidebar can list just the pinned projects.
    if (location.hostname === "claude.ai") {
      const directoryRoute = collectionRoute(location.href,"/projects");
      found.set(directoryRoute.url,{...directoryRoute,name:""});
    }
    for (const node of dom.allVisible(itemMarker)) {
      if (node.closest(navigation) && !node.closest("a[href], [data-notebook-id], [data-project-id]") &&
          !node.querySelector("a[href], [data-notebook-id], [data-project-id]")) warnings.push(node.innerText.trim());
    }
    const current = collectionRoute(location.href, location.href);
    if (current?.index) found.set(current.url,{...current,name:""});
    if (current && !current.index) found.set(keyOf(current),{...current,name:document.querySelector("main h1")?.innerText || ""});
    if (stopped() || (!found.size && !warnings.length)) return result;
    const port = browser.runtime.connect({name:"collection-scan"});
    let cancel;
    const cancelled = new Promise(resolve => { cancel = () => resolve(null); });
    const heartbeat = setInterval(() => {
      if (stopped()) job.cancel?.();
      else try { port.postMessage({running:true}); } catch { cancel(); }
    }, 500);
    job.cancel = () => { cancel(); port.disconnect(); };
    const visit = async item => {
      try {
        const reply = await Promise.race([request(port,item.url),cancelled]);
        if (!reply || reply.partial) warnings.push(item.name);
        return reply;
      } catch { warnings.push(item.name); return null; }
    };
    try {
      for (const index of [...found.values()].filter(item => item.index)) {
        if (stopped()) break;
        progress({count:merged.size});
        const page = await visit(index);
        for (const item of page?.links || []) if (!found.has(keyOf(item))) found.set(keyOf(item),item);
      }
      const items = [...new Map([...found.values()].filter(item => !item.index).map(item => [item.url,item])).values()];
      for (const [i,item] of items.entries()) {
        if (stopped()) break;
        progress({count:merged.size, current:i+1, total:items.length, name:item.name});
        const page = await visit(item);
        for (const chat of page?.chats || []) {
          const prior = merged.get(chat.id);
          if (prior?.group === "pinned" && chat.group !== "pinned") {
            prior.sourceName ||= item.name;
            continue;
          }
          if (prior?.collection && chat.group !== "pinned") continue;
          merged.set(chat.id,{...chat, collection:item.url, sourceName:item.name});
        }
      }
    } finally {
      clearInterval(heartbeat);
      job.cancel = null;
      port.disconnect();
    }
    return {...result, chats:[...merged.values()], warnings:[...new Set(warnings)]};
  }

  async function remove(port, chat, stopped) {
    const {id,title,group,collection} = chat;
    const reply = await request(port,collection,{id,title,group},stopped);
    if (reply?.deleted !== id) throw Error("Could not verify removal in this " + noun + ".");
  }
  return {scan, collect, remove};
})();
