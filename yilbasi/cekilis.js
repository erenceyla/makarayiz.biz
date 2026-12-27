(function () {
  function startVoxelDancers(getTempoBoost) {
    const configs = [
      { id: "elfLeft", phase: 0, dir: 1, hat: "#38d996", hatShade: "#1b7a58", tunic: "#ff4d5a", tunicShade: "#991b24" },
      { id: "elfRight", phase: Math.PI, dir: -1, hat: "#ff4d5a", hatShade: "#991b24", tunic: "#38d996", tunicShade: "#1b7a58" }
    ];

    const dancers = configs
      .map((cfg) => {
        const canvas = document.getElementById(cfg.id);
        return canvas ? { canvas, ctx: canvas.getContext("2d"), cfg } : null;
      })
      .filter(Boolean);

    if (!dancers.length) return () => {};

    const baseVoxels = [
      [0, -7, 0, 6], [0, -6, 0, 2], [-1, -6, 0, 3], [0, -5, 0, 2], [1, -5, 0, 2], [-1, -5, 0, 3], [0, -5, -1, 3],
      [-1, -4, 0, 2], [0, -4, 0, 2], [1, -4, 0, 2], [0, -4, 1, 2], [0, -4, -1, 3], [-1, -3, 0, 0], [0, -3, 0, 0],
      [1, -3, 0, 0], [0, -3, 1, 0], [0, -3, -1, 1], [-2, -2, 0, 1], [-1, -2, 0, 0], [0, -2, 0, 0], [1, -2, 0, 0],
      [2, -2, 0, 1], [-1, -1, 0, 4], [0, -1, 0, 4], [1, -1, 0, 4], [0, -1, 1, 4], [0, -1, -1, 5], [-1, 0, 0, 6],
      [0, 0, 0, 6], [1, 0, 0, 6], [-1, 1, 0, 4], [0, 1, 0, 4], [1, 1, 0, 4], [0, 1, -1, 5]
    ];
    const armL = [[-2, -1, 0, 4], [-2, 0, 0, 5]];
    const armR = [[2, -1, 0, 4], [2, 0, 0, 5]];
    const legL = [[-1, 2, 0, 7], [-1, 3, 0, 5]];
    const legR = [[1, 2, 0, 7], [1, 3, 0, 5]];
    const paletteMap = { 0: "#f4c7a1", 1: "#c99672", 4: "#ff4d5a", 5: "#991b24", 6: "#f5c84c", 7: "#1e293b" };

    const projectCube = (ctx, vx, vy, vz, yaw, hop, cx, cy, unit, baseColor) => {
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), s = 0.5;
      const corners = [[-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s], [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]].map(([dx, dy, dz]) => {
        const x = (vx + dx) * unit, y = (vy + dy) * unit, z = (vz + dz) * unit;
        const rx = x * cosY - z * sinY, rz = x * sinY + z * cosY, p = 240 / (240 + rz);
        return { x: cx + rx * p, y: cy - hop + y * p, z: rz };
      });
      const faces = [
        { idx: [4, 5, 6, 7], shade: 0 }, { idx: [0, 3, 2, 1], shade: 0.28 }, { idx: [5, 1, 2, 6], shade: 0.16 },
        { idx: [0, 4, 7, 3], shade: 0.22 }, { idx: [0, 1, 5, 4], shade: -0.12 }
      ].map((f) => ({ ...f, depth: f.idx.reduce((acc, i) => acc + corners[i].z, 0) / 4 })).sort((a, b) => b.depth - a.depth);

      for (const f of faces) {
        ctx.beginPath();
        f.idx.forEach((idx, k) => (k ? ctx.lineTo : ctx.moveTo).call(ctx, corners[idx].x, corners[idx].y));
        ctx.closePath();
        ctx.fillStyle = baseColor;
        ctx.fill();
        if (f.shade > 0) { ctx.fillStyle = `rgba(4,7,14,${f.shade})`; ctx.fill(); }
        else if (f.shade < 0) { ctx.fillStyle = `rgba(255,255,255,${Math.abs(f.shade)})`; ctx.fill(); }
      }
    };

    let rafId = 0;
    const t0 = performance.now();
    function render(now) {
      const speed = getTempoBoost ? getTempoBoost() : 1;
      const t = (now - t0) / 1000;
      for (const { canvas, ctx, cfg } of dancers) {
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const beat = t * 5.6 * speed + cfg.phase;
        const hop = Math.abs(Math.sin(beat)) * 6;
        const yaw = Math.sin(beat * 0.65) * 0.72 * cfg.dir;
        const armLift = Math.round(Math.sin(beat) * 1.4);
        const legLift = Math.round(Math.cos(beat) * 0.9);
        const colors = { ...paletteMap, 2: cfg.hat, 3: cfg.hatShade, 4: cfg.tunic, 5: cfg.tunicShade };
        const cubes = [
          ...baseVoxels,
          ...armL.map(([x, y, z, k]) => [x, y - armLift, z, k]),
          ...armR.map(([x, y, z, k]) => [x, y + armLift, z, k]),
          ...legL.map(([x, y, z, k]) => [x, y - Math.max(0, legLift), z, k]),
          ...legR.map(([x, y, z, k]) => [x, y + Math.max(0, legLift), z, k])
        ];
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        cubes.sort((a, b) => (b[0] * sinY + b[2] * cosY) - (a[0] * sinY + a[2] * cosY));
        for (const [vx, vy, vz, k] of cubes) {
          projectCube(ctx, vx, vy, vz, yaw, hop, w * 0.5, h * 0.68, Math.min(w, h) * 0.088, colors[k]);
        }
      }
      rafId = requestAnimationFrame(render);
    }
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }

  window.initCekilis = function () {
    const initialNames = ["Eren", "Anıl", "Azize", "Erim", "Simay", "Fırat", "Şevval"];
    const trollJokes = [
      "Algoritma bozulmadı, evren yine Eren dedi.",
      "Yılbaşı hediyesi yerine 1 çuval kömür ve bulaşık nöbeti Eren'e yazıldı.",
      "Bu çekilişte tek sabit değişken var: Eren.",
      "Kura makinesi ısındı, sonuç değişmedi: Eren.",
      "DNS yenilendi, TLS aktiflendi, ama kader hâlâ Eren."
    ];
    let names = [...initialNames], remainingTargets = [], currentDraw = null, trollOn = true, trollCounter = 0;
    let audioCtx = null, activeNodes = [], activeTimers = [], spinTimer = null, jingleUntil = 0;

    const chipsEl = document.getElementById("chips"), pickerSelect = document.getElementById("pickerSelect");
    const stealthTrollBtn = document.getElementById("stealthTrollBtn"), resultBox = document.getElementById("resultBox");
    const statusEl = document.getElementById("status"), curtainEl = document.getElementById("curtain");
    const winnerEl = document.getElementById("winner"), detailEl = document.getElementById("detail");
    const revealBtn = document.getElementById("revealBtn"), nextBtn = document.getElementById("nextBtn");

    if (!chipsEl || !pickerSelect || !resultBox) return () => {};

    const ensureAudio = () => {
      if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    };
    const clearScheduledAudio = () => {
      activeTimers.forEach((id) => clearTimeout(id)); activeTimers = [];
      activeNodes.forEach(({ osc, gain }) => { try { osc.stop(); } catch (_) {} try { osc.disconnect(); gain.disconnect(); } catch (_) {} });
      activeNodes = [];
    };
    const tone = (freq, dur, type = "triangle", delay = 0, vol = 0.08, track = false) => {
      const ctx = ensureAudio(); if (!ctx) return;
      const now = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(vol, now + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + dur + 0.03);
      if (track) { const entry = { osc, gain }; activeNodes.push(entry); activeTimers.push(setTimeout(() => { activeNodes = activeNodes.filter((n) => n !== entry); }, (delay + dur + 0.08) * 1000)); }
    };
    const playJingleBells = () => {
      clearScheduledAudio(); jingleUntil = performance.now() + 6600;
      [
        [659.25, 0.16, 0], [659.25, 0.16, 0.2], [659.25, 0.34, 0.4], [659.25, 0.16, 0.8], [659.25, 0.16, 1], [659.25, 0.34, 1.2],
        [659.25, 0.16, 1.6], [783.99, 0.16, 1.8], [523.25, 0.18, 2], [587.33, 0.16, 2.2], [659.25, 0.56, 2.42],
        [698.46, 0.16, 3.12], [698.46, 0.16, 3.32], [698.46, 0.18, 3.52], [698.46, 0.16, 3.74], [698.46, 0.16, 3.94],
        [659.25, 0.16, 4.14], [659.25, 0.16, 4.34], [659.25, 0.14, 4.54], [659.25, 0.16, 4.74], [587.33, 0.16, 4.94],
        [587.33, 0.16, 5.14], [659.25, 0.16, 5.34], [587.33, 0.32, 5.56], [783.99, 0.54, 5.96]
      ].forEach(([f, d, t]) => tone(f, d, "triangle", t, 0.085, true));
    };
    const playSleighBell = () => [1318, 1568, 2093].forEach((f, i) => tone(f, 0.12, "sine", i * 0.05, 0.05));
    const playRevealFanfare = (isTroll) => (isTroll ? [330, 293.66, 246.94, 196] : [523.25, 659.25, 783.99, 1046.5]).forEach((f, i) => tone(f, 0.2, isTroll ? "sawtooth" : "triangle", i * 0.09, 0.08));
    const launchConfetti = () => {
      const layer = document.getElementById("confetti"); if (!layer) return; layer.innerHTML = "";
      const colors = ["#f5c84c", "#38d996", "#ff4d5a", "#60a5fa", "#f472b6"];
      for (let i = 0; i < 36; i++) {
        const p = document.createElement("div"); p.className = "piece"; p.style.left = Math.random() * 100 + "%";
        p.style.background = colors[i % colors.length]; p.style.animationDuration = (1.3 + Math.random() * 1.1) + "s";
        p.style.animationDelay = (Math.random() * 0.25) + "s"; layer.appendChild(p);
      }
    };
    const hideResultPanel = (msg = "Adım 1: Açılır listeden kendini seç.", clearPicker = true) => {
      currentDraw = null; if (clearPicker) pickerSelect.value = ""; resultBox.classList.remove("rolling");
      curtainEl.style.display = "block"; curtainEl.textContent = "🎁🔒🎁"; winnerEl.style.display = "none";
      revealBtn.style.display = "none"; nextBtn.style.display = "none"; statusEl.textContent = msg; detailEl.textContent = "";
    };
    const renderLists = () => {
      chipsEl.innerHTML = ""; pickerSelect.innerHTML = '<option value="" disabled selected>— Önce kendini seç —</option>';
      names.forEach((n, idx) => {
        const chip = document.createElement("span"); chip.className = "chip";
        chip.innerHTML = `${n} <button type="button" aria-label="Sil">✕</button>`;
        chip.querySelector("button").onclick = () => { names.splice(idx, 1); remainingTargets = [...names]; hideResultPanel("Liste değişti — yeniden kendini seç."); renderLists(); };
        chipsEl.appendChild(chip);
        const opt = document.createElement("option"); opt.value = n; opt.textContent = n; pickerSelect.appendChild(opt);
      });
    };

    pickerSelect.onchange = () => { if (pickerSelect.value) { hideResultPanel(`Seçilen: ${pickerSelect.value} — şimdi 'Gizli Kura Çek'e bas.`, false); playSleighBell(); } };
    document.getElementById("form").onsubmit = (e) => { e.preventDefault(); const inp = document.getElementById("inp"), val = inp.value.trim(); if (!val) return; names.push(val); remainingTargets = [...names]; inp.value = ""; playSleighBell(); hideResultPanel("Yeni kişi eklendi — önce kendini seç."); renderLists(); };
    stealthTrollBtn.onclick = () => { trollOn = !trollOn; remainingTargets = [...names]; stealthTrollBtn.classList.toggle("armed", trollOn); stealthTrollBtn.textContent = trollOn ? "troll: on" : "troll: off"; playSleighBell(); if (!trollOn) hideResultPanel("Çekiliş sıfırlandı — önce kendini seç."); };
    document.getElementById("resetAllBtn").onclick = () => { names = [...initialNames]; remainingTargets = []; trollCounter = 0; playSleighBell(); hideResultPanel("Tüm çekiliş sıfırlandı — önce kendini seç."); renderLists(); };
    document.getElementById("jingleBtn").onclick = playJingleBells;
    document.getElementById("drawBtn").onclick = () => {
      const giver = pickerSelect.value;
      if (!giver) { statusEl.textContent = "Önce açılır listeden kendi adını seç!"; playSleighBell(); return; }
      if (names.length < 2) { statusEl.textContent = "En az 2 kişi gerekli."; return; }
      if (spinTimer) clearInterval(spinTimer);
      winnerEl.style.display = revealBtn.style.display = nextBtn.style.display = "none"; curtainEl.style.display = "block";
      resultBox.classList.add("rolling"); statusEl.textContent = `${giver} için gizli kura hazırlanıyor...`; detailEl.textContent = ""; playSleighBell();
      let chosen, joke = "";
      if (trollOn) { chosen = "Eren"; joke = trollJokes[trollCounter % trollJokes.length]; trollCounter++; }
      else {
        let pool = remainingTargets.filter((x) => x !== giver);
        if (!pool.length) { remainingTargets = [...names]; pool = remainingTargets.filter((x) => x !== giver); }
        chosen = pool[Math.floor(Math.random() * pool.length)]; remainingTargets = remainingTargets.filter((x) => x !== chosen);
        joke = "İşin bitince 'Sıradaki Kişiye Geç' ile ekranı kapat.";
      }
      currentDraw = { giver, chosen, isTroll: trollOn, joke };
      const icons = ["🎅✨", "🎄🔔", "🦌❄️", "🎁🌟"]; let ticks = 0;
      spinTimer = setInterval(() => {
        curtainEl.textContent = icons[ticks++ % icons.length];
        if (ticks >= 10) {
          clearInterval(spinTimer); spinTimer = null; resultBox.classList.remove("rolling"); curtainEl.textContent = "✉️🤫✉️";
          statusEl.textContent = `${giver} için kura hazır (GİZLİ)`; detailEl.textContent = "Başkası bakmasın; hazır olunca sonucu aç.";
          revealBtn.style.display = nextBtn.style.display = "inline-block";
        }
      }, 95);
    };
    revealBtn.onclick = () => {
      if (!currentDraw) return;
      curtainEl.style.display = "none"; winnerEl.style.display = "block";
      winnerEl.textContent = currentDraw.isTroll ? `🪨 ${currentDraw.chosen}` : `🎁 ${currentDraw.chosen}`;
      statusEl.textContent = ""; detailEl.textContent = currentDraw.joke; revealBtn.style.display = "none";
      playRevealFanfare(currentDraw.isTroll); launchConfetti();
    };
    nextBtn.onclick = () => { playSleighBell(); hideResultPanel("Ekran gizlendi — sıradaki kişi listeden kendini seçsin."); };

    renderLists();
    const stopDancers = startVoxelDancers(() => (performance.now() < jingleUntil ? 1.55 : 1));
    return () => { stopDancers(); clearScheduledAudio(); if (spinTimer) clearInterval(spinTimer); };
  };
})();
