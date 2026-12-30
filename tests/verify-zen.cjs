// Node 24, Zen and geckodriver on PATH (or set GECKODRIVER and ZEN_BINARY).
// node tests/verify-zen.cjs [file.xpi] [case-regex]
// A fresh profile with intercepted test pages only. Never use a logged-in profile.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { createServer } = require("node:net");
const path = require("node:path");

const localized = [
  ["ja","ピン留め","もっと見る"],["fr","Épinglées","Afficher plus"],["it","Fissate","Mostra altro"],
  ["de","Angeheftet","Mehr anzeigen"],["pt","Fixados","Mostrar mais"],["ru","Закреплённые","Показать ещё"],
  ["zh","已置顶","加载更多"],["en","Pinned","Show more"],["es","Fijados","Mostrar más"],
  ["ko","고정됨","더보기"]
];
const panelLocales = [
  ["en-US","Search by title","Delete 1 chat","Deletion complete."],
  ["es-ES","Buscar por título","Eliminar un chat","Eliminación completada."],
  ["de-DE","Nach Titel suchen","Einen Chat löschen","Löschen abgeschlossen."],
  ["fr-FR","Rechercher par titre","Supprimer une discussion","Suppression terminée."],
  ["it-IT","Cerca per titolo","Elimina una conversazione","Eliminazione completata."],
  ["ja-JP","タイトルで検索","チャットを1件削除","削除が完了しました。"],
  ["pt-BR","Buscar por título","Excluir uma conversa","Exclusão concluída."],
  ["ru-RU","Поиск по названию","Удалить один чат","Удаление завершено."],
  ["zh-CN","按标题搜索","删除 1 个聊天","删除完成。"]
];
const cases = [
  ...panelLocales.map(([code]) => ({mode:"panel-"+code,url:"https://chatgpt.com/?panel="+code})),
  ...localized.map(([id]) => ({mode:"locale-"+id,url:"https://chatgpt.com/?locale="+id})),
  {mode:"locale-x",url:"https://x.com/i/grok?test=localized"},
  ...["gemini","claude","gpt","cancel","partial","changed"].map(site => ({
    url:"https://"+(site==="gemini"?"gemini.google.com/u/1/app":site==="claude"?"claude.ai/recents":"chatgpt.com/")+"?collections="+site,
    mode:"collect-"+site
  })),
  ...["gemini","gemini-notebook","gemini-stale","gemini-pinned","gemini-reject","gemini-menu-pin","gemini-cancel","claude-groups","ds-groups"].map(mode => {
    const site = mode.startsWith("gemini") ? "gemini.google.com/u/1/app" : mode==="ds-groups" ? "chat.deepseek.com/" : "claude.ai/recents";
    return {url:"https://"+site+"?test="+mode,mode,groupTest:true,label:mode.split("-")[0]};
  }),
  ...["ds-hover", "ds-motion", "ds-files", "ds-bulk", "ds-rollback"].map(mode => ({
    url: "https://chat.deepseek.com/?test=" + mode, prefix: "/a/chat/s/", region: "div", mode, label: "DeepSeek"
  })),
  ...["files-async", "files-stuck", "files-reset", "files-unknown", "files-stop", "files-disappear"].map(mode => ({
    url: "https://chatgpt.com/?test=" + mode, prefix: "/c/", region: "nav", mode, label: "ChatGPT"
  })),
  {url:"https://claude.ai/new",prefix:"/chat/",region:"nav",mode:"library",label:"Claude"},
  {url:"https://chatgpt.com/?test=groups",prefix:"/c/",region:"nav",mode:"groups",label:"ChatGPT"},
  ...[["chatgpt.com/","/c/","ChatGPT"],["grok.com/history","/c/","Grok"],
      ["claude.ai/recents","/chat/","Claude"],["chat.deepseek.com/","/a/chat/s/","DeepSeek"],
      ["gemini.google.com/u/1/app","/u/1/app/","Gemini"]]
    .map(([host,prefix,label],i) => ({url:"https://"+host+"?test=long",prefix,region:"nav",mode:"long"+i,label})),
  { url: "https://chat.deepseek.com/", prefix: "/a/chat/s/", region: "aside", mode: "deepseek", label: "DeepSeek" },
  ...["x-native", "x-stop", "x-en", "x-native-68", "x-rename", "x-rollback"].map(mode => ({
    url: "https://x.com/i/grok?test=" + mode, prefix: "/i/grok/c/", region: "main", mode, label: "Grok on X"
  })),
  { url: "https://chatgpt.com/", prefix: "/c/", region: "nav", mode: "pointer", label: "ChatGPT" },
  { url: "https://claude.ai/recents", prefix: "/chat/", region: "main", mode: "menu", label: "Claude" },
  { url: "https://grok.com/history", prefix: "/c/", region: "main", mode: "direct", label: "Grok" },
  { url: "https://grok.com/", prefix: "/c/", region: "div", mode: "linkless", label: "Grok" },
  { url: "https://x.com/i/grok", prefix: "/i/grok/c/", region: "main", mode: "x", label: "Grok on X" },
  { url: "https://x.com/i/grok?test=inline-icons", prefix: "/i/grok/c/", region: "main", mode: "x-inline-icons", label: "Grok on X" },
  { url: "https://x.com/i/grok?test=direct", prefix: "/i/grok/c/", region: "main", mode: "x-direct", label: "Grok on X" },
  { url: "https://x.com/i/grok?test=all", prefix: "/i/grok/c/", region: "main", mode: "x-all", label: "Grok on X" },
  { url: "https://x.com/i/grok?test=unknown", prefix: "/i/grok/c/", region: "main", mode: "unknown", label: "Grok on X" }
];

