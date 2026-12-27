(function () {
  const canvas = document.getElementById("treeCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const ramp = " .:-=+*#%@";
    const rnd = (s) => {
      const x = Math.sin(s * 9999.13) * 43758.5453;
      return x - Math.floor(x);
    };

    const pts = [];
    for (let i = 0; i < 1950; i++) {
      const t = i / 1950;
      const y = 0.96 - t * 2.02;
      const tier = Math.sin(t * Math.PI * 9) * 0.08 + 1;
      const maxR = (1 - t) * 0.96 * tier + 0.03;
      const r = maxR * Math.pow(rnd(i + 1), 0.54);
      const theta = i * 2.39996 + rnd(i + 7) * 0.4;
      const greenShade = t < 0.25 ? "#2b8a57" : (rnd(i + 13) > 0.35 ? "#38d996" : "#74e8b4");
      pts.push({
        x: Math.cos(theta) * r, y, z: Math.sin(theta) * r,
        hNorm: t, stage: 0, color: greenShade,
        char: ramp[Math.min(ramp.length - 1, 3 + Math.floor(rnd(i + 19) * 6))]
      });
    }

    for (let i = 0; i < 270; i++) {
      const t = i / 270;
      const y = 0.92 - t * 1.86;
      const r = (1 - t) * 0.95 + 0.04;
      const ang = t * Math.PI * 11;
      pts.push({ x: Math.cos(ang) * r, y, z: Math.sin(ang) * r, hNorm: t, stage: 1, color: "#f5c84c", char: "*" });
    }

    const bulbColors = ["#ff4d5a", "#60a5fa", "#f5c84c", "#f472b6", "#e2e8f0"];
    for (let i = 0; i < 135; i++) {
      const t = 0.08 + rnd(i + 41) * 0.82;
      const y = 0.94 - t * 1.92;
      const r = (1 - t) * 0.92 + 0.03;
      const ang = rnd(i + 83) * Math.PI * 2;
      pts.push({ x: Math.cos(ang) * r, y, z: Math.sin(ang) * r, hNorm: t, stage: 2, color: bulbColors[i % bulbColors.length], char: "@" });
    }

    const boxes = [
      { cx: -0.48, cz: 0.28, w: 0.26, h: 0.22, col: "#ff4d5a" },
      { cx: 0.45,  cz: -0.18, w: 0.24, h: 0.20, col: "#f5c84c" },
      { cx: 0.02,  cz: 0.48, w: 0.20, h: 0.17, col: "#60a5fa" }
    ];
    boxes.forEach((b, bi) => {
      for (let k = 0; k < 70; k++) {
        const u = (rnd(bi * 100 + k) - 0.5) * b.w;
        const v = (rnd(bi * 200 + k) - 0.5) * b.w;
        const dy = rnd(bi * 300 + k) * b.h;
        pts.push({ x: b.cx + u, y: 1.04 - dy, z: b.cz + v, hNorm: dy / b.h, stage: 3, color: b.col, char: "#" });
      }
    });

    for (let i = 0; i < 76; i++) {
      const a = (i / 76) * Math.PI * 2;
      const rad = (i % 2 === 0 ? 0.22 : 0.085) * (0.45 + 0.55 * rnd(i + 500));
      pts.push({ x: Math.cos(a) * rad, y: -1.19 + Math.sin(a) * rad, z: (rnd(i + 600) - 0.5) * 0.06, hNorm: 1, stage: 4, color: "#fde047", char: "✦" });
    }

    const snow = Array.from({ length: 210 }, (_, i) => ({
      x: rnd(i + 900), y: rnd(i + 1200),
      v: 0.0009 + rnd(i + 1500) * 0.0018,
      drift: (rnd(i + 2100) - 0.5) * 0.0005,
      c: rnd(i + 1800) > 0.65 ? "*" : (rnd(i + 1850) > 0.5 ? "+" : ".")
    }));

    let matrixCols = 64;
    let drops = Array.from({ length: matrixCols }, (_, i) => (i * 19) % 45);
    let textParticles = [];

    function buildSnowText(w, treeCenterX, textTopY) {
      const off = document.createElement("canvas");
      const fontSize = Math.max(36, Math.min(72, Math.floor(w * 0.056)));
      off.width = Math.min(1360, Math.floor(w * 0.96));
      off.height = fontSize + 36;
      const octx = off.getContext("2d");
      octx.fillStyle = "#ffffff";
      octx.font = `900 ${fontSize}px "Courier New", monospace`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText("M U T L U  Y I L L A R", off.width / 2, off.height / 2);

      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const step = fontSize >= 56 ? 6 : 5;
      const list = [];
      const offsetX = treeCenterX - off.width / 2;

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const alpha = data[(y * off.width + x) * 4 + 3];
          if (alpha > 160) {
            const seed = y * 1000 + x;
            list.push({
              tx: offsetX + x, ty: textTopY + y,
              sx: offsetX + x + (rnd(seed + 11) - 0.5) * 160,
              sy: textTopY - 95 - rnd(seed + 23) * 260,
              delay: rnd(seed + 37) * 5.2,
              dur: 1.4 + rnd(seed + 53) * 1.1
            });
          }
        }
      }
      textParticles = list;
    }

    const startTime = performance.now();
    let angle = 0;
    const CYCLE_LEN = 56.0;

    function getLayout(w, h) {
      const heroTop = 54;
      const heroH = Math.max(460, Math.min(h * 0.70, 720));
      const scale = Math.min(w * 0.34, heroH * 0.405);
      const cx = w * 0.5;
      const cy = heroTop + heroH * 0.51;
      const textTopY = cy + scale * 1.14 + 170;
      return { cx, cy, scale, textTopY };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      matrixCols = Math.max(28, Math.floor(w / 24));
      drops = Array.from({ length: matrixCols }, (_, i) => (i * 19) % 45);
      const { cx, textTopY } = getLayout(w, h);
      buildSnowText(w, cx, textTopY);
    }

    function draw(now) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const route = window.__makarayizRoute || "home";
      const elapsed = (now - startTime) / 1000;
      const cycle = elapsed % CYCLE_LEN;
      angle += 0.013;

      ctx.font = route === "home" ? "11px 'Courier New', monospace" : "14px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = route === "home" ? "rgba(226, 232, 240, 0.68)" : "rgba(226, 232, 240, 0.88)";
      for (const s of snow) {
        s.y = (s.y + s.v) % 1;
        s.x = (s.x + s.drift + 1) % 1;
        ctx.fillText(s.c, s.x * w, s.y * h);
      }

      if (route !== "home") {
        requestAnimationFrame(draw);
        return;
      }

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "rgba(56, 217, 150, 0.085)";
      const colW = w / matrixCols;
      for (let c = 0; c < matrixCols; c++) {
        const ch = ramp[(Math.floor(elapsed * 10 + c * 7)) % ramp.length];
        const yPos = (drops[c] * 18 + elapsed * 52) % h;
        ctx.fillText(ch, c * colW + 4, yPos);
      }

      const { cx, cy, scale } = getLayout(w, h);
      const cometProg = Math.min(1, cycle / 1.8);
      if (cycle < 2.1) {
        const startX = cx - Math.min(w * 0.25, 260);
        const startY = 18;
        const endX = cx;
        const endY = cy + scale * 0.96;
        const px = startX + (endX - startX) * cometProg;
        const py = startY + (endY - startY) * (cometProg * cometProg);

        const grad = ctx.createLinearGradient(px - 70, py - 55, px, py);
        grad.addColorStop(0, "rgba(253,224,71,0)");
        grad.addColorStop(1, "rgba(253,224,71,0.98)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 70, py - 55);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = "#fffbeb";
        ctx.font = "700 18px 'Courier New', monospace";
        ctx.fillText("✦", px - 6, py);
      }

      const treeProg = Math.max(0, Math.min(1, (cycle - 1.5) / 6.5));
      const garlandProg = Math.max(0, Math.min(1, (cycle - 5.0) / 4.5));
      const bulbProg = Math.max(0, Math.min(1, (cycle - 7.5) / 3.2));
      const boxProg = Math.max(0, Math.min(1, (cycle - 8.8) / 2.2));
      const starProg = Math.max(0, Math.min(1, (cycle - 10.6) / 1.5));

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const projected = pts
        .filter((p) => {
          if (p.stage === 0) return p.hNorm <= treeProg;
          if (p.stage === 1) return p.hNorm <= garlandProg;
          if (p.stage === 2) return bulbProg > 0 && p.hNorm <= bulbProg;
          if (p.stage === 3) return boxProg > 0 && p.hNorm <= boxProg;
          return starProg > 0;
        })
        .map((p) => {
          const rx = p.x * cosA - p.z * sinA;
          const rz = p.x * sinA + p.z * cosA;
          const persp = 2.65 / (2.65 + rz);
          return { sx: cx + rx * scale * persp, sy: cy + p.y * scale * persp, rz, persp, p };
        })
        .sort((a, b) => b.rz - a.rz);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < projected.length; i++) {
        const item = projected[i];
        const flicker = item.p.stage >= 1 ? (0.66 + 0.34 * Math.sin(elapsed * 4.5 + i)) : 0.92;
        ctx.globalAlpha = Math.max(0.24, Math.min(1, flicker * item.persp));
        ctx.fillStyle = item.p.color;
        ctx.font = `${Math.max(10, Math.round(12.8 * item.persp))}px 'Courier New', monospace`;
        ctx.fillText(item.p.char, item.sx, item.sy);
      }

      const textBaseTime = cycle - 11.2;
      if (textBaseTime > 0 && textParticles.length > 0) {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < textParticles.length; i++) {
          const pt = textParticles[i];
          const localT = textBaseTime - pt.delay;
          if (localT <= 0) continue;
          const p = Math.min(1, localT / pt.dur);
          const e = 1 - Math.pow(1 - p, 3);
          const px = pt.sx + (pt.tx - pt.sx) * e;
          const py = pt.sy + (pt.ty - pt.sy) * e;
          ctx.globalAlpha = p >= 1 ? 1.0 : Math.min(1, p * 0.95);
          const size = p >= 1 ? 3.2 : 2.3;
          ctx.fillRect(px, py, size, size);
        }
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }

    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(draw);
  }

  const audio = document.getElementById("bgmAudio");
  const btn = document.getElementById("musicBtn");
  if (!audio || !btn) return;
  let userPaused = false;

  function syncBtn() {
    const playing = !audio.paused;
    btn.classList.toggle("playing", playing);
    btn.textContent = playing ? "❚❚ Duraklat" : "▶ Oynat";
  }

  audio.addEventListener("play", syncBtn);
  audio.addEventListener("pause", syncBtn);
  audio.addEventListener("ended", syncBtn);

  audio.play().catch(() => {
    const unlock = (e) => {
      if (e.target === btn || userPaused) return;
      audio.play().catch(() => {});
    };
    document.addEventListener("pointerdown", unlock, { once: true, passive: true });
    document.addEventListener("keydown", unlock, { once: true, passive: true });
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) {
      userPaused = false;
      audio.play().catch(() => {});
    } else {
      userPaused = true;
      audio.pause();
    }
  });
})();
