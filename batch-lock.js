const activeBatches = new Set();

browser.runtime.onConnect.addListener(port => {
  if (port.name === "collection-scan") return collectionSession(port, false);
  if (port.name !== "chat-batch") return;
  let requested = false;
  port.onMessage.addListener(message => {
    // Progress messages keep the background page active for this batch only.
    if (requested || message?.request !== true) return;
    requested = true;
    const url = port.sender?.url || port.sender?.tab?.url;
    if (!url) {
      port.postMessage({ error: "Could not identify this tab." });
      return;
    }
    const origin = new URL(url).origin;
    const acquired = !activeBatches.has(origin);
    if (acquired) {
      activeBatches.add(origin);
      collectionSession(port, true);
      port.onDisconnect.addListener(() => activeBatches.delete(origin));
    }
    port.postMessage({ acquired });
  });
});

// Open only the native history view, in the same browser window. Never forward
// a selection or deletion across tabs. Keep the original draft and tab intact.
const libraries = new Map([
  ["https://claude.ai", "/recents"],
  ["https://grok.com", "/history"]
]);
browser.runtime.onMessage.addListener((message, sender) => {
  if ((sender.frameId ?? 0) !== 0 || !sender.url) return;
  const source = new URL(sender.url);
  const path = libraries.get(source.origin);
  if (!path) return;
  const url = source.origin + path;
  if (message.type === "open-history" && source.pathname !== path) {
    if (sender.tab?.cookieStoreId && !["firefox-default", "firefox-private"].includes(sender.tab.cookieStoreId)) {
      return Promise.resolve(false);
    }
    return (async () => {
      const notify = tabId => browser.tabs.sendMessage(tabId, {type:"scan-library", url}, {frameId:0});
      if (Number.isInteger(message.tabId)) {
        const reopened = await notify(message.tabId).catch(() => false);
        if (reopened) {
          const focused = await browser.tabs.update(message.tabId, {active:true}).catch(() => null);
          if (focused) return focused.id;
        }
      }
      const tab = await browser.tabs.create({url, active:true, ...(sender.tab ? {windowId:sender.tab.windowId} : {})});
      // Some Zen profiles omit sender.tab. Address only the tab obtained from create.
      (async () => {
        for (let attempt = 0; attempt < 60; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 250));
          if (await notify(tab.id).catch(() => false)) return;
        }
      })();
      return tab.id;
    })().catch(() => false);
  }
});

// Each port owns only its own temporary tabs. A scan cannot submit deletes.
// The deletion channel is attached only after acquiring the per-site batch lock.
function collectionSession(port, deleting) {
  const source = port.sender?.url;
  const owner = port.sender?.tab;
  if (!source || (port.sender.frameId ?? 0) !== 0) return;
  let current, closed = false, working = false;
  const close = async () => {
    const tab = current;
    current = null;
    if (tab) await browser.tabs.remove(tab.id).catch(() => {});
  };
  port.onDisconnect.addListener(() => { closed = true; close(); });
  port.onMessage.addListener(async message => {
    if (!message?.collectionRequest || working || closed) return;
    working = true;
    const reply = {collectionReply:message.collectionRequest};
    try {
      const route = collectionRoute(source, message.url);
      if (!route || route.url !== message.url || deleting !== !!message.chat || (route.index && deleting))
        throw Error("Invalid collection request.");
      if (owner?.cookieStoreId && !["firefox-default","firefox-private"].includes(owner.cookieStoreId))
        throw Error("Cannot safely open this container in another tab.");
      if (current?.url !== route.url) {
        await close();
        if (closed) return;
        const tab = await browser.tabs.create({url:route.url, active:false, ...(owner ? {windowId:owner.windowId} : {})});
        current = {id:tab.id, url:route.url};
        if (closed) return await close();
      }
      const send = (type, payload={}) => browser.tabs.sendMessage(current.id, {type, url:route.url, ...payload}, {frameId:0});
      let ready = false;
      for (let attempt = 0; !closed && attempt < 60; attempt++) {
        const state = await send("collection-ready").catch(() => null);
        if (state === "ready") { ready = true; break; }
        if (state === "redirect") break;
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      if (!ready || closed) throw Error("Could not open the requested collection.");
      // Only the readiness check is retryable, never the operation itself.
      let timeout;
      try {
        reply.result = await Promise.race([
          send(deleting ? "collection-delete" : "collection-read", {chat:message.chat}),
          new Promise((_, reject) => { timeout = setTimeout(() => reject(Error("Collection timed out.")), 120000); })
        ]);
        if (!reply.result || reply.result.error) throw Error(reply.result?.error || "Collection unavailable.");
      } finally { clearTimeout(timeout); }
    } catch (error) {
      reply.error = error.message;
    } finally {
      if (!deleting || reply.error || closed) await close();
      working = false;
      if (!closed) port.postMessage(reply);
    }
  });
}
