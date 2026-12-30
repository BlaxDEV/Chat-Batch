const message = document.getElementById("message");
const manifest = browser.runtime.getManifest();
const origins = manifest.permissions.filter(item => item.startsWith("https://"));

(async () => {
  const code = await chatLanguages.read() || "en-US";
  const t = chatLanguages.translator(code);
  document.documentElement.lang = code;
  document.getElementById("intro").textContent = t("popup");
  const granted = await browser.permissions.contains({origins});
  message.textContent = "v" + manifest.version + " · " + t(granted ? "granted" : "restricted", origins.length);
})().catch(() => { message.textContent = "v" + manifest.version; });