function nativeFixture(mode) {
  return '<!doctype html><html><body><main><button aria-label="Buscar chats">Buscar</button>' +
    '<aside><a href="/i/grok/c/sidebar-only">Solo en la barra lateral</a></aside></main>' +
    '<script nonce="fixture">(' + ((mode) => {
      const ids = Array.from({length:mode==="x-native-68"?68:5}, (_,i)=>i+1);
      const native = ["x-native","x-stop","x-en","x-native-68","x-rename","x-rollback"].includes(mode);
      let opening = 0;
      let visibleCount = mode==="x-native-68" ? 68 : 3;
      window.removed = [];
      window.filesDeleted = [];
      window.nativeConfirms = 0;
      window.nativeCancels = 0;
      function paint(history) {
        const list = document.createElement("ul");
        for (const id of ids.slice(0, visibleCount)) {
          const row = document.createElement("li");
          const title = id < 3 ? "Título repetido" : "Chat " + id;
          row.innerHTML = '<a href="/i/grok/c/chat-' + id + '">' + title + '</a>' +
            '<a aria-label="Nueva pestaña" href="/i/grok/c/chat-' + id + '"></a>' +
            (mode === "unknown" && opening > 1 && id === 1 ? "" :
              '<button class="native-delete" aria-label="Eliminar">🗑</button>');
          if (native) {
            const actions = document.createElement("div");
            actions.innerHTML = '<span>21 may</span><div><button aria-label="Fijar"></button>' +
              '<a href="/i/grok/c/chat-' + id + '" aria-label="Nueva pestaña">↗</a>' +
              '<button aria-label="Cambiar nombre"></button>' +
              '<button aria-label="Eliminar"><svg aria-hidden="true"><path d="M1 1h8"/></svg></button></div>';
            row.querySelector("a + a").remove();
            row.querySelector("button").replaceWith(actions);
          }
          const control = row.querySelector('button[aria-label="Eliminar"]');
          if (control) control.onclick = () => {
            const erase = () => {
              ids.splice(ids.indexOf(id), 1);
              window.removed.push(id);
              paint(history);
            };
            if (native) {
              const actions = control.parentNode.parentNode;
              const pair = document.createElement("div");
              const label = mode==="x-rename"?"Guardar":"Eliminar";
              pair.innerHTML = '<button aria-label="Cancelar"><svg aria-hidden="true"></svg></button>' +
                '<button aria-label="'+label+'"><svg aria-hidden="true"></svg></button>';
              const [cancel, confirm] = pair.children;
              if (mode === "x-en") {
                cancel.setAttribute("aria-label", "Cancel");
                confirm.setAttribute("aria-label", "Delete");
              }
              cancel.onclick = () => { window.nativeCancels++; pair.replaceWith(actions); };
              confirm.onclick = () => {
                window.nativeConfirms++;
                pair.replaceWith(actions);
                setTimeout(() => {
                  if (mode === "x-rollback") {
                    row.remove();
                    setTimeout(() => paint(history), 260);
                  } else erase();
                }, 225);
              };
              window.pending = true;
              setTimeout(() => actions.replaceWith(pair), mode === "x-stop" ? 1800 : 40);
              return;
            }
            if (mode === "x-direct") {
              erase();
              return;
            }
            if (mode === "x-inline-icons" || mode === "x-all") {
              const pair = document.createElement("span");
              if (mode === "x-inline-icons") {
                const label = document.createElement("span");
                label.textContent = title;
                row.querySelector("a").replaceWith(label);
                row.querySelector("a").remove();
                pair.innerHTML =
                  '<span><button><svg width="16" height="16"><path d="M5 5l6 6m0-6l-6 6"/></svg></button></span>' +
                  '<span><button><svg width="16" height="16"><path d="M4 8l3 3 5-5"/></svg></button></span>';
              } else {
                pair.innerHTML = '<button aria-label="Cancelar eliminación">×</button>' +
                  '<button aria-label="Confirmar eliminación">✓</button>';
              }
              const [cancel, confirm] = pair.querySelectorAll("button");
              cancel.onclick = () => { window.nativeCancels++; pair.replaceWith(control); };
              confirm.onclick = () => { window.nativeConfirms++; erase(); };
              control.replaceWith(pair);
              return;
            }
            const confirmation = document.createElement("div");
            confirmation.dataset.testid = "confirmationSheetDialog";
            confirmation.innerHTML = "<h2>¿Eliminar esta conversación?</h2><button>Cancelar</button><button>Eliminar</button>";
            document.body.append(confirmation);
            confirmation.lastChild.onclick = () => {
              window.nativeConfirms++;
              confirmation.remove();
              erase();
            };
          };
          list.append(row);
        }
        if (ids.length === 0 && mode !== "x-all") list.innerHTML = "<p>No hay conversaciones</p>";
        if (ids.length > visibleCount) {
          const more = document.createElement("button");
          more.textContent = "Mostrar más";
          more.onclick = () => { visibleCount += 2; paint(history); };
          list.append(more);
        }
        history.querySelector("ul")?.remove();
        history.append(list);
      }
      document.querySelector('[aria-label="Buscar chats"]').onclick = () => {
        opening++;
        visibleCount = mode==="x-native-68" ? 68 : 3;
        const history = document.createElement("section");
        history.setAttribute("role", "dialog");
        history.innerHTML = '<h2>Historia</h2><button aria-label="Cerrar">Cerrar</button>' +
          '<input placeholder="Buscar en conversaciones">';
        history.querySelector("button").onclick = () => history.remove();
        document.body.append(history);
        paint(history);
      };
    }).toString() + ')(' + JSON.stringify(mode) + ');</script></body></html>';
}

function deepSeekFixture(mode) {
  return '<!doctype html><body><div id="list"></div><script nonce="fixture">(' +
    ((mode) => {
      window.removed = [];
      window.filesDeleted = [];
      window.menuOpens = [];
      const list = document.querySelector("#list");
      function mount(id) {
        const link = document.createElement("a");
        link.href = "/a/chat/s/old-" + id;
        link.innerHTML = '<span>Chat ' + id + '</span><div><div role="button" tabindex="0" class="ds-button ds-button--icon"><svg width="16" height="16"></svg></div></div>';
        const trigger = link.querySelector('[role="button"]');
        if (mode === "ds-hover") trigger.parentElement.style.display = "none";
        list.append(link);
        trigger.onclick = event => {
          event.preventDefault();
          window.menuOpens.push(id);
          const menu = document.createElement("div");
          menu.className = "ds-dropdown-menu";
          menu.innerHTML = '<div class="ds-dropdown-menu-option">Cambiar nombre</div>' +
            '<div class="ds-dropdown-menu-option ds-dropdown-menu-option--error"><div class="ds-dropdown-menu-option__label">Eliminar</div></div>';
          document.body.append(menu);
          menu.lastChild.onclick = () => {
            setTimeout(() => menu.remove(), 230);
            const modal = document.createElement("div");
            modal.className = "ds-modal-content";
            modal.setAttribute("role", "dialog");
            modal.innerHTML = '<div class="ds-modal-content__title">' +
              (mode === "ds-bulk" ? "¿Eliminar todos los chats?" : "Este chat no se podrá recuperar.") +
              '</div><div class="ds-modal-content__footer"><div class="ds-modal-content__button-group"><div role="button" class="ds-button">Cancelar</div></div></div>';
            const confirm = document.createElement("div");
            confirm.className = "ds-button ds-button--error";
            confirm.setAttribute("role","button");
            confirm.textContent = "Eliminar chat";
            let checked = mode === "ds-files";
            if (checked) {
              const option = document.createElement("button");
              option.setAttribute("role","checkbox");
              option.setAttribute("aria-checked","true");
              option.textContent = "Eliminar también los archivos";
              option.onclick = () => setTimeout(() => {
                checked = false;
                option.setAttribute("aria-checked","false");
              },120);
              modal.prepend(option);
            }
            document.body.append(modal);
            const showConfirm = () => modal.querySelector(".ds-modal-content__button-group").append(confirm);
            if (mode === "ds-motion") setTimeout(showConfirm, 155);
            else showConfirm();
            confirm.onclick = () => {
              if (checked) window.filesDeleted.push(id);
              modal.remove();
              link.remove();
              if (mode === "ds-rollback") setTimeout(() => list.prepend(link), 160);
              else window.removed.push(id);
            };
          };
        };
      }
      [1,2,3].forEach(mount);
    }).toString() + ')(' + JSON.stringify(mode) + ');</script></body>';
}

