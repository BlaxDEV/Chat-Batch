// The site's language is independent of Chat Batch's interface language.
const chatLanguages = (() => {
  const options = {
    "en-US":"English (US)", "es-ES":"Español (España)", "de-DE":"Deutsch",
    "fr-FR":"Français", "it-IT":"Italiano", "ja-JP":"日本語", "pt-BR":"Português (Brasil)",
    "ru-RU":"Русский", "zh-CN":"中文（简体）"
  };
  const codes = Object.keys(options);
  const words = {
    choose:"Choose your language|Elige tu idioma|Sprache auswählen|Choisissez votre langue|Scegli la lingua|言語を選択|Escolha seu idioma|Выберите язык|选择语言",
    settings:"Settings|Ajustes|Einstellungen|Paramètres|Impostazioni|設定|Configurações|Настройки|设置",
    language:"Language|Idioma|Sprache|Langue|Lingua|言語|Idioma|Язык|语言",
    continue:"Continue|Continuar|Weiter|Continuer|Continua|続ける|Continuar|Продолжить|继续",
    save:"Save|Guardar|Speichern|Enregistrer|Salva|保存|Salvar|Сохранить|保存",
    saveFailed:"Could not save your language.|No se pudo guardar el idioma.|Sprache konnte nicht gespeichert werden.|Enregistrement impossible.|Impossibile salvare la lingua.|言語を保存できませんでした。|Não foi possível salvar o idioma.|Не удалось сохранить язык.|无法保存语言。",
    title:"{0} chats|Chats de {0}|{0}-Chats|Discussions {0}|Chat di {0}|{0} のチャット|Conversas do {0}|Чаты {0}|{0} 聊天",
    manage:"Manage chats|Gestionar chats|Chats verwalten|Gérer les discussions|Gestisci chat|チャットを管理|Gerenciar conversas|Управление чатами|管理聊天",
    refresh:"Refresh history|Actualizar historial|Verlauf aktualisieren|Actualiser l’historique|Aggiorna cronologia|履歴を更新|Atualizar histórico|Обновить историю|刷新历史记录",
    scanning:"Scanning history…|Analizando historial…|Verlauf wird durchsucht…|Analyse de l’historique…|Analisi della cronologia…|履歴を確認中…|Analisando histórico…|Проверка истории…|正在扫描历史记录…",
    starting:"Starting…|Iniciando…|Starten…|Démarrage…|Avvio…|開始中…|Iniciando…|Запуск…|正在启动…",
    found:"{0} chats found|Chats encontrados: {0}|Gefundene Chats: {0}|Discussions trouvées : {0}|Chat trovate: {0}|{0} 件を検出|Conversas encontradas: {0}|Найдено чатов: {0}|已找到 {0} 个聊天",
    regular:"Regular|Normales|Allgemein|Général|Normali|通常|Gerais|Обычные|常规",
    projects:"Projects|Proyectos|Projekte|Projets|Progetti|プロジェクト|Projetos|Проекты|项目",
    notebooks:"Notebooks|Cuadernos|Notizbücher|Carnets|Quaderni|ノートブック|Cadernos|Блокноты|笔记本",
    pinned:"Pinned|Fijados|Angeheftet|Épinglées|Fissate|固定済み|Fixadas|Закреплённые|已置顶",
    category:"Chat category|Categoría de chat|Chat-Kategorie|Catégorie|Categoria|カテゴリ|Categoria|Категория|聊天分类",
    search:"Search by title|Buscar por título|Nach Titel suchen|Rechercher par titre|Cerca per titolo|タイトルで検索|Buscar por título|Поиск по названию|按标题搜索",
    all:"Select all|Seleccionar todos|Alle auswählen|Tout sélectionner|Seleziona tutto|すべて選択|Selecionar tudo|Выбрать все|全选",
    selected:"{0} of {1} selected|{0} de {1} seleccionados|{0} von {1} ausgewählt|Sélection : {0} sur {1}|Selezionate: {0} su {1}|{1} 件中 {0} 件を選択|{0} de {1} selecionadas|Выбрано {0} из {1}|已选择 {0}/{1}",
    history:"Open full history|Abrir historial completo|Gesamten Verlauf öffnen|Ouvrir tout l’historique|Apri cronologia completa|すべての履歴を開く|Abrir histórico completo|Открыть всю историю|打开完整历史记录",
    cancel:"Cancel|Cancelar|Abbrechen|Annuler|Annulla|キャンセル|Cancelar|Отмена|取消",
    delete:"Delete selected|Eliminar selección|Auswahl löschen|Supprimer la sélection|Elimina selezione|選択したチャットを削除|Excluir seleção|Удалить выбранные|删除所选聊天",
    action:"Delete {0} chats|Eliminar chats ({0})|Chats löschen ({0})|Supprimer la sélection ({0})|Elimina chat ({0})|{0} 件を削除|Excluir conversas ({0})|Удалить выбранные чаты ({0})|删除 {0} 个聊天",
    confirm:"Delete permanently|Eliminar definitivamente|Endgültig löschen|Supprimer définitivement|Elimina definitivamente|完全に削除|Excluir permanentemente|Удалить навсегда|永久删除",
    question:"Permanently delete {0} chats from your account?|¿Eliminar definitivamente los chats seleccionados de tu cuenta ({0})?|Ausgewählte Chats ({0}) endgültig aus deinem Konto löschen?|Supprimer définitivement les discussions sélectionnées ({0}) de votre compte ?|Eliminare definitivamente le chat selezionate ({0}) dal tuo account?|選択した {0} 件のチャットをアカウントから完全に削除しますか？|Excluir permanentemente as conversas selecionadas ({0}) da sua conta?|Навсегда удалить выбранные чаты ({0}) из аккаунта?|要从账号中永久删除选中的 {0} 个聊天吗？",
    canvas:"This also removes content created in those chats, including Canvas documents and apps.|También se eliminará el contenido creado en esos chats, incluidos los documentos y las aplicaciones de Canvas.|Auch erstellte Inhalte wie Canvas-Dokumente und Apps werden gelöscht.|Le contenu créé, y compris les documents et applications Canvas, sera aussi supprimé.|Verranno eliminati anche i contenuti creati, inclusi documenti e app Canvas.|Canvas のドキュメントやアプリなど、作成したコンテンツも削除されます。|O conteúdo criado, incluindo documentos e apps do Canvas, também será excluído.|Созданные материалы, включая документы и приложения Canvas, также будут удалены.|这些聊天中创建的内容（包括 Canvas 文档和应用）也会被删除。",
    deleted:"Chats deleted|Chats borrados|Gelöschte Chats|Discussions supprimées|Chat eliminate|削除済みチャット|Conversas excluídas|Удалено чатов|已删除的聊天",
    progress:"{0} of {1}|{0} de {1}|{0} von {1}|{0} sur {1}|{0} di {1}|{0} / {1}|{0} de {1}|{0} из {1}|{0} / {1}",
    deleting:"Deleting|Eliminando|Lösche|Suppression|Eliminazione|削除中|Excluindo|Удаление|正在删除",
    stop:"Stop batch|Detener lote|Vorgang stoppen|Arrêter|Interrompi|処理を停止|Interromper lote|Остановить|停止批处理",
    stopping:"Stopping batch…|Deteniendo lote…|Wird gestoppt…|Arrêt en cours…|Interruzione…|停止中…|Interrompendo…|Остановка…|正在停止…",
    close:"Close|Cerrar|Schließen|Fermer|Chiudi|閉じる|Fechar|Закрыть|关闭",
    complete:"Deletion complete.|Eliminación completada.|Löschen abgeschlossen.|Suppression terminée.|Eliminazione completata.|削除が完了しました。|Exclusão concluída.|Удаление завершено.|删除完成。",
    stopped:"Batch stopped.|Lote detenido.|Vorgang gestoppt.|Traitement arrêté.|Operazione interrotta.|処理を停止しました。|Lote interrompido.|Обработка остановлена.|批处理已停止。",
    noMatch:"No matching chats.|No hay coincidencias.|Keine Treffer.|Aucun résultat.|Nessun risultato.|一致するチャットはありません。|Nenhum resultado.|Совпадений нет.|没有匹配的聊天。",
    empty:"No chats found in this category.|No hay chats en esta categoría.|Keine Chats in dieser Kategorie.|Aucune discussion dans cette catégorie.|Nessuna conversazione in questa categoria.|このカテゴリにチャットはありません。|Nenhuma conversa nesta categoria.|В этой категории нет чатов.|此分类中没有聊天。",
    hint:"Open the sidebar and refresh.|Abre la barra lateral y actualiza el historial.|Seitenleiste öffnen und aktualisieren.|Ouvrez la barre latérale et actualisez.|Apri la barra laterale e aggiorna.|サイドバーを開いて更新してください。|Abra a barra lateral e atualize.|Откройте боковую панель и обновите историю.|打开侧边栏并刷新。",
    partial:"Scan incomplete.|Escaneo incompleto.|Scan unvollständig.|Analyse incomplète.|Scansione incompleta.|一部を確認できませんでした。|Análise incompleta.|Проверка не завершена.|扫描未完成。",
    check:"Check the history before retrying.|Revisa el historial antes de volver a intentarlo.|Verlauf vor dem nächsten Versuch prüfen.|Vérifiez l’historique avant de réessayer.|Verifica la cronologia prima di riprovare.|再試行の前に履歴を確認してください。|Confira o histórico antes de tentar de novo.|Перед повтором проверьте историю.|请检查历史记录后重试。",
    files:"Could not verify that file deletion was off. The chat was kept.|No se pudo verificar la protección de archivos. Se conservó el chat.|Dateischutz unklar. Chat beibehalten.|Protection des fichiers non vérifiée. Discussion conservée.|Protezione dei file non verificata. Chat conservata.|ファイル保護を確認できず、チャットを保持しました。|Proteção dos arquivos não verificada. Conversa mantida.|Защиту файлов проверить не удалось. Чат сохранён.|无法确认文件保护状态。已保留聊天。",
    changed:"The chat changed. Refresh history.|El chat cambió. Actualiza el historial.|Chat geändert. Verlauf aktualisieren.|Discussion modifiée. Actualisez l’historique.|La conversazione è cambiata. Aggiorna la cronologia.|チャットが変更されました。履歴を更新してください。|A conversa mudou. Atualize o histórico.|Чат изменился. Обновите историю.|聊天已更改。请刷新历史记录。",
    unverified:"The site did not confirm removal from history.|No se pudo confirmar la eliminación.|Löschung nicht bestätigt.|Suppression non confirmée.|Eliminazione non confermata.|削除を確認できませんでした。|Exclusão não confirmada.|Удаление не подтверждено.|无法确认删除。",
    loaded:"Loaded chats|Chats cargados|Geladene Chats|Discussions chargées|Conversazioni caricate|読み込んだチャット|Conversas carregadas|Загруженные чаты|已加载的聊天",
    pending:"Selected chats|Chats seleccionados|Ausgewählte Chats|Discussions sélectionnées|Conversazioni selezionate|選択したチャット|Conversas selecionadas|Выбранные чаты|已选聊天",
    donate:"Buy me a Ko-Fi|Invítame a un café en Ko-fi|Spendiere mir einen Kaffee auf Ko-fi|Offrez-moi un café sur Ko-fi|Offrimi un caffè su Ko-fi|Ko-fi でコーヒーをおごる|Me pague um café no Ko-fi|Угостите меня кофе на Ko-fi|在 Ko-fi 请我喝杯咖啡",
    findingProjects:"Finding projects…|Buscando proyectos…|Projekte werden gesucht…|Recherche de projets…|Ricerca dei progetti…|プロジェクトを検索中…|Procurando projetos…|Поиск проектов…|正在查找项目…",
    findingNotebooks:"Finding notebooks…|Buscando cuadernos…|Notizbücher werden gesucht…|Recherche de carnets…|Ricerca dei quaderni…|ノートブックを検索中…|Procurando cadernos…|Поиск блокнотов…|正在查找笔记本…",
    scanningProject:"Scanning project {0} of {1}…|Analizando proyecto {0} de {1}…|Projekt {0} von {1} wird durchsucht…|Analyse du projet {0} sur {1}…|Analisi del progetto {0} di {1}…|プロジェクトを確認中（{0}/{1}）…|Analisando projeto {0} de {1}…|Проверка проекта {0} из {1}…|正在扫描项目（{0}/{1}）…",
    scanningNotebook:"Scanning notebook {0} of {1}…|Analizando cuaderno {0} de {1}…|Notizbuch {0} von {1} wird durchsucht…|Analyse du carnet {0} sur {1}…|Analisi del quaderno {0} di {1}…|ノートブックを確認中（{0}/{1}）…|Analisando caderno {0} de {1}…|Проверка блокнота {0} из {1}…|正在扫描笔记本（{0}/{1}）…",
    clearSiteSearch:"Clear the search field in X and refresh the history.|Borra la búsqueda en X y actualiza el historial.|Leere das Suchfeld in X und aktualisiere den Verlauf.|Effacez la recherche dans X et actualisez l’historique.|Svuota il campo di ricerca su X e aggiorna la cronologia.|X の検索欄を空にして、履歴を更新してください。|Limpe o campo de busca no X e atualize o histórico.|Очистите поле поиска в X и обновите историю.|请清空 X 的搜索框，然后刷新历史记录。",
    scanFailed:"Could not scan the history. Refresh to try again.|No se pudo analizar el historial. Pulsa Actualizar para reintentar.|Der Verlauf konnte nicht durchsucht werden. Aktualisiere ihn und versuche es erneut.|Impossible d’analyser l’historique. Actualisez-le pour réessayer.|Impossibile analizzare la cronologia. Aggiornala e riprova.|履歴を確認できませんでした。更新してもう一度お試しください。|Não foi possível analisar o histórico. Atualize e tente novamente.|Не удалось проверить историю. Обновите её и повторите попытку.|无法扫描历史记录。请刷新后重试。",
    unavailable:"Could not verify all chats in {0}.|No se pudieron verificar todos los chats de {0}.|Nicht alle Chats in {0} konnten überprüft werden.|Impossible de vérifier toutes les discussions dans {0}.|Impossibile verificare tutte le conversazioni in {0}.|{0} のチャットをすべて確認できませんでした。|Não foi possível verificar todas as conversas em {0}.|Не удалось проверить все чаты в {0}.|无法验证 {0} 中的所有聊天。",
    pageChanged:"The page changed. Refresh the list.|La página cambió. Actualiza la lista.|Die Seite wurde geändert. Aktualisiere die Liste.|La page a changé. Actualisez la liste.|La pagina è cambiata. Aggiorna l’elenco.|ページが変わりました。一覧を更新してください。|A página mudou. Atualize a lista.|Страница изменилась. Обновите список.|页面已更改。请刷新列表。",
    browserTimeout:"The browser did not respond. Reload the tab and try again.|El navegador no respondió. Recarga la pestaña y vuelve a intentarlo.|Der Browser antwortet nicht. Lade den Tab neu und versuche es erneut.|Le navigateur ne répond pas. Rechargez l’onglet et réessayez.|Il browser non ha risposto. Ricarica la scheda e riprova.|ブラウザーが応答しませんでした。タブを再読み込みして、もう一度お試しください。|O navegador não respondeu. Recarregue a aba e tente novamente.|Браузер не ответил. Перезагрузите вкладку и повторите попытку.|浏览器未响应。请重新加载标签页后重试。",
    batchBusy:"A batch is already running on this site.|Ya hay un lote en curso en este sitio.|Auf dieser Website läuft bereits ein Löschvorgang.|Une suppression est déjà en cours sur ce site.|Su questo sito è già in corso un’eliminazione.|このサイトではすでに一括削除を実行中です。|Já há uma exclusão em andamento neste site.|На этом сайте уже выполняется удаление.|此网站上已有批量删除任务正在运行。",
    batchStartFailed:"Could not start the batch. Reload the tab and try again.|No se pudo iniciar el lote. Recarga la pestaña y vuelve a intentarlo.|Der Löschvorgang konnte nicht gestartet werden. Lade den Tab neu und versuche es erneut.|Impossible de lancer la suppression. Rechargez l’onglet et réessayez.|Impossibile avviare l’eliminazione. Ricarica la scheda e riprova.|一括削除を開始できませんでした。タブを再読み込みして、もう一度お試しください。|Não foi possível iniciar a exclusão. Recarregue a aba e tente novamente.|Не удалось начать удаление. Перезагрузите вкладку и повторите попытку.|无法启动批量删除。请重新加载标签页后重试。",
    stoppedAt:"Batch stopped at “{0}”.|El lote se detuvo en «{0}».|Der Vorgang wurde bei „{0}“ gestoppt.|La suppression s’est arrêtée à « {0} ».|L’eliminazione si è fermata a «{0}».|「{0}」で一括削除を停止しました。|A exclusão parou em “{0}”.|Удаление остановилось на чате «{0}».|批量删除在“{0}”处停止。",
    unsafeConfirm:"The site showed an unexpected confirmation.|El sitio mostró una confirmación inesperada.|Die Website zeigte eine unerwartete Bestätigung an.|Le site a affiché une confirmation inattendue.|Il sito ha mostrato una conferma imprevista.|サイトに予期しない確認画面が表示されました。|O site mostrou uma confirmação inesperada.|Сайт показал неожиданное окно подтверждения.|网站显示了意外的确认提示。",
    actionOne:"Delete 1 chat|Eliminar un chat|Einen Chat löschen|Supprimer une discussion|Elimina una conversazione|チャットを1件削除|Excluir uma conversa|Удалить один чат|删除 1 个聊天",
    questionOne:"Permanently delete this chat from your account?|¿Eliminar definitivamente este chat de tu cuenta?|Diesen Chat endgültig aus deinem Konto löschen?|Supprimer définitivement cette discussion de votre compte ?|Eliminare definitivamente questa conversazione dal tuo account?|このチャットをアカウントから完全に削除しますか？|Excluir permanentemente esta conversa da sua conta?|Удалить этот чат из аккаунта навсегда?|要从账号中永久删除这条聊天吗？",
    foundOne:"1 chat found|Se encontró un chat|Ein Chat gefunden|Une discussion trouvée|Trovata una conversazione|1 件を検出|Uma conversa encontrada|Найден один чат|已找到 1 个聊天",
    actionPermanent:"Delete {0} chats permanently|Eliminar definitivamente los chats seleccionados ({0})|Ausgewählte Chats endgültig löschen ({0})|Supprimer définitivement la sélection ({0})|Elimina definitivamente la selezione ({0})|選択したチャットを {0} 件完全に削除|Excluir permanentemente as conversas selecionadas ({0})|Удалить выбранные чаты навсегда ({0})|永久删除 {0} 个聊天",
    actionPermanentOne:"Delete 1 chat permanently|Eliminar un chat definitivamente|Einen Chat endgültig löschen|Supprimer définitivement une discussion|Elimina definitivamente una conversazione|チャットを1件完全に削除|Excluir uma conversa permanentemente|Удалить один чат навсегда|永久删除 1 个聊天",
    granted:"Site access granted ({0}).|Acceso concedido a {0} sitios.|Zugriff gewährt ({0} Websites).|Accès accordé à {0} sites.|Accesso consentito a {0} siti.|{0} サイトへのアクセスを許可済み。|Acesso a {0} sites concedido.|Доступ к сайтам разрешён ({0}).|已授权 {0} 个网站。",
    restricted:"Site access restricted by Zen.|Zen ha restringido el acceso.|Zugriff durch Zen eingeschränkt.|Accès limité par Zen.|Accesso limitato da Zen.|Zen がアクセスを制限しています。|Acesso limitado pelo Zen.|Доступ ограничен Zen.|Zen 已限制访问。",
    popup:"Click the floating trash icon to manage chats. Reload tabs open during installation.|Pulsa la papelera flotante para gestionar chats. Recarga las pestañas abiertas durante la instalación.|Klicke auf den Papierkorb, um Chats zu verwalten. Bereits offene Tabs neu laden.|Cliquez sur la corbeille pour gérer les discussions. Rechargez les onglets déjà ouverts.|Premi il cestino per gestire le chat. Ricarica le schede già aperte.|ごみ箱でチャットを管理できます。開いていたタブは再読み込みしてください。|Clique na lixeira para gerenciar conversas. Recarregue as abas já abertas.|Нажмите на корзину для управления чатами. Обновите открытые вкладки.|点击浮动垃圾桶管理聊天。请刷新安装时已打开的标签页。"
  };
  for (const key of Object.keys(words)) words[key] = words[key].split("|");
  function translator(code) {
    const index = Math.max(0,codes.indexOf(code));
    const number = new Intl.NumberFormat(codes[index]);
    return (key,...args) => words[key][index].replace(/\{(\d+)\}/g, (_,i) =>
      typeof args[i] === "number" ? number.format(args[i]) : args[i]);
  }
  async function read() {
    const {language} = await browser.storage.local.get("language");
    return codes.includes(language) ? language : null;
  }
  function flag(code) {
    function svgNode(name, attrs) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", name);
      for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
      return node;
    }
    const svg = svgNode("svg", {
      class:"flag", "aria-hidden":"true", width:27, height:18, viewBox:"0 0 30 20"
    });
    const rect = (fill,x=0,y=0,width=30,height=20) =>
      svg.append(svgNode("rect", {x,y,width,height,fill}));
    const circle = (cx,cy,r,fill) => svg.append(svgNode("circle", {cx,cy,r,fill}));
    const bands = (colors,vertical=false) => colors.forEach((color,i) =>
      vertical ? rect(color,10*i,0,10) : rect(color,0,i*20/3,30,7));

    switch (code) {
      case "en-US":
        rect("#fff");
        for (let i=0; i<7; i++) rect("#b22234",0,i*40/13,30,20/13);
        rect("#263b76",0,0,13,10.77);
        for (let i=0; i<20; i++) circle(1.6+i%5*2.42,1.5+Math.floor(i/5)*2.54,.59,"white");
        break;
      case "es-ES":
        rect("#bf1228");
        rect("#ffcd07",0,5,30,10);
        rect("#b22",7,8,3,4);
        break;
      case "de-DE": bands(["#111","#d92326","#ffce00"]); break;
      case "fr-FR": bands(["#153e94","white","#e82a39"],true); break;
      case "it-IT": bands(["#009246","white","#ce2b37"],true); break;
      case "ja-JP":
        rect("white");
        circle(15,10,6,"#bc002d");
        break;
      case "pt-BR":
        rect("#009c3b");
        svg.append(svgNode("path", {fill:"#ffdf00",d:"M2 10L15 2L28 10L15 18Z"}));
        circle(15,10,5,"#002776");
        svg.append(svgNode("path", {stroke:"white",fill:"none",d:"M10 9Q15 8 19 12"}));
        break;
      case "ru-RU": bands(["white","#0643ac","#d52b1e"]); break;
      case "zh-CN":
        rect("#de2910");
        svg.append(svgNode("path", {fill:"#ffde00",d:"M5 2L7 8L2 4H8L3 8Z"}));
        for (const [x,y] of [[10,2],[12,4],[12,7],[10,9]]) circle(x,y,.8,"#ffde00");
        break;
    }
    return svg;
  }
  return {options,translator,read,flag};
})();
