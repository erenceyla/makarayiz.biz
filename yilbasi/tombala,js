(function () {
  const STORAGE_KEY = "makarayiz_tombala_lobby_v1";

  function generateCard() {
    const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
    const colRanges = [
      [1, 9], [10, 19], [20, 29], [30, 39], [40, 49],
      [50, 59], [60, 69], [70, 79], [80, 90]
    ];

    for (let r = 0; r < 3; r++) {
      const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8]
        .sort(() => Math.random() - 0.5)
        .slice(0, 5)
        .sort((a, b) => a - b);

      cols.forEach((c) => {
        const [min, max] = colRanges[c];
        let num;
        do {
          num = min + Math.floor(Math.random() * (max - min + 1));
        } while (grid.some((row) => row[c] === num));
        grid[r][c] = num;
      });
    }
    return grid;
  }

  function loadLobby() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch (_) {
      return null;
    }
  }

  function saveLobby(lobby) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lobby));
  }

  window.initTombala = function () {
    const root = document.getElementById("tombalaRoot");
    if (!root) return () => {};

    let lobby = loadLobby();
    let me = null;
    let myCard = generateCard();
    let marked = new Set();

    function render() {
      if (!lobby || !me) {
        root.innerHTML = `
          <section class="card">
            <span class="tag tag-soon">Taslak • Lobi</span>
            <h1 class="title-static" style="text-align:left; margin-top:6px;">ONLINE TOMBALA</h1>
            <p class="sub">Moderatör olarak lobi kur veya mevcut lobiye kullanıcı adınla katıl.</p>
          </section>

          <div class="menu-grid">
            <section class="card" style="margin-bottom:0;">
              <h2 style="font-size:16px; color:var(--gold); margin-bottom:10px;">🛠️ Lobi Oluştur (Moderatör)</h2>
              <form id="createForm" style="display:flex; flex-direction:column; gap:10px;">
                <input id="cLobbyName" type="text" placeholder="Lobi ismi (örn: Yılbaşı Gecesi)" maxlength="28" required />
                <input id="cLobbyPass" type="text" placeholder="Lobi şifresi (kelime veya rakam)" maxlength="20" required />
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

          lobby = { name, pass, mod: modName, players: [modName], started: false, drawn: [] };
          me = { name: modName, isMod: true };
          myCard = generateCard();
          marked = new Set();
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
          myCard = generateCard();
          marked = new Set();
          render();
        };
        return;
      }

      const lastBall = lobby.drawn.length ? lobby.drawn[lobby.drawn.length - 1] : null;
      const cardRows = myCard.map((row) => `
        <div style="display:grid; grid-template-columns:repeat(9, 1fr); gap:4px; margin-bottom:4px;">
          ${row.map((num) => {
            if (num === null) {
              return `<div style="height:40px; border-radius:6px; background:rgba(4,7,14,0.35);"></div>`;
            }
            const isMarked = marked.has(num);
            const isDrawn = lobby.drawn.includes(num);
            const bg = isMarked ? "var(--green)" : isDrawn ? "rgba(245, 200, 76, 0.25)" : "rgba(4, 7, 14, 0.85)";
            const color = isMarked ? "#041811" : "var(--text)";
            return `<button type="button" data-num="${num}" style="height:40px; border-radius:6px; border:1px solid var(--line); background:${bg}; color:${color}; font-family:inherit; font-weight:700; cursor:pointer;">${num}</button>`;
          }).join("")}
        </div>
      `).join("");

      root.innerHTML = `
        <section class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <h2 style="font-size:18px; color:var(--gold);">🎱 ${lobby.name}</h2>
              <div class="meta">Şifre: <strong style="color:var(--text);">${lobby.pass}</strong> • Moderatör: ${lobby.mod} • Sen: ${me.name}</div>
            </div>
            <div class="row">
              <button class="btn btn-ghost" id="leaveBtn" type="button">Lobiden Çık</button>
              ${me.isMod ? `<button class="btn btn-ghost" id="closeLobbyBtn" type="button" style="color:var(--red);">Lobiyi Kapat</button>` : ""}
            </div>
          </div>
          <div class="chips" style="margin-top:12px;">
            ${lobby.players.map((p) => `<span class="chip">${p === lobby.mod ? "👑 " : ""}${p}</span>`).join("")}
          </div>
        </section>

        ${!lobby.started ? `
          <section class="card" style="text-align:center;">
            <p class="sub" style="margin-bottom:12px;">Oyuncular bekleniyor. Herkes hazır olduğunda moderatör oyunu başlatır.</p>
            ${me.isMod
              ? `<button class="btn btn-green" id="startGameBtn" type="button">Oyunu Başlat</button>`
              : `<div class="meta">Moderatörün (${lobby.mod}) oyunu başlatması bekleniyor...</div>`}
          </section>
        ` : `
          <section class="card" style="text-align:center;">
            <div class="meta">Son Çekilen Taş (${lobby.drawn.length}/90)</div>
            <div class="winner" style="font-size:44px; margin:6px 0;">${lastBall ?? "—"}</div>
            ${me.isMod
              ? `<button class="btn btn-red" id="drawBallBtn" type="button" style="max-width:240px;">Taş Çek</button>`
              : `<div class="meta">Moderatör taş çekiyor...</div>`}
            <div class="chips" style="justify-content:center; margin-top:12px;">
              ${lobby.drawn.slice(-12).reverse().map((n) => `<span class="chip">${n}</span>`).join("")}
            </div>
          </section>

          <section class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <strong style="color:var(--gold); font-size:14px;">Senin Kartın</strong>
              <button class="btn btn-ghost" id="newCardBtn" type="button" style="padding:5px 10px; font-size:11px;">Kart Yenile</button>
            </div>
            ${cardRows}
          </section>
        `}
      `;

      document.getElementById("leaveBtn").onclick = () => { me = null; render(); };

      const closeBtn = document.getElementById("closeLobbyBtn");
      if (closeBtn) {
        closeBtn.onclick = () => {
          localStorage.removeItem(STORAGE_KEY);
          lobby = null;
          me = null;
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
        drawBtn.onclick = () => {
          if (lobby.drawn.length >= 90) return;
          let num;
          do {
            num = 1 + Math.floor(Math.random() * 90);
          } while (lobby.drawn.includes(num));
          lobby.drawn.push(num);
          saveLobby(lobby);
          render();
        };
      }

      const newCardBtn = document.getElementById("newCardBtn");
      if (newCardBtn) {
        newCardBtn.onclick = () => {
          myCard = generateCard();
          marked = new Set();
          render();
        };
      }

      root.querySelectorAll("button[data-num]").forEach((btn) => {
        btn.onclick = () => {
          const n = Number(btn.dataset.num);
          if (marked.has(n)) marked.delete(n);
          else marked.add(n);
          render();
        };
      });
    }

    render();
    return () => {};
  };
})();