function groupedFixture(mode) {
  return '<!doctype html><body><aside></aside><main></main><script nonce="fixture">('+
    ((mode) => {
      const gem = mode.startsWith("gemini");
      const ds = mode==="ds-groups";
      const nav = document.querySelector("aside");
      const main = document.querySelector("main");
      window.removed = [];
      window.opened = [];
      function add(parent,id,group) {
        const row = document.createElement(gem?"gem-nav-list-item":"div");
        row.dataset.fixtureId = id;
        if (gem) row.dataset.testId = "conversation";
        else row.dataset.row = id;
        const href=(gem?"/u/1/app/":ds?"/a/chat/s/":"/chat/")+id;
        const title = id===1 ? "Pinned" : "Example chat "+id;
        const link = document.createElement(gem && id === 2?"span":"a");
        if(link.tagName==="A") link.href=href;
        link.className="title-text";
        link.textContent=title;
        row.append(link);
        if (gem && group==="pinned") row.insertAdjacentHTML("beforeend",mode==="gemini-pinned"?'<mat-icon fonticon="keep"></mat-icon>':'<mat-icon fonticon="push_pin">push_pin</mat-icon>');
        if(!gem && !ds && group==="project") row.insertAdjacentHTML("beforeend",'<a href="/project/xyz">Design project</a>');
        const button=document.createElement("button");
        button.setAttribute("aria-haspopup","menu");
        button.textContent="⋯";
        row.append(button);
        parent.append(row);
        button.onclick=()=>{
          window.opened.push(id);
          const menu=document.createElement("div");
          menu.setAttribute("role","menu");
          const action=group==="pinned"||mode==="gemini-menu-pin"?"Unpin":group==="project"?"Remove from project":group==="notebook"?"Remove from notebook":"Pin";
          menu.innerHTML='<button role="menuitem">'+action+'</button><button role="menuitem" data-test-id="delete-button">Delete</button>';
          document.body.append(menu);
          menu.lastChild.onclick=()=>{
            menu.remove();
            const dialog=document.createElement(gem?"mat-dialog-container":"div");
            dialog.setAttribute("role","dialog");
            const title=mode==="gemini-reject"?"Delete notebook?":id===1?"¿Eliminar conversación?":"Delete chat?";
            dialog.innerHTML='<h2>'+title+'</h2><button>Cancel</button><button>Eliminar</button>';
            document.body.append(dialog);
            dialog.lastChild.onclick=()=>{
              window.removed.push(id);
              dialog.remove();
              row.remove();
              if (mode!=="gemini-stale") {
                for (const duplicate of document.querySelectorAll("[data-fixture-id]"))
                  if (duplicate.dataset.fixtureId===String(id)) duplicate.remove();
              }
            };
          };
        };
      }
      if(gem){
        nav.innerHTML='<div id="sidenav-section-content-notebooks"><gem-nav-list-item data-test-id="notebook"><a href="/notebook/xyz">Notebook</a><button>More</button></gem-nav-list-item></div><conversations-list></conversations-list>';
        const list=nav.querySelector("conversations-list");
        if (mode==="gemini-pinned") list.className="conversation-items-container";
        add(list,1);add(list,2);add(list,3,"pinned");
        add(nav.firstChild,3,"notebook");
        add(nav.firstChild,4,"notebook");
        add(list,4);
      } else if (ds) {
        nav.innerHTML='<div><div><span>Fijado</span></div><div><div id="pins"></div></div></div><div id="recent"><div>Hoy</div></div>';
        add(nav.querySelector("#pins"),3,"pinned");
        add(nav.querySelector("#recent"),1);add(nav.querySelector("#recent"),2);
      } else {
        nav.innerHTML='<section><h3>Starred</h3></section>';
        add(nav.firstChild,3,"pinned");
        add(main,1);add(main,2);add(main,3);add(main,4,"project");
      }
    }).toString()+')('+JSON.stringify(mode)+');</script></body>';
}

function collectionFixture(mode) {
  const gem=mode==="collect-gemini", claude=mode==="collect-claude";
  const path=gem?"/notebook/alpha":claude?"/project/alpha":"/g/g-p-alpha/project";
  const link=gem?"/u/1/app/":claude?"/chat/":"/c/";
  const extra=mode==="collect-partial"?'<a href="/g/g-p-broken/project">Unavailable</a>':"";
  return '<!doctype html><aside><a href="'+path+'">Alpha</a>'+extra+
    '<a href="'+link+'common">Shared</a><a href="'+link+'ordinary">Ordinary</a>'+
    '<a href="https://example.invalid/project/evil">Unrelated</a></aside>'+
    '<main><textarea>unsent draft</textarea><article><a href="/g/g-p-injected/project">Untrusted</a></article></main>'+
    '<script nonce="fixture">localStorage.clear();localStorage.mode='+JSON.stringify(mode)+'</script>';
}

function collectionPage(url) {
  const path = new URL(url).pathname;
  if (path==="/projects") return '<main><a href="/project/alpha">Alpha</a><a href="/project/beta">Beta</a></main><script nonce="fixture">if(localStorage.mode!=="collect-claude")document.querySelector("main").textContent="No projects yet"</script>';
  if(!/^\/(u\/1\/notebook|project|g\/g-p-(alpha|broken)\/project)/.test(path)) return "";
  if(path.includes("broken")) return '<script nonce="fixture">history.replaceState(null,"","/login")</script>';
  if(path.endsWith("/xyz")) return '<main>No chats yet</main>';
  return '<!doctype html><body><aside></aside><main><button role="tab" aria-selected="false">Chats</button></main><script nonce="fixture">('+(()=>{
    const gem=location.hostname==="gemini.google.com";
    const claude=location.hostname==="claude.ai";
    const prefix=gem?"/u/1/app/":claude?"/chat/":"/g/g-p-alpha/c/";
    const main=document.querySelector("main"), tab=main.firstChild;
    const beta=location.pathname.endsWith("beta");
    localStorage.opens=Number(localStorage.opens||0)+1;
    document.querySelector("aside").innerHTML='<a href="'+prefix+'ignore">Ignore this sidebar</a>';
    function add(id,title,pin=false) {
      const row=document.createElement("div");
      row.dataset.row=id;
      if(gem) row.dataset.testId="conversation";
      if(pin) row.dataset.pinned="true";
      row.innerHTML='<a class="title-text" href="'+prefix+id+'">'+title+'</a><button aria-haspopup="menu">More</button>';
      main.append(row);
      row.lastChild.onclick=()=>{
        const menu=document.createElement("div");
        menu.setAttribute("role","menu");
        menu.innerHTML='<button role="menuitem">Delete</button>';
        document.body.append(menu);
        menu.firstChild.onclick=()=>{
          menu.remove();
          const dialog=document.createElement("div");
          dialog.setAttribute("role","dialog");
          dialog.innerHTML='<h2>Delete chat?</h2><button>Delete</button>';
          document.body.append(dialog);
          dialog.lastChild.onclick=()=>{
            localStorage.removed=(localStorage.removed||"")+id+",";
            dialog.remove();row.remove();
          };
        };
      };
    }
    tab.onclick=()=>{
      tab.setAttribute("aria-selected","true");
      if(beta) return add("beta","Second project");
      add("common","Shared");
      add("only",localStorage.mode==="collect-changed" && Number(localStorage.opens)>1?"Renamed":"Only here");
      add("fixed","Pinned here",true);
    };
  }).toString()+')()</script></body>';
}

