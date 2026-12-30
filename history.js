const chatHistory = (() => {
  const sidebar = 'nav, aside, [role="navigation"], [role="complementary"]';
  const platforms = {
    "chatgpt.com": {
      name: "ChatGPT",
      categories: ["regular", "projects", "pinned"],
      path: /(?:^\/c|^\/g\/[\w-]+\/c)\/([\w-]+)\/?$/,
      sidebar: sidebar + ", #history, #stage-slideover-sidebar",
      hint: "Open the ChatGPT sidebar to scan saved chats."
    },
    "claude.ai": {
      name: "Claude",
      categories: ["regular", "projects", "pinned"],
      path: /^\/chat\/([\w-]+)\/?$/,
      sidebar,
      historyPath: /^\/(recents|library)(\/|$)/,
      historyUrl: "/recents",
      hint: "Open your chat list or the full history to scan Claude."
    },
    "gemini.google.com": {
      name: "Gemini",
      categories: ["regular", "notebooks", "pinned"],
      path: /^\/(?:u\/\d+\/)?(?:app|gem\/[\w-]+|notebooks?\/[\w-]+\/(?:chat|chats|app))\/([\w-]+)\/?$/,
      sidebar: sidebar + ', bard-sidenav, mat-sidenav, conversations-list, #sidenav-section-content-chats, gem-nav-list, .conversations-list',
      hint: "Expand the Gemini side panel and refresh to scan available chats and notebooks."
    },
    "grok.com": {
      name: "Grok",
      path: /^\/(?:c|chat)\/([\w-]+)\/?$/,
      sidebar: sidebar + ', [data-testid*="sidebar"], [data-testid*="history"]',
      historyPath: /^\/history\/?$/,
      historyUrl: "/history",
      hint: "Open Chats in the sidebar or the history page."
    },
    "chat.deepseek.com": {
      name: "DeepSeek",
      categories: ["regular", "pinned"],
      path: /^\/a\/[\w-]+\/s\/([\w-]+)\/?$/,
      sidebar: sidebar + ', [class*="sidebar"], [data-testid*="sidebar"]',
      hint: "Open the conversation sidebar to load DeepSeek chats."
    },
    "x.com": {
      name: "Grok on X",
      path: /^\/i\/grok\/c\/([\w-]+)\/?$/,
      sidebar,
      historyPath: /^\/i\/grok(?:\/|$)/,
      hint: "Open the Grok sidebar and refresh."
    }
  };
  const platform = platforms[location.hostname];
  const grok = platform?.name.startsWith("Grok");
  const deepseek = location.hostname === "chat.deepseek.com";
  const isGPT = location.hostname === "chatgpt.com";
  const claude = location.hostname === "claude.ai";
  const gemini = location.hostname === "gemini.google.com";
  const geminiRow = 'gem-nav-list-item[data-test-id="conversation"], [data-test-id="conversation"], .conversation-items-container';
  const menuSelector = (deepseek ? '.ds-dropdown-menu, ' : gemini ? '.mat-mdc-menu-panel, .mat-menu-panel, ' : '') + '[role="menu"]';
  const dialogSelector = (deepseek ? '.ds-modal-content, ' : gemini ? 'mat-dialog-container, ' : '') + '[role="alertdialog"], [role="dialog"], [aria-modal="true"], dialog[open], [data-testid="confirmationSheetDialog"]';
  const controlSelector = (deepseek ? '.ds-button, .ds-icon-button, ' : '') + 'button, [role="button"]';
  const moreSelector = [
    'button[aria-haspopup="menu"]', '[role="button"][aria-haspopup="menu"]',
    'button[data-conversation-options-trigger]', 'button[data-testid$="-options"]',
    'button.__menu-item-trailing-btn'
  ].join(", ");
  // Use every site's labels on every scan, independent of the extension locale.
  // Normalize literals too (including accents and Japanese combining marks).
  function labels(pattern, variants) {
    const exact = new Set(variants.split("|").map(normalize));
    return {test:value => pattern.test(value) || exact.has(value)};
  }
  const projectWords = labels(/^(projects?|proyectos?)$/, "Projekte|Projet|Projets|Progetti|プロジェクト|Projetos|Проекты|项目");
  const notebookWords = labels(/^(notebooks?|cuadernos?)$/, "Notizbücher|Carnets|Carnets de notes|Quaderni|ノートブック|Cadernos|Блокноты|笔记本");
  const chatTabs = labels(/^(?:chats|conversations|conversaciones)$/, "Discussions|Chat|チャット|会話|Conversas|Чаты|Беседы|聊天|对话");
  const nextPage = labels(/^(next page|pagina siguiente|next|siguiente)$/, "Weiter|Nächste Seite|Suivant|Page suivante|Avanti|Pagina successiva|次のページ|次へ|Próxima página|Próximo|Следующая страница|Далее|下一页");
  const previousPage = labels(/^(previous page|pagina anterior|previous|anterior)$/, "Zurück|Vorherige Seite|Précédent|Page précédente|Indietro|Pagina precedente|前のページ|前へ|Página anterior|Предыдущая страница|Назад|上一页");
  const deleteWords = labels(/^(delete(?: (?:this )?(?:chat|conversation))?|(?:eliminar|borrar)(?: (?:este |esta |el |la )?(?:chat|conversacion))?)[.!]?$/, "Löschen|Chat löschen|Supprimer|Supprimer la discussion|Supprimer le chat|Elimina|Elimina chat|削除|チャットを削除|会話を削除|Excluir|Excluir conversa|Excluir chat|Apagar|Удалить|Удалить чат|删除|删除聊天|删除对话");
  const moreChatsWords = labels(/^(?:(?:show|load|see) more(?: (?:chats|conversations))?|(?:mostrar|cargar|ver) mas(?: (?:chats|conversaciones))?)$/, "Mehr anzeigen|Mehr laden|Weitere Chats anzeigen|Weitere Chats laden|Afficher plus|Voir plus|Charger plus|Afficher plus de discussions|Mostra altro|Carica altro|Mostra altre chat|Vedi altro|もっと見る|さらに表示|もっと表示|さらに読み込む|チャットをもっと見る|Mostrar mais|Ver mais|Carregar mais|Mostrar mais conversas|Carregar mais conversas|Показать ещё|Загрузить ещё|Ещё|Показать больше|Показать ещё чаты|显示更多|加载更多|查看更多|更多|显示更多聊天|查看更多对话");
  const moreWords = /^(more(?: (?:options|actions)(?: for .+)?)?|actions for .+|acciones para .+|options|conversation options|chat options|mas(?: (?:opciones|acciones)(?: para .+)?)?|opciones(?: (?:del chat|de la conversacion))?|menu de opciones|[…⋯⋮]|\.\.\.)$/;
  const titledAction = /^(?:(?:more )?(?:actions|options) for|(?:m[aá]s )?(?:acciones|opciones) (?:para|de)|(?:optionen|aktionen) für|(?:options|actions) pour|(?:opzioni|azioni) per|(?:opções|ações) para|(?:действия|параметры) для) (.+)$/iu;
  const titledActionSelector = 'button[aria-label], button[title], [role="button"][aria-label], [role="button"][title]';

  function normalize(value) {
    return value.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function matchesLabel(element, pattern) {
    const caption = gemini && element.querySelector(".mat-mdc-menu-item-text, .menu-item-text");
    return [element.getAttribute("aria-label"), element.title, element.textContent, caption?.textContent]
      .some(value => value && pattern.test(normalize(value)));
  }

  function visible(element) {
    return element.isConnected && element.getClientRects().length > 0 &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      getComputedStyle(element).visibility === "visible";
  }

  function allVisible(selector, root = document) {
    return [...root.querySelectorAll(selector)].filter(visible);
  }

  function unique(elements) {
    return elements.length === 1 ? elements[0] : null;
  }

  function enabled(control) {
    return !control.closest(':disabled, [aria-disabled="true"], [data-disabled], .ds-button--disabled, .ds-button--loading');
  }

  function chatId(link) {
    if (!(link instanceof HTMLAnchorElement) || !URL.canParse(link.href, location.href)) return null;
    const url = new URL(link.href, location.href);
    return url.origin === location.origin ? platform.path.exec(url.pathname)?.[1] : null;
  }

  let collectionOnly = false;
  function collectionArea(node) {
    if (!collectionOnly || node.closest('article, [data-message-id], [role="dialog"], [role="menu"]')) return null;
    const list = node.closest('notebook-chat-list, [data-testid="project-chats"], [data-test-id="notebook-chats"], [data-project-chat-list]');
    if (list) return list;
    if (node.closest('nav, aside, [role="navigation"], bard-sidenav, #stage-slideover-sidebar')) return null;
    return node.closest('main, [role="main"], notebook-page, [data-testid="project-page"]');
  }

  function historyArea(link) {
    if (collectionOnly) return collectionArea(link);
    return link.closest(platform.sidebar) ||
      (gemini && link.closest(geminiRow)?.parentElement) ||
      (deepseek && link.querySelector('[role="button"], .ds-icon-button') && !link.closest('article, [data-message-id]') &&
        (link.closest('ul, [role="list"]') || link.parentElement?.parentElement)) ||
      (claude && link.matches('[data-row-main-button]') && link.closest('[data-row]')?.parentElement) ||
      (claude && /^\/project\/[\w-]+/.test(location.pathname) && link.closest('main, [role="main"]')) ||
      (platform.historyPath?.test(location.pathname) && link.closest('main, [role="main"], body'));
  }

  function actionTitle(control) {
    for (const label of [control.getAttribute("aria-label"), control.getAttribute("title")]) {
      const title = label && (titledAction.exec(label.trim()) || /^(.+?)(?:の操作|のオプション|的操作|的更多选项)$/.exec(label.trim()))?.[1]?.trim();
      if (title) return title;
    }
    return null;
  }

  function neighborAction(link) {
    const action = rowAction(link);
    return action && actionTitle(action.button) ? action.button : null;
  }

  function grokChatAreas() {
    if (location.hostname !== "grok.com") return [];
    const areas = new Set();
    for (const marker of allVisible('[data-sidebar-section="recent"]')) {
      const trigger = marker.closest("[aria-controls]");
      const panel = trigger && document.getElementById(trigger.getAttribute("aria-controls"));
      if (panel) {
        areas.add(panel);
        continue;
      }
      // The compact sidebar renders the section label and rows together without a collapsible panel.
      let ancestor = marker.parentElement;
      for (let depth = 0; ancestor && depth < 5; depth += 1, ancestor = ancestor.parentElement) {
        if (ancestor.matches("main, body") || ancestor.querySelectorAll("[data-sidebar-section]").length > 1) break;
        if ([...ancestor.querySelectorAll(titledActionSelector)].some(actionTitle)) {
          areas.add(ancestor);
          break;
        }
      }
    }
    if (platform.historyPath.test(location.pathname)) {
      const history = unique(allVisible('main, [role="main"]'));
      if (history) areas.add(history);
    }
    return [...areas];
  }

  function grokRows(chats, areas, representedActions) {
    const byTitle = new Map();
    const seen = new Set();
    for (const area of areas) {
      for (const control of allVisible(titledActionSelector, area)) {
        const title = actionTitle(control);
        if (!title || !enabled(control) || seen.has(control)) continue;
        seen.add(control);
        const key = normalize(title);
        const matches = byTitle.get(key) ?? [];
        matches.push({ title, control, area });
        byTitle.set(key, matches);
      }
    }
    for (const [key, matches] of byTitle) {
      const row = unique(matches);
      if (!row || representedActions.has(row.control)) continue;
      const id = "grok-row:" + key;
      chats.set(id, { id, ...row });
    }
  }

  // Group by site metadata, never by words in the chat title.
  const classified = new Map();
  const pinMarker = [
    '[data-pinned="true"]', '[data-is-pinned="true"]', '[data-pinned=""]',
    '[data-sidebar-section="pinned"]', '[data-testid^="pinned" i]', '[data-testid*="unpin" i]',
    '[data-test-id^="pinned" i]', '[data-test-id="pin-icon"]', '[data-icon="pin"]',
    '[data-lucide="pin"]', '.lucide-pin', '.pinned', '.pinned-conversation',
    '[fonticon="push_pin"]', '[data-mat-icon-name="push_pin"]',
    ...(gemini ? ['[fonticon="keep"]', '[data-mat-icon-name="keep"]', '[data-test-id="unpin-button"]',
      '.pin-icon', '.conversation-pinned', '[data-test-id="conversation-pin-icon"]'] : []),
    ...(claude ? ['[data-starred="true"]','[data-testid*="unstar" i]','[data-testid^="starred" i]','[data-sidebar-section="starred"]'] : [])
  ].join(", ");
  const projectMarker = '[data-project-id]:not([data-project-id=""]), [data-testid^="project-" i], [data-sidebar-section="projects"]';
  const notebookMarker = '[data-notebook-id], [data-test-id^="notebook-"], [data-test-id="notebook"], #sidenav-section-content-notebooks, notebook-chat-list';
  const unpin = labels(/^(?:unpin(?: (?:this )?(?:conversation|chat|from sidebar))?|desfijar(?: chat)?|quitar de (?:fijados|anclados)|desanclar(?: chat)?|dejar de fijar|取消置顶)$/, "Loslösen|Nicht mehr anheften|Lösen|Détacher|Désépingler|Rimuovi dai fissati|ピン留めを解除|固定を解除|Desafixar|Desafixar conversa|Открепить|Открепить чат|取消固定");
  const unstar = /^(?:unstar(?: chat| conversation)?|remove from (?:starred|favorites|favourites)|quitar de (?:favoritos|destacados)|dejar de destacar)$/;
  const pinnedLabel = labels(/^(?:pins|pinned(?: chats| conversations)?|(?:chats |conversaciones )?(?:fijad[oa]s?|anclad[oa]s?)|置顶)(?:\s*\(?\d+\)?(?: chats?| 个对话)?)?$/, "Angeheftet|Angepinnt|Fixiert|Angeheftete Chats|Épinglé|Épinglées|Épinglés|Discussions épinglées|Fissate|Fissati|In alto|Chat fissate|ピン留め|固定済み|固定|ピン留め済み|Fixados|Fixadas|Conversas fixadas|Закрепленные|Закреплённые чаты|置顶聊天|已置顶|已固定|置顶对话");
  const starLabel = labels(/^(?:starred|favorites|favourites|favoritos|destacados|destacadas)$/, "Favoriten|Favoris|Preferiti|お気に入り|スター付き|Избранное|收藏|已加星标");
  const sectionHeading = 'h2,h3,h4,[role="heading"],summary,[aria-expanded],[data-sidebar-label]';
  const rank = {regular:0, projects:1, notebooks:1, pinned:2};

  function pinnedText(text) {
    text = text.replace(/\s*\(?\d+\)?$/, "");
    return pinnedLabel.test(text) || (claude && starLabel.test(text));
  }

  let headingCache;
  function sectionGroup(row) {
    // Use headings adjacent to the list, never the text of an individual chat.
    for (let node = row; node.parentElement && !node.matches("body, nav, aside, main"); node = node.parentElement) {
      const parent = node.parentElement;
      if (parent === document.body) break;
      // Cache adjacent headings only for this DOM snapshot. DeepSeek also
      // uses unlabelled div > span headings followed by nested lists.
      if (!headingCache.has(parent)) {
        const groups = new WeakMap();
        let group;
        for (const child of parent.children) {
          groups.set(child, group);
          if (child.matches("a, [data-row], [data-test-id=conversation]")) continue;
          if (!child.matches(sectionHeading) && !(deepseek && child.matches("div,span") &&
              !child.querySelector("a, [data-row]"))) continue;
          const text = normalize(child.textContent);
          if (pinnedText(text)) group = "pinned";
          else if ((claude || isGPT) && projectWords.test(text)) group = "projects";
          else if (gemini && notebookWords.test(text)) group = "notebooks";
          else if (/^(?:recent(?: chats)?|recientes|chats|today|hoy|yesterday|ayer|heute|gestern|zuletzt|recents|aujourd.hui|hier|oggi|ieri|recenti|最近|今日|昨日|hoje|ontem|recentes|сегодня|вчера|недавние|今天|昨天)$/.test(text)) group = "regular";
        }
        headingCache.set(parent, groups);
      }
      const group = headingCache.get(parent).get(node);
      if (group) return group;
      if (parent.matches('aside, nav, main, [role="navigation"]')) break;
    }
    return "regular";
  }

  function category(link, id, explicitRow) {
    if (!platform.categories) return "regular";
    const row = explicitRow || link.closest('li, [data-row], [data-testid^="history-item-"]') || link;
    const saved = classified.get(id);
    const section = sectionGroup(row);
    if (saved === "pinned" || section === "pinned" || link.closest(pinMarker) || row.querySelector(pinMarker)) return "pinned";
    for (const node of row.querySelectorAll('[aria-label], [title], mat-icon')) {
      if (node === link) continue;
      const labels = [node.getAttribute("aria-label"), node.getAttribute("title")];
      if (node.matches("mat-icon")) labels.push(node.textContent);
      if (labels.some(label => label && (pinnedText(normalize(label)) || unpin.test(normalize(label)) ||
          (claude && unstar.test(normalize(label))) || (gemini && node.matches("mat-icon") && /^(?:push_pin|keep|pin)$/.test(normalize(label)))))) return "pinned";
    }
    if (saved || section !== "regular") return saved || section;
    if ((claude || isGPT) && (link.closest(projectMarker) || row.querySelector(projectMarker) ||
        (isGPT && /^\/g\/g-p-/.test(link.pathname)) || (claude && (
          row.querySelector('a[href^="/project/"]') ||
          (/^\/project\/[\w-]+/.test(location.pathname) && link.closest('main, [role="main"]') && !link.closest(platform.sidebar))
        )))) return "projects";
    if (gemini && (link.closest(notebookMarker) || row.querySelector(notebookMarker) ||
        /\/notebooks?\/[^/]+\/(?:chat|chats|app)\//.test(link.pathname || "") ||
        (/\/notebooks?\/[^/]+/.test(location.pathname) && row.closest("main") && !row.closest("nav, aside, bard-sidenav")))) return "notebooks";
    return "regular";
  }

  function addChat(chats, entry, preferRow = false) {
    const prior = chats.get(entry.id);
    if (!prior) return chats.set(entry.id, entry);
    // An item can be in both the sidebar and the main history view.
    const group = rank[entry.group] > rank[prior.group] ? entry.group : prior.group;
    chats.set(entry.id, { ...(preferRow ? entry : prior), group });
  }

  // Some Gemini rows use a router link, others only expose a conversation
  // component. A component without a stable ID is valid only while it stays mounted.
  const localGeminiIds = new WeakMap();
  let nextLocalId = 0;
  function geminiIdentity(row) {
    const link = row.matches("a[href]") ? row : row.querySelector("a[href]") || row.closest("a[href]");
    if (link) {
      const id = chatId(link);
      if (!id || /^(?:settings|library|notebooks?|activity|gems|help|saved|new)$/i.test(id)) return null;
      return {id, link};
    }
    const id = row.getAttribute("data-conversation-id") || row.getAttribute("data-chat-id");
    if (id && /^[\w-]+$/.test(id)) return { id };
    if (!localGeminiIds.has(row)) localGeminiIds.set(row, "gemini-row:" + ++nextLocalId);
    return { id: localGeminiIds.get(row) };
  }

  function geminiTitle(row, link) {
    const title = row.querySelector('.title-text, .conversation-title, [data-test-id="conversation-title"], .mat-mdc-list-item-title');
    return (title?.textContent || link?.getAttribute("aria-label") || link?.innerText ||
      row.getAttribute("aria-label") || "").trim();
  }

  function geminiEntries() {
    headingCache = new WeakMap();
    const chats = new Map();
    const rows = new Set();
    for (const node of document.querySelectorAll(geminiRow)) {
      if (node.matches(".conversation-items-container") && node.querySelector('[data-test-id="conversation"]')) continue;
      if (node.matches(".conversation-items-container") && node.querySelectorAll("a[href]").length > 1) {
        for (const link of node.querySelectorAll("a[href]")) if (chatId(link)) rows.add(link);
        continue;
      }
      const row = node;
      if (row.closest('article, [role="dialog"], [role="menu"], [data-test-id="notebook-item"]') &&
          !row.matches('[data-test-id="conversation"]')) continue;
      rows.add(row);
    }
    for (const link of document.querySelectorAll('a[href]')) {
      if (!chatId(link) || link.closest(geminiRow) || link.querySelector(geminiRow)) continue;
      if (collectionArea(link) ||
          (/^\/(?:u\/\d+\/)?app\/[\w-]+\/?$/.test(link.pathname) && link.closest("aside, bard-sidenav, mat-sidenav")) ||
          link.closest('conversations-list, #sidenav-section-content-chats, notebook-chat-list, [data-notebook-id]')) {
        rows.add(link);
      }
    }
    for (const row of rows) {
      if (!visible(row) || row.closest('article, [role="dialog"], [role="menu"]')) continue;
      const identity = geminiIdentity(row);
      if (!identity) continue;
      const {id, link} = identity;
      const title = geminiTitle(row, link);
      if (!title) continue;
      const area = collectionOnly ? collectionArea(row) : row.closest(platform.sidebar) || row.parentElement;
      if (!area) continue;
      let group = category(link || row, id, row);
      if (collectionOnly && group !== "pinned") group = "notebooks";
      addChat(chats, {id, title, link, row, area, group, control: link ? null : row});
    }
    return [...chats.values()];
  }

  function geminiAction(row) {
    let scope = row;
    const container = row.closest(".conversation-items-container") || (row.matches("a") && row.parentElement);
    if (container && !container.matches(platform.sidebar) &&
        container.querySelectorAll('[data-test-id="conversation"]').length <= 1 &&
        container.querySelectorAll("a[href]").length <= 1) scope = container;
    const buttons = [...scope.querySelectorAll('button, [role="button"][aria-haspopup="menu"]')]
      .filter(el => enabled(el) && !el.closest('[hidden], [inert]') && !matchesLabel(el, deleteWords) &&
        !matchesLabel(el, unpin) && !el.matches('[data-test-id*="pin-button"], [data-test-id*="share-button"]'));
    const preferred = buttons.filter(el => el.matches('[aria-haspopup="menu"], [data-test-id*="action"], [data-test-id*="more"], .mat-mdc-menu-trigger') ||
      matchesLabel(el, moreWords));
    const button = unique(preferred) || unique(buttons);
    return button ? {button, direct:false} : null;
  }

  function geminiConfirm(dialog) {
    const heading = dialog.querySelector('h1,h2,h3,[role="heading"],[mat-dialog-title],.mat-mdc-dialog-title');
    const title = normalize(heading?.textContent || dialog.textContent || "");
    if (/\b(?:notebook|cuaderno|all chats|todos los chats|todas las conversaciones|chats|conversations|conversaciones)\b/.test(title) ||
        !/\b(?:chat|conversation|conversacion)\b/.test(title) ||
        !/\b(?:delete|eliminar|borrar|elimina|borras|eliminaras)\b/.test(title)) return null;
    return unique(allVisible(controlSelector, dialog).filter(button => enabled(button) && matchesLabel(button, deleteWords)));
  }

  function entries() {
    if (gemini) return geminiEntries();
    headingCache = new WeakMap();
    const chats = new Map();
    const representedActions = new Set();
    const grokAreas = grokChatAreas();
    for (const link of document.querySelectorAll("a[href]")) {
      const id = chatId(link);
      if (!id || !visible(link)) continue;
      const namedAction = grok ? neighborAction(link) : null;
      const title = (link.getAttribute("aria-label") || link.innerText || "").trim();
      if (!title) continue;
      const area = grokAreas.find(container => container.contains(link)) || historyArea(link);
      if (!area) continue;
      if (namedAction) representedActions.add(namedAction);
      // Prefer the dedicated history page when the sidebar lists the same chat.
      const inHistory = platform.historyPath?.test(location.pathname) &&
        link.closest('main, [role="main"]') && !link.closest(platform.sidebar);
      let group = category(link, id);
      if (collectionOnly && group !== "pinned") group = "projects";
      addChat(chats, { id, title, link, area, group }, inHistory);
    }
    grokRows(chats, grokAreas, representedActions);
    return [...chats.values()];
  }

  function moreChatsButton(chats, pattern = moreChatsWords) {
    if (!chats.length) return null;
    const rows = chats.map(chat => chat.link || chat.control);
    const candidates = allVisible(controlSelector)
      .filter(button => (!collectionOnly || collectionArea(button)) && enabled(button) && (matchesLabel(button, pattern) ||
        (pattern === moreChatsWords && button.matches('[data-testid="load-more-chats"], [data-test-id="show-more-conversations"], [data-testid="history-load-more"]')) ||
        (pattern === nextPage && button.matches('[rel="next"], [data-testid="next-page"]')) ||
        (pattern === previousPage && button.matches('[rel="prev"], [data-testid="previous-page"]'))) && !button.closest("a[href], article"));
    // A pagination control must share a list with at least one conversation.
    // Choosing the closest common ancestor avoids unrelated "Show more" buttons.
    const ranked = [];
    for (const button of candidates) {
      for (let area = button.parentElement, depth = 0;
        area && !area.matches("body, html") && depth < 8;
        area = area.parentElement, depth += 1) {
        if (!collectionOnly && area.matches('main, [role="main"]') && !platform.historyPath?.test(location.pathname)) break;
        if (rows.some(row => area.contains(row))) {
          ranked.push({ button, depth });
          break;
        }
      }
    }
    const closest = Math.min(...ranked.map(item => item.depth));
    return unique(ranked.filter(item => item.depth === closest))?.button || null;
  }

  function scrollAreas(chats) {
    const areas = new Set();
    for (const chat of chats) {
      let box = (chat.link || chat.control).parentElement;
      for (; box && box !== document.body; box = box.parentElement) {
        if (areas.has(box)) break;
        if (box.scrollHeight > box.clientHeight + 2 && box.clientHeight &&
            /^(auto|scroll|overlay)$/.test(getComputedStyle(box).overflowY)) {
          areas.add(box);
          break;
        }
      }
      if (box === document.body && (collectionOnly || platform.historyPath?.test(location.pathname)) &&
          document.scrollingElement.scrollHeight > innerHeight + 2) areas.add(document.scrollingElement);
    }
    return [...areas];
  }

  async function loadMoreChats(onUpdate, shouldStop, targetId, onSnapshot) {
    const start = location.href;
    if (deepseek && !shouldStop()) {
      const folded = unique(allVisible('[role="button"][aria-expanded="false"]').filter(node =>
        !node.closest("a, article, main") && pinnedText(normalize(node.textContent))));
      if (folded) {
        folded.click();
        await waitFor(() => shouldStop() || folded.getAttribute("aria-expanded") === "true", 1200);
      }
    }
    const found = new Map();
    const positions = new Map();
    const observed = new Set();
    const back = previousPage;
    const next = nextPage;
    const stopped = () => shouldStop() || location.href !== start;
    const partial = "Some history may still be missing. Refresh to scan again.";
    let live = entries();
    let note = "";
    let rewind = true;
    let lastProgress = performance.now();
    let idle = 0;
    let previous = "";
    const append = () => {
      onSnapshot?.();
      for (const {id, title, group = "regular", control} of live) {
        const known = found.get(id);
        if (!known || rank[group] > rank[known.group]) {
          found.set(id, { id, title, group, control: gemini && !id.startsWith("gemini-row:") ? null : control });
        }
      }
      onUpdate?.(found.size);
    };
    try {
      if (platform.historyPath?.test(location.pathname) && !live.some(chat => (chat.link || chat.control).closest("main"))) {
        await waitFor(() => stopped() || (live = entries()).some(chat => (chat.link || chat.control).closest("main")), 1400);
      }
      if (!live.length) {
        await waitFor(() => stopped() || (live = entries()).length, 3600);
      }
      while (!stopped() && live.length) {
        if (targetId && live.some(chat => chat.id === targetId)) break;
        const before = found.size;
        append();
        const boxes = scrollAreas(live);
        const fingerprint = live.map(chat => chat.id).join("|");
        const position = boxes.map(box => Math.round(box.scrollTop)).join(",");
        const key = [rewind, live.length, live[0].id, live.at(-1).id, position].join("/");
        if (found.size > before || key !== previous) lastProgress = performance.now();
        if (performance.now() - lastProgress > 10000) { note = partial; break; }
        previous = key;
        const busy = () => [...new Set(live.map(chat => chat.area))].some(area => area.querySelector('[aria-busy="true"],[role="progressbar"],[data-loading="true"]'));
        const inLibrary = collectionOnly || platform.historyPath?.test(location.pathname);
        const prev = rewind && inLibrary && moreChatsButton(live, back);
        if (!prev && rewind) {
          rewind = false;
          let moved = false;
          for (const box of boxes) {
            positions.set(box, box.scrollTop);
            if (box.scrollTop > 1) {
              box.scrollTo({top:0, behavior:"instant"});
              moved = true;
            }
          }
          if (moved) {
            await delay(120);
            live = entries();
            continue;
          }
        }
        const more = prev || moreChatsButton(live) || (inLibrary && moreChatsButton(live, next));
        const scroll = boxes.find(box => box.scrollTop + box.clientHeight < box.scrollHeight - 2);
        if (more || scroll) {
          if (observed.has(key)) { note = partial; break; }
          observed.add(key);
          idle = 0;
          if (more) {
            more.click();
            const changed = await waitFor(() => {
              if (stopped()) return true;
              const updated = entries();
              if (!updated.length || updated.map(chat => chat.id).join("|") === fingerprint) return false;
              live = updated;
              return true;
            }, 6000);
            if (!changed) { note = partial; break; }
          } else {
            // Overlap each viewport to retain items even in a recycled/virtual list.
            if (!positions.has(scroll)) positions.set(scroll, scroll.scrollTop);
            // A busy tab can deliver scroll events later than a fixed timer.
            // Wait for the site to render the new window before moving again.
            const source = scroll === document.scrollingElement ? document : scroll;
            let received = false;
            const onScroll = () => { received = true; };
            source.addEventListener("scroll", onScroll, {once:true});
            scroll.scrollBy({top:Math.max(1, Math.floor(scroll.clientHeight * 0.78)), behavior:"instant"});
            await waitFor(() => received || stopped(), 700);
            source.removeEventListener("scroll", onScroll);
            await delay(65);
            live = entries();
          }
        } else {
          // Infinite lists often fetch after the scroll event or an intersection callback.
          if (!busy() && ++idle >= (boxes.length ? 9 : 4)) break;
          await delay(160);
          const after = entries();
          if (after.map(chat => chat.id).join("|") !== fingerprint) idle = 0;
          live = after;
        }
        if (!live.length && !stopped()) {
          await waitFor(() => stopped() || (live = entries()).length, 3200);
          if (!live.length) note = partial;
        }
      }
    } finally {
      if (!targetId && location.href === start) {
        for (const [box, top] of positions) if (box.isConnected) box.scrollTo({top, behavior:"instant"});
      }
    }
    if (location.href !== start) throw new Error("The page changed during the scan. Refresh the list.");
    return { chats: [...found.values()], live, note };
  }

  function rowAction(link) {
    if (deepseek && visible(link)) {
      // The icon is nested in the conversation link. Its wrapper may only
      // receive layout on CSS :hover, which synthetic mouseover cannot set.
      const icon = unique([...link.querySelectorAll('.ds-button--icon[role="button"], .ds-icon-button[role="button"]')]
        .filter(item => item.closest("a[href]") === link && enabled(item) &&
          !item.closest("[hidden], [inert]") && !matchesLabel(item, deleteWords) &&
          !matchesLabel(item, /^(?:(?:un)?pin|(?:des)?fijar|share|compartir)$/)));
      if (icon) return { button: icon, direct: false };
    }
    let row = link;
    for (let depth = 0; row && depth < 7; depth += 1, row = row.parentElement) {
      const neighboringChat = [...row.querySelectorAll("a[href]")]
        .some(anchor => anchor !== link && chatId(anchor));
      if (neighboringChat || row.matches("main, nav, aside, body") || (collectionOnly && row === collectionArea(link))) break;
      const controls = allVisible(controlSelector, row).filter(enabled);
      if (deepseek && row === link) {
        const trigger = unique(controls.filter(item => !item.parentElement.closest('[role="button"]') &&
          !matchesLabel(item, deleteWords) && !matchesLabel(item, /^(?:un)?pin$/)));
        if (trigger) return { button: trigger, direct: false };
      }
      const menuButtons = controls.filter(button => !matchesLabel(button, deleteWords) &&
        (button.matches(moreSelector) || matchesLabel(button, moreWords) || (grok && actionTitle(button))));
      if (menuButtons.length > 0) {
        const button = unique(menuButtons);
        if (button) return { button, direct: false };
        break;
      }
      if (platform.name === "Grok") {
        const button = unique(controls.filter(control => matchesLabel(control, deleteWords)));
        if (button) return { button, direct: true };
      }
    }
    return null;
  }

  const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  async function waitFor(read, milliseconds = 2500) {
    const expires = performance.now() + milliseconds;
    do {
      const result = read();
      if (result) return result;
      await delay(45);
    } while (performance.now() < expires);
    return null;
  }

  function mousePress(button) {
    const bounds = button.getBoundingClientRect();
    const mouse = {
      bubbles: true, cancelable: true, composed: true, button: 0,
      detail: 1, clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2
    };
    const pointer = { ...mouse, pointerType: "mouse", pointerId: 1, isPrimary: true };
    button.dispatchEvent(new PointerEvent("pointerdown", { ...pointer, buttons: 1 }));
    button.dispatchEvent(new MouseEvent("mousedown", { ...mouse, buttons: 1 }));
    button.dispatchEvent(new PointerEvent("pointerup", { ...pointer, buttons: 0 }));
    button.dispatchEvent(new MouseEvent("mouseup", { ...mouse, buttons: 0 }));
    return pointer;
  }

  async function openMenu(action, link) {
    if (action) {
      const { button } = action;
      if (gemini) {
        button.click();
        return;
      }
      if (deepseek && link.contains(button)) {
        // DeepSeek also handles shortcuts on the enclosing link. Stay on
        // this chat list and activate only the icon's click handler.
        button.click();
        return;
      }
      // Radix opens on pointerdown. Base UI records pointerdown and opens on mousedown.
      mousePress(button);
      if (await waitFor(() => allVisible(menuSelector).length || button.getAttribute("aria-expanded") === "true", 100)) return;
      button.click();
      return;
    }
    const bounds = link.getBoundingClientRect();
    const mouse = {
      bubbles: true, cancelable: true, button: 2, buttons: 2,
      clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2
    };
    link.dispatchEvent(new PointerEvent("pointerdown", { ...mouse, pointerType: "mouse" }));
    link.dispatchEvent(new MouseEvent("mousedown", mouse));
    link.dispatchEvent(new MouseEvent("contextmenu", mouse));
    link.dispatchEvent(new PointerEvent("pointerup", { ...mouse, buttons: 0, pointerType: "mouse" }));
    link.dispatchEvent(new MouseEvent("mouseup", { ...mouse, buttons: 0 }));
  }

  const optionSelector = 'input[type="checkbox"], [role="checkbox"], [role="switch"]';

  function optionState(option) {
    const values = [];
    if (option instanceof HTMLInputElement && option.type === "checkbox") {
      values.push(option.indeterminate ? "mixed" : String(option.checked));
    }
    if (option.hasAttribute("aria-checked")) values.push(option.getAttribute("aria-checked"));
    const state = option.getAttribute("data-state");
    if (state === "checked" || state === "unchecked") values.push(String(state === "checked"));
    if (!values.length || values.some(value => value !== values[0])) return "unknown";
    return values[0];
  }

  function isFileDeletion(option) {
    const label = normalize([
      ...[...(option.labels ?? [])].map(element => element.textContent),
      option.getAttribute("aria-label"), option.closest("label")?.textContent, option.textContent,
      ...((option.getAttribute("aria-labelledby") || "").split(/\s+/)
        .map(id => document.getElementById(id)?.textContent))
    ].filter(Boolean).join(" "));
    return /\b(?:files?|archivos?)\b/.test(label) &&
      /\b(?:delete|remove|eliminar|borrar|quitar)\b/.test(label) &&
      !/\b(?:keep|preserve|conservar|mantener|guardar|no|not)\b/.test(label);
  }

  async function keepChatFiles(dialog, guard) {
    // React can update the checked state later, or replace the control entirely.
    // Never toggle twice, and never treat a missing control as an unchecked one.
    let sawFileOption = false;
    let toggled = false;
    let stableSince = null;
    const ready = await waitFor(() => {
      guard();
      if (!visible(dialog)) throw new Error("The confirmation changed. Nothing was confirmed.");
      const options = allVisible(optionSelector, dialog);
      const files = options.filter(isFileDeletion);
      if (files.length) sawFileOption = true;
      const pending = options.filter(option => optionState(option) !== "false");
      if (pending.some(option => !files.includes(option))) {
        throw new Error("An unfamiliar option is enabled. The chat was kept.");
      }
      const blocked = dialog.matches('[aria-busy="true"]') ||
        allVisible('[aria-busy="true"], [role="progressbar"]', dialog).length;
      if (pending.length || blocked || (sawFileOption && !files.length)) {
        stableSince = null;
        const option = unique(pending);
        if (!blocked && !toggled && option && optionState(option) === "true" && enabled(option)) {
          toggled = true;
          option.click();
        }
        return false;
      }
      stableSince ??= performance.now();
      return performance.now() - stableSince >= (sawFileOption ? 150 : 250);
    }, 3500);
    if (!ready) throw new Error("Could not verify that file deletion was off. The chat was kept.");
  }

  function deepSeekConfirm(dialog) {
    const modal = dialog.querySelector(".ds-modal-content") || dialog;
    const title = normalize(modal.querySelector('.ds-modal-content__title, h1, h2, [role="heading"]')?.textContent || "");
    if (/\b(?:all|todos|todas|selected|seleccionad[oa]s?|chats|conversaciones|conversations|history|historial)\b/.test(title)) {
      throw new Error("DeepSeek opened a bulk action. Nothing was confirmed.");
    }
    const footer = modal.querySelector(".ds-modal-content__footer") || modal;
    const candidates = allVisible(controlSelector, footer).filter(button =>
      enabled(button) && matchesLabel(button, deleteWords));
    return unique(candidates.filter(button => button.matches(".ds-button--error"))) || unique(candidates);
  }

  async function remove(chat, expectedUrl, shouldStop) {
    let history = entries();
    let current = history.find(entry => entry.id === chat.id);
    if (!current && !chat.id.startsWith("grok-row:")) {
      const result = await loadMoreChats(null, () => shouldStop() || location.href !== expectedUrl, chat.id);
      history = result.live;
      current = history.find(entry => entry.id === chat.id);
    }
    const oldDialogs = new Set(allVisible(dialogSelector));
    const guard = () => {
      if (shouldStop() || location.href !== expectedUrl) {
        throw new Error("The batch was interrupted.");
      }
    };
    guard();
    if (platform.categories && current && current.group !== chat.group) throw new Error("This chat changed categories. Refresh the list.");
    if (!current || current.title !== chat.title || (chat.control && chat.control !== current.control)) throw new Error("The chat changed or is no longer available.");
    if (allVisible(menuSelector).length) throw new Error("Close the open site menu and try again.");

    const { link, control, area, row } = current;
    if (gemini) {
      row.scrollIntoView({ block: "nearest", behavior: "instant" });
      row.dispatchEvent(new MouseEvent("mouseover", {bubbles:true}));
      row.dispatchEvent(new MouseEvent("mouseenter"));
      await delay(60);
      guard();
    }
    if (link) {
      link.scrollIntoView({ block: "nearest", behavior: "instant" });
      link.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      link.dispatchEvent(new MouseEvent("mouseenter"));
      await delay(30);
      guard();
      if (!link.isConnected || chatId(link) !== chat.id) throw new Error("The conversation moved during scrolling.");
    }
    const target = link || control;
    if ([...oldDialogs].some(dialog => !dialog.contains(target))) {
      throw new Error("Close the open site dialog and try again.");
    }
    const action = gemini ? geminiAction(row) : control ? { button: control, direct: false } : rowAction(link);
    if (!action && platform.name !== "Grok") throw new Error("No menu was found for this chat.");
    const sameRow = () => target.isConnected &&
      (gemini ? row.isConnected && geminiIdentity(row)?.id === chat.id && geminiTitle(row, link) === chat.title :
        link ? chatId(link) === chat.id : actionTitle(control) === chat.title);
    if (!sameRow()) throw new Error("The conversation moved before opening the menu.");

    let menu;
    let removeControl = action?.direct ? action.button : null;
    if (!removeControl) {
      await openMenu(action, target);
      menu = await waitFor(() => {
        const menus = allVisible(menuSelector);
        return unique(menus.filter(parent => !menus.some(other => parent !== other && parent.contains(other))));
      });
      guard();
      if (!menu) throw new Error("The site did not open an individual chat menu.");
      if (!sameRow()) throw new Error("The row changed when its menu opened.");
      const menuId = action?.button.getAttribute("aria-controls");
      if (menuId && menu.id !== menuId) throw new Error("The open menu belongs to another control.");
      removeControl = deepseek || gemini ? await waitFor(() => {
        guard();
        return sameRow() && visible(menu) && deleteMenuItem(menu);
      }, 2200) : deleteMenuItem(menu);
      if (!removeControl) throw new Error("No individual delete action was found.");
      if (platform.categories) {
        const items = allVisible('[role="menuitem"], button, .ds-dropdown-menu-option, [data-test-id="unpin-button"]', menu);
        const pinned = items.some(item => item.matches('[data-test-id="unpin-button"], [data-testid^="unpin-"]') ||
          matchesLabel(item, unpin) || (claude && matchesLabel(item, unstar)));
        const project = (isGPT || claude) && items.some(item => matchesLabel(item,
          /^(?:remove from project|move out of project|quitar del proyecto|sacar del proyecto|eliminar del proyecto)$/));
        const notebook = gemini && items.some(item => matchesLabel(item,
          /^(?:remove from notebook|move out of notebook|quitar del cuaderno|sacar del cuaderno|eliminar del cuaderno)$/));
        const protectedGroup = pinned ? "pinned" : project ? "projects" : notebook ? "notebooks" : null;
        if (protectedGroup && rank[protectedGroup] > rank[chat.group]) {
          classified.set(chat.id, protectedGroup);
          menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          throw new Error("This chat belongs in " + protectedGroup + ". It was kept. Refresh to regroup it.");
        }
      }
    }

    guard();
    if (deepseek && (!sameRow() || !visible(removeControl))) {
      throw new Error("The DeepSeek chat menu changed before deletion.");
    }
    const neighborIds = new Set(history.filter(entry => entry.area === area && entry.id !== chat.id)
      .map(entry => entry.id));
    const gone = () => {
      if (gemini) {
        if (sameRow() || !visible(area)) return false;
        return !geminiEntries().some(entry => entry.id === chat.id ||
          (chat.id.startsWith("gemini-row:") && entry.title === chat.title));
      }
      if (link && target.isConnected && chatId(target) === chat.id) return false;
      if (visible(area)) {
        return link
          ? ![...area.querySelectorAll("a[href]")].some(anchor => chatId(anchor) === chat.id)
          : ![...area.querySelectorAll(titledActionSelector)]
            .some(button => normalize(actionTitle(button) || "") === normalize(chat.title));
      }
      if (!link || area.isConnected) return false;
      const replacementRows = allVisible("a[href]").filter(anchor => chatId(anchor) && historyArea(anchor));
      return replacementRows.some(anchor => neighborIds.has(chatId(anchor))) &&
        !replacementRows.some(anchor => chatId(anchor) === chat.id);
    };
    const readResult = () => {
      const opened = allVisible(dialogSelector).filter(item => !oldDialogs.has(item));
      const dialog = unique(opened.filter(item => !opened.some(outer => outer !== item && outer.contains(item))));
      return dialog ? { dialog } : (grok && gone() ? { gone: true } : null);
    };
    removeControl.click();
    const result = await waitFor(readResult, 7000);

    if (result?.gone) return;
    if (!result?.dialog) throw new Error("Could not verify the deletion in history.");
    guard();
    const { dialog } = result;
    if (deepseek && !await waitFor(() => {
      guard();
      return readResult()?.dialog === dialog && deepSeekConfirm(dialog);
    }, 3500)) {
      throw new Error("DeepSeek did not show the individual Delete chat button.");
    }
    if (gemini && !await waitFor(() => {
      guard();
      return readResult()?.dialog === dialog && geminiConfirm(dialog);
    }, 2500)) throw new Error("Gemini did not show a single-chat confirmation. Nothing was confirmed.");
    if (collectionOnly && !gemini) {
      const header = dialog.querySelector('h1,h2,h3,[role="heading"],[data-testid="dialog-title"]');
      const title = normalize(header?.textContent || dialog.textContent || "");
      if (!/\b(chat|conversation|conversacion)\b/.test(title) ||
          /\b(project|proyecto|chats|conversations|conversaciones)\b/.test(title)) {
        throw Error("The site did not confirm an individual chat. Nothing was confirmed.");
      }
    }
    if (isGPT || deepseek || gemini || collectionOnly) {
      await keepChatFiles(dialog, guard);
      guard();
      if (readResult()?.dialog !== dialog || !sameRow() ||
          allVisible(optionSelector, dialog).some(option => optionState(option) !== "false")) {
        throw new Error("The chat or its deletion options changed. Nothing was confirmed.");
      }
    }
    const confirm = gemini ? geminiConfirm(dialog) : deepseek ? deepSeekConfirm(dialog) : unique(allVisible(controlSelector, dialog)
      .filter(button => enabled(button) && matchesLabel(button, deleteWords)));
    if (!confirm) throw new Error("The site showed an unfamiliar confirmation.");
    guard();
    confirm.click();
    let absentSince = null;
    const confirmed = () => {
      if (!gone() || visible(dialog) || (deepseek && menu && visible(menu))) {
        absentSince = null;
        return false;
      }
      if (!deepseek && !gemini) return true;
      if ([...document.querySelectorAll("a[href]")].some(anchor => chatId(anchor) === chat.id && historyArea(anchor))) {
        absentSince = null;
        return false;
      }
      absentSince ??= performance.now();
      return performance.now() - absentSince >= 320;
    };
    if (await waitFor(confirmed, 6500)) return;
    if (!confirmed()) {
      throw new Error("The site did not confirm removal from history.");
    }
  }

  function deleteMenuItem(menu) {
    if (gemini) {
      const target = unique(allVisible('[data-test-id="delete-button"]', menu).filter(enabled));
      if (target) return target;
    }
    return unique(allVisible('[role="menuitem"], button, .ds-dropdown-menu-option--error, [data-testid="delete-chat-trigger"]', menu)
      .filter(item => !item.parentElement.closest('[role="menuitem"]') &&
        enabled(item) && (matchesLabel(item, deleteWords) ||
          (platform.name === "Claude" && item.matches('[data-testid="delete-chat-trigger"]')))));
  }

  return {
    platform, entries, loadMoreChats, remove,
    restrictToCollection() { collectionOnly = true; },
    dom: { labels, projectWords, notebookWords, chatTabs, nextPage, allVisible, chatId, controlSelector, deleteWords, dialogSelector, enabled,
      matchesLabel, moreChatsWords, mousePress, normalize, unique, visible, waitFor }
  };
})();
