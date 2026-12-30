const grokXHistory = (() => {
  const {
    labels, allVisible, chatId, controlSelector, deleteWords, dialogSelector, enabled,
    matchesLabel, moreChatsWords, mousePress, normalize, unique, visible, waitFor
  } = chatHistory.dom;
  const openWords = labels(/^(?:buscar (?:chats|conversaciones)|historial de grok|(?:search (?:chats|conversations)|grok history))$/, "Chats durchsuchen|Chats suchen|Grok-Verlauf|Rechercher des discussions|Rechercher dans les discussions|Rechercher des conversations|Historique de Grok|Cerca chat|Cerca nelle chat|Cronologia di Grok|チャットを検索|チャット履歴|Grok の履歴|Pesquisar conversas|Buscar conversas|Pesquisar chats|Histórico do Grok|Поиск по чатам|Искать в чатах|История Grok|搜索聊天|搜索对话|聊天记录|Grok 历史记录");
  const searchWords = labels(/^(?:buscar en (?:conversaciones|chats)|buscar (?:chats|conversaciones)|historial de grok|search(?: in)? (?:conversations|chats)|grok history)$/, "Chats durchsuchen|Chats suchen|Grok-Verlauf|Rechercher des discussions|Rechercher dans les discussions|Rechercher des conversations|Historique de Grok|Cerca chat|Cerca nelle chat|Cronologia di Grok|チャットを検索|チャット履歴|Grok の履歴|Pesquisar conversas|Buscar conversas|Pesquisar chats|Histórico do Grok|Поиск по чатам|Искать в чатах|История Grok|搜索聊天|搜索对话|聊天记录|Grok 历史记录");
  const closeWords = labels(/^(?:close|cerrar)$/, "Schließen|Fermer|Chiudi|閉じる|Fechar|Закрыть|关闭");
  const confirmWords = /^(?:confirm(?:ar)?(?: (?:deletion|delete|(?:la )?eliminacion|(?:el )?borrado))?|yes,? delete|si,? eliminar|eliminar definitivamente|permanently delete|[✓✔])$/;
  const cancelWords = /^(?:cancel(?:ar)?(?: (?:deletion|delete|(?:la )?eliminacion|(?:el )?borrado))?|[×✕✖])$/;
  const deletionPrompt = /(?:\b(?:borr\w*|elimin\w*|delet\w*)\b.{0,90}\b(?:chat|conversacion|conversation)\b|\b(?:chat|conversacion|conversation)\b.{0,90}\b(?:borr\w*|elimin\w*|delet\w*)\b)/;
  const bulkPrompt = /(?:\b(?:todos|todas|all)\b.{0,35}\b(?:chats|conversaciones|conversations)\b|\b(?:historial completo|entire history|all history)\b)/;
  const emptyHistory = /^(?:no (?:conversations|chats)(?: yet| found)?|(?:aun |todavia )?no (?:hay|tienes|se encontraron) (?:conversaciones|chats)(?: aun| todavia)?|sin (?:conversaciones|chats)|(?:tu )?historial (?:esta |de chats )?vacio)\.?$/;
  const rowSelector = 'li, [role="listitem"]';
  const searchSelector = 'input, [role="searchbox"]';

  function searchField(dialog) {
    return allVisible(searchSelector, dialog).find(field => [
      field.getAttribute("placeholder"), field.getAttribute("aria-label")
    ].some(label => label && searchWords.test(normalize(label))));
  }

  function historyDialog() {
    return unique(allVisible(dialogSelector).filter(dialog => searchField(dialog) &&
      ![...dialog.querySelectorAll(dialogSelector)].some(child => visible(child) && searchField(child))));
  }

  function clickControl(scope, words) {
    return unique(allVisible(controlSelector, scope)
      .filter(control => enabled(control) && matchesLabel(control, words)));
  }

  async function open(check) {
    check();
    let dialog = historyDialog();
    if (!dialog) {
      const trigger = unique(allVisible('[data-testid="grok-history-button"], [data-testid="grok-search-chats"]').filter(enabled)) || clickControl(document, openWords);
      if (!trigger) throw new Error("Open the Grok sidebar to access Search chats.");
      trigger.click();
      dialog = await waitFor(historyDialog, 300);
      if (!dialog && trigger.isConnected && enabled(trigger)) {
        check();
        const press = mousePress(trigger);
        dialog = await waitFor(historyDialog, 220);
        if (!dialog && trigger.isConnected) {
          trigger.dispatchEvent(new PointerEvent("click", { ...press, buttons: 0 }));
          dialog = await waitFor(historyDialog, 3000);
        }
      }
    }
    check();
    if (!dialog) throw new Error("X did not open conversation history.");
    const field = searchField(dialog);
    if (field.value?.trim()) throw new Error("Clear the search field in X to scan the entire history.");
    return dialog;
  }

  function close(dialog) {
    if (dialog === historyDialog()) clickControl(dialog, closeWords)?.click();
  }

  function rows(dialog) {
    const byId = new Map();
    const ambiguous = new Set();
    for (const row of allVisible(rowSelector, dialog)) {
      const links = allVisible("a[href]", row).filter(link => chatId(link));
      const candidates = new Set(links.map(chatId));
      if (candidates.size !== 1) continue;
      const id = candidates.values().next().value;
      const titleLink = links.find(link => link.innerText.trim());
      const title = titleLink?.innerText.trim() || links[0]?.getAttribute("aria-label")?.trim();
      if (!title || ambiguous.has(id)) continue;
      if (byId.has(id)) {
        byId.delete(id);
        ambiguous.add(id);
        continue;
      }
      byId.set(id, { id, title, row, button: clickControl(row, deleteWords) });
    }
    return byId;
  }

  function listScroller(dialog, entries) {
    let parent = entries.values().next().value?.row?.parentElement;
    for (; parent && dialog.contains(parent); parent = parent.parentElement) {
      if (parent.scrollHeight > parent.clientHeight + 4 &&
          /^(?:auto|scroll|overlay)$/.test(getComputedStyle(parent).overflowY)) return parent;
    }
    return null;
  }

  async function scan(dialog, check, { targetId, onCount } = {}) {
    const found = new Map();
    let scroller;
    let complete = false;
    let idleSince = performance.now();
    let lastPosition = -1;
    let lastSize = -1;
    for (let page = 0; ; page += 1) {
      check();
      if (historyDialog() !== dialog) throw new Error("X closed the history while loading chats.");
      if (searchField(dialog)?.value?.trim()) throw new Error("The search in X changed during the scan.");
      const current = rows(dialog);
      if (targetId && current.has(targetId)) {
        return { found, target: current.get(targetId), complete: false };
      }
      for (const [id, row] of current) {
        if (row.button) found.set(id, { id, title: row.title });
      }
      onCount?.(found.size);

      scroller = listScroller(dialog, current) || scroller;
      const position = scroller?.scrollTop ?? 0;
      if (found.size !== lastSize || position !== lastPosition) idleSince = performance.now();
      if (performance.now() - idleSince > 10000) break;
      lastSize = found.size;
      lastPosition = position;
      if (page === 0 && scroller && scroller.scrollTop > 0) {
        scroller.scrollTop = 0;
        await waitFor(() => rowsChanged(dialog, current), 350);
        continue;
      }
      const more = clickControl(dialog, moreChatsWords);
      if (more) {
        more.click();
      } else {
        if (!scroller || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
          // Wait for a final fetch already triggered by scrolling to the end.
          const changed = await waitFor(() => rowsChanged(dialog, current) ||
            clickControl(dialog, moreChatsWords) || (scroller &&
              scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2), scroller ? 1400 : 700);
          if (changed || allVisible('[aria-busy="true"], [role="progressbar"]', dialog).length) continue;
          complete = true;
          break;
        }
        scroller.scrollTop += Math.max(1, Math.floor(scroller.clientHeight * 0.85));
      }
      const updated = await waitFor(() => rowsChanged(dialog, current) ||
        (more && !more.isConnected), more ? 5500 : 95);
      if (more && !updated) break;
    }
    check();
    return { found, target: null, complete };
  }

  function rowsChanged(dialog, before) {
    const after = rows(dialog);
    return after.size !== before.size || [...after.keys()].some(id => !before.has(id));
  }

  async function discover(check, onCount) {
    const dialog = await open(check);
    try {
      await waitFor(() => rows(dialog).size, 1200);
      const { found, complete } = await scan(dialog, check, { onCount });
      return {
        chats: [...found.values()],
        note: complete ? "" : "Some history may still be missing. Refresh to scan again."
      };
    } finally {
      close(dialog);
    }
  }

  function deletionConfirmation(dialog, baseline) {
    for (const candidate of allVisible(dialogSelector)) {
      if (candidate === dialog || baseline.has(candidate)) continue;
      const text = normalize(candidate.textContent || "");
      const specificSheet = candidate.matches('[data-testid="confirmationSheetDialog"]');
      if (bulkPrompt.test(text) || (!specificSheet && !deletionPrompt.test(text))) continue;
      const direct = clickControl(candidate, deleteWords);
      if (direct) return { dialog: candidate, button: direct };
      const confirm = clickControl(candidate, confirmWords);
      if (confirm) return { dialog: candidate, button: confirm };
    }
    return null;
  }

  function rowControls(row) {
    return allVisible(controlSelector, row).filter(enabled);
  }

  function labelledPair(row, controls) {
    // X uses "Delete" twice. Only the second button is grouped with Cancel.
    // The similar rename state has Cancel + Save and an editable title.
    if (row.querySelector('input, textarea, [contenteditable="true"], [role="textbox"]')) return null;
    const cancel = unique(controls.filter(button => matchesLabel(button, cancelWords)));
    const accept = unique(controls.filter(button =>
      matchesLabel(button, deleteWords) || matchesLabel(button, confirmWords)));
    if (!cancel || !accept || cancel === accept) return null;
    for (let group = cancel.parentElement; group && row.contains(group); group = group.parentElement) {
      if (!group.contains(accept)) continue;
      if (controls.filter(button => group.contains(button)).length !== 2) return null;
      return { button: accept, cancel };
    }
    return null;
  }

  function controlSignature(button) {
    return [
      button.getAttribute("aria-label"), button.getAttribute("title"),
      button.getAttribute("data-testid"), button.textContent,
      button.querySelector("svg")?.innerHTML
    ].join("|");
  }

  function inlineConfirmation(dialog, id, originalRow, baseline) {
    const current = rows(dialog).get(id);
    // The same row may temporarily lose its links while showing the confirmation.
    const row = current?.row || (dialog.contains(originalRow) &&
      ![...originalRow.querySelectorAll("a[href]")].some(link => chatId(link) && chatId(link) !== id)
      ? originalRow : null);
    if (!row) return null;
    const controls = rowControls(row);
    const changed = controls.filter(button => baseline.get(button) !== controlSignature(button));
    const pair = labelledPair(row, controls);
    if (pair && changed.includes(pair.cancel) &&
        (current?.button === pair.button || changed.includes(pair.button))) return pair;
    if (current?.button || controls.some(button => matchesLabel(button, deleteWords))) return null;
    const dismiss = unique(changed.filter(button => matchesLabel(button, cancelWords)));

    // X also renders the inline cancel/check pair as unlabeled icon buttons.
    const groups = new Set(changed.flatMap(button =>
      [button.parentElement, button.parentElement?.parentElement].filter(group => group && row.contains(group))));
    const matches = new Set();
    for (const group of groups) {
      const pair = controls.filter(button => group.contains(button));
      if (pair.length !== 2 || !pair.every(button => changed.includes(button))) continue;
      const [first, second] = pair;
      if (dismiss && pair.includes(dismiss)) {
        const other = first === dismiss ? second : first;
        if (other.querySelector("svg") && !other.textContent.trim() &&
            !other.getAttribute("aria-label") && !other.getAttribute("title")) matches.add(other);
        continue;
      }
      if (!pair.every(button => button.querySelector("svg") && !button.textContent.trim() &&
          !button.getAttribute("aria-label") && !button.getAttribute("title"))) continue;
      const a = first.getBoundingClientRect();
      const b = second.getBoundingClientRect();
      if (Math.abs(a.top - b.top) > 4 || (a.right > b.left && b.right > a.left)) continue;
      matches.add(a.left > b.left ? first : second);
    }
    const button = unique([...matches]);
    return button ? { button } : null;
  }

  function historyIsEmpty(dialog) {
    return allVisible('p, h1, h2, h3, [role="status"]', dialog)
      .some(element => emptyHistory.test(normalize(element.textContent || "")));
  }

  function checkRollback(session, entries) {
    const count = session.removed.size;
    for (const id of entries.keys()) {
      session.removed.delete(id);
    }
    if (session.removed.size !== count) {
      throw new Error("A deleted chat reappeared in X. Check your history before continuing.");
    }
  }

  async function remove(session, chat, check) {
    check();
    if (!session.dialog || historyDialog() !== session.dialog) {
      session.dialog = await open(check);
      await waitFor(() => rows(session.dialog).size || historyIsEmpty(session.dialog), 2500);
    }
    const dialog = session.dialog;
    let before = rows(dialog);
    let current = before.get(chat.id);
    if (!current) {
      current = (await scan(dialog, check, { targetId: chat.id })).target;
      before = rows(dialog);
    }
    if (!current?.button) throw new Error("Delete is no longer available for this chat.");
    checkRollback(session, before);
    const live = before.get(chat.id);
    if (live?.button !== current.button || !live.button.isConnected) {
      throw new Error("The row changed before deletion.");
    }
    if (searchField(dialog)?.value?.trim() || historyDialog() !== dialog ||
        rowControls(live.row).some(button => matchesLabel(button, cancelWords))) {
      throw new Error("The row already had a pending action or the history changed.");
    }
    const baseline = new Set(allVisible(dialogSelector));
    const originalControls = new Map(rowControls(live.row).map(button => [button, controlSignature(button)]));
    let absentSince = null;
    const gone = () => {
      const view = historyDialog();
      if (view !== dialog || searchField(view)?.value?.trim()) {
        absentSince = null;
        return false;
      }
      if (current.row.isConnected) return false;
      const after = rows(view);
      checkRollback(session, after);
      if (after.has(chat.id) || current.row.isConnected ||
          [...view.querySelectorAll("a[href]")].some(link => chatId(link) === chat.id)) {
        absentSince = null;
        return false;
      }
      const stableList = [...after.keys()].some(id => before.has(id)) || historyIsEmpty(view);
      const lastRow = before.size === 1 && !after.size && view.querySelector('ul, [role="list"]') &&
        !allVisible('[aria-busy="true"], [role="progressbar"]', view).length;
      if (!stableList && !lastRow) {
        absentSince = null;
        return false;
      }
      // The native list updates optimistically and can restore the row on error.
      absentSince ??= performance.now();
      return performance.now() - absentSince >= (stableList ? (session.last ? 600 : 330) : 900);
    };
    check();
    live.button.click();
    const result = await waitFor(() => {
      check();
      if (historyDialog() === dialog && searchField(dialog)?.value?.trim()) {
        throw new Error("The search in X changed during deletion.");
      }
      const confirmation = (historyDialog() === dialog &&
        inlineConfirmation(dialog, chat.id, live.row, originalControls)) ||
        deletionConfirmation(dialog, baseline);
      if (confirmation) return { confirmation };
      if (gone()) return { gone: true };
      return null;
    }, 7000);

    if (result?.confirmation) {
      check();
      if (!visible(result.confirmation.button) || !enabled(result.confirmation.button)) {
        throw new Error("The confirmation changed before it could be clicked.");
      }
      result.confirmation.button.click();
    }
    if (result?.gone || await waitFor(gone, result?.confirmation ? 7000 : 600)) return;
    check();
    // The delete can remount the list. Reopen it and verify the identifier across the available pages.
    if (!result || result.confirmation) {
      if (result?.confirmation && result.confirmation.button.isConnected && visible(result.confirmation.button)) {
        throw new Error("X left the deletion confirmation open.");
      }
      session.dialog = await open(check);
      const verification = await scan(session.dialog, check, { targetId: chat.id });
      checkRollback(session, verification.found);
      if (verification.complete && !verification.target && !live.row.isConnected &&
          (verification.found.size > 0 || historyIsEmpty(session.dialog))) return;
    }
    throw new Error("X did not confirm removal from history.");
  }

  return { open, close, remove, discover };
})();