function fixture({ prefix, region, mode, groupTest }) {
  if (mode.startsWith("panel-")) return fixture({prefix:"/c/",region:"nav",mode:"pointer"});
  if (mode==="locale-x") return nativeFixture("x-native").replaceAll("Buscar chats","チャットを検索")
    .replaceAll("Buscar en conversaciones","チャットを検索").replaceAll("Mostrar más","もっと見る")
    .replaceAll("Eliminar","削除").replaceAll("Cerrar","閉じる");
  if (mode.startsWith("locale-")) {
    const [lang,pin,more]=localized.find(([id])=>mode==="locale-"+id);
    return '<html lang="'+lang+'"><body><nav><section '+(lang==="ko"?'data-sidebar-section="pinned"':'')+'><h3>'+pin+'</h3><a href="/c/one">A</a></section>'+
      '<section><a href="/c/two">B</a><button '+(lang==="ko"?'data-testid="load-more-chats"':'')+'>'+more+'</button></section></nav>'+
      '<script nonce="fixture">document.querySelector("button").onclick=function(){this.outerHTML=\'<a href="/c/three">C</a>\'}</script>';
  }
  if (mode.startsWith("collect-")) return collectionFixture(mode);
  if (groupTest) return groupedFixture(mode);
  if (mode.startsWith("ds-")) return deepSeekFixture(mode);
  if (mode === "library") return '<html><body><nav><a href="/recents">All chats</a></nav><textarea>draft</textarea></body></html>';
  if (mode.startsWith("long")) return '<!doctype html><html><body><nav></nav><script nonce="fixture">('+
    ((prefix,mode)=>{
      const nav = document.querySelector("nav");
      window.removed=[];
      const append = id=>{
        const a=document.createElement("a");
        if (mode==="long4") a.dataset.testId="conversation";
        a.href=prefix+"chat-"+id;
        a.textContent="Example "+id;
        a.style.cssText="display:block;height:28px";
        if(mode === "long0") {
          const b=document.createElement("button");
          b.setAttribute("aria-label","More options");
          b.textContent="...";
          b.onclick=e=>{
            e.preventDefault();
            const menu = document.createElement("div");
            menu.setAttribute("role","menu");
            menu.innerHTML='<button role="menuitem">Delete</button>';
            menu.firstChild.onclick=()=>{
              menu.remove();
              const dialog=document.createElement("div");
              dialog.setAttribute("role","dialog");
              dialog.innerHTML="<button>Delete</button>";
              dialog.firstChild.onclick=()=>{window.removed.push(id);a.remove();dialog.remove()};
              document.body.append(dialog);
            };
            document.body.append(menu);
          };
          a.append(b);
        }
        nav.append(a);
      };
      if (mode === "long2") {
        const more = document.createElement("button");
        more.textContent="Show more";
        let i=1;
        append(i);
        more.onclick=()=>{append(++i);if(i===36)more.remove()};
        nav.append(more);
      } else {
        nav.style.cssText="height:140px;overflow-y:auto";
        let n=0;
        const load = () => {for(let i=0;i<12;i++)append(++n)};
        load();
        if (mode === "long0") {
          const virtual=()=>{
            const y = nav.scrollTop;
            const first=Math.min(30,Math.floor(nav.scrollTop/28));
            const top=document.createElement("div");
            top.style.height=first*28+"px";
            nav.replaceChildren(top);
            for(let id=first+1;id<=first+6;id++) append(id);
            const end=document.createElement("div");
            end.style.height=(30-first)*28+"px";
            nav.append(end);
            nav.scrollTop = y;
          };
          virtual();
          nav.onscroll=virtual;
        } else {
          nav.onscroll=()=>{if(n<36 && nav.scrollTop+nav.clientHeight>=nav.scrollHeight-1)setTimeout(load,240)};
        }
      }
    }).toString()+')('+JSON.stringify(prefix)+','+JSON.stringify(mode)+');</script></body></html>';
  if (prefix === "/i/grok/c/") return nativeFixture(mode);
  const renderRows = ids => ids.map(id => {
    const aria = mode === "direct" ? "Delete conversation" : ["x", "trusted", "linkless"].includes(mode) ? "Acciones para Chat " + id : "More options";
    const popup = ["pointer", "menu", "unknown", "x", "trusted"].includes(mode) ? ' aria-haspopup="menu"' : "";
    const title = mode === "linkless" ? "<button>Chat " + id + "</button>" : '<a href="' + prefix + 'chat-' + id + '">Chat ' + id + '</a>';
    if (mode === "deepseek") return '<div data-row="' + id + '"><a href="' + prefix + 'chat-' + id + '">Chat ' + id + '<span role="button" class="ds-icon-button">⋯</span></a></div>';
    return '<div data-row="' + id + '">' + title + '<button aria-label="' + aria + '"' + popup + '>...</button></div>';
  }).join("");
  const header = mode === "linkless" ? '<button aria-controls="native-chat-list"><span data-sidebar-section="recent">Chats</span></button>' : "";
  const rows = mode.startsWith("files-") ? renderRows([1,2,3,4]) : mode === "groups" ?
    renderRows([1,2,3,4,5,6]).replace("Chat 1","How to prepare a launch checklist").replace("Chat 2","Research notes for the new website").replace("Chat 3","Dinner ideas").replace("Chat 4","Annual budget spreadsheet").replace("Chat 5","Trip to Lisbon").replace("Chat 6","Draft a project brief") +
    '<li data-pinned="true"><a href="/c/keep">Saved</a></li><a href="/g/g-p-123/c/other">Project chat</a>' : renderRows([1, 2, 3]);
  const more = mode === "x" ? '<button id="next-page">Mostrar más</button>' : "";
  const commands = mode === "linkless" ? '<div><button aria-label="Acciones para ejemplo.txt">File menu</button></div>' : "";
  return "<!doctype html><html><body>" + header + "<" + region + ' id="native-chat-list">' + "<div id=conversation-rows>" + rows + more + "</div></" + region + ">" + commands + '<script nonce="fixture">(' +
    ((mode, remainingRows) => {
      window.removed = [];
      window.filesDeleted = [];
      window.manualSelections = 0;
      window.fileToggles = [];
      function remove(row, files = false) {
        window.removed.push(Number(row.dataset.row));
        if (files) window.filesDeleted.push(Number(row.dataset.row));
        const region = row.closest("main");
        row.remove();
        if (mode === "x" && region.querySelector("[data-row]")) {
          const replacement = region.cloneNode(true);
          region.replaceWith(replacement);
          for (const restored of replacement.querySelectorAll("[data-row]")) wire(restored);
        }
      }
      function menu(row) {
        const menu = document.createElement("div");
        menu.setAttribute("role", "menu");
        menu.innerHTML = '<button role="menuitem">Archive</button><button role="menuitem">Delete all chats</button>' +
          (mode === "unknown" ? "" : '<button class="native-delete" role="menuitem">Eliminar</button>');
        if (mode === "deepseek") {
          menu.removeAttribute("role");
          menu.className = "ds-dropdown-menu";
          menu.innerHTML = '<div class="ds-dropdown-menu-option--error">Delete</div>';
        }
        document.body.append(menu);
        let pressed = false;
        menu.lastChild.addEventListener("mousedown", () => { pressed = true; });
        menu.lastChild.onclick = event => {
          if (mode === "x" && (!pressed || event.detail !== 1 || event.pointerType !== "mouse")) return;
          if (mode === "trusted" && !event.isTrusted) return;
          if (mode === "trusted") window.manualSelections += 1;
          if (mode === "unknown") throw Error("Unexpected delete-all click");
          menu.remove();
          const dialog = document.createElement("div");
          if (mode === "x") dialog.dataset.testid = "confirmationSheetDialog";
          else dialog.setAttribute("role", "alertdialog");
          dialog.innerHTML = (mode === "pointer" ? '<label><input type="checkbox" checked> Eliminar también los archivos</label>' : '') +
            '<button>Cancel</button><button>Eliminar chat</button>';
          if (mode === "deepseek") {
            dialog.removeAttribute("role");
            dialog.className = "ds-modal-content";
            dialog.innerHTML = '<div class="ds-button ds-button--error">Delete</div>';
          }
          document.body.append(dialog);
          if (mode.startsWith("files-")) {
            const id = Number(row.dataset.row);
            const label = id === 1 ? "Eliminar también los archivos" : "Also delete files from Library";
            const checked = id !== 3;
            const box = document.createElement("button");
            box.type = "button";
            box.setAttribute("role", id === 2 ? "switch" : "checkbox");
            box.setAttribute("aria-checked", String(checked));
            box.setAttribute("aria-label", mode === "files-unknown" ? "Remove other items" : label);
            box.textContent = "□";
            const mirror = document.createElement("input");
            const mount = () => {
              if (id !== 4) return dialog.prepend(box);
              // Controlled checkbox inside a form label, plus the hidden form input.
              const wrapper = document.createElement("label");
              box.id = wrapper.htmlFor = "delete-library-files";
              box.removeAttribute("aria-label");
              box.dataset.state = "checked";
              mirror.type = "checkbox";
              mirror.setAttribute("aria-hidden", "true");
              mirror.checked = true;
              const caption = document.createElement("span");
              caption.textContent = "Also delete files uploaded or created in this chat";
              wrapper.append(box, mirror, caption);
              dialog.prepend(wrapper);
            };
            if (id === 4) setTimeout(mount, 95);
            else mount();
            box.onclick = () => {
              window.fileToggles.push(id);
              if (mode === "files-stuck") return;
              if (mode === "files-disappear") return box.remove();
              if (mode === "files-reset") {
                box.setAttribute("aria-checked", "false");
                setTimeout(() => box.setAttribute("aria-checked", "true"), 70);
                return;
              }
              setTimeout(() => {
                const current = id === 1 ? box.cloneNode(true) : box;
                current.setAttribute("aria-checked", String(!checked));
                if (id === 4) setTimeout(() => {
                  current.dataset.state = "unchecked";
                  mirror.checked = false;
                }, 210);
                if (box !== current) box.replaceWith(current);
              }, mode === "files-stop" ? 950 : 160);
            };
          }
          dialog.lastChild.onclick = () => {
            const files = mode.startsWith("files-")
              ? dialog.querySelector("[aria-checked]")?.getAttribute("aria-checked") !== "false" ||
                !!dialog.querySelector("input:checked")
              : dialog.querySelector("input")?.checked;
            remove(row, files);
            dialog.remove();
          };
        };
      }
      function wire(row) {
        const button = mode === "deepseek" ? row.querySelector("span") : row.lastElementChild;
        if (mode === "deepseek") button.onclick = e => e.preventDefault();
        if (mode === "direct") button.onclick = () => remove(row);
        else if (["x", "trusted"].includes(mode)) {
          let pointerPressed = false;
          button.addEventListener("pointerdown", () => { pointerPressed = true; });
          button.addEventListener("mousedown", event => {
            if (event.button === 0 && event.buttons === 1 && pointerPressed) menu(row);
          });
          button.addEventListener("click", () => {
            if (!pointerPressed) menu(row);
            pointerPressed = false;
          });
        } else button.addEventListener(mode === "pointer" ? "pointerdown" : "click", () => menu(row));
      }
      for (const row of document.querySelectorAll("[data-row]")) wire(row);
      const more = document.getElementById("next-page");
      if (more) more.onclick = () => {
        more.outerHTML = remainingRows;
        for (const row of document.querySelectorAll("[data-row='4'], [data-row='5']")) wire(row);
      };
    }).toString() + ")(" + JSON.stringify(mode) + "," + JSON.stringify(renderRows([4, 5])) + ");</script></body></html>";
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const elementKey = "element-6066-11e4-a52e-4f735466cecf";
const shadowKey = "shadow-6066-11e4-a52e-4f735466cecf";
async function until(action, name) {
  let error;
  for (let attempt = 0; attempt < 300; attempt++) {
    try {
      const result = await action();
      if (result) return result;
    } catch (e) { error = e; }
    await sleep(100);
  }
  throw Error("Timed out: " + name + (error ? " " + error.message : ""));
}

(async () => {
  const freePort = () => new Promise(resolve => {
    const allocation = createServer().listen(0, "127.0.0.1", () => {
      const { port } = allocation.address();
      allocation.close(() => resolve(port));
    });
  });
  const [port, wsPort] = await Promise.all([freePort(), freePort()]);
  const driver = spawn(process.env.GECKODRIVER || "geckodriver.exe",
    ["--port", String(port), "--websocket-port", String(wsPort)], { windowsHide: true });
  let log = "";
  driver.stdout.on("data", chunk => { log += chunk; });
  driver.stderr.on("data", chunk => { log += chunk; });
  const api = async (method, route, data) => {
    const response = await fetch("http://127.0.0.1:" + port + route, {
      method,
      headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const { value } = await response.json();
    if (!response.ok) throw Error(method + " " + route + ": " + value.message);
    return value;
  };
  let session;
  let socket;
  try {
    await until(() => api("GET", "/status"), "geckodriver");
    const result = await api("POST", "/session", { capabilities: { alwaysMatch: {
      webSocketUrl: true,
      "moz:firefoxOptions": {
        binary: process.env.ZEN_BINARY || "C:/Program Files/Zen Browser/zen.exe",
        args: ["-headless"],
        prefs: {
          "browser.shell.checkDefaultBrowser": false,
          "browser.aboutwelcome.enabled": false,
          "zen.welcome-screen.seen": true
        }
      }
    } } });
    session = "/session/" + result.sessionId;
    console.log("Zen session:", result.capabilities.browserVersion);
    if (process.env.PREVIOUS_XPI) {
      const previous = await api("POST", session + "/moz/addon/install", {
        path: path.resolve(process.env.PREVIOUS_XPI), temporary:true
      });
      assert.equal(previous, "chat-batch@local.invalid");
    }
    const installId = await api("POST", session + "/moz/addon/install", {
      path: path.resolve(process.argv[2] || path.join(__dirname, "..", "gestor-de-chats-por-lotes.xpi")), temporary: true
    });
    assert.equal(installId, "chat-batch@local.invalid");
    console.log("Temporary XPI installed in isolated Zen profile");
    socket = new WebSocket(result.capabilities.webSocketUrl);
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = reject;
    });
    let nextId = 0;
    const pending = new Map();
    const command = (method, params) => new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== undefined) {
        const handlers = pending.get(message.id);
        pending.delete(message.id);
        if (message.type === "error") handlers.reject(Error(message.message));
        else handlers.resolve(message.result);
      } else if (message.method === "network.beforeRequestSent" && message.params.isBlocked) {
        const test = cases.find(item => item.url === message.params.request.url);
        const html = test ? fixture(test) : message.params.request.url === "https://x.com/home" ? fixture(cases.find(entry => entry.mode === "x")) : collectionPage(message.params.request.url);
        command("network.provideResponse", {
          request: message.params.request.request,
          statusCode: 200,
          headers: [
            { name: "Content-Type", value: { type: "string", value: "text/html; charset=utf-8" } },
            { name: "Content-Security-Policy", value: { type: "string", value: "default-src 'self'; script-src 'nonce-fixture'; style-src 'none'; object-src 'none'" } }
          ],
          body: { type: "base64", value: Buffer.from(html).toString("base64") }
        }).catch(error => console.error("Fixture response:", error));
      }
    };
    await command("session.subscribe", { events: ["network.beforeRequestSent"] });
    await command("network.addIntercept", { phases: ["beforeRequestSent"], urlPatterns: [
      ...["gemini.google.com", "chat.deepseek.com", "chatgpt.com", "claude.ai", "grok.com", "x.com"].map(hostname =>
        ({ type: "pattern", protocol: "https", hostname }))
    ] });
    const query = (route, selector) => api("POST", session + route, { using: "css selector", value: selector });
    const click = id => api("POST", session + "/element/" + id + "/click", {});
    const js = script => api("POST", session + "/execute/sync", { script, args: [] });

    let firstLaunch = true;
    for (const test of cases.filter(c=>!process.argv[3] || new RegExp(process.argv[3]).test(c.mode))) {
      await api("POST", session + "/url", { url: test.url });
      const host = (await until(() => query("/element", "#chat-batch-extension"), "injected bubble"))[elementKey];
      const shadow = (await api("GET", session + "/element/" + host + "/shadow"))[shadowKey];
      const find = async selector => (await query("/shadow/" + shadow + "/element", selector))[elementKey];
      const read = async selector => api("GET", session + "/element/" + await find(selector) + "/property/textContent");
      if (process.env.EXPECT_VERSION) assert.equal(await read("#batch-version"), "v"+process.env.EXPECT_VERSION);
      await sleep(300);
      await click(await find(".open"));
      if (firstLaunch) {
        firstLaunch=false;
        await until(async()=>await read("#batch-title")==="Choose your language","language picker");
        assert.equal(await api("GET",session+"/element/"+await find("#language-list input:checked")+"/property/value"),"en-US");
        assert.equal(await api("GET",session+"/element/"+await find("#scan-progress")+"/displayed"),false);
        const flags = await query("/shadow/"+shadow+"/elements", "#language-list label > svg.flag:has(rect)");
        assert.equal(flags.length,9,"each language has a drawn SVG flag");
        if(test.mode.startsWith("locale-")) {
          if(process.env.PREVIEW){
            await sleep(270);
            require("node:fs").writeFileSync(path.join(process.env.PREVIEW,"languages.png"),Buffer.from(await api("GET",session+"/screenshot"),"base64"));
          }
          await click(await find('#language-list input[value="es-ES"]'));
          assert.equal(await read("#language-save"),"Continuar");
        }
        await click(await find("#language-save"));
        await sleep(100);
      }
      if (test.mode.startsWith("panel-")) {
        const [code,search,action,complete] = panelLocales.find(([code]) => test.mode==="panel-"+code);
        const attribute = async (selector,name) => api("GET",session+"/element/"+await find(selector)+"/attribute/"+name);
        const displayed = async selector => api("GET",session+"/element/"+await find(selector)+"/displayed");
        await until(async()=>await displayed("#settings") && (await read("#chats")).length>0,"initial scan");
        await click(await find("#settings"));
        await click(await find('#language-list input[value="'+code+'"]'));
        await click(await find("#language-save"));
        await until(async()=>!await displayed("#language-panel"),"language saved");
        assert.equal(await attribute("#batch-panel","lang"),code);
        assert.equal(await attribute("#query","placeholder"),search);
        assert.equal(await attribute("#query","aria-label"),search);
        assert.equal(await attribute("footer a","href"),"https://ko-fi.com/blaxdev");
        if (code!=="en-US") {
          assert.notEqual(await read("footer a"),"Buy me a Ko-Fi");
          assert.notEqual(await attribute("#chats","aria-label"),"Loaded chats");
          assert.notEqual(await attribute("#pending","aria-label"),"Selected chats");
        }
        await click(await find("#refresh"));
        assert.equal(await displayed("#scan-progress"),true);
        if (code!=="en-US") assert.notEqual(await read("#scan-label"),"Scanning history…");
        await until(async()=>!await displayed("#scan-progress"),"localized rescan");
        await click(await find("#chats li:first-child input"));
        assert.equal(await read("#review-button"),action);
        await click(await find("#review-button"));
        const question = await read("#question");
        assert.ok(question);
        if(code!=="en-US") assert.doesNotMatch(question,/Permanently delete/);
        await click(await find("#confirm"));
        await until(async()=>await read("#result")===complete,"localized deletion result");
        assert.equal((await js("return window.removed")).length,1);
        console.log("PASS",test.mode,"scan, controls and deletion");
        continue;
      }
      if(test.mode.startsWith("locale-")) {
        const expected = test.mode==="locale-x" ? 5 : 2;
        await until(async()=> (await read("#summary")).includes("0 de "+expected+" seleccionados"),"Spanish panel "+test.mode);
        if(test.mode!=="locale-x"){
          assert.equal(await read("#chats"),"BC");
          await click(await find('[data-group="pinned"]'));
          assert.equal(await read("#chats"),"A");
        } else {
          assert.equal(await js("return window.removed.length"),0);
          await click(await find("#all"));
          await click(await find("#settings"));
          assert.equal(await read("#batch-title"),"Ajustes · Idioma");
          for(const code of ["de-DE","fr-FR","it-IT","pt-BR","ja-JP","zh-CN","ru-RU","en-US"]){
            await click(await find('#language-list input[value="'+code+'"]'));
            assert.ok(await read("#language-save"));
          }
          await click(await find("#language-save"));
          await until(async()=>(await read("#summary"))==="5 of 5 selected","preserved selection after language change");
          assert.equal(await js("return window.removed.length"),0);
        }
        console.log("PASS",test.mode,await read("#summary"));
        continue;
      }
      if(test.mode.startsWith("collect-")) {
        const handles=()=>api("GET",session+"/window/handles");
        const finish=async()=> {
          await until(async()=>(await handles()).length===1,"temporary tab cleanup");
          assert.equal(await js("return document.querySelector('textarea').value"),"unsent draft");
        };
        if(test.mode==="collect-cancel") {
          await until(async()=>(await handles()).length===2,"temporary tab");
          await click(await find("#cancel"));
          await finish();
          assert.equal(await js("return localStorage.removed||''"),"");
          console.log("PASS",test.mode);
          continue;
        }
        await until(async()=>!(await api("GET",session+"/element/"+await find("#scan-progress")+"/displayed")),"scan collections");
        console.log(test.mode,await read("#groups"),await read("#status"));
        await finish();
        assert.equal(await js("return localStorage.removed||''"),"");
        assert.equal(await read("#chats"),"Ordinary");
        if(test.mode==="collect-partial") {
          assert.match(await read("#status"),/^Scan incomplete.*Unavailable/);
          await click(await find("#settings"));
          await click(await find('#language-list input[value="es-ES"]'));
          await click(await find("#language-save"));
          await until(async()=>/^Escaneo incompleto.*Unavailable/.test(await read("#status")),"notice switches to Spanish");
          await click(await find("#cancel"));
          await sleep(250);
          await click(await find(".open"));
          await until(async()=>/^Escaneo incompleto.*Unavailable/.test(await read("#status")),"cached notice in Spanish");
          await click(await find("#settings"));
          await click(await find('#language-list input[value="en-US"]'));
          await click(await find("#language-save"));
          await until(async()=>/^Scan incomplete.*Unavailable/.test(await read("#status")),"notice switches back to English");
        } else assert.equal(await read("#status"),"");
        const group=test.mode==="collect-gemini"?"notebooks":"projects";
        await click(await find('[data-group="'+group+'"]'));
        assert.equal(await read("#chats"),"SharedAlphaOnly hereAlpha"+(test.mode==="collect-claude"?"Second projectBeta":""));
        await click(await find("#chats li:nth-child(2) input"));
        await click(await find("#review-button"));
        await click(await find("#confirm"));
        const result=await until(()=>read("#result"),"collection batch");
        console.log(test.mode,result);
        const changed=test.mode==="collect-changed";
        assert.match(result,changed?/Batch stopped/:/Deletion complete/);
        assert.equal(await js("return localStorage.removed||''"),changed?"":"only,");
        await finish();
        await js("localStorage.clear()");
        console.log("PASS",test.mode);
        continue;
      }
      if(test.groupTest) {
        const displayed = async id => api("GET", session+"/element/"+await find(id)+"/displayed");
        assert.equal(await displayed("#scan-progress"),true);
        assert.equal(await displayed("#progress"),false);
        assert.equal(await displayed("#review-button"),false);
        if(test.mode==="gemini-cancel") {
          await click(await find("#cancel"));
          await sleep(400);
          assert.equal(await displayed("#scan-progress"),false);
          assert.deepEqual(await js("return window.removed"),[]);
          console.log("PASS scan cancellation");
          continue;
        }
        if(process.env.PREVIEW && test.mode==="gemini"){
          await sleep(165);
          require("node:fs").writeFileSync(path.join(process.env.PREVIEW,"scanning.png"),Buffer.from(await api("GET",session+"/screenshot"),"base64"));
        }
        await until(async()=>!await displayed("#scan-progress"),"end of scan");
        const group=async name=>click(await find('[data-group="'+name+'"]'));
        console.log(test.mode,await read("#groups"),await read("#summary"));
        assert.match(await read("#summary"),/0 of 2/);
        assert.equal(await displayed("#review-button"),true);
        await click(await find("#all"));
        assert.match(await read("#summary"),/2 of 2/);
        await group("pinned");
        assert.match(await read("#summary"),/0 of 1/);
        assert.equal(await read("#chats"),"Example chat 3");
        if(test.mode !== "ds-groups"){
          await group(test.mode==="claude-groups"?"projects":"notebooks");
          assert.equal(await read("#chats"),"Example chat 4");
        }
        if(test.mode==="gemini-pinned") await group("pinned");
        else if(!["gemini-notebook","gemini-stale"].includes(test.mode)) await group("regular");
        await click(await find("#all"));
        await click(await find("#review-button"));
        await click(await find("#confirm"));
        const result=await until(()=>read("#result"),"group result");
        const stop=["gemini-menu-pin","gemini-reject"].includes(test.mode);
        const ids=stop?[]:["gemini-notebook","gemini-stale"].includes(test.mode)?[4]:test.mode==="gemini-pinned"?[3]:[1,2];
        if(test.mode==="gemini-stale") assert.match(result,/did not confirm removal/);
        else if(stop) assert.match(result,/Batch stopped/);
        else assert.equal(result,"Deletion complete.");
        assert.deepEqual(await js("return window.removed"),ids);
        assert.deepEqual(await js("return window.opened"),stop?[1]:ids);
        console.log("PASS",test.mode,"isolated",ids);
        continue;
      }
      if(test.mode==="library") {
        const original=await api("GET", session+"/window");
        await sleep(750);
        await until(async()=>{
          for(const handle of await api("GET",session+"/window/handles")) {
            if(handle===original) continue;
            await api("POST",session+"/window",{handle});
            if(await api("GET",session+"/url")==="https://claude.ai/recents") return true;
          }
        },"open full library");
        const other=(await until(()=>query("/element","#chat-batch-extension"),"full library panel"))[elementKey];
        const root=(await api("GET",session+"/element/"+other+"/shadow"))[shadowKey];
        const summary=(await query("/shadow/"+root+"/element","#summary"))[elementKey];
        await until(async()=>(await api("GET",session+"/element/"+summary+"/property/textContent")).includes("0 of 3"),"auto scan");
        const libraryHandle = await api("GET",session+"/window");
        const cancel = (await query("/shadow/"+root+"/element","#cancel"))[elementKey];
        await click(cancel);
        await sleep(240);
        await api("POST",session+"/window",{handle:original});
        assert.equal(await js("return document.querySelector('textarea').value"),"draft");
        await click(await find(".open"));
        await sleep(350);
        assert.deepEqual(new Set(await api("GET",session+"/window/handles")),new Set([original,libraryHandle]));
        await api("POST",session+"/window",{handle:libraryHandle});
        assert.match(await api("GET",session+"/element/"+summary+"/property/textContent"),/0 of 3/);
        await api("DELETE",session+"/window");
        await api("POST",session+"/window",{handle:original});
        console.log("PASS native library opens with draft intact");
        continue;
      }
      assert.equal(await read("#batch-title"), test.label + " chats");
      if(test.mode.startsWith("long")) {
        try {
          await until(async () => (await read("#summary")).includes("0 of 36"),"load 36 chats");
        } catch(error) {
          console.error(test.mode, await read("#summary"),await read("#status"),await read("#hint"),await js("const n=document.querySelector('nav');return [n.scrollTop,n.clientHeight,n.scrollHeight,n.innerText.slice(0,200)]"));
          throw error;
        }
        await click(await find("#all"));
        assert.match(await read("#summary"),/36 of 36/);
        if (test.mode==="long0") {
          await click(await find("#all"));
          await click(await find("#chats li:last-child input"));
          await click(await find("#review-button"));
          await click(await find("#confirm"));
          await until(async()=> (await read("#result"))==="Deletion complete.","delete recycled row");
          assert.deepEqual(await js("return window.removed"),[36]);
        }
        console.log("PASS",test.label,"36 chats",test.mode);
        continue;
      }
      if(test.mode==="groups"){
        await until(async()=>(await read("#summary")).includes("0 of 6"),"regular group");
        await click(await find("#all"));
        assert.match(await read("#summary"),/6 of 6/);
        if(process.env.PREVIEW){
          const snap = async name => require("node:fs").writeFileSync(path.join(process.env.PREVIEW,name+".png"),Buffer.from(await api("GET", session+"/screenshot"),"base64"));
          await js('document.body.style.backgroundColor="rgb(255,255,255)"');
          await sleep(260);
          await snap("light");
          await js('document.body.style.backgroundColor="rgb(20,20,21)"');
          await sleep(260);
          await snap("dark");
        }
        for(const group of ["pinned","projects","regular"]) {
          await click(await find('[data-group="'+group+'"]'));
          assert.match(await read("#summary"),group==="regular"?/0 of 6/:/0 of 1/);
        }
        await api("POST",session+"/element/"+await find("#query")+"/value",{text:"Dinner"});
        assert.match(await read("#summary"), /0 of 1/);
        await click(await find("#all"));
        await click(await find("#review-button"));
        await click(await find("#confirm"));
        await until(async()=>(await read("#result"))==="Deletion complete.","filtered group");
        assert.deepEqual(await js("return window.removed;"),[3]);
        console.log("PASS categories, filter and isolated deletion");
        continue;
      }
      if (test.mode.startsWith("files-")) {
        await until(async () => (await read("#summary")).includes("0 of 4"), "four ChatGPT chats");
        await click(await find("#all"));
        await click(await find("#review-button"));
        await click(await find("#confirm"));
        if (test.mode === "files-stop") {
          await until(() => js("return window.fileToggles.length"), "file toggle");
          await click(await find("#stop"));
        }
        const outcome = await until(() => read("#result"), "file protection");
        const success = test.mode === "files-async";
        console.log(test.mode, outcome, await read("#progress-count"));
        assert.deepEqual(await js("return window.filesDeleted;"), []);
        assert.deepEqual(await js("return window.removed;"), success ? [1,2,3,4] : []);
        assert.deepEqual(await js("return window.fileToggles;"), success ? [1,2,4] : test.mode === "files-unknown" ? [] : [1]);
        assert.equal(await read("#progress-count"), success ? "4 of 4" : "0 of 4");
        continue;
      }
      const expected = test.mode==="x-native-68" ? 68 : test.url.includes("x.com/") ? 5 : 3;
      await until(async () => (await read("#summary")).includes("0 of " + expected), "history pagination");
      await sleep(260);
      await click(await find("#all"));
      assert.match(await read("#summary"), new RegExp(expected + " of " + expected));
      if (test.mode !== "x-all" && expected!==68) {
        await click(await find("#chats li:nth-child(2) input"));
        if (expected >= 5) {
          await click(await find("#chats li:nth-child(3) input"));
          await click(await find("#chats li:nth-child(4) input"));
        }
      }
      const selected = expected===68 ? 68 : test.mode === "x-all" ? 5 : 2;
      assert.match(await read("#summary"), new RegExp(selected + " of " + expected));
      assert.deepEqual(await js("return window.removed;"), []);
      const started = Date.now();
      if (expected >= 5) {
        assert.equal(await read("#review-button"), "Delete " + selected + " chats permanently");
        await click(await find("#review-button"));
        const confirm = await find("#confirm");
        assert.equal(await api("GET", session + "/element/" + confirm + "/displayed"), false);
      } else {
        await click(await find("#review-button"));
        assert.deepEqual(await js("return window.removed;"), []);
        if (test.mode === "menu") {
          await click(await find("#back"));
          assert.deepEqual(await js("return window.removed;"), []);
          await click(await find("#review-button"));
        }
        await click(await find("#confirm"));
      }
      if (["ds-bulk", "ds-rollback"].includes(test.mode)) {
        await until(async () => (await read("#result")).includes("Batch stopped"), "DeepSeek safe stop");
        assert.deepEqual(await js("return window.removed;"), []);
        assert.deepEqual(await js("return window.menuOpens;"), [1]);
        assert.equal(await read("#progress-count"), "0 of 2");
      } else if (test.mode === "x-stop") {
        await until(() => js("return window.pending"), "waiting for inline controls");
        await click(await find("#stop"));
        await until(async () => (await read("#result")).includes("Batch stopped"), "stop requested");
        await sleep(2000);
        assert.equal(await js("return window.nativeConfirms;"), 0);
        assert.equal(await read("#progress-count"), "0 of 2");
        assert.deepEqual(await js("return window.removed;"), []);
      } else if (["unknown","x-rename","x-rollback"].includes(test.mode)) {
        assert.match(await until(async () => (await read("#result")).includes("Batch stopped") && read("#result"), "stopped safely"), /Batch stopped/);
        assert.equal(await read("#progress-count"), "0 of 2");
        assert.equal(await js("return window.nativeConfirms;"), test.mode==="x-rollback"?1:0);
        assert.deepEqual(await js("return window.removed;"), []);
      } else {
        try {
          for(let i=0;i< (expected===68?1000:130);i++) {
            if(await read("#result")) break;
            await sleep(110);
          }
          assert.equal(await read("#result"), "Deletion complete.");
        } catch (error) { console.error("STATE", await read("#result"), await read("#progress-count"), await js("return window.removed;"), "close=" + await read("#close"), "stop=" + await read("#stop")); throw error; }
        assert.equal(await read("#progress-count"), selected + " of " + selected);
        assert.deepEqual(await js("return window.removed;"), expected===68 ? Array.from({length:68},(_,i)=>i+1) : test.mode === "x-all" ? [1, 2, 3, 4, 5] : expected === 5 ? [1, 5] : [1, 3]);
        assert.deepEqual(await js("return window.filesDeleted;"), []);
        if (expected >= 5) {
          assert.equal(await js("return window.nativeConfirms;"), expected===68 ? 68 : test.mode === "x-all" ? 5 :
            ["x", "x-native", "x-en", "x-inline-icons"].includes(test.mode) ? 2 : 0);
          assert.equal(await js("return window.nativeCancels;"), 0);
        }
      }
      if (test.mode === "pointer") {
        await sleep(260);
        await click(await find("#close"));
        await sleep(300);
        await click(await find(".open"));
        await until(async () => (await read("#summary")).includes("0 of 1"), "cached history reflects confirmed deletion");
        assert.equal(await api("GET",session+"/element/"+await find("#scan-progress")+"/displayed"),false);
        assert.equal(await api("GET",session+"/element/"+await find("footer a")+"/attribute/href"),"https://ko-fi.com/blaxdev");
        assert.match(await read("footer"),/Buy me a Ko-Fi · BlaxDev/);
        await sleep(260);
        await api("POST",session+"/execute/sync",{script:"window.panelToggles=0;new MutationObserver(changes=>window.panelToggles+=changes.length).observe(arguments[0],{attributes:true,attributeFilter:['open']});",args:[{[elementKey]:await find("#batch-panel")}]});
        await click(await find("#all"));
        await click(await find("#review-button"));
        await click(await find("#confirm"));
        await until(async () => (await read("#result")) === "Deletion complete.", "second batch");
        assert.equal(await js("return window.panelToggles"),0);
        assert.equal(await read("#progress-count"), "1 of 1");
        assert.deepEqual(await js("return window.removed;"), [1, 3, 2]);
      }
      console.log("PASS",Date.now()-started,"ms", test.label, test.mode, await read("#progress-count"), await js("return window.nativeConfirms || 0;"), "native confirmations");
    }
    await api("POST", session + "/url", { url: "https://x.com/home" });
    assert.equal(await js("return !!document.getElementById('chat-batch-extension');"), false);
    await js("history.pushState(null, '', '/i/grok');");
    await until(() => query("/element", "#chat-batch-extension"), "bubble after SPA navigation");
    await js("history.pushState(null, '', '/home');");
    await until(async () => !await js("return !!document.getElementById('chat-batch-extension');"), "bubble cleared after leaving Grok");
    console.log("PASS bubble restricted to the Grok route on X, including SPA navigation");
  } catch (error) {
    console.error(error);
    console.error(log.split(/\r?\n/).slice(-12).join("\n"));
    process.exitCode = 1;
  } finally {
    socket?.close();
    if (session) await api("DELETE", session).catch(() => {});
    driver.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
