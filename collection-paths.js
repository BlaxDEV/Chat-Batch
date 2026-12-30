// Shared by the tab owner and the content script. Never follow arbitrary
// links from a chat, change Google account, or navigate to a share/invite URL.
function collectionRoute(source, href) {
  const from = new URL(source);
  const url = new URL(href, from);
  if (url.origin !== from.origin || url.username || url.password) return null;
  let path = url.pathname.replace(/\/$/, "");
  let index = false;
  let group = "projects";
  let search = "";
  if (from.origin === "https://gemini.google.com") {
    group = "notebooks";
    const prefix = from.pathname.match(/^\/u\/\d+(?=\/)/)?.[0] || "";
    const account = path.match(/^\/u\/\d+(?=\/)/)?.[0];
    if (account && account !== prefix) return null;
    if (account) path = path.slice(account.length);
    index = path === "/notebooks";
    if (!index && !/^\/notebooks?\/[\w-]+$/.test(path)) return null;
    path = prefix + path;
    const auth = from.searchParams.get("authuser");
    if (url.searchParams.has("authuser") && url.searchParams.get("authuser") !== auth) return null;
    if (auth) search = "?" + new URLSearchParams({authuser:auth});
  } else if (from.origin === "https://claude.ai") {
    index = path === "/projects";
    if (!index && !/^\/project\/[\w-]+$/.test(path)) return null;
  } else if (from.origin === "https://chatgpt.com") {
    index = path === "/projects";
    if (!index && !/^\/g\/g-p-[\w-]+\/project$/.test(path)) return null;
  } else return null;
  if (/\/(?:new|create|join|invite|share|settings)$/i.test(path)) return null;
  return {url:from.origin + path + search, index, group};
}
