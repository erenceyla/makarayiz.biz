(function () {
  const STORAGE_KEY = "makarayiz_tombala_lobby_v2";
  const TOTAL_CARDS = 35;
  const BADGE_CELL = { r: 1, c: 0 };

  const CARD_PALETTES = [
    { name: "Kırmızı", bg: "#d93838", dark: "#8e1e1e", text: "#fff" },
    { name: "Mavi", bg: "#1d78c1", dark: "#104c7e", text: "#fff" },
    { name: "Sarı", bg: "#e6c229", dark: "#a3850c", text: "#1a1a1a" },
    { name: "Yeşil", bg: "#2e9c58", dark: "#1a6336", text: "#fff" },
    { name: "Turuncu", bg: "#e87a1e", dark: "#9e4d0c", text: "#fff" },
    { name: "Mor", bg: "#8c64c8", dark: "#563885", text: "#fff" },
    { name: "Pembe", bg: "#d95b96", dark: "#8f315d", text: "#fff" }
  ];

  function createLobbySeed() {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] || 20261227;
    }
    return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 20261227;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateCardById(cardId, deckSeed = 2026) {
    const colRanges = [
      [1, 9], [10, 19], [20, 29], [30, 39], [40, 49],
      [50, 59], [60, 69], [70, 79], [80, 90]
    ];

    const baseSeed = (deckSeed ^ Math.imul(cardId, 2654435761)) >>> 0;

    for (let attempt = 0; attempt < 250; attempt++) {
      const rng = mulberry32((baseSeed + Math.imul(attempt + 1, 9973)) >>> 0);
      const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
      const colCounts = Array(9).fill(0);

      for (let r = 0; r < 3; r++) {
        const blockedCol = r === BADGE_CELL.r ? BADGE_CELL.c : -1;
        const candidates = [0, 1, 2, 3, 4, 5, 6, 7, 8]
          .filter((c) => c !== blockedCol)
          .sort((a, b) => {
            const diff = colCounts[a] - colCounts[b];
            return diff !== 0 ? diff : rng() - 0.5;
          });

        const cols = candidates.slice(0, 5).sort((a, b) => a - b);

        cols.forEach((c) => {
          const [min, max] = colRanges[c];
          let num;
          do {
            num = min + Math.floor(rng() * (max - min + 1));
          } while (grid.some((row) => row[c] === num));
          grid[r][c] = num;
          colCounts[c]++;
        });
      }

      if (colCounts.every((cnt) => cnt >= 1)) {
        // Her sütunda küçük sayı yukarıda, büyük sayı aşağıda olacak şekilde yeniden yerleştir
        for (let c = 0; c < 9; c++) {
          const slots = [];
          const vals = [];
          for (let r = 0; r < 3; r++) {
            if (grid[r][c] !== null) {
              slots.push(r);
              vals.push(grid[r][c]);
            }
          }
          vals.sort((a, b) => a - b);
          slots.forEach((r, idx) => {
            grid[r][c] = vals[idx];
          });
        }

        return {
          id: cardId,
          palette: CARD_PALETTES[(cardId - 1) % CARD_PALETTES.length],
          grid,
          flat: grid.flat().filter((n) => n !== null)
        };
      }
    }

    return generateCardById(cardId, (deckSeed + 1) >>> 0);
  }

  function buildDeckForLobby(lobby) {
    const seed = lobby && typeof lobby.deckSeed === "number" ? lobby.deckSeed : 2026;
    return Array.from({ length: TOTAL_CARDS }, (_, i) => generateCardById(i + 1, seed));
  }

  function getCardById(deck, id) {
    return deck.find((c) => c.id === Number(id)) || null;
  }

  function loadLobby() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (parsed && typeof parsed.deckSeed !== "number") {
        parsed.deckSeed = createLobbySeed();
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function saveLobby(lobby) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lobby));
  }

  function playFanfare(kind) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes =
        kind === "tombala"
          ? [523.25, 659.25, 783.99, 1046.5]
          : kind === "cinko2"
          ? [523.25, 659.25, 880]
          : [523.25, 659.25];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.11;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    } catch (_) {}
  }

  function evaluateAchievements(lobby, deck) {
    const drawnSet = new Set(lobby.drawn);
    if (!lobby.milestones) lobby.milestones = { cinko1: [], cinko2: [], tombala: [] };

    const newAlerts = [];
    Object.entries(lobby.cardClaims || {}).forEach(([cardId, playerName]) => {
      const card = getCardById(deck, cardId);
      if (!card) return;

      let fullRows = 0;
      card.grid.forEach((row) => {
        const nums = row.filter((n) => n !== null);
        if (nums.length === 5 && nums.every((n) => drawnSet.has(n))) {
          fullRows++;
        }
      });

      if (fullRows >= 1 && !lobby.milestones.cinko1.includes(playerName)) {
        lobby.milestones.cinko1.push(playerName);
        newAlerts.push({ kind: "cinko1", text: `🎉 1. ÇİNKO: ${playerName} (Kart #${cardId})` });
      }
      if (fullRows >= 2 && !lobby.milestones.cinko2.includes(playerName)) {
        lobby.milestones.cinko2.push(playerName);
        newAlerts.push({ kind: "cinko2", text: `🔥 2. ÇİNKO: ${playerName} (Kart #${cardId})` });
      }
      if (fullRows >= 3 && !lobby.milestones.tombala.includes(playerName)) {
        lobby.milestones.tombala.push(playerName);
        newAlerts.push({ kind: "tombala", text: `👑 TOMBALA: ${playerName} (Kart #${cardId})` });
      }
    });

    if (newAlerts.length) {
      lobby.lastAlert = newAlerts[newAlerts.length - 1].text;
      saveLobby(lobby);
    }
    return newAlerts;
  }

  function injectStyles() {
    if (document.getElementById("tombalaStyles")) return;
    const style = document.createElement("style");
    style.id = "tombalaStyles";
    style.textContent = `
      .tb-alert-overlay {
        position: fixed; inset: 0; z-index: 999;
        display: flex; align-items: center; justify-content: center;
        background: rgba(4, 7, 14, 0.76); backdrop-filter: blur(5px);
        overflow: hidden;
      }
      .tb-confetti-layer {
        position: absolute; inset: 0; pointer-events: none; overflow: hidden;
      }
      .tb-confetti-piece {
        position: absolute; top: -16px; width: 10px; height: 18px; border-radius: 3px;
        animation: tbFall var(--dur, 2.4s) linear var(--delay, 0s) infinite;
      }
      @keyframes tbFall {
        0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
        100% { transform: translateY(105vh) rotate(720deg); opacity: 0.1; }
      }
      .tb-alert-box {
        position: relative; z-index: 2;
        background: linear-gradient(145deg, #16203a, #0b1120);
        border: 2px solid var(--gold, #f5c84c);
        border-radius: 18px; padding: 28px 32px; max-width: 440px; width: 90%;
        text-align: center; box-shadow: 0 24px 70px rgba(0,0,0,0.75);
        animation: tbPop .28s cubic-bezier(.2,1.3,.4,1);
      }
      .tb-alert-box.is-tombala {
        border-color: #ffe066;
        box-shadow: 0 0 0 4px rgba(245,200,76,0.28), 0 24px 80px rgba(245,200,76,0.35);
      }
      @keyframes tbPop {
        from { transform: scale(.78); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }
      .tb-deck-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 10px;
      }
      .tb-card-back {
        border: 2px solid rgba(255,255,255,0.28); border-radius: 999px; padding: 14px 10px;
        text-align: center; cursor: pointer; font-weight: 800; letter-spacing: .4px;
        transition: transform .15s, box-shadow .15s, opacity .15s;
        user-select: none;
      }
      .tb-card-back:hover:not(:disabled) {
        transform: translateY(-3px); box-shadow: 0 8px 18px rgba(0,0,0,0.45);
      }
      .tb-card-back:disabled {
        opacity: 0.42; cursor: not-allowed; filter: grayscale(0.45);
      }
      .tb-real-card {
        border-radius: 14px; padding: 8px;
        border: 3px solid rgba(255,255,255,0.22);
        box-shadow: 0 10px 24px rgba(0,0,0,0.45);
      }
      .tb-card-grid {
        display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 6px;
      }
      .tb-cell {
        aspect-ratio: 1 / 1; width: 100%; border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: clamp(12px, 1.8vw, 18px);
        border: 1px solid rgba(0,0,0,0.18);
        position: relative;
      }
      .tb-cell.num {
        background: #ffffff; color: #111827;
      }
      .tb-cell.num.auto-marked {
        background: #111827; color: #f5c84c;
        box-shadow: inset 0 0 0 2px #f5c84c;
      }
      .tb-cell.num.last-drawn {
        box-shadow: 0 0 0 3px #ffe066, 0 0 14px rgba(255, 224, 102, 0.85), inset 0 0 0 2px #f5c84c;
        animation: tbLastPulse 1.35s ease-in-out infinite;
        z-index: 2;
      }
      @keyframes tbLastPulse {
        0%, 100% {
          box-shadow: 0 0 0 2px #ffe066, 0 0 8px rgba(255, 224, 102, 0.55), inset 0 0 0 2px #f5c84c;
        }
        50% {
          box-shadow: 0 0 0 4px #fff3b0, 0 0 20px rgba(255, 224, 102, 0.95), inset 0 0 0 2px #ffe066;
        }
      }
      .tb-card-no-badge {
        width: 84%; height: 84%; border-radius: 50%;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; line-height: 1;
        border: 2px solid rgba(255, 255, 255, 0.72);
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.32);
      }
      .tb-card-no-badge span { font-size: clamp(13px, 1.8vw, 19px); }
      .tb-row-complete .tb-cell.num.auto-marked {
        box-shadow: 0 0 0 2px #4ade80, inset 0 0 0 2px #4ade80;
      }
      .tb-pouch-stage {
        display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 10px 0 6px;
      }
      .tb-pouch {
        width: 138px; height: 158px; cursor: grab; user-select: none; touch-action: none;
        position: relative; display: flex; align-items: center; justify-content: center;
        filter: drop-shadow(0 14px 24px rgba(0, 0, 0, 0.55));
        transform-origin: 58% 12%; will-change: transform;
      }
      .tb-pouch:active { cursor: grabbing; }
      .tb-pouch svg { width: 100%; height: 100%; overflow: visible; display: block; }
      .tb-pouch-badge {
        font-size: 9px; font-weight: 900; letter-spacing: 0.6px;
        color: #fff6d6; background: rgba(18, 24, 38, 0.78);
        border: 1px solid rgba(245, 200, 76, 0.72);
        border-radius: 999px; padding: 3px 9px; pointer-events: none;
      }
      .tb-pouch.shaking {
        animation: tbStockingShake 0.68s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
      }
      @keyframes tbStockingShake {
        0%   { transform: translate(0, 0) rotate(0deg) scale(1); }
        14%  { transform: translate(-16px, -8px) rotate(-15deg) scale(1.03); }
        28%  { transform: translate(16px, 6px) rotate(14deg) scale(0.98); }
        42%  { transform: translate(-12px, 12px) rotate(-11deg) scale(1.04); }
        56%  { transform: translate(14px, -10px) rotate(12deg) scale(0.99); }
        72%  { transform: translate(-8px, 5px) rotate(-7deg) scale(1.02); }
        86%  { transform: translate(6px, -3px) rotate(4deg) scale(1); }
        100% { transform: translate(0, 0) rotate(0deg) scale(1); }
      }
      .tb-tracker {
        max-height: 210px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
        padding-right: 6px;
        scrollbar-width: thin;
        scrollbar-color: rgba(56, 189, 248, 0.55) rgba(15, 34, 62, 0.65);
      }
      .tb-tracker::-webkit-scrollbar { width: 7px; }
      .tb-tracker::-webkit-scrollbar-track { background: rgba(12, 28, 52, 0.75); border-radius: 999px; }
      .tb-tracker::-webkit-scrollbar-thumb {
        background: linear-gradient(180deg, rgba(56, 189, 248, 0.7), rgba(29, 120, 193, 0.75));
        border-radius: 999px; border: 1px solid rgba(147, 197, 253, 0.35);
      }
      .tb-tracker::-webkit-scrollbar-thumb:hover {
        background: linear-gradient(180deg, rgba(125, 211, 252, 0.9), rgba(37, 99, 235, 0.9));
      }
      .tb-tracker-row {
        display: flex; align-items: center; justify-content: flex-start; gap: 10px;
        padding: 6px 12px; border-radius: 8px;
        background: rgba(11, 26, 48, 0.72);
        border: 1px solid rgba(56, 189, 248, 0.16); font-size: 13px;
      }
    `;
    document.head.appendChild(style);
  }

  window.initTombala = function () {
    injectStyles();
    const root = document.getElementById("tombalaRoot");
    if (!root) return () => {};

    let lobby = loadLobby();
    let me = null;
    let activeAlert = null;
    let drawTimer = null;
    let isDrawing = false;

    function getDeck() {
      return buildDeckForLobby(lobby);
    }

    function getMyCardId() {
      if (!lobby || !me) return null;
      const found = Object.entries(lobby.cardClaims || {}).find(([, name]) => name === me.name);
      return found ? Number(found[0]) : null;
    }

    function drawOneBall() {
      if (!lobby || lobby.drawn.length >= 90) return;
      const deck = getDeck();
      let num;
      do {
        num = 1 + Math.floor(Math.random() * 90);
      } while (lobby.drawn.includes(num));
      lobby.drawn.push(num);
      const alerts = evaluateAchievements(lobby, deck);
      if (alerts.length) {
        activeAlert = alerts[alerts.length - 1];
        playFanfare(activeAlert.kind);
      }
      saveLobby(lobby);
      render();
    }

    function triggerStockingDraw() {
      if (isDrawing || !lobby || lobby.drawn.length >= 90) return;
      isDrawing = true;
      const pouch = document.getElementById("tbPouch");
      if (pouch) {
        pouch.classList.remove("shaking");
        void pouch.offsetWidth;
        pouch.classList.add("shaking");
      }
      clearTimeout(drawTimer);
      drawTimer = setTimeout(() => {
        isDrawing = false;
        drawOneBall();
      }, 520);
    }

    function ownersOfNumber(deck, num) {
      const owners = [];
      Object.entries(lobby.cardClaims || {}).forEach(([cardId, playerName]) => {
        const card = getCardById(deck, cardId);
        if (card && card.flat.includes(num)) owners.push(playerName);
      });
      return owners;
    }

    function bindPouchInteraction() {
      const pouch = document.getElementById("tbPouch");
      if (!pouch) return;

      let dragging = false;
      let activePointerId = null;
      let startX = 0, startY = 0;
      let travel = 0;
      let lastX = 0, lastY = 0;

      const onDown = (e) => {
        if (isDrawing) return;
        dragging = true;
        activePointerId = e.pointerId;
        travel = 0;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        pouch.setPointerCapture?.(e.pointerId);
      };

      const onMove = (e) => {
        if (!dragging || e.pointerId !== activePointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        travel += Math.hypot(e.clientX - lastX, e.clientY - lastY);
        lastX = e.clientX;
        lastY = e.clientY;
        const clampX = Math.max(-42, Math.min(42, dx));
        const clampY = Math.max(-42, Math.min(42, dy));
        pouch.style.transform = `translate(${clampX}px, ${clampY}px) rotate(${clampX * 0.42 - clampY * 0.15}deg)`;
      };

      const onUp = (e) => {
        if (!dragging || (e && e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
        dragging = false;
        activePointerId = null;
        pouch.style.transform = "";
        if (travel > 90) triggerStockingDraw();
      };

      const onAnimEnd = () => pouch.classList.remove("shaking");

      pouch.addEventListener("pointerdown", onDown);
      pouch.addEventListener("pointermove", onMove);
      pouch.addEventListener("pointerup", onUp);
      pouch.addEventListener("pointercancel", onUp);
      pouch.addEventListener("animationend", onAnimEnd);
    }

    function renderAlert() {
      if (!activeAlert) return "";
      const colors = ["#f5c84c", "#ef4444", "#3b82f6", "#22c55e", "#ec4899"];
      const pieces = Array.from({ length: 28 }, (_, i) => {
        const left = ((i * 37) % 100);
        const dur = (1.8 + (i % 5) * 0.35).toFixed(2);
        const delay = ((i % 7) * 0.12).toFixed(2);
        const bg = colors[i % colors.length];
        return `<div class="tb-confetti-piece" style="left:${left}%; --dur:${dur}s; --delay:${delay}s; background:${bg};"></div>`;
      }).join("");

      return `
        <div class="tb-alert-overlay" id="tbAlertOverlay">
          <div class="tb-confetti-layer">${pieces}</div>
          <div class="tb-alert-box ${activeAlert.kind === "tombala" ? "is-tombala" : ""}">
            <div style="font-size:26px; font-weight:900; color:var(--gold,#f5c84c); margin-bottom:10px;">${activeAlert.text}</div>
            <p class="sub" style="margin-bottom:16px;">Çekilen taşlara göre otomatik doğrulandı.</p>
            <button class="btn btn-gold" id="tbCloseAlert" type="button">Tamam</button>
          </div>
        </div>
      `;
    }

    function render() {
      if (!lobby || !me) {
        root.innerHTML = `
          <section class="card">
            <span class="tag">v2.4 • 35 Kart</span>
            <h1 class="title-static" style="text-align:left; margin-top:6px;">ONLINE TOMBALA</h1>
            <p class="sub">Moderatör olarak lobi kur veya mevcut lobiye kullanıcı adınla katılıp 35 kapalı karttan birini seç.</p>
          </section>
          <div class="menu-grid">
            <section class="card" style="margin-bottom:0;">
              <h2 style="font-size:16px; color:var(--gold); margin-bottom:10px;">🛠️ Lobi Oluştur (Moderatör)</h2>
              <form id="createForm" style="display:flex; flex-direction:column; gap:10px;">
                <input id="cLobbyName" type="text" placeholder="Lobi ismi (örn: Yılbaşı Gecesi)" maxlength="28" required />
                <input id="cLobbyPass" type="text" placeholder="Lobi şifresi" maxlength="20" required />
                <input id="cModName" type="text" placeholder="Kullanıcı adın (örn: Eren)" maxlength="20" required />
                <button class="btn btn-green" type="submit">Lobi Oluştur ve Gir</button>
              </form>
            </section>
            <section class="card" style="margin-bottom:0;">
              <h2 style="font-size:16px; color:var(--gold); margin-bottom:10px;">🎟️ Lobiye Katıl</h2>
              <form id="joinForm" style="display:flex; flex-direction:column; gap:10px;">
                <input id="jLobbyName" type="text" placeholder="Lobi ismi" maxlength="28" required value="${lobby ? lobby.name : ""}" />
                <input id="jLobbyPass" type="text" placeholder="Lobi şifresi" maxlength="20" required />
                <input id="jPlayerName" type="text" placeholder="Kullanıcı adın" maxlength="20" required />
                <button class="btn btn-gold" type="submit">Lobiye Katıl</button>
              </form>
              <div class="meta" id="joinErr" style="color:var(--red); margin-top:8px;"></div>
            </section>
          </div>
        `;

        document.getElementById("createForm").onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("cLobbyName").value.trim();
          const pass = document.getElementById("cLobbyPass").value.trim();
          const modName = document.getElementById("cModName").value.trim();
          if (!name || !pass || !modName) return;

          lobby = {
            name, pass, mod: modName, players: [modName], cardClaims: {},
            deckSeed: createLobbySeed(),
            started: false, drawn: [], milestones: { cinko1: [], cinko2: [], tombala: [] }, lastAlert: null
          };
          me = { name: modName, isMod: true };
          activeAlert = null;
          saveLobby(lobby);
          render();
        };

        document.getElementById("joinForm").onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("jLobbyName").value.trim();
          const pass = document.getElementById("jLobbyPass").value.trim();
          const playerName = document.getElementById("jPlayerName").value.trim();
          const errEl = document.getElementById("joinErr");
          const saved = loadLobby();
          if (!saved || saved.name.toLowerCase() !== name.toLowerCase()) {
            errEl.textContent = "Bu isimde aktif bir lobi bulunamadı.";
            return;
          }
          if (saved.pass !== pass) {
            errEl.textContent = "Lobi şifresi hatalı.";
            return;
          }
          if (!saved.players.includes(playerName)) {
            saved.players.push(playerName);
            saveLobby(saved);
          }
          lobby = saved;
          me = { name: playerName, isMod: playerName === saved.mod };
          activeAlert = null;
          render();
        };
        return;
      }

      const deck = getDeck();
      const myCardId = getMyCardId();
      const myCard = myCardId ? getCardById(deck, myCardId) : null;
      const claims = lobby.cardClaims || {};

      if (!myCard) {
        root.innerHTML = `
          <section class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <h2 style="font-size:18px; color:var(--gold);">🎱 ${lobby.name} — Kartını Seç</h2>
                <div class="meta">Merhaba <strong>${me.name}</strong>! Kartlar kapalıdır; numaranı ve rengini seç, sayılar kartı alınca açılır.</div>
              </div>
              <button class="btn btn-ghost" id="leaveBtn" type="button">Çık</button>
            </div>
          </section>
          <section class="card">
            <div class="tb-deck-grid">
              ${deck.map((card) => {
                const takenBy = claims[card.id];
                return `
                  <button type="button" class="tb-card-back" data-pick="${card.id}" ${takenBy ? "disabled" : ""}
                    style="background:${card.palette.bg}; color:${card.palette.text}; border-color:${card.palette.dark};">
                    <div style="font-size:10px; opacity:0.85;">${card.palette.name}</div>
                    <div style="font-size:18px; margin:1px 0;">#${card.id}</div>
                    <div style="font-size:9px; opacity:0.9;">${takenBy ? `Alındı: ${takenBy}` : "KAPALI"}</div>
                  </button>
                `;
              }).join("")}
            </div>
          </section>
          ${renderAlert()}
        `;
        document.getElementById("leaveBtn").onclick = () => { me = null; render(); };
        root.querySelectorAll("button[data-pick]").forEach((btn) => {
          btn.onclick = () => {
            const id = Number(btn.dataset.pick);
            if (lobby.cardClaims[id]) return;
            lobby.cardClaims[id] = me.name;
            saveLobby(lobby);
            render();
          };
        });
        return;
      }

      const drawnSet = new Set(lobby.drawn);
      const lastBall = lobby.drawn.length ? lobby.drawn[lobby.drawn.length - 1] : null;
      const trackerRows = [...lobby.drawn].reverse().map((num) => {
        const owners = ownersOfNumber(deck, num);
        return `
          <div class="tb-tracker-row">
            <strong style="color:var(--gold); min-width:30px;">${num}</strong>
            <span style="opacity:0.65;">→</span>
            <span>${owners.length ? owners.join(", ") : "—"}</span>
          </div>
        `;
      }).join("");

      root.innerHTML = `
        <section class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <h2 style="font-size:18px; color:var(--gold);">🎱 ${lobby.name}</h2>
              <div class="meta">Şifre: <strong>${lobby.pass}</strong> • Mod: ${lobby.mod} • Kartın: <strong>#${myCard.id} (${myCard.palette.name})</strong></div>
            </div>
            <div class="row">
              <button class="btn btn-ghost" id="leaveBtn" type="button">Çık</button>
              ${me.isMod ? `<button class="btn btn-ghost" id="closeLobbyBtn" type="button" style="color:var(--red);">Lobiyi Kapat</button>` : ""}
            </div>
          </div>
          <div class="chips" style="margin-top:10px;">
            ${lobby.players.map((p) => {
              const cid = Object.entries(claims).find(([, name]) => name === p)?.[0];
              return `<span class="chip">${p === lobby.mod ? "👑 " : ""}${p}${cid ? ` (#${cid})` : ""}</span>`;
            }).join("")}
          </div>
        </section>

        <div class="menu-grid" style="grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:14px;">
          <section class="card" style="margin-bottom:0; text-align:center;">
            <div class="meta" style="margin-bottom:6px;">Son Çekilen Taş (${lobby.drawn.length}/90)</div>
            <div class="winner" style="font-size:48px; margin:4px 0 10px;">${lastBall ?? "—"}</div>
            ${!lobby.started ? `
              <p class="sub" style="margin-bottom:10px;">Herkes kartını seçince moderatör oyunu başlatır.</p>
              ${me.isMod ? `<button class="btn btn-green" id="startGameBtn" type="button">Oyunu Başlat</button>` : `<div class="meta">Moderatör bekleniyor...</div>`}
            ` : me.isMod ? `
              <div class="tb-pouch-stage">
                <div class="tb-pouch" id="tbPouch" title="Basılı tutup yukarı-aşağı veya sağa-sola salla!">
                  <svg viewBox="0 0 140 160" aria-hidden="true">
                    <defs>
                      <linearGradient id="tbVelvet" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#e33b3b" />
                        <stop offset="55%" stop-color="#b91c1c" />
                        <stop offset="100%" stop-color="#6f0d0d" />
                      </linearGradient>
                      <linearGradient id="tbCuff" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#ffffff" />
                        <stop offset="100%" stop-color="#e5e7eb" />
                      </linearGradient>
                    </defs>
                    <path d="M84 20 C84 6, 106 6, 106 24" fill="none" stroke="#991b1b" stroke-width="7" stroke-linecap="round" />
                    <path d="M52 38 L106 46 L96 106 C118 112, 130 126, 124 142 C118 156, 94 156, 74 146 C54 136, 44 122, 46 104 Z" fill="url(#tbVelvet)" stroke="#f5c84c" stroke-width="2.5" stroke-linejoin="round" />
                    <rect x="44" y="20" width="70" height="28" rx="9" transform="rotate(7 79 34)" fill="url(#tbCuff)" stroke="#cbd5e1" stroke-width="2" />
                    <circle cx="66" cy="84" r="2.5" fill="#fff" opacity="0.85" />
                    <circle cx="96" cy="76" r="2" fill="#fff" opacity="0.75" />
                    <circle cx="106" cy="126" r="2.5" fill="#fff" opacity="0.8" />
                    <circle cx="74" cy="116" r="13" fill="#f8fafc" />
                    <circle cx="76" cy="99" r="8.5" fill="#f8fafc" />
                    <rect x="69" y="88" width="14" height="3.5" rx="1.5" fill="#1e293b" />
                    <rect x="72" y="82" width="8" height="7" rx="1.5" fill="#1e293b" />
                    <path d="M68 104 Q76 109 84 103" fill="none" stroke="#f5c84c" stroke-width="3" stroke-linecap="round" />
                    <circle cx="73" cy="97" r="1.3" fill="#0f172a" />
                    <circle cx="79" cy="97" r="1.3" fill="#0f172a" />
                    <polygon points="76,99 84,101 76,103" fill="#fb923c" />
                  </svg>
                </div>
                <span class="tb-pouch-badge">TUT & SALLA</span>
                <button class="btn btn-red" id="drawBallBtn" type="button" style="min-width:160px;">SALLA</button>
              </div>
            ` : `<div class="meta">Moderatör keseyi sallıyor...</div>`}
          </section>

          <section class="card" style="margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong style="color:var(--gold); font-size:14px;">Çıkan Numaralar & Sahipleri</strong>
              <span class="meta">${lobby.drawn.length} taş</span>
            </div>
            <div class="tb-tracker">
              ${trackerRows || `<div class="meta">Henüz taş çekilmedi.</div>`}
            </div>
          </section>
        </div>

        <section class="card" style="margin-top:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="color:var(--gold); font-size:14px;">Senin Kartın — #${myCard.id} (${myCard.palette.name})</strong>
            <span class="meta">Çıkan sayılar otomatik işaretlenir</span>
          </div>
          <div class="tb-real-card" style="background:${myCard.palette.bg};">
            <div class="tb-card-grid">
              ${myCard.grid.map((row, rIdx) => {
                const nums = row.filter((n) => n !== null);
                const rowDone = nums.length === 5 && nums.every((n) => drawnSet.has(n));
                return row.map((num, cIdx) => {
                  if (rIdx === BADGE_CELL.r && cIdx === BADGE_CELL.c) {
                    return `
                      <div class="tb-cell" style="background:transparent; border-color:transparent;">
                        <div class="tb-card-no-badge" style="background:${myCard.palette.bg}; color:${myCard.palette.text};">
                          <span>${myCard.id}</span>
                        </div>
                      </div>
                    `;
                  }
                  if (num === null) {
                    return `<div class="tb-cell" style="background:${myCard.palette.dark}; opacity:0.45;"></div>`;
                  }
                  const isAutoMarked = drawnSet.has(num);
                  const isLastDrawn = lastBall === num;
                  return `
                    <div class="tb-cell num ${isAutoMarked ? "auto-marked" : ""} ${isLastDrawn ? "last-drawn" : ""} ${rowDone ? "tb-row-complete" : ""}">
                      ${num}
                    </div>
                  `;
                }).join("");
              }).join("")}
            </div>
          </div>
        </section>
        ${renderAlert()}
      `;

      document.getElementById("leaveBtn").onclick = () => { me = null; render(); };

      const closeBtn = document.getElementById("closeLobbyBtn");
      if (closeBtn) {
        closeBtn.onclick = () => {
          localStorage.removeItem(STORAGE_KEY);
          lobby = null;
          me = null;
          activeAlert = null;
          render();
        };
      }

      const startBtn = document.getElementById("startGameBtn");
      if (startBtn) {
        startBtn.onclick = () => {
          lobby.started = true;
          saveLobby(lobby);
          render();
        };
      }

      const drawBtn = document.getElementById("drawBallBtn");
      if (drawBtn) {
        drawBtn.onclick = () => triggerStockingDraw();
      }

      const closeAlertBtn = document.getElementById("tbCloseAlert");
      if (closeAlertBtn) {
        closeAlertBtn.onclick = () => {
          activeAlert = null;
          render();
        };
      }

      bindPouchInteraction();
    }

    render();
    return () => {
      clearTimeout(drawTimer);
    };
  };
})();
