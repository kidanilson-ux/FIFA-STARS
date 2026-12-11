/* FIFA STARS V40 — progressive enhancement layer; original game logic remains intact. */
(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];

  function addAccessibility() {
    const main = $("main");
    if (main && !$(".skip-link")) {
      const link = document.createElement("a");
      link.className = "skip-link";
      link.href = "#home";
      link.textContent = "Saltar para o conteúdo";
      document.body.prepend(link);
    }
    $$("nav button[data-tab]").forEach(button => {
      button.setAttribute("aria-controls", button.dataset.tab);
      button.setAttribute("aria-label", "Abrir separador " + button.textContent.trim());
    });
    $$(".tab").forEach(section => {
      section.setAttribute("role", "region");
      section.setAttribute("aria-label", section.id);
    });
  }

  function addPlayerComparator() {
    const section = $("#players");
    if (!section || $("#playerCompare")) return;
    const panel = document.createElement("section");
    panel.id = "playerCompare";
    panel.className = "compare-panel";
    panel.innerHTML = '<h3>Comparador de jogadores</h3><p class="muted">Compara os ratings apresentados no FIFA STARS. Estes valores são estimativas de jogo.</p><div class="compare-controls"><label>Primeiro jogador<select id="comparePlayerA"></select></label><label>Segundo jogador<select id="comparePlayerB"></select></label></div><div id="compareOutput" class="compare-result" aria-live="polite"><p class="muted">Escolhe dois jogadores para comparar.</p></div>';
    const catalog = $("#playerCatalog");
    if (catalog) section.insertBefore(panel, catalog);
    const fill = () => {
      if (!Array.isArray(window.__fifaStarsPlayers)) return;
      const players = window.__fifaStarsPlayers;
      const a = $("#comparePlayerA"), b = $("#comparePlayerB");
      if (!a || !b || a.options.length) return;
      players.forEach((p, index) => {
        const label = (p[0] || "Jogador") + " · " + (p[1] || "?") + " · " + (p[2] || "?");
        a.add(new Option(label, index));
        b.add(new Option(label, index));
      });
      if (b.options.length > 1) b.selectedIndex = 1;
      a.addEventListener("change", render);
      b.addEventListener("change", render);
      render();
    };
    function render() {
      const players = window.__fifaStarsPlayers || [];
      const p1 = players[Number($("#comparePlayerA")?.value)];
      const p2 = players[Number($("#comparePlayerB")?.value)];
      const output = $("#compareOutput");
      if (!p1 || !p2 || !output) return;
      const stats = p => ({Overall:Number(p[2])||0, Ritmo:Number(p[5])||0, Remate:Number(p[6])||0, Passe:Number(p[7])||0, Drible:Number(p[8])||0});
      const x=stats(p1), y=stats(p2);
      output.innerHTML = '<div class="compare-summary"><span>' + safe(p1[0]) + '</span><span>' + safe(p2[0]) + '</span></div>' +
        Object.keys(x).map(k => '<div class="compare-row"><span>'+x[k]+'</span><div><small>'+k+'</small><div class="compare-track"><i style="width:'+Math.min(100,x[k])+'%"></i><b style="width:'+Math.min(100,y[k])+'%"></b></div></div><span>'+y[k]+'</span></div>').join("");
    }
    function safe(value) { return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
    const waitForPlayers = () => {
      if (Array.isArray(window.__fifaStarsPlayers)) fill();
      else setTimeout(waitForPlayers, 250);
    };
    waitForPlayers();
  }

  function exposePlayersForComparator() {
    try {
      // The original script declares P as a top-level lexical binding.
      if (typeof P !== "undefined" && Array.isArray(P)) window.__fifaStarsPlayers = P;
    } catch (_) {}
  }


  function addPlayerCatalogTools() {
    const section = $("#players");
    const fields = section?.querySelector(".head .fields");
    if (!fields || $("#playerPositionFilter")) return;
    const position = document.createElement("select");
    position.id = "playerPositionFilter";
    position.setAttribute("aria-label", "Filtrar por posição");
    position.innerHTML = '<option value="">Todas as posições</option>';
    const club = document.createElement("select");
    club.id = "playerClubFilter";
    club.setAttribute("aria-label", "Filtrar por clube");
    club.innerHTML = '<option value="">Todos os clubes</option>';
    const sort = document.createElement("select");
    sort.id = "playerSort";
    sort.setAttribute("aria-label", "Ordenar jogadores");
    sort.innerHTML = '<option value="overall">Melhor classificação</option><option value="name">Nome (A–Z)</option><option value="pace">Mais ritmo</option>';
    fields.append(position, club, sort);
    [position, club, sort].forEach(control => control.addEventListener("change", renderEnhancedPlayers));
    const populate = () => {
      const players = window.__fifaStarsPlayers;
      if (!Array.isArray(players) || !players.length) return;
      const positions = [...new Set(players.map(p => String(p[1] || "").trim()).filter(Boolean))].sort();
      const clubs = [...new Set(players.map(p => String(p[4] || "").trim()).filter(Boolean).filter(x => x !== "Lenda" && x !== "Bola de Ouro"))].sort((a,b)=>a.localeCompare(b,"pt"));
      positions.forEach(value => position.add(new Option(value, value)));
      clubs.forEach(value => club.add(new Option(value, value)));
    };
    populate();
  }

  function renderEnhancedPlayers() {
    const players = window.__fifaStarsPlayers;
    const catalog = $("#playerCatalog");
    if (!Array.isArray(players) || !catalog || typeof playerCard !== "function") return;
    const query = ($("#playerSearch")?.value || "").trim().toLocaleLowerCase("pt");
    const category = $("#playerFilter")?.value || "";
    const position = $("#playerPositionFilter")?.value || "";
    const club = $("#playerClubFilter")?.value || "";
    const sort = $("#playerSort")?.value || "overall";
    let rows = players.filter(p => {
      const isLegend = p[4] === "Lenda", isAward = p[4] === "Bola de Ouro";
      const categoryOK = !category || (category === "legend" && isLegend) || (category === "award" && isAward) || (category === "club" && !isLegend && !isAward);
      const searchable = p.join(" ").toLocaleLowerCase("pt");
      return categoryOK && (!query || searchable.includes(query)) && (!position || p[1] === position) && (!club || p[4] === club);
    });
    rows.sort((a,b) => sort === "name" ? String(a[0]).localeCompare(String(b[0]),"pt") : sort === "pace" ? (Number(b[5])||0)-(Number(a[5])||0) : (Number(b[2])||0)-(Number(a[2])||0));
    catalog.innerHTML = rows.map(p => playerCard(p, null)).join("") || '<div class="notice">Não foram encontrados jogadores com estes filtros. Altera a pesquisa ou limpa os filtros.</div>';
    if (typeof hydrateWikiImages === "function") hydrateWikiImages(catalog);
    const meta = $("#playerCatalogMeta");
    if (meta) meta.textContent = rows.length + " de " + players.length + " jogadores apresentados. Os ratings são estimativas do FIFA STARS.";
  }


  function setupPlayerDataManager() {
    const section = $("#players");
    const catalog = $("#playerCatalog");
    if (!section || !catalog || $("#playerDataManager")) return;
    const panel = document.createElement("section");
    panel.id = "playerDataManager";
    panel.className = "data-manager";
    panel.innerHTML = '<div><h3>Atualizar base de jogadores</h3><p class="muted">Importa um ficheiro JSON com jogadores verificados por ti. Os dados originais não são apagados. As alterações importadas ficam guardadas apenas neste navegador.</p></div><div class="data-manager-actions"><label class="file-picker">Escolher ficheiro JSON<input id="playerDataFile" type="file" accept=".json,application/json"></label><button type="button" id="exportPlayerData">Exportar base adicional</button><button type="button" id="downloadPlayerTemplate">Descarregar modelo</button></div><p id="playerDataStatus" class="muted" role="status" aria-live="polite">Formato: { "players": [[nome, posição, rating, seleção, clube, ritmo, remate, passe, drible]] }</p>';
    catalog.insertAdjacentElement("afterend", panel);
    const status = $("#playerDataStatus");
    const report = message => { status.textContent = message; };
    const storageKey = "fifa-stars-extra-players-v1";
    const readStored = () => {
      try { const data = JSON.parse(localStorage.getItem(storageKey) || "[]"); return Array.isArray(data) ? data : []; }
      catch (_) { return []; }
    };
    const validPlayer = p => Array.isArray(p) && p.length >= 9 &&
      typeof p[0] === "string" && p[0].trim().length > 1 &&
      typeof p[1] === "string" && p[1].trim().length > 0 &&
      Number.isInteger(Number(p[2])) && Number(p[2]) >= 1 && Number(p[2]) <= 99 &&
      ["pace","shooting","passing","dribbling"].every((_,i) => Number.isFinite(Number(p[i+5])) && Number(p[i+5]) >= 0 && Number(p[i+5]) <= 99) &&
      typeof p[3] === "string" && typeof p[4] === "string";
    const mergeIntoMemory = rows => {
      if (typeof P === "undefined" || !Array.isArray(P)) return;
      const keys = new Set(P.map(p => String(p[0]).toLocaleLowerCase("pt") + "|" + String(p[4]).toLocaleLowerCase("pt")));
      rows.forEach(p => {
        const key = String(p[0]).toLocaleLowerCase("pt") + "|" + String(p[4]).toLocaleLowerCase("pt");
        if (!keys.has(key)) { P.push(p); keys.add(key); }
      });
      window.__fifaStarsPlayers = P;
    };
    const stored = readStored();
    if (stored.length) mergeIntoMemory(stored);
    const refresh = () => {
      if (typeof renderPlayers === "function") renderPlayers();
      renderEnhancedPlayers();
      const count = readStored().length;
      report(count + " jogador(es) adicional(is) guardado(s) neste navegador. Os dados originais foram preservados.");
    };
    $("#playerDataFile").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || !Array.isArray(parsed.players)) throw new Error("O ficheiro tem de conter uma lista 'players'.");
        const invalid = parsed.players.filter(p => !validPlayer(p));
        if (invalid.length) throw new Error(invalid.length + " registo(s) inválido(s). Confirma os 9 campos e os ratings entre 0 e 99.");
        const existing = readStored();
        const keys = new Set(existing.map(p => String(p[0]).toLocaleLowerCase("pt") + "|" + String(p[4]).toLocaleLowerCase("pt")));
        const fresh = parsed.players.filter(p => {
          const key = String(p[0]).toLocaleLowerCase("pt") + "|" + String(p[4]).toLocaleLowerCase("pt");
          if (keys.has(key)) return false;
          keys.add(key); return true;
        });
        const merged = existing.concat(fresh);
        localStorage.setItem(storageKey, JSON.stringify(merged));
        mergeIntoMemory(fresh);
        refresh();
        report(fresh.length + " jogador(es) novo(s) importado(s). " + (parsed.sourceNote ? "Fonte indicada: " + parsed.sourceNote : "Atenção: o ficheiro não indicou a fonte dos dados."));
      } catch (error) { report("Não foi possível importar: " + error.message); }
      event.target.value = "";
    });
    $("#exportPlayerData").addEventListener("click", () => {
      const payload = {version:"1.0",updatedAt:new Date().toISOString().slice(0,10),sourceNote:"Dados adicionais guardados localmente pelo utilizador.",players:readStored()};
      const blob = new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href=url; a.download="fifa-stars-jogadores-adicionais.json"; a.click(); URL.revokeObjectURL(url);
      report("Exportação preparada.");
    });
    $("#downloadPlayerTemplate").addEventListener("click", () => {
      const payload = {version:"1.0",updatedAt:new Date().toISOString().slice(0,10),sourceNote:"Indica aqui a fonte consultada.",players:[["Nome do jogador","PL",80,"Portugal","Clube",80,80,80,80]]};
      const blob = new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href=url; a.download="modelo-jogadores-fifa-stars.json"; a.click(); URL.revokeObjectURL(url);
      report("Modelo descarregado. Substitui o exemplo por dados confirmados antes de importar.");
    });
    if (stored.length) report(stored.length + " jogador(es) adicional(is) recuperado(s) deste navegador.");
  }

  function setupInstallPrompt() {
    let deferred = null;
    const home = $("#home .hero-copy");
    if (!home || $("#installFifaApp")) return;
    const button = document.createElement("button");
    button.id = "installFifaApp";
    button.className = "install-app-button";
    button.type = "button";
    button.textContent = "Instalar FIFA STARS";
    home.append(button);
    const note = document.createElement("p");
    note.className = "offline-note";
    note.textContent = "A instalação depende do suporte do navegador. Algumas funções continuam a precisar de Internet.";
    home.append(note);
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferred = event;
      button.classList.add("visible");
    });
    button.addEventListener("click", async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      button.classList.remove("visible");
    });
    window.addEventListener("appinstalled", () => {
      button.classList.remove("visible");
      note.textContent = "FIFA STARS instalado neste dispositivo.";
    });
  }

  function registerOfflineSupport() {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("./sw.js").catch(error => console.warn("FIFA STARS: não foi possível registar a cache offline.", error));
    }
  }

  function start() {
    addAccessibility();
    exposePlayersForComparator();
    addPlayerComparator();
    setupPlayerDataManager();
    setupInstallPrompt();
    registerOfflineSupport();
    window.addEventListener("load", () => { exposePlayersForComparator(); addPlayerCatalogTools(); setupPlayerDataManager(); const search=$("#playerSearch"), filter=$("#playerFilter"); search?.addEventListener("input", renderEnhancedPlayers); filter?.addEventListener("change", renderEnhancedPlayers); renderEnhancedPlayers(); }, {once:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, {once:true});
  else start();
})();