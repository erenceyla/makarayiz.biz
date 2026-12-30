/* Yılbaşı Çekilişi v3.0: Elf Atölyesi. Sırayla: motor (kura kuralları), ses teması, sahne, sayfaya bağlama. */
/* Yılbaşı Çekilişi motoru: kura mantığı, durum ve ses. DOM'a dokunmaz
   (tek istisna: jingle çalarken sitenin #bgmAudio müziğini duraklatıp sonra sürdürür).
   Kararlar:
   - Sonuç, m.ac() çağrılana kadar hesaplanmaz bile; bu yüzden önceden sızamaz.
   - Kişi yalnız sonucunu AÇINCA "çekti" sayılır. Açmadan "sonraki" denirse hakkı durur.
   - Sonucunu gören kişi aynı turda bir daha çekemez (troll modunda serbest).
   - Gerçek tur ile troll turu ayrı tutulur: troll anahtarına yanlışlıkla basmak gerçek çekilişi silmez.
   - Ekle: çekenlerin sonucu korunur, yeni kişi kalanlara karışır.
   - Sil: silineni çekmiş olan kişi yeniden çeker, diğerlerinin sonucu korunur.
   - Değişiklikten sonra geçerli eşleşme kalmıyorsa (tek kişi kendine kalırsa) yeni tur başlar, mesaj söyler.
   - Sıfırla: çekilen varsa turu siler, listeyi korur; tur zaten boşsa listeyi başlangıca döndürür. */
(function (G) {
  "use strict";
  const BASLANGIC = ["Eren", "Ada", "Can", "Deniz", "Ece", "Mert", "Zeynep"];
  const TROLL_HEDEF = "Eren", EN_UZUN = 24, EN_COK = 60;
  const SAKALAR = [
    "Algoritma bozulmadı, evren yine Eren dedi.",
    "Yılbaşı hediyesi yerine 1 çuval kömür ve bulaşık nöbeti Eren'e yazıldı.",
    "Bu çekilişte tek sabit değişken var: Eren.",
    "Kura makinesi ısındı, sonuç değişmedi: Eren.",
    "DNS yenilendi, TLS aktiflendi, ama kader hâlâ Eren."
  ];
  // "Jingle Bells" (J. Pierpont, 1857) nakaratı, dört kanallı 8-bit düzenleme (sitedeki sürümün aynısı)
  const CHIP_BPM = 208, CHIP_SEC = (16 * 4 + 1) * 60 / CHIP_BPM;
  const chipMelody =
    "E5:1 E5:1 E5:2|E5:1 E5:1 E5:2|E5:1 G5:1 C5:1.5 D5:.5|E5:4|F5:1 F5:1 F5:1.5 F5:.5|F5:1 E5:1 E5:1 E5:.5 E5:.5|E5:1 D5:1 D5:1 E5:1|D5:2 G5:2|" +
    "E5:1 E5:1 E5:2|E5:1 E5:1 E5:2|E5:1 G5:1 C5:1.5 D5:.5|E5:4|F5:1 F5:1 F5:1.5 F5:.5|F5:1 E5:1 E5:1 E5:.5 E5:.5|G5:1 G5:1 F5:1 D5:1|C5:4";
  const chipChords = ["C", "C", "C", "C", "F", "C", "D", "G", "C", "C", "C", "C", "F", "C", "G", "C"];
  const chipNotes = { C: ["C3", "G2", "E4", "G4", "C5"], F: ["F2", "C3", "F4", "A4", "C5"], G: ["G2", "D3", "D4", "G4", "B4"], D: ["D3", "A2", "D4", "F#4", "A4"] };
  const chipHz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * Math.pow(2, ("C C#D D#E F F#G G#A A#B ".indexOf(m[1].padEnd(2)) / 2 + (m[2] - 4) * 12 - 9) / 12); };
  const buildChipJingle = (ctx, out, at) => { const kaynak = []; // sesleri zamanlar, dört vuruşluk 16 ölçü
    const q = 60 / CHIP_BPM, wave = (duty) => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { re[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI); im[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI); } return ctx.createPeriodicWave(re, im); };
    const lead = wave(0.25), arp = wave(0.125);
    const voice = (hz, t, d, vol, w) => { const o = ctx.createOscillator(), g = ctx.createGain(); w === "triangle" ? (o.type = w) : o.setPeriodicWave(w); o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setValueAtTime(vol * 0.8, t + d * 0.6); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(out); o.start(t); kaynak.push(o); o.stop(t + d + 0.01); };
    const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0, v = 0; i < nd.length; i++) { if (i % 4 === 0) v = Math.random() * 2 - 1; nd[i] = v; }
    const hit = (t, d, vol, hp) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; f.type = "highpass"; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(out); s.start(t, 0, d + 0.01); kaynak.push(s); };
    chipMelody.split("|").forEach((bar, b) => {
      let p = b * 4; const c = chipNotes[chipChords[b]];
      bar.split(" ").forEach((x) => { const [n, l] = x.split(":"), t = at + p * q, d = l * q; voice(chipHz(n), t, d * 0.88, 0.2, lead); if (b > 7) voice(chipHz(n) * 2, t, d * 0.7, 0.05, arp); p += +l; });
      for (let i = 0; i < 4; i++) {
        const t = at + (b * 4 + i) * q; voice(chipHz(c[i % 2]), t, q * 0.8, 0.3, "triangle");
        for (let k = 0; k < 2; k++) { voice(chipHz(c[2 + (i * 2 + k) % 3]), t + k * q / 2, q * 0.42, 0.06, arp); hit(t + k * q / 2, 0.03, 0.05, 7000); } // çıngırak
        if (i % 2) hit(t, 0.09, 0.13, 1500);
      }
    });
    ["C5", "E5", "G5", "C6"].forEach((n, i) => voice(chipHz(n), at + 16 * 4 * q + i * 0.05, 0.4, 0.09, arp));
    return kaynak;
  };
  // [frekans, süre, gecikme, dalga, ses]
  const SESLER = {
    zil: [[1318, .12, 0, "sine", .05], [1568, .12, .05, "sine", .05], [2093, .12, .1, "sine", .05]],
    tik: [[1250, .035, 0, "square", .02]],
    kagit: [[420, .05, 0, "sawtooth", .018], [610, .05, .04, "sawtooth", .016], [350, .07, .08, "sawtooth", .014]],
    patlama: [[150, .28, 0, "square", .06], [75, .4, .02, "sawtooth", .07], [980, .08, 0, "triangle", .04]],
    zafer: [523.25, 659.25, 783.99, 1046.5].map((f, i) => [f, .2, i * .09, "triangle", .08]),
    troll: [330, 293.66, 246.94, 196].map((f, i) => [f, .2, i * .09, "sawtooth", .06])
  };

  function rastgele(n) { // 0..n-1, yanlılık yok
    const sinir = Math.floor(4294967296 / n) * n, k = new Uint32Array(1);
    do G.crypto.getRandomValues(k); while (k[0] >= sinir);
    return k[0] % n;
  }
  function karistir(d) {
    const a = d.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rastgele(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Verenler ile alanlar eşit sayıdadır; tek imkânsız hâl: geriye yalnız kendisi kalan bir kişi.
  const mumkun = (v, a) => v.length === a.length && !(v.length === 1 && v[0] === a[0]);
  // Geçerli eşleşmelerin hepsi eşit olasılıklı: karıştır, kendine denk gelen varsa baştan.
  function esles(v, a) {
    for (;;) { const k = karistir(a); if (v.every((x, i) => x !== k[i])) return k; }
  }
  const temizAd = (s) => String(s == null ? "" : s).normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
  const anahtar = (s) => s.toLocaleLowerCase("tr");
  
  G.CekilisMotor = function (secenek) {
    const ilk = [];
    for (const h of (secenek && secenek.isimler) || BASLANGIC) {
      const ad = temizAd(h);
      if (ad && [...ad].length <= EN_UZUN && !ilk.some((x) => anahtar(x) === anahtar(ad))) ilk.push(ad);
    }
    let isimler = ilk.slice(), asama = "sec", kisi = null, sonuc = null, saka = null, troll = true;
    let mesaj = "Önce listeden kendini seç.", sakaNo = 0, sayac = null, kapali = false;
    let gercek = new Map();      // veren -> alan (yalnız sonucu açılmış olanlar)
    let sakaCeken = new Set();
    const dinleyenler = new Set();

    const cekenler = () => isimler.filter((x) => (troll ? sakaCeken : gercek).has(x));
    const foto = () => Object.freeze({
      asama, isimler: isimler.slice(), cekenler: cekenler(), kisi,
      sonuc: asama === "acildi" ? sonuc : null, saka: asama === "acildi" ? saka : null, troll, mesaj
    });
    function yay(olay) {
      for (const fn of [...dinleyenler]) {
        if (!dinleyenler.has(fn)) continue;
        try { fn(foto(), olay); } catch (e) { if (G.console) G.console.error(e); }
      }
    }
    const uyar = (m) => { mesaj = m; yay("uyari"); return false; };
    function gizle() { // açık/bekleyen ne varsa siler; bir şey gizlendiyse true
      if (sayac !== null) { clearTimeout(sayac); sayac = null; }
      const vardi = asama !== "sec";
      asama = "sec"; sonuc = saka = null;
      if (vardi) kisi = null;
      return vardi;
    }
    const kalan = () => {
      const alinmis = new Set(gercek.values());
      return [isimler.filter((x) => !gercek.has(x)), isimler.filter((x) => !alinmis.has(x))];
    };
    function turuOnar() { // geçerli eşleşme kalmadıysa yeni tur; başladıysa true
      if (!gercek.size || mumkun(...kalan())) return false;
      gercek.clear(); return true;
    }

    // ---- ses ----
    let ctx = null, sesli = new Set(), dokundu = false;
    const DOKUNUS = ["pointerdown", "touchend", "click", "keydown"];
    const dokun = (e) => { if (e.isTrusted) { dokundu = true; if (ctx && ctx.state !== "running") uyandir(); } };
    const uyandir = () => { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
    if (G.addEventListener) DOKUNUS.forEach((o) => G.addEventListener(o, dokun, { capture: true, passive: true }));
    function sesAc() {
      const ua = G.navigator && G.navigator.userActivation;
      if (!dokundu && !(ua && ua.hasBeenActive)) return null;
      const AC = G.AudioContext || G.webkitAudioContext;
      if (!ctx && AC) { try { ctx = new AC(); } catch (_) { return null; } }
      if (ctx && ctx.state !== "running") uyandir();
      return ctx;
    }
    function nota(f, sure, gecikme, dalga, guc) {
      const t = ctx.currentTime + gecikme, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = dalga; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(guc, t + Math.min(.015, sure / 3));
      g.gain.exponentialRampToValueAtTime(.0001, t + sure);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + sure + .03);
      const k = { o, g }; sesli.add(k);
      o.onended = () => { sesli.delete(k); o.disconnect(); g.disconnect(); };
    }
    const sustur = () => sesli.forEach((k) => {
      sesli.delete(k); k.o.onended = null;
      try { k.o.stop(); } catch (_) {} k.o.disconnect(); k.g.disconnect();
    });
    // Ses teması (isteğe bağlı): secenek.ses = {jingle:{cal,sure,guc}, sesler:{ad:fn}, kanal:[...]}; yoksa 8-bit sesler çalar.
    // Kanaldaki sesler birbirini keser: gerilim, patlama gelince susar.
    const paket = (secenek && secenek.ses) || {}, paketSes = paket.sesler || {}, kanal = paket.kanal || [], paketli = new Set();
    let sonKanal = null;
    function paketDur(c) {
      if (!c || !paketli.delete(c)) return; clearTimeout(c.sayac);
      const t = ctx.currentTime; c.cikis.gain.setValueAtTime(1, t); c.cikis.gain.linearRampToValueAtTime(0, t + .04);
      c.kaynak.forEach((k) => { try { k.stop(t + .05); } catch (_) {} }); setTimeout(() => c.cikis.disconnect(), 120);
    }
    function paketCal(ad) {
      const c = { cikis: ctx.createGain(), kaynak: [], sayac: 0 }; c.cikis.connect(ctx.destination);
      if (kanal.includes(ad)) { paketDur(sonKanal); sonKanal = c; }
      paketli.add(c); c.kaynak = paketSes[ad](ctx, c.cikis, ctx.currentTime + .01, !!melodi);
      c.sayac = setTimeout(() => { if (paketli.delete(c)) c.cikis.disconnect(); }, 6000);
    }
    let melodi = null; // {cikis, kaynak, sayac, bgm}: yalnız çalarken dolu
    function melodiDur() {
      if (!melodi) return;
      const c = melodi; melodi = null; clearTimeout(c.sayac); c.cikis.disconnect();
      c.kaynak.forEach((k) => { try { k.stop(); } catch (_) {} });
      if (c.bgm) { try { const p = c.bgm.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} } // site müziği kaldığı yerden
      yay("jingle");
    }

    const motor = {
      get durum() { return foto(); },
      dinle(fn) { if (!kapali) dinleyenler.add(fn); return () => dinleyenler.delete(fn); },

      ekle(ham) {
        if (kapali) return false;
        const ad = temizAd(ham);
        if (!ad) return uyar("Bir isim yaz.");
        if ([...ad].length > EN_UZUN) return uyar(`İsim en çok ${EN_UZUN} harf olabilir.`);
        if (isimler.some((x) => anahtar(x) === anahtar(ad))) return uyar(`${ad} zaten listede. Soyadının ilk harfini ekle.`);
        if (isimler.length >= EN_COK) return uyar(`En çok ${EN_COK} kişi olabilir.`);
        const g = gizle(); isimler.push(ad);
        mesaj = turuOnar() ? `${ad} geldi ama herkes çekmişti: yeni tur başladı, herkes yeniden çeksin.`
          : gercek.size ? `${ad} eklendi. Çekenlerin sonucu geçerli.` : `${ad} eklendi. Sıra kimdeyse kendini seçsin.`;
        if (g) yay("gizlendi");
        yay("liste"); return true;
      },
      sil(ad) {
        if (kapali || !isimler.includes(ad)) return false;
        const g = gizle();
        isimler = isimler.filter((x) => x !== ad); sakaCeken.delete(ad); gercek.delete(ad);
        if (kisi === ad) kisi = null;
        let yeniden = null;
        for (const [v, a] of gercek) if (a === ad) { yeniden = v; gercek.delete(v); }
        mesaj = turuOnar() ? `${ad} silindi. Kalanlarla eşleşme kurulamıyor: yeni tur başladı, herkes yeniden çeksin.`
          : yeniden ? `${ad} silindi. ${yeniden} yeniden çekmeli, diğer sonuçlar geçerli.` : `${ad} silindi.`;
        if (g) yay("gizlendi");
        yay("liste"); return true;
      },
      sec(ad) {
        if (kapali) return false;
        if (asama === "cekiliyor") return false;
        if (asama !== "sec") return uyar("Önce 'Sıradaki kişiye geç' ile ekranı kapat.");
        if (!isimler.includes(ad)) return uyar("Bu isim listede yok.");
        if (!troll && gercek.has(ad)) return uyar(`${ad} zaten çekti. Herkese bir hak.`);
        kisi = ad; mesaj = `Seçilen: ${ad}. Şimdi gizli kurayı çek.`; yay("secildi"); return true;
      },
      cek(sureMs) {
        if (kapali || asama === "cekiliyor") return false;
        if (asama === "hazir") return uyar("Kura hazır, sonucu aç.");
        if (asama === "acildi") return uyar("Önce 'Sıradaki kişiye geç' ile ekranı kapat.");
        if (!kisi) return uyar("Önce listeden kendini seç.");
        if (isimler.length < 2) return uyar("En az 2 kişi gerekli.");
        const sure = Number.isFinite(sureMs) ? Math.min(20000, Math.max(0, sureMs)) : 1800;
        asama = "cekiliyor"; mesaj = `${kisi} için gizli kura çekiliyor...`;
        sayac = setTimeout(() => {
          sayac = null; asama = "hazir"; mesaj = `${kisi} için kura hazır. Başkası bakmasın.`; yay("hazir");
        }, sure);
        yay("cekim-basladi"); return true;
      },
      ac() {
        if (kapali || asama !== "hazir") return false;
        if (troll) {
          sonuc = TROLL_HEDEF; saka = SAKALAR[sakaNo++ % SAKALAR.length]; sakaCeken.add(kisi);
        } else {
          const [v, a] = kalan();
          sonuc = esles(v, a)[v.indexOf(kisi)]; gercek.set(kisi, sonuc);
        }
        asama = "acildi"; mesaj = "Bakman bitince 'Sıradaki kişiye geç' ile ekranı kapat.";
        yay("acildi"); return true;
      },
      sonraki() {
        if (kapali) return false;
        gizle(); kisi = null;
        mesaj = isimler.length > 1 && cekenler().length === isimler.length ? "Herkes çekti! Mutlu yıllar."
          : "Ekran gizlendi. Sıradaki kişi kendini seçsin.";
        yay("gizlendi"); return true;
      },
      sifirla() {
        if (kapali) return false;
        const g = gizle(), turVar = gercek.size + sakaCeken.size > 0;
        kisi = null; gercek.clear(); sakaCeken.clear(); sakaNo = 0;
        if (turVar) mesaj = "Yeni tur hazır, liste duruyor. Kendini seç.";
        else { isimler = ilk.slice(); mesaj = "Liste başlangıç hâline döndü."; }
        if (g) yay("gizlendi");
        yay("sifirlandi"); return true;
      },
      troll() {
        if (kapali) return false;
        const g = gizle(); troll = !troll; kisi = null;
        mesaj = !troll && gercek.size ? `Gerçek çekiliş kaldığı yerden sürüyor (${gercek.size}/${isimler.length}).` : "Önce listeden kendini seç.";
        if (g) yay("gizlendi");
        yay("troll"); return troll;
      },
      get caliyor() { return !!melodi; },
      jingle() { // ikinci basış durdurur; çalıyorsa true döner
        if (kapali) return false;
        if (melodi) { melodiDur(); return false; }
        if (!sesAc()) return false;
        const cikis = ctx.createGain(), muzik = G.document && G.document.getElementById("bgmAudio");
        const j = paket.jingle || { cal: buildChipJingle, sure: CHIP_SEC, guc: .55 };
        cikis.gain.value = j.guc; cikis.connect(ctx.destination);
        const c = { cikis, kaynak: j.cal(ctx, cikis, ctx.currentTime + .08), sayac: 0, bgm: muzik && !muzik.paused ? muzik : null };
        if (c.bgm) c.bgm.pause();
        c.sayac = setTimeout(melodiDur, j.sure * 1000 + 300);
        melodi = c; yay("jingle"); return true;
      },
      tempo() { return melodi ? 1.55 : 1; },
      ses(ad) {
        const ozel = Object.hasOwn(paketSes, ad);
        if (kapali || !(ozel || Object.hasOwn(SESLER, ad)) || !sesAc()) return;
        if (ozel) return void paketCal(ad);
        SESLER[ad].forEach((n) => nota(...n));
      },
      kapat() {
        if (kapali) return;
        gizle(); kisi = null; kapali = true; dinleyenler.clear(); melodiDur(); gercek.clear(); sakaCeken.clear(); sustur();
        paketli.forEach((c) => { clearTimeout(c.sayac); c.cikis.disconnect(); }); paketli.clear();
        if (G.removeEventListener) DOKUNUS.forEach((o) => G.removeEventListener(o, dokun, { capture: true }));
        if (ctx) { try { const p = ctx.close(); if (p && p.catch) p.catch(() => {}); } catch (_) {} ctx = null; }
      }
    };
    return Object.freeze(motor);
  };
  if (typeof module === "object" && module.exports) module.exports = G.CekilisMotor;
})(typeof window !== "undefined" ? window : globalThis);

/* Elf Atölyesi ses teması: kurmalı müzik kutusu. Bütün sesler tarayıcıda üretilir, kayıt yok.
   Melodi: "Jingle Bells" (J. Pierpont, 1857). Her işlev (ctx, cikis, t0, sakin) alır, durdurulabilir kaynakları döner. */
(function (G) {
  "use strict";
  const YARIM = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  const hz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * Math.pow(2, (YARIM[m[1]] - 9) / 12 + (+m[2] - 4)); };
  const tamponlar = new WeakMap();
  function tampon(ctx) { // gürültü ve küçük ahşap kutu yankısı, ses bağlamı başına bir kez
    let b = tamponlar.get(ctx); if (b) return b;
    const h = ctx.sampleRate, g = ctx.createBuffer(1, h, h), y = ctx.createBuffer(2, Math.floor(h * 1.1), h), gd = g.getChannelData(0);
    for (let i = 0; i < gd.length; i++) gd[i] = Math.random() * 2 - 1;
    for (let k = 0; k < 2; k++) { const d = y.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5) * .5; }
    b = { g, y }; tamponlar.set(ctx, b); return b;
  }
  function masa(ctx, cikis) { // çalgılar
    const k = [], T = tampon(ctx), kuru = ctx.createGain(), islak = ctx.createGain(), oda = ctx.createConvolver();
    oda.buffer = T.y; islak.gain.value = .22; kuru.connect(cikis); kuru.connect(oda); oda.connect(islak); islak.connect(cikis);
    const dalga = (tur, f0, f1, t, s, v, atak) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tur; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + s);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (atak || .002)); g.gain.exponentialRampToValueAtTime(.0001, t + s);
      o.connect(g); g.connect(kuru); o.start(t); o.stop(t + s + .02); k.push(o); return o;
    };
    const hisirti = (t, s, v, tip, f0, f1, q, atak) => {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = T.g; f.type = tip; f.Q.value = q || .7;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1 || f0, t + s);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (atak || .002)); g.gain.exponentialRampToValueAtTime(.0001, t + s);
      n.connect(f); f.connect(g); g.connect(kuru); n.start(t, Math.random() * .4, s + .02); k.push(n);
    };
    return {
      k, dalga, hisirti,
      dil(f, t, v, s) { // müzik kutusunun çelik dili: temel ses, hızla sönen üst sesler, minik tırnak vuruşu
        s = s || Math.min(1.9, 900 / f + .5); dalga("sine", f, f, t, s, v); dalga("sine", f * 2.003, f * 2.003, t, s * .5, v * .2);
        if (f * 6.27 < 16000) dalga("sine", f * 6.27, f * 6.27, t, .07, v * .16);
        hisirti(t, .012, v * .22, "bandpass", 5200, 5200, 1.5);
      },
      civ(t, v) { [5210, 6840, 8130].forEach((f) => dalga("sine", f, f, t, .11, v * .4)); hisirti(t, .07, v, "highpass", 7500); }, // çıngırak
      disli(t, v) { hisirti(t, .018, v, "bandpass", 2600, 2600, 5); dalga("triangle", 1900, 900, t, .02, v * .5); },
      tok(t, v) { dalga("sine", 330, 150, t, .09, v); dalga("triangle", 880, 700, t, .035, v * .4); hisirti(t, .025, v * .6, "bandpass", 1500, 1500, 1.2); }, // tahtaya çekiç
      yay(t, v, s, f) { // "boing": titreşimi yavaşlayan yay
        const o = dalga("triangle", f, f * .55, t, s, v, .004), l = ctx.createOscillator(), d = ctx.createGain();
        l.frequency.setValueAtTime(26, t); l.frequency.exponentialRampToValueAtTime(7, t + s); d.gain.setValueAtTime(f * .5, t); d.gain.exponentialRampToValueAtTime(f * .04, t + s);
        l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + s + .02); k.push(l);
      }
    };
  }

  const EZGI =
    "E5:1 E5:1 E5:2|E5:1 E5:1 E5:2|E5:1 G5:1 C5:1.5 D5:.5|E5:4|F5:1 F5:1 F5:1.5 F5:.5|F5:1 E5:1 E5:1 E5:.5 E5:.5|E5:1 D5:1 D5:1 E5:1|D5:2 G5:2|" +
    "E5:1 E5:1 E5:2|E5:1 E5:1 E5:2|E5:1 G5:1 C5:1.5 D5:.5|E5:4|F5:1 F5:1 F5:1.5 F5:.5|F5:1 E5:1 E5:1 E5:.5 E5:.5|G5:1 G5:1 F5:1 D5:1|C5:4";
  const AKOR = "C C C C F C D G C C C C F C G C".split(" ");
  const SES = { C: ["C4", "G4", "E5", "G4"], F: ["F4", "A4", "C5", "A4"], G: ["G4", "B4", "D5", "B4"], D: ["D4", "F#4", "A4", "F#4"] };
  const ALT = { C: { E: "C", G: "E", C: "G-", D: "B-" }, F: { F: "D", E: "C" }, G: { G: "D", F: "D", D: "B-" }, D: { E: "C", D: "A-" } }; // ikinci tekrarda alttan eşlik
  const KUR = 1.05, V = 60 / 184;
  // Son iki ölçüde yay boşalır: vuruşlar gittikçe uzar. Vuruş -> saniye.
  const an = (v) => { const y = Math.max(0, v - 55); return KUR + v * V + (y * y * .034 + y * y * y * .0032) * V * 1.6; };
  const BITIS = an(60), SURE = BITIS + 2.1;

  const jingle = (ctx, out, at) => {
    const M = masa(ctx, out);
    for (let i = 0; i < 9; i++) M.disli(at + i * .045 + (i > 4 ? .22 : 0), .16 + i * .008); // anahtar iki kez kurulur
    EZGI.split("|").forEach((olcu, b) => {
      let p = b * 4; const c = AKOR[b];
      olcu.split(" ").forEach((x) => {
        const [n, l] = x.split(":"), t = at + an(p); M.dil(hz(n) * 2, t, .21);
        if (b > 7) { const e = (ALT[c] || {})[n[0]]; if (e) M.dil(hz(e[0] + (e[1] ? 5 : 6)), t + .008, .085); }
        p += +l;
      });
      if (b === 15) return;
      for (let i = 0; i < 8; i++) { // eşlik: kırık akor
        const v = b * 4 + i / 2; if (v > 59) break;
        M.dil(hz(SES[c][i % 4]), at + an(v), i % 4 ? .055 : .1);
        if (i % 2 === 0 && b > 3 && b < 13) M.civ(at + an(v), i % 4 ? .028 : .016);
      }
    });
    ["C5", "G5", "E6"].forEach((n, i) => M.dil(hz(n), at + BITIS + .012 * i, .1, 2));
    for (let i = 0; i < 3; i++) M.disli(at + BITIS + .55 + i * i * .13, .1 - i * .02); // çark son kez döner
    M.dil(hz("C7"), at + BITIS + 1.3, .05, .7);
    return M.k;
  };

  const sesler = {
    zil(c, o, t) { const M = masa(c, o); ["G6", "C7", "E7"].forEach((n, i) => M.dil(hz(n), t + i * .085, .15, .9)); M.civ(t + .17, .05); return M.k; },
    tik(c, o, t) { const M = masa(c, o); M.tok(t, .26); return M.k; },
    kagit(c, o, t) { const M = masa(c, o); M.hisirti(t, .16, .1, "bandpass", 2200, 5600, .8, .04); M.hisirti(t + .13, .2, .075, "bandpass", 5200, 2600, .8, .05); return M.k; },
    patlama(c, o, t) { const M = masa(c, o); M.dalga("sine", 420, 90, t, .16, .32); M.hisirti(t, .12, .16, "lowpass", 3800, 500); M.yay(t + .05, .17, .75, 300); return M.k; },
    // Paketleme (yaklaşık 3,6 sn): çark döner, üstünde kısa bir merak ezgisi. Jingle çalıyorsa yalnız çark.
    calis(c, o, t, sakin) {
      const M = masa(c, o); for (let i = 0; i < 26; i++) M.disli(t + i * .135, i % 4 ? .055 : .1);
      if (!sakin) "A5 C6 E6 C6 A5 C6 F6 C6 B5 D6 G6 D6 B5 E6".split(" ").forEach((n, i) => M.dil(hz(n), t + .1 + i * .24, .085, .8));
      return M.k;
    },
    // Kutu titrerken: sıklaşan, yükselen dişler. "patlama" gelince kesilir.
    gerilim(c, o, t, sakin) {
      const M = masa(c, o), n = "G5 G#5 A5 A#5 B5 C6 C#6 D6 D#6 E6 F6 F#6 G6 G#6".split(" "); let z = 0, a = .2;
      for (let i = 0; i < n.length; i++) { M.disli(t + z, .07 + i * .004); if (!sakin) M.dil(hz(n[i]), t + z, .05 + i * .005, .35); z += a; a = Math.max(.07, a * .92); }
      return M.k;
    },
    zafer(c, o, t) {
      const M = masa(c, o); "G5 C6 E6 G6 C7 E7".split(" ").forEach((n, i) => M.dil(hz(n), t + i * .065, .12, 1));
      ["C5", "E6", "G6", "C7"].forEach((n, i) => M.dil(hz(n), t + .5 + i * .01, .13, 1.8)); [0, .12, .24, .5, .62, .74, .98].forEach((g) => M.civ(t + g, .055)); return M.k;
    },
    // Ezgi başlar, yay boşalıp perdesi düşer, sonra kopar: boing.
    troll(c, o, t) {
      const M = masa(c, o); let z = 0; [["E6", .2], ["E6", .2], ["E6", .36], ["E6", .27], ["E6", .32], ["E6", .42]].forEach(([n, l], i) => { M.dil(hz(n) * Math.pow(2, -[0, 0, .3, 1.2, 2.6, 4.6][i] / 12), t + z, .17, .8); z += l; });
      M.yay(t + z, .24, 1.15, 230); M.yay(t + z + .04, .1, .8, 410); for (let i = 0; i < 5; i++) M.disli(t + z + .3 + i * i * .05, .12 - i * .015); return M.k;
    }
  };
  (G.CekilisSesleri = G.CekilisSesleri || {})[1] = { jingle: { cal: jingle, sure: SURE, guc: .8 }, sesler, kanal: ["calis", "gerilim", "patlama", "zafer", "troll"] };
})(typeof window !== "undefined" ? window : globalThis);

/* Yılbaşı Çekilişi — 1. seçenek: Elf Atölyesi (v3.0)
   Duran sahne bir kez pişirilir (z-tamponlu mini çizici + ışın yoklamalı gölge/AO),
   hareketliler her karede ressam algoritmasıyla Canvas 2D'ye çizilir. */
(function () {
'use strict';
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, sqrt, floor, exp, hypot } = Math;
const kis = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ara = (a, b, v) => kis((v - a) / (b - a));
const yum = v => v * v * (3 - 2 * v);
const kar = (a, b, t) => a + (b - a) * t;
const tasma = v => { const c = 1.9; v = kis(v) - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

/* ---------- renk ve ışık (doğrusal uzay) ---------- */
const GAM = new Uint8Array(2049);
for (let i = 0; i <= 2048; i++) GAM[i] = Math.round(255 * Math.pow(1 - exp(-(i / 512) * 1.3), 1 / 2.2));
const ton = v => GAM[v >= 4 ? 2048 : v <= 0 ? 0 : (v * 512) | 0];
const renkler = new Map();
const lin = h => {
  let c = renkler.get(h);
  if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); renkler.set(h, c); }
  return c;
};
const LAMBA = [.15, 4.75, 1.5], SOBA = [5.1, .95, -.6], AY = [-.36, .47, -.8];
let iR = 0, iG = 0, iB = 0;
/* vl: lambanın, vs: sobanın görünürlüğü, ao: açıklık */
function isik(nx, ny, nz, x, y, z, vl, vs, ao) {
  iR = (.17 + .09 * ny) * ao; iG = (.13 + .075 * ny) * ao; iB = (.15 + .085 * ny) * ao;
  const on = max(0, nz * .8 + ny * .35 - nx * .3) * .26 * ao; iR += on; iG += on * .9; iB += on * .82;
  let dx = LAMBA[0] - x, dy = LAMBA[1] - y, dz = LAMBA[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = sqrt(d2);
  let l = (nx * dx + ny * dy + nz * dz) / d; l = max(0, l * .85 + .15) * 2.7 / (1 + .13 * d2) * vl;
  iR += l * 1.12; iG += l * .76; iB += l * .43;
  dx = SOBA[0] - x; dy = SOBA[1] - y; dz = SOBA[2] - z; d2 = dx * dx + dy * dy + dz * dz; d = sqrt(d2);
  l = max(0, (nx * dx + ny * dy + nz * dz) / d) * 1.5 / (1 + .55 * d2) * vs; iR += l * 1.2; iG += l * .45; iB += l * .1;
  l = max(0, nx * AY[0] + ny * AY[1] + nz * AY[2]) * .42 * ao; iR += l * .4; iG += l * .75; iB += l * 1.35;
}

/* ---------- kamera ---------- */
const KY = 3.5, KZ = 12, _l = hypot(1.6, 12), FY = -1.6 / _l, FZ = -12 / _l, UY = -FZ, UZ = FY;
const kam = { F: 600, cx: 0, cy: 0 };
let pX = 0, pY = 0, pD = 0;
function iz(x, y, z) { const a = y - KY, b = z - KZ; pD = a * FY + b * FZ; const k = kam.F / pD; pX = kam.cx + x * k; pY = kam.cy - (a * UY + b * UZ) * k; }

/* ---------- dönüşüm matrisi (3x4) ---------- */
function mk(P, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
  const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz);
  const R = [(c * e + d * b * f) * s, (-c * f + d * b * e) * s, d * a * s, a * f * s, a * e * s, -b * s, (-d * e + c * b * f) * s, (d * f + c * b * e) * s, c * a * s, x, y, z];
  if (!P) return R;
  const O = new Array(12);
  for (let i = 0; i < 3; i++) {
    const p = P[i * 3], q = P[i * 3 + 1], r = P[i * 3 + 2];
    for (let j = 0; j < 3; j++) O[i * 3 + j] = p * R[j] + q * R[3 + j] + r * R[6 + j];
    O[9 + i] = p * x + q * y + r * z + P[9 + i];
  }
  return O;
}
const uy = (M, x, y, z) => M ? [M[0] * x + M[1] * y + M[2] * z + M[9], M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]] : [x, y, z];

/* ---------- hareketli yüz listesi: dışbükey parça = ayıkla + parçaları derinliğe diz ---------- */
const NK = new Float32Array(60000), Y = [], PR = [];
let nk = 0, ny_ = 0, np = 0;
const VS = new Float64Array(600), SX = new Float32Array(200), SY = new Float32Array(200);
function yuzEkle(n, stil, tip, kal) { let f = Y[ny_]; if (!f) f = Y[ny_] = {}; f.b = nk; f.n = n; f.s = stil; f.t = tip; f.k = kal; ny_++; nk += n * 2; }
function parca(d, f0) { let p = PR[np]; if (!p) p = PR[np] = {}; p.d = d; p.a = f0; p.b = ny_; np++; }
function kati(nv, yuzler, renk, o) {
  let gx = 0, gy = 0, gz = 0, dd = 0; const f0 = ny_, isi = o && o.isi || 0, dikis = o && o.dikis;
  for (let i = 0; i < nv; i++) { const x = VS[i * 3], y = VS[i * 3 + 1], z = VS[i * 3 + 2]; gx += x; gy += y; gz += z; iz(x, y, z); SX[i] = pX; SY[i] = pY; dd += pD; }
  gx /= nv; gy /= nv; gz /= nv;
  for (let q = 0; q < yuzler.length; q++) {
    const F = yuzler[q], n = F.length, a = F[0] * 3, b = F[1] * 3, c = F[n > 3 ? 3 : 2] * 3, e = F[2] * 3;
    const ax = VS[e] - VS[a], ay = VS[e + 1] - VS[a + 1], az = VS[e + 2] - VS[a + 2], bx = VS[c] - VS[b], by = VS[c + 1] - VS[b + 1], bz = VS[c + 2] - VS[b + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; 
    if (n === 3) { const vx = VS[b] - VS[a], vy = VS[b + 1] - VS[a + 1], vz = VS[b + 2] - VS[a + 2]; nx = vy * az - vz * ay; ny = vz * ax - vx * az; nz = vx * ay - vy * ax; }
    const L = sqrt(nx * nx + ny * ny + nz * nz); if (L < 1e-9) continue;
    nx /= L; ny /= L; nz /= L;
    const mx = (VS[a] + VS[e]) / 2, my = (VS[a + 1] + VS[e + 1]) / 2, mz = (VS[a + 2] + VS[e + 2]) / 2;
    if (nx * (mx - gx) + ny * (my - gy) + nz * (mz - gz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    if (-nx * mx + ny * (KY - my) + nz * (KZ - mz) <= 0) continue;
    isik(nx, ny, nz, mx, my, mz, 1, 1, 1);
    const st = 'rgb(' + ton(renk[0] * (iR + isi)) + ',' + ton(renk[1] * (iG + isi)) + ',' + ton(renk[2] * (iB + isi)) + ')';
    for (let i = 0; i < n; i++) { NK[nk + i * 2] = SX[F[i]]; NK[nk + i * 2 + 1] = SY[F[i]]; }
    yuzEkle(n, st, dikis === false ? 0 : 1, .7);
  }
  if (ny_ > f0) parca(dd / nv + (o && o.on || 0), f0);
}
function dok(g) {
  const L = PR.slice(0, np).sort((a, b) => b.d - a.d);
  g.lineJoin = 'round';
  for (const p of L) for (let i = p.a; i < p.b; i++) {
    const f = Y[i]; let k = f.b; const son = k + f.n * 2;
    g.beginPath();
    if (f.t === 1) { let mx = 0, my = 0; for (let j = k; j < son; j += 2) { mx += NK[j]; my += NK[j + 1]; } mx /= f.n; my /= f.n; for (let j = k; j < son; j += 2) { const dx = NK[j] - mx, dy = NK[j + 1] - my, e = 1 + .75 / (abs(dx) + abs(dy) + .5); g.lineTo(mx + dx * e, my + dy * e); } g.fillStyle = f.s; g.fill(); continue; }
    g.moveTo(NK[k], NK[k + 1]); for (k += 2; k < son; k += 2) g.lineTo(NK[k], NK[k + 1]);
    if (f.t === 2) { g.strokeStyle = f.s; g.lineWidth = f.k; g.stroke(); continue; }
    if (f.t === 3) { g.strokeStyle = f.s; g.lineWidth = f.k; g.closePath(); g.stroke(); continue; }
    g.closePath(); g.fillStyle = f.s; g.fill();
  }
  nk = ny_ = np = 0;
}
const KUTU = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], KAPAKSIZ = KUTU.filter((_, i) => i !== 1);
const koy = (i, M, x, y, z) => { i *= 3; if (!M) { VS[i] = x; VS[i + 1] = y; VS[i + 2] = z; return; } VS[i] = M[0] * x + M[1] * y + M[2] * z + M[9]; VS[i + 1] = M[3] * x + M[4] * y + M[5] * z + M[10]; VS[i + 2] = M[6] * x + M[7] * y + M[8] * z + M[11]; };
/* kutu: merkez, yarı ölçüler, üst daralma */
function kt(M, x, y, z, a, b, c, renk, u = 1, o) {
  koy(0, M, x - a, y - b, z - c); koy(1, M, x + a, y - b, z - c); koy(2, M, x + a, y - b, z + c); koy(3, M, x - a, y - b, z + c);
  koy(4, M, x - a * u, y + b, z - c * u); koy(5, M, x + a * u, y + b, z - c * u); koy(6, M, x + a * u, y + b, z + c * u); koy(7, M, x - a * u, y + b, z + c * u);
  kati(8, o && o.acik ? KAPAKSIZ : KUTU, lin(renk), o);
}
const PRZ = {}, TOP = {}; let ucsuz = false;
function prizma(n) {
  const ad = ucsuz ? -n : n; if (PRZ[ad]) return PRZ[ad]; const f = [], a = [], b = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, j, n + j, n + i]); a.push(i); b.push(n + i); }
  if (!ucsuz) f.push(a, b); return PRZ[ad] = f;
}
function boru(p, q, r0, r1, n, renk, o) {
  let dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]; const L = hypot(dx, dy, dz) || 1e-6; dx /= L; dy /= L; dz /= L;
  let ax = abs(dy) > .9 ? 1 : 0, ay = ax ? 0 : 1; let ux = -dz * ay, uyy = dz * ax, uz = dx * ay - dy * ax; const U = hypot(ux, uyy, uz); ux /= U; uyy /= U; uz /= U;
  const vx = dy * uz - dz * uyy, vy = dz * ux - dx * uz, vz = dx * uyy - dy * ux;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n * TAU, c = cos(t), s = sin(t), a = ux * c + vx * s, b = uyy * c + vy * s, e = uz * c + vz * s; let k = i * 3;
    VS[k] = p[0] + a * r0; VS[k + 1] = p[1] + b * r0; VS[k + 2] = p[2] + e * r0; k += n * 3;
    VS[k] = q[0] + a * r1; VS[k + 1] = q[1] + b * r1; VS[k + 2] = q[2] + e * r1;
  }
  kati(n * 2, prizma(n), typeof renk === 'string' ? lin(renk) : renk, o);
}
function topYuz(n, m) {
  const k = n * 100 + m; if (TOP[k]) return TOP[k]; const f = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([0, 1 + i, 1 + j]); for (let r = 0; r < m - 1; r++) f.push([1 + r * n + i, 1 + r * n + j, 1 + (r + 1) * n + j, 1 + (r + 1) * n + i]); f.push([1 + m * n, 1 + (m - 1) * n + j, 1 + (m - 1) * n + i]); }
  return TOP[k] = f;
}
function top(M, x, y, z, a, b, c, n, m, renk, o) {
  koy(0, M, x, y + b, z);
  for (let r = 0; r < m; r++) { const t = (r + 1) / (m + 1) * PI, s = sin(t), h = cos(t) * b; for (let i = 0; i < n; i++) { const w = (i + .5) / n * TAU; koy(1 + r * n + i, M, x + cos(w) * s * a, y + h, z + sin(w) * s * c); } }
  koy(1 + m * n, M, x, y - b, z);
  kati(2 + m * n, topYuz(n, m), lin(renk), o);
}
/* düz çıkartma: çift yüzlü çokgen; tip 0 dolu, 2 çizgi, 3 kapalı çizgi */
function cikartma(M, L, renk, d, tip = 0, kal = 0, isi = 0, yon) {
  const n = L.length / 3; let dd = 0;
  for (let i = 0; i < n; i++) { koy(i, M, L[i * 3], L[i * 3 + 1], L[i * 3 + 2]); iz(VS[i * 3], VS[i * 3 + 1], VS[i * 3 + 2]); NK[nk + i * 2] = pX; NK[nk + i * 2 + 1] = pY; dd += pD; }
  dd /= n;
  const w = yon || [0, 0, 1], S = M ? hypot(M[0], M[3], M[6]) : 1;
  let nx = w[0], ny = w[1], nz = w[2]; if (M) { nx = (M[0] * w[0] + M[1] * w[1] + M[2] * w[2]) / S; ny = (M[3] * w[0] + M[4] * w[1] + M[5] * w[2]) / S; nz = (M[6] * w[0] + M[7] * w[1] + M[8] * w[2]) / S; }
  const bak = -nx * VS[0] + ny * (KY - VS[1]) + nz * (KZ - VS[2]); if (bak <= .15) return;
  isik(nx, ny, nz, VS[0], VS[1], VS[2], 1, 1, 1); const c = lin(renk), f0 = ny_;
  yuzEkle(n, 'rgb(' + ton(c[0] * (iR + isi)) + ',' + ton(c[1] * (iG + isi)) + ',' + ton(c[2] * (iB + isi)) + ')', tip, kal * S * kam.F / dd); parca(d === null ? dd - .03 : d, f0);
}
/* kurdele şeridi: her dörtgen iki yüzlü */
function serit(M, N, w, renk, on = 0) {
  const c = lin(renk);
  for (let i = 0; i < N.length - 1; i++) {
    const a = N[i], b = N[i + 1]; koy(0, M, a[0] - w[0], a[1] - w[1], a[2] - w[2]); koy(1, M, a[0] + w[0], a[1] + w[1], a[2] + w[2]); koy(2, M, b[0] + w[0], b[1] + w[1], b[2] + w[2]); koy(3, M, b[0] - w[0], b[1] - w[1], b[2] - w[2]);
    const ax = VS[6] - VS[0], ay = VS[7] - VS[1], az = VS[8] - VS[2], bx = VS[9] - VS[3], by = VS[10] - VS[4], bz = VS[11] - VS[5];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    let ic = 1; if (-nx * VS[0] + ny * (KY - VS[1]) + nz * (KZ - VS[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; } if (ny < -.2) ic = .7;
    isik(nx, ny, nz, VS[0], VS[1], VS[2], 1, 1, ic); let dd = 0; const f0 = ny_;
    for (let k = 0; k < 4; k++) { iz(VS[k * 3], VS[k * 3 + 1], VS[k * 3 + 2]); NK[nk + k * 2] = pX; NK[nk + k * 2 + 1] = pY; dd += pD; }
    yuzEkle(4, 'rgb(' + ton(c[0] * iR * ic) + ',' + ton(c[1] * iG * ic) + ',' + ton(c[2] * iB * ic) + ')', 1, .7); parca(dd / 4 + on, f0);
  }
}

/* ---------- doku gürültüsü ---------- */
const GR = new Float32Array(65536); { let s = 7; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; GR[i] = (s >> 8 & 65535) / 65535; } }
function gur(x, y) { const a = floor(x), b = floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a & 255, j = b & 255, k = (a + 1) & 255, l = (b + 1) & 255; const p = GR[j * 256 + i], q = GR[j * 256 + k], r = GR[l * 256 + i], s = GR[l * 256 + k]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; }

/* ---------- duran sahne: örgü ---------- */
const PEN = { a: -2.95, b: -.35, c: 2.3, d: 4.35 }, MAK = { a: 1.3, b: 3.45, h: 3 }, BANT = 1.33;
let dunya = null;
function dunyaKur() {
  const Q = [], ENG = [];
  const engel = (a, b, c, d, e, f) => ENG.push([a, b, c, d, e, f]);
  /* dörtgen: köşe o, kenarlar u,v, normal n; ızgaraya böl */
  const yz = (o, u, v, n, mal, ad = .3) => { const lu = hypot(...u), lv = hypot(...v); Q.push({ o, u, v, n, mal, nu: max(1, Math.ceil(lu / ad)), nv: max(1, Math.ceil(lv / ad)) }); };
  const B = (a, b, c, d, e, f, mal, o = {}) => {
    const ad = o.ad || .3; if (!o.eng0) engel(a, b, c, d, e, f);
    yz([a, c, f], [b - a, 0, 0], [0, d - c, 0], [0, 0, 1], mal, ad);
    if (d < 4.6) yz([a, d, f], [b - a, 0, 0], [0, 0, e - f], [0, 1, 0], o.ust || mal, ad); else yz([a, c, e], [b - a, 0, 0], [0, 0, f - e], [0, -1, 0], mal, ad);
    if (a > 0) yz([a, c, e], [0, 0, f - e], [0, d - c, 0], [-1, 0, 0], mal, ad);
    if (b < 0) yz([b, c, f], [0, 0, e - f], [0, d - c, 0], [1, 0, 0], mal, ad);
  };
  /* dönel: profil [[r,y],...] */
  const D = (x, z, pr, n, mal, yat) => { const P = (r, y, t) => yat ? [x + y, yat + r * cos(t), z + r * sin(t)] : [x + r * cos(t), y, z + r * sin(t)];
    for (let i = 0; i < pr.length - 1; i++) for (let k = 0; k < n; k++) { const t0 = k / n * TAU, t1 = (k + 1) / n * TAU, [r0, y0] = pr[i], [r1, y1] = pr[i + 1], e = hypot(r1 - r0, y1 - y0) || 1, ey = (r0 - r1) / e, er = (y1 - y0) / e;
      const nn = t => yat ? [ey, er * cos(t), er * sin(t)] : [er * cos(t), ey, er * sin(t)]; Q.push({ dort: [P(r0, y0, t0), P(r0, y0, t1), P(r1, y1, t1), P(r1, y1, t0)], nor: [nn(t0), nn(t1), nn(t1), nn(t0)], mal }); } };
  const m = (renk, tip = 0, ek) => ({ c: lin(renk), t: tip, ...ek });
  const zemin = m('#8a5a34', 1), duvar = m('#8b5630', 2), krem = m('#efe0c0', 5), kiris = m('#5d3719', 3), tez = m('#b9783f', 3), tezk = m('#80502a', 3), demir = m('#3a4252', 4), pirinc = m('#d9a441', 4), yesil = m('#1d6b4b', 5), bordo = m('#a3232f', 5), siyah = m('#1c1a20', 0), lastik = m('#262a35', 0), kagit = m('#f8ebcf', 0);
  yz([-9, 0, 5], [18, 0, 0], [0, 0, -8], [0, 1, 0], zemin, .32); engel(-9, 9, -1, 0, -4, 6);
  yz([-9, 0, -3], [18, 0, 0], [0, 6.2, 0], [0, 0, 1], duvar, .32); engel(-9, 9, 0, 7, -4, -3);
  B(-9, 9, 1.2, 1.32, -3, -2.9, krem, { eng0: 1 }); B(-9, 9, 0, .2, -3, -2.9, kiris, { eng0: 1 });
  B(-9, 9, 5.15, 5.55, -2.95, -2.5, kiris); for (const x of [-6.6, -3.45, 3.75, 6.8]) B(x - .14, x + .14, 0, 5.2, -3, -2.8, kiris);
  /* pencere */
  const { a, b, c, d } = PEN, orx = (a + b) / 2, ory = (c + d) / 2 + .1;
  B(a - .16, b + .16, d, d + .18, -3, -2.8, krem); B(a - .16, a, c, d, -3, -2.82, krem); B(b, b + .16, c, d, -3, -2.82, krem); B(a - .3, b + .3, c - .16, c, -3, -2.6, krem);
  B(orx - .045, orx + .045, c, d, -3, -2.9, krem); B(a, b, ory - .045, ory + .045, -3, -2.9, krem);
  /* pencere önü: mum, saksı çam */
  D(-2.6, -2.72, [[0, 2.62], [.07, 2.62], [.07, 2.3]].reverse(), 8, kagit); D(-.68, -2.74, [[.1, 2.3], [.15, 2.5], [0, 2.5]], 8, m('#b5552f')); D(-.68, -2.74, [[.24, 2.5], [.1, 2.72], [.18, 2.7], [0, 3.05]], 7, m('#2f7d4f'));
  /* raf: oyuncaklar */
  B(.05, 1.12, 3.4, 3.48, -3, -2.6, tez); B(.12, .4, 3.48, 3.74, -2.9, -2.66, bordo, { ad: .15 }); B(.16, .36, 3.74, 3.92, -2.88, -2.68, m('#f5c84c', 5), { ad: .15 }); B(.55, .98, 3.55, 3.68, -2.86, -2.7, yesil, { ad: .15 }); B(.83, .98, 3.68, 3.86, -2.86, -2.7, yesil, { ad: .15 }); B(.58, .66, 3.68, 3.8, -2.82, -2.74, siyah, { ad: .15 });
  for (const x of [.62, .78, .92]) D(x, -2.69, [[0, .02], [.065, .02], [.065, 0]].map(p => [p[0], p[1]]), 8, pirinc, 3.545);
  /* makine */
  const K = MAK; B(K.a, K.b, 0, K.h, -2.7, -1.2, m('#1c7350', 6)); B(K.a - .06, K.b + .06, K.h - .12, K.h + .02, -2.76, -1.12, pirinc); B(K.a - .06, K.b + .06, 0, .22, -2.76, -1.12, demir); B(K.a - .05, K.b + .05, 1.62, 1.72, -2.75, -1.14, pirinc);
  B(K.a + .1, K.b - .1, 1.84, 2.82, -1.2, -1.16, m('#123c30', 5), { eng0: 1 });
  B(K.a - .09, K.a + .02, BANT - .12, BANT + .85, -1.78, -.98, demir); yz([K.a - .095, BANT, -1.7], [0, 0, .64], [0, .76, 0], [-1, 0, 0], siyah);
  D(1.75, -2.2, [[.2, 3], [.2, 3.15], [.15, 3.2], [.15, 5.6]], 10, m('#b8763a', 4)); D(1.75, -2.2, [[.19, 3.9], [.19, 4.02]], 10, pirinc); engel(1.6, 1.9, 3, 5.6, -2.35, -2.05);
  /* bant */
  B(-8, K.a - .05, BANT - .2, BANT - .02, -1.78, -1.7, demir); B(-8, K.a - .05, BANT - .22, BANT + .03, -1.0, -.92, pirinc); yz([-8, BANT, -1], [K.a + 7.9, 0, 0], [0, 0, -.7], [0, 1, 0], lastik); engel(-8, K.a, BANT - .1, BANT - .02, -1.7, -1);
  for (let x = -7.3; x < 1; x += 1.62) { B(x - .06, x + .06, 0, BANT - .2, -1.04, -.94, demir); }
  for (let x = -7.6; x < 1.2; x += .405) D(x, -.92, [[0, .03], [.055, .03], [.075, 0]], 8, demir, BANT - .1);
  /* tezgâh */
  B(-.84, .84, .74, .86, 0, 1.02, tez); B(-.76, .76, .52, .74, .08, .94, tezk); for (const x of [-.68, .68]) for (const z of [.14, .86]) B(x - .08, x + .08, 0, .54, z - .08, z + .08, tezk); B(-.7, .7, .14, .2, .16, .84, tezk);
  B(-.5, -.1, .2, .4, .3, .6, bordo, { ad: .15 }); B(.1, .42, .2, .44, .34, .62, m('#d9a441', 5), { ad: .15 });
  /* yan köşeler: ağaç, hediyeler, soba, fıçı */
  const cam = m('#256b45', 7); D(-4.95, -.1, [[.12, 0], [.12, .6]], 7, kiris); [[1.15, .45, .55, 1.55], [.95, 1.15, .4, 2.2], [.72, 1.85, .25, 2.85], [.48, 2.5, 0, 3.6]].forEach(([r, y, r2, y2]) => { D(-4.95, -.1, [[r * .45, y + .06], [r, y], [r2, y2]], 11, cam); engel(-4.95 - r * .6, -4.95 + r * .6, y, y2, -.1 - r * .6, -.1 + r * .6); });
  const hed = (x, z, w, h, r, s) => { B(x - w, x + w, 0, h, z - w, z + w, m(r, 5), { ad: .2 }); B(x - .06, x + .06, 0, h + .012, z - w - .01, z + w + .012, m(s, 0), { ad: .2, eng0: 1 }); };
  hed(-3.55, .15, .33, .5, '#c4303a', '#f5c84c'); hed(-3.9, .95, .26, .36, '#efe0c0', '#c4303a'); hed(-5.6, 1.15, .36, .55, '#2b6fa8', '#f8ebcf'); hed(-4.55, 1.25, .28, .42, '#1f8a5a', '#f5c84c'); B(-3.76, -3.4, .5, .82, -.02, .32, m('#1f8a5a', 5), { ad: .2 });
  D(5.1, -1.7, [[.8, .3], [.86, .4], [.86, 1.7], [.7, 1.95], [.25, 2.05], [.2, 2.1], [.2, 5.6]], 14, m('#2f333d', 4)); engel(4.45, 5.75, .3, 2, -2.35, -1.05); B(4.35, 5.85, 0, .3, -2.4, -.8, m('#7d5a4a', 8)); B(4.72, 5.48, .66, 1.32, -.95, -.84, demir, { eng0: 1 }); yz([4.8, .74, -.83], [.6, 0, 0], [0, .5, 0], [0, 0, 1], m('#ff8a2a', 9));
  D(3.95, .1, [[.33, 0], [.42, .35], [.42, .5], [.34, .85], [.29, .85], [.29, .7], [0, .7]], 12, m('#9a6232', 3)); engel(3.65, 4.25, 0, .8, -.2, .4);
  B(-6.4, -3.75, 3.3, 3.4, -3, -2.55, tez); [['#c4303a', -6.1, .3], ['#f5c84c', -5.65, .42], ['#2b6fa8', -5.1, .34], ['#efe0c0', -4.6, .5], ['#1f8a5a', -4.12, .3]].forEach(([r, x, h]) => B(x - .17, x + .17, 3.4, 3.4 + h, -2.95, -2.62, m(r, 5), { ad: .2 }));
  B(5.95, 8, 2.7, 2.8, -3, -2.55, tez); [['#1f8a5a', 6.3, .4], ['#efe0c0', 6.8, .28], ['#c4303a', 7.3, .46]].forEach(([r, x, h]) => B(x - .18, x + .18, 2.8, 2.8 + h, -2.95, -2.62, m(r, 5), { ad: .2 }));
  return { Q, ENG, hazir: false };
}
function vurdu(E, x, y, z, dx, dy, dz, u) {
  const ix = 1 / dx, iy = 1 / dy, izz = 1 / dz;
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; let a = (e[0] - x) * ix, b = (e[1] - x) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a;
    a = (e[2] - y) * iy; b = (e[3] - y) * iy; if (a > b) { const t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue;
    a = (e[4] - z) * izz; b = (e[5] - z) * izz; if (a > b) { const t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b;
    if (t0 <= t1 && t1 > .001 && t0 < u) return max(t0, 0);
  } return -1;
}
const HR = ['#8e1c2b', '#f0dcb4', '#1c6a4a', '#d9a441', '#a82a38'].map(lin);
const YON = []; for (let i = 0; i < 14; i++) { const h = 1 - (i + .5) / 14 * .9, t = i * 2.39996; YON.push([cos(t) * sqrt(1 - h * h) + 1e-5, h, sin(t) * sqrt(1 - h * h) + 1e-5]); }
const LJ = [[0, 0, 0], [.34, .05, .1], [-.3, .02, .22], [.08, .1, -.34], [-.1, -.1, .4], [.3, -.05, -.25]];
function noktaIsik(E, p, n, Y) {
  const x = p[0] + n[0] * .025, y = p[1] + n[1] * .025, z = p[2] + n[2] * .025; let ao = 0, vl = 0, vs = 0;
  for (const d of YON) { let a = d[0], b, c; if (abs(n[1]) > .7) { b = d[1] * n[1]; c = d[2]; } else { const k = hypot(n[0], n[2]) || 1, u = n[0] / k, v = n[2] / k; a = u * d[1] - v * d[0]; c = v * d[1] + u * d[0]; b = d[2]; } const t = vurdu(Y, x, y, z, a, b, c, 1.5); ao += t < 0 ? 1 : t / 1.5 * .8; }
  for (const j of LJ) { if (vurdu(E, x, y, z, LAMBA[0] + j[0] - x, LAMBA[1] + j[1] - y, LAMBA[2] + j[2] - z, 1) < 0) vl++; }
  if (hypot(SOBA[0] - x, SOBA[2] - z) < 5) for (let i = 0; i < 3; i++) if (vurdu(E, x, y, z, SOBA[0] + LJ[i][0] - x, SOBA[1] + LJ[i][1] - y, SOBA[2] + LJ[i][2] - z, 1) < 0) vs++;
  ao = ao / YON.length; isik(n[0], n[1], n[2], p[0], p[1], p[2], vl / LJ.length, vs / 3, ao * ao * .75 + .25 * ao); return [iR, iG, iB];
}
let tR = 0, tG = 0, tB = 0, tK = 1;
function tah(u, v, w, bos, kont) { const q = v / w, i = floor(q), f = q - i, h = GR[(i * 37 + 1000) & 65535]; let k = (.72 + h * .5) * (1 - kont + kont * 1.4 * (gur(u * 1.3 + i * 13.7, v * 26 + gur(u * .8, v * 3) * 5) * .65 + gur(u * 5 + i * 7, v * 70) * .35)); const e = min(f, 1 - f) * w; if (e < bos) k *= .32 + .68 * e / bos; else if (f * w < bos * 2.4) k *= 1.18; tK = k; return i; }
function doku(m, x, y, z, n) {
  let r = m.c[0], g = m.c[1], b = m.c[2], k = 1;
  switch (m.t) {
    case 1: {
      const i = tah(z, x + 40, .46, .02, .5); k = tK; const j = z * .42 + GR[(i * 91) & 65535] * 7, e = abs(j - Math.round(j)); if (e < .008) k *= .45;
      const hx = x / 3, hz = (z - .75) / 1.62, dd = sqrt(hx * hx + hz * hz);
      if (dd < 1) { const f = .8 + .35 * gur(x * 34, z * 34), t = Math.atan2(hz, hx) / TAU * 44, zg = abs(t - floor(t) - .5) * 2; let c = HR[0];
        if (dd > .955 || dd > .79 && dd < .815) c = HR[1]; else if (dd > .815) c = zg * .14 + .815 > dd ? HR[2] : HR[0]; else { const a = abs(((x * 1.5 + 50) % 1) - .5) + abs(((z * 1.5 + 50) % 1) - .5); if (a < .13) c = HR[3]; else if (a > .42 && a < .5) c = HR[4]; }
        r = c[0]; g = c[1]; b = c[2]; k = f; }
      break; }
    case 2: if (x > PEN.a && x < PEN.b && y > PEN.c && y < PEN.d) { tR = -1; return; }
      if (y < 1.25) { r = .018; g = .105; b = .066; tah(y, x + 40, .34, .02, .3); } else tah(x, y, .43, .022, .55); k = tK; break;
    case 3: tah(n[1] > .5 || abs(n[2]) > .5 ? x : z, n[1] > .5 ? z : y, .3, .008, .5); k = tK; break;
    case 4: k = .8 + .3 * gur(x * 3 + z, y * 26); break;
    case 5: k = .9 + .16 * gur(x * 9, y * 9 + z * 7); break;
    case 6: { k = .86 + .2 * gur(x * 2.2, y * 2.2); const fx = abs((x - MAK.a) % .43 - .215), fy = abs((y - .3) % .44 - .22); if (n[2] > .5 && hypot(fx - .15, fy - .15) < .022) { r = .7; g = .42; b = .12; } break; }
    case 7: k = .65 + .7 * gur(x * 13 + z * 9, y * 15); break;
    case 8: { const s = floor(y / .15), f = abs(((x + s * .16) / .32) % 1), e = (y / .15) % 1; k = f < .06 || e < .12 ? 1.5 : .8 + .4 * GR[(floor((x + s * .16) / .32) * 31 + s * 77 + 5000) & 65535]; break; }
    case 9: { const f = gur(x * 6, y * 5); r = 3.5; g = 1.1 * f + .3; b = .12; k = 1.3; break; }
  }
  tR = r * k; tG = g * k; tB = b * k;
}
/* pişirici: üreteç; dilim dilim çalışır */
function* pisir(W, H, SS, cam) {
  const D = dunya || (dunya = dunyaKur()), w = Math.round(W * SS), h = Math.round(H * SS), Z = new Float32Array(w * h), im = new ImageData(w, h), px = im.data, eski = { ...kam };
  let say = 0;
  const yakin = P => { const a = [9, 9, 9], b = [-9, -9, -9]; for (const p of P) for (let i = 0; i < 3; i++) { a[i] = min(a[i], p[i] - 1.5); b[i] = max(b[i], p[i] + 1.5); } return D.ENG.filter(e => e[0] < b[0] && e[1] > a[0] && e[2] < b[1] && e[3] > a[1] && e[4] < b[2] && e[5] > a[2]); };
  for (const q of D.Q) {
    if (!q.dort && !q.isik) { const isik = []; const kose = (s, t) => [q.o[0] + q.u[0] * s + q.v[0] * t, q.o[1] + q.u[1] * s + q.v[1] * t, q.o[2] + q.u[2] * s + q.v[2] * t]; let Y = yakin([kose(0, 0), kose(1, 1)]); for (let j = 0; j <= q.nv; j++) for (let i = 0; i <= q.nu; i++) { const N = kose(i / q.nu, j / q.nv); if (q.nu > 20 && i % 4 === 0) Y = yakin([N, kose(min(1, (i + 4) / q.nu), j / q.nv)]); isik.push(noktaIsik(D.ENG, N, q.n, Y)); if (++say % 60 === 0) yield; } q.isik = isik; }
    if (q.dort && !q.isik) { { const Y = yakin(q.dort); q.isik = q.dort.map((p, i) => noktaIsik(D.ENG, p, q.nor[i], Y)); } if (++say % 15 === 0) yield; }
  }
  const T = new Float64Array(33);
  const ucgen = (A, B, C, m, n) => {
    const ar = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (abs(ar) < 1e-6) return;
    const x0 = max(0, Math.ceil(min(A[0], B[0], C[0]) - .5)), x1 = min(w - 1, floor(max(A[0], B[0], C[0]) - .5)), y0 = max(0, Math.ceil(min(A[1], B[1], C[1]) - .5)), y1 = min(h - 1, floor(max(A[1], B[1], C[1]) - .5));
    const ia = 1 / ar, dax = (B[1] - C[1]) * ia, dbx = (C[1] - A[1]) * ia;
    for (let y = y0; y <= y1; y++) {
      const yy = y + .5; let a = ((B[0] - x0 - .5) * (C[1] - yy) - (C[0] - x0 - .5) * (B[1] - yy)) * ia, b = ((C[0] - x0 - .5) * (A[1] - yy) - (A[0] - x0 - .5) * (C[1] - yy)) * ia;
      for (let x = x0, i = y * w + x0; x <= x1; x++, i++, a += dax, b += dbx) {
        const c = 1 - a - b; if (a < -1e-5 || b < -1e-5 || c < -1e-5) continue;
        const q = a * A[2] + b * B[2] + c * C[2]; if (q <= Z[i] * 1.00005) continue;
        const p = a * A[2] / q, r = b * B[2] / q, s = c * C[2] / q; doku(m, p * A[3] + r * B[3] + s * C[3], p * A[4] + r * B[4] + s * C[4], p * A[5] + r * B[5] + s * C[5], n); if (tR < 0) continue;
        Z[i] = q; const e = m.t === 9 ? 1 : 0, k = i * 4; px[k] = ton(tR * (e || a * A[6] + b * B[6] + c * C[6])); px[k + 1] = ton(tG * (e || a * A[7] + b * B[7] + c * C[7])); px[k + 2] = ton(tB * (e || a * A[8] + b * B[8] + c * C[8])); px[k + 3] = 255;
      }
    }
  };
  let sayac = 0;
  for (let qi = D.Q.length; qi--;) { const q = D.Q[qi];
    Object.assign(kam, { F: cam.F * SS, cx: cam.cx * SS, cy: cam.cy * SS });
    const nok = (x, y, z, l) => { iz(x, y, z); return [pX, pY, 1 / pD, x, y, z, l[0], l[1], l[2]]; };
    if (q.dort) { const P = q.dort.map((p, i) => nok(p[0], p[1], p[2], q.isik[i])), n = q.nor[0]; if (-n[0] * q.dort[0][0] + n[1] * (KY - q.dort[0][1]) + n[2] * (KZ - q.dort[0][2]) > -2) { ucgen(P[0], P[1], P[2], q.mal, n); ucgen(P[0], P[2], P[3], q.mal, n); } if (++sayac % 40 === 0) { Object.assign(kam, eski); yield; } continue; }
    const P = []; for (let j = 0; j <= q.nv; j++) for (let i = 0; i <= q.nu; i++) { const s = i / q.nu, t = j / q.nv; P.push(nok(q.o[0] + q.u[0] * s + q.v[0] * t, q.o[1] + q.u[1] * s + q.v[1] * t, q.o[2] + q.u[2] * s + q.v[2] * t, q.isik[j * (q.nu + 1) + i])); }
    for (let j = 0; j < q.nv; j++) { for (let i = 0; i < q.nu; i++) { const a = j * (q.nu + 1) + i, b = a + 1, c = a + q.nu + 2, d = a + q.nu + 1; ucgen(P[a], P[b], P[c], q.mal, q.n); ucgen(P[a], P[c], P[d], q.mal, q.n); } if (q.nu > 8) { Object.assign(kam, eski); yield; Object.assign(kam, { F: cam.F * SS, cx: cam.cx * SS, cy: cam.cy * SS }); } }
  }
  Object.assign(kam, eski);
  const b = tuval(w, h); b.getContext('2d').putImageData(im, 0, 0);
  const s = tuval(W, H), g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, W, H);
  /* köşe karartması pişmiş gelsin */
  g.globalCompositeOperation = 'source-atop'; { const v = g.createRadialGradient(W / 2, H * .52, min(W, H) * .45, W / 2, H * .52, hypot(W, H) * .56); v.addColorStop(0, 'rgba(6,4,12,0)'); v.addColorStop(1, 'rgba(6,4,12,.75)'); g.fillStyle = v; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'source-over';
  /* makine levhası */
  Object.assign(kam, cam); duzlem(g, [MAK.a + .2, 1.44, -1.19], [1, 0, 0], [0, 1, 0], () => { g.fillStyle = '#e0b04f'; g.fillRect(0, -.13, 1.72, .27); g.fillStyle = '#5a1017'; g.fillRect(.02, -.11, 1.68, .23); g.fillStyle = '#f5c84c'; g.font = 'bold .2px "Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(1, -1); g.save(); g.scale(.01, .01); g.font = 'bold 19px "Courier New",monospace'; g.fillText('KURAMATİK 3000', 86, 0); g.restore(); });
  Object.assign(kam, eski);
  return s;
}
const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, Math.round(w)); c.height = max(1, Math.round(h)); return c; };
/* düzlemi ekrana yapıştır (yaklaşık doğrusal) */
function duzlem(g, o, u, v, fn) { iz(...o); const x = pX, y = pY; iz(o[0] + u[0], o[1] + u[1], o[2] + u[2]); const ax = pX - x, ay = pY - y; iz(o[0] + v[0], o[1] + v[1], o[2] + v[2]); g.save(); g.transform(ax, ay, pX - x, pY - y, x, y); fn(); g.restore(); }

/* ---------- küçük resimler ---------- */
let RES = null, sakli = null;
function resimler() {
  if (RES) return RES;
  const is = (n, d) => { const c = tuval(n, n), g = c.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); d.forEach(([a, r]) => q.addColorStop(a, r)); g.fillStyle = q; g.fillRect(0, 0, n, n); return c; };
  const R = {
    sicak: is(128, [[0, 'rgba(255,205,120,.9)'], [.25, 'rgba(255,170,70,.38)'], [.6, 'rgba(255,140,40,.1)'], [1, 'rgba(255,120,20,0)']]),
    beyaz: is(64, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,240,200,.6)'], [1, 'rgba(255,220,140,0)']]),
    golge: is(64, [[0, 'rgba(12,4,6,.75)'], [.45, 'rgba(12,4,6,.5)'], [1, 'rgba(12,4,6,0)']]),
    duman: is(64, [[0, 'rgba(235,228,220,.55)'], [.5, 'rgba(225,215,205,.25)'], [1, 'rgba(220,210,200,0)']]),
    kurum: is(64, [[0, 'rgba(18,16,20,.9)'], [.55, 'rgba(24,20,26,.55)'], [1, 'rgba(24,20,26,0)']])
  };
  for (const [k, r] of [['k0', '255,90,90'], ['k1', '70,230,160'], ['k2', '255,205,90'], ['k3', '110,185,255']]) R[k] = is(48, [[0, 'rgba(255,255,255,1)'], [.14, `rgba(${r},.95)`], [.35, `rgba(${r},.3)`], [1, `rgba(${r},0)`]]);
  /* pencereden görünen gece */
  const c = tuval(520, 410), g = c.getContext('2d'); let q = g.createLinearGradient(0, 0, 0, 410); q.addColorStop(0, '#0b1a3d'); q.addColorStop(.55, '#24477c'); q.addColorStop(1, '#6f93b8'); g.fillStyle = q; g.fillRect(0, 0, 520, 410);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${.3 + GR[i] * .6})`; g.fillRect(GR[i + 100] * 520, GR[i + 200] * 200, 1.6, 1.6); }
  g.drawImage(R.beyaz, 330, 10, 170, 170); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(415, 95, 30, 0, TAU); g.fill();
  const tepe = (y, a, r) => { g.fillStyle = r; g.beginPath(); g.moveTo(0, 410); for (let x = 0; x <= 520; x += 10) g.lineTo(x, y + sin(x * .011 + a) * 26 + sin(x * .027 + a) * 9); g.lineTo(520, 410); g.fill(); };
  tepe(262, 1, '#8fb0d2'); const agac = (x, y, s) => { for (let k = 0; k < 3; k++) { g.fillStyle = '#1b3f50'; g.beginPath(); g.moveTo(x, y - s * (1.5 - k * .35)); g.lineTo(x - s * (.24 + k * .13), y - s * (.85 - k * .38)); g.lineTo(x + s * (.24 + k * .13), y - s * (.85 - k * .38)); g.fill(); g.fillStyle = '#dbeaf6'; g.beginPath(); g.moveTo(x, y - s * (1.5 - k * .35)); g.lineTo(x - s * .1, y - s * (1.2 - k * .36)); g.lineTo(x + s * .05, y - s * (1.24 - k * .36)); g.fill(); } };
  for (const [x, y, s] of [[40, 285, 60], [90, 300, 82], [235, 270, 44], [262, 276, 58], [480, 300, 88]]) agac(x, y, s);
  tepe(312, 3.4, '#c9deef'); g.fillStyle = '#4a2f27'; g.fillRect(338, 268, 62, 42); g.fillStyle = '#ffcf6b'; g.fillRect(350, 280, 13, 14); g.fillRect(376, 280, 13, 14); g.fillStyle = '#f2f8fd'; g.beginPath(); g.moveTo(326, 272); g.lineTo(369, 236); g.lineTo(412, 272); g.fill(); g.drawImage(R.sicak, 330, 252, 80, 70); tepe(352, 5, '#e8f3fb');
  R.gece = c;
  const f = tuval(520, 410), h = f.getContext('2d');
  for (let i = 0; i < 4; i++) for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const px = (i % 2) * 260 + sx * 260, py = floor(i / 2) * 184 + sy * (i > 1 ? 226 : 184), r = 34 + GR[i * 9 + sx * 3 + sy] * 26, u = h.createRadialGradient(px, py, 0, px, py, r); u.addColorStop(0, 'rgba(240,248,255,.6)'); u.addColorStop(.5, 'rgba(225,240,255,.3)'); u.addColorStop(1, 'rgba(225,240,255,0)'); h.fillStyle = u; h.fillRect(px - r, py - r, r * 2, r * 2); }
  h.fillStyle = '#f6fbff'; h.beginPath(); h.moveTo(0, 410); for (let x = 0; x <= 520; x += 10) h.lineTo(x, 384 + sin(x * .03) * 9 - abs(x % 260 - 130) * .09); h.lineTo(520, 410); h.fill(); R.buz = f;
  return RES = R;
}

/* ---------- elfler ---------- */
const TEN = '#efb48c', ELFLER = [
  { ad: 'Fitil', x: -1.62, z: .35, yaw: .55, s: 1, bac: .82, gov: .68, gen: .235, bas: .33, kol: .84, ten: '#f0b68f', ceket: '#c8303b', koyu: '#8a1a26', kusak: '#f8ebcf', sapka: '#1f8a5a', sap2: '#176a45', kure: '#f5c84c', corap: ['#f8ebcf', '#1f8a5a'], ayak: '#1f8a5a', sac: '#8a4a22', gozluk: 1, sapBoy: .82, faz: 0 },
  { ad: 'Göbek', x: 1.72, z: .4, yaw: -.55, s: 1, bac: .44, gov: .64, gen: .4, bas: .35, kol: .72, ten: '#eaa67d', ceket: '#1f8a5a', koyu: '#125639', kusak: '#2a1a16', sapka: '#c8303b', sap2: '#9c2230', kure: '#f8ebcf', corap: ['#f8ebcf', '#c8303b'], ayak: '#6b3a1e', sac: '#e9dfd0', sakal: 1, sapBoy: .6, faz: 2 },
  { ad: 'Pıtır', x: 2.52, z: -1.22, yaw: -.32, s: .82, bac: .56, gov: .52, gen: .23, bas: .37, kol: .66, ten: '#f6c6a4', ceket: '#e3ae37', koyu: '#a87a1d', kusak: '#8a1a26', sapka: '#2f7fc0', sap2: '#22629a', kure: '#f8ebcf', corap: ['#f8ebcf', '#2f7fc0'], ayak: '#c8303b', sac: '#d9662b', orgu: 1, otur: 1, sapBoy: .56, faz: 4 }
];
const POZ = ['hx', 'hy', 'hz', 'eg', 'don', 'yat', 'be', 'by', 'br', 'ax', 'ay', 'az', 'bx', 'byy', 'bz', 'cx', 'cy', 'cz', 'dx', 'dy', 'dz', 'ag', 'gul', 'goz', 'sev', 'kas'];
function elfYap(c, i) { const e = Object.assign({}, c, { no: i, y: c.otur ? MAK.h + .02 - c.bac * c.s : 0, ev: [c.x, c.z, c.yaw], hx: c.x, hz: c.z, yurF: 0, hizi: 0, p: {}, q: {}, uc: null, uv: [0, 0, 0], kirp: rnd(2, 5), bakX: 0, bakY: 0, zip: 0, elde: null, ham: 0 }); e.hyaw = c.yaw; dinlen(e, 0); for (const k of POZ) e.p[k] = e.q[k]; return e; }
/* taban duruşu */
function dinlen(e, t) {
  const q = e.q, w = e.gen, sh = e.bac + e.gov - .1, n = sin(t * 2.1 + e.faz);
  Object.assign(q, { hx: sin(t * .9 + e.faz) * .025, hy: n * .012, hz: 0, eg: .04, don: 0, yat: sin(t * .9 + e.faz) * .03, be: 0, by: 0, br: 0, ax: -(w + .17), ay: sh - e.kol * .84, az: .1, bx: w + .17, byy: sh - e.kol * .84, bz: .1, cx: -w * .55, cy: .07, cz: .02, dx: w * .55, dy: .07, dz: .02, ag: 0, gul: .6, goz: 1, sev: 0, kas: 0 });
  if (e.otur) { const s = sin(t * 2.3) * .13, b = e.bac; Object.assign(q, { cx: -.14, cy: b * .52, cz: b * .5 + s, dx: .14, dy: b * .52, dz: b * .5 - s, ax: -.34, ay: b + .06, az: .12, bx: .34, byy: b + .06, bz: .12, eg: .06 }); }
}
function kemik(a, b, l1, l2, kx, ky, kz) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = hypot(dx, dy, dz) || 1e-5; dx /= d; dy /= d; dz /= d; d = min(d, (l1 + l2) * .999);
  const n = kx * dx + ky * dy + kz * dz; kx -= n * dx; ky -= n * dy; kz -= n * dz; const L = hypot(kx, ky, kz) || 1, c = kis((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = sqrt(1 - c * c) * l1 / L;
  return [[a[0] + dx * l1 * c + kx * s, a[1] + dy * l1 * c + ky * s, a[2] + dz * l1 * c + kz * s], [a[0] + dx * d, a[1] + dy * d, a[2] + dz * d]];
}
const orta = (a, b, t) => [kar(a[0], b[0], t), kar(a[1], b[1], t), kar(a[2], b[2], t)];
function elfCiz(e, g, sahne) {
  const p = e.p, S = e.s, root = mk(null, e.x, e.y + e.zip, e.z, 0, e.yaw, 0, S), gv = mk(root, p.hx, e.bac + p.hy, p.hz, p.eg, p.don, p.yat), w = e.gen, G = e.gov, hr = e.bas;
  const bs = mk(gv, 0, G + hr * .78, .02, p.be, p.by, p.br), sb = e.sakal;
  ucsuz = true;
  /* bacaklar */
  for (const s of [-1, 1]) {
    const a = uy(gv, s * w * .5, .02, 0), hed = uy(root, s < 0 ? p.cx : p.dx, s < 0 ? p.cy : p.dy, s < 0 ? p.cz : p.dz), ku = e.otur ? .3 : 0, k = uy(root, s * .25, ku, 1), o = uy(root, 0, 0, 0);
    const [d, b] = kemik(a, hed, e.bac * .5 * S, e.bac * .52 * S, k[0] - o[0], k[1] - o[1], k[2] - o[2]), r = (sb ? .105 : .078) * S;
    boru(a, d, r * 1.15, r, 6, e.koyu);
    for (let i = 0; i < 4; i++) boru(orta(d, b, i / 4), orta(d, b, (i + 1) / 4), r * .98, r * .94, 5, e.corap[i & 1]);
    const A = mk(null, b[0], b[1], b[2], 0, e.yaw + s * .18, 0, S * (sb ? 1.12 : 1)); boru(uy(A, 0, .09, 0), uy(A, 0, .02, 0), .095 * S, .11 * S, 7, e.kure);
    top(A, 0, -.02, .07, .095, .065, .17, 7, 2, e.ayak); boru(uy(A, 0, -.02, .2), uy(A, 0, .07, .29), .05 * S, .02 * S, 5, e.ayak); top(A, 0, .09, .3, .034, .034, .034, 5, 2, '#f5c84c', { isi: .1 });
  }
  /* gövde: etek, bel, göğüs */
  const Gp = (y, r) => [y, r], kol = sb ? [Gp(-.13, 1.16), Gp(.08, 1.2), Gp(.3, 1.12), Gp(.52, .82), Gp(G, .5)] : [Gp(-.17, 1.32), Gp(.12, 1.0), Gp(.3, .98), Gp(.5, .92), Gp(G, .55)];
  for (let i = 0; i < 4; i++) { const [y0, r0] = kol[i], [y1, r1] = kol[i + 1]; boru(uy(gv, 0, y0, sb ? .05 * (1 - i / 4) : 0), uy(gv, 0, y1, sb ? .05 * (1 - i / 4) : 0), r0 * w * S, r1 * w * S, 9, i ? e.ceket : e.koyu); }
  boru(uy(gv, 0, .05, sb ? .04 : 0), uy(gv, 0, .14, sb ? .04 : 0), w * (sb ? 1.24 : 1.07) * S, w * (sb ? 1.24 : 1.04) * S, 9, e.kusak, { on: -.03 });
  kt(gv, 0, .095, w * (sb ? 1.27 : 1.06), .07, .055, .025, '#f5c84c', 1, { on: -.12, isi: .12 });
  if (!sb) for (const y of [.26, .4]) top(gv, 0, y, w * .95, .028, .028, .02, 5, 2, '#f5c84c', { on: -.12, isi: .1 });
  boru(uy(gv, 0, G - .1, 0), uy(gv, 0, G + .03, 0), w * (sb ? .85 : 1.05) * S, w * .5 * S, 7, e.sapka, { on: -.04 });
  /* kollar */
  const el = [];
  for (const s of [-1, 1]) {
    const a = uy(gv, s * w * (sb ? .78 : .86), G - .13, 0), h = uy(root, s < 0 ? p.ax : p.bx, s < 0 ? p.ay : p.byy, s < 0 ? p.az : p.bz), k = uy(root, s * .9, -.7, -.5), o = uy(root, 0, 0, 0);
    const [d, b] = kemik(a, h, e.kol * .48 * S, e.kol * .52 * S, k[0] - o[0], k[1] - o[1], k[2] - o[2]), r = (sb ? .1 : .075) * S;
    top(null, a[0], a[1], a[2], r * 1.25, r * 1.25, r * 1.25, 6, 3, e.ceket); boru(a, d, r * 1.12, r, 6, e.ceket); const c = orta(d, b, .74); boru(d, c, r, r * 1.02, 6, e.ceket); ucsuz = false; boru(c, orta(d, b, .92), r * 1.3, r * 1.3, 7, e.kure === '#f5c84c' ? '#f8ebcf' : e.kure); ucsuz = true;
    top(null, b[0], b[1], b[2], .088 * S, .088 * S, .088 * S, 6, 2, e.ten); el.push(b, d);
  }
  e.el = el;
  /* baş */
  const hd = uy(bs, 0, 0, 0); iz(...hd); const bd = pD, zy = (x, y) => hr * .95 * sqrt(max(0, 1 - x * x / (hr * hr) - y * y / (hr * hr))) + .012;
  top(bs, 0, 0, 0, hr, hr, hr * .95, 10, 5, e.ten);
  for (const s of [-1, 1]) { boru(uy(bs, s * hr * .88, -.02, -.02), uy(bs, s * hr * 1.75, .13, -.08), .1 * S, .012 * S, 5, e.ten); }
  if (e.orgu) { top(bs, 0, .02, -.05, hr * 1.06, hr * 1.02, hr * .98, 9, 4, e.sac, { on: .06 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) top(bs, s * (hr * .98 + i * .03), -.12 - i * .13, .02 + sin(sahne.t * 2 + i) * .01, .075, .085, .075, 6, 3, i === 2 ? '#c8303b' : e.sac); }
  else if (!sb) { top(bs, 0, .03, -.07, hr * 1.04, hr * .98, hr * .97, 9, 4, e.sac, { on: .06 }); }
  const gor = (L, r, od, tip, kal, isi) => { const Q = []; for (let i = 0; i < L.length; i += 2) Q.push(L[i], L[i + 1], zy(L[i], L[i + 1])); cikartma(bs, Q, r, bd - hr * S * od, tip, kal, isi); };
  const elips = (x, y, a, b, n = 10) => { const L = []; for (let i = 0; i < n; i++) L.push(x + cos(i / n * TAU) * a, y + sin(i / n * TAU) * b); return L; };
  const yay = (x, y, a, h, n = 6) => { const L = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; L.push(x + u * a, y + h * (1 - u * u)); } return L; };
  const ac = e.kirpik > 0 ? .08 : p.goz;
  for (const s of [-1, 1]) {
    const x = s * hr * .37, y = .035;
    if (p.sev > .5) gor(yay(x, y - .02, .062, .06), '#2a1410', .8, 2, .032); else { gor(elips(x, y, .062, .082 * max(.1, ac)), '#23120f', .8); if (ac > .4) { gor(elips(x + .02 + p.by * .02, y + .03, .022, .024, 6), '#ffffff', .82, 0, 0, 1); } }
    gor([x - .075, y + .125 + p.kas * .035 * (s < 0 ? 1 : -1) * (p.kas < 0 ? -1 : 1) + (s < 0 ? -p.kas * .03 : p.kas * .03), x + .075, y + .125 + (s < 0 ? p.kas * -.05 : p.kas * .05)], sb ? '#e9dfd0' : e.sac, .81, 2, sb ? .055 : .03);
    gor(elips(s * hr * .62, -.075, .055, .034, 7), '#e8766a', .78);
    if (e.gozluk) { gor(elips(x * 1.02, y, .1, .1, 12), '#f0c040', .86, 3, .022, .15); }
  }
  if (e.gozluk) gor([-.03, .05, .03, .05], '#f0c040', .86, 2, .022, .15);
  const ay = -.155, aw = .085 + p.ag * .03, ah = p.ag * .13;
  if (p.ag > .08) { const L = yay(0, ay + .01, aw, -.015 * p.gul, 5), K = yay(0, ay, aw, -ah - .03, 6), Q = []; for (let i = 0; i < L.length; i++) Q.push(L[i]); for (let i = K.length - 2; i >= 0; i -= 2) Q.push(K[i], K[i + 1]); gor(Q, '#5a1518', .84); if (p.ag > .3) gor(elips(0, ay - ah * .72, aw * .5, ah * .24, 7), '#f0707a', .85); }
  else gor(yay(0, ay + .012 * p.gul, .085, -.05 * p.gul), '#5a2018', .84, 2, .024);
  top(bs, 0, -.055, hr * .97, sb ? .08 : .055, sb ? .07 : .055, .06, 7, 3, sb ? '#e0785e' : e.ten === '#f0b68f' ? '#ea9a78' : '#f0a184', { on: -.12 });
  if (sb) {
    const k = p.ag * .05; top(bs, 0, -.33 - k, .17, .3, .27, .17, 9, 4, '#f1e9dc', { on: -.02 }); top(bs, 0, -.56 - k, .17, .19, .22, .12, 8, 4, '#e8dfd0', { on: -.04 });
    for (const s of [-1, 1]) { top(bs, s * .27, -.16, .1, .11, .2, .14, 7, 3, '#f1e9dc'); boru(uy(bs, s * .02, -.115, hr * .98), uy(bs, s * .2, -.16 + sin(sahne.t * 3) * .004, hr * .8), .058 * S, .02 * S, 6, '#fffaf0', { on: -.16 }); }
  }
  /* şapka: yaylı uç */
  const ta = uy(bs, 0, hr * .38, -.03), tb = uy(bs, 0, hr * .62, -.045); ucsuz = false; boru(ta, tb, hr * 1.1 * S, hr * 1.02 * S, 10, '#f8ebcf', { on: -.05 }); ucsuz = true;
  const uc = e.uc || (e.uc = uy(bs, .1, hr + e.sapBoy, -.1)), m1 = uy(bs, 0, hr * .62 + e.sapBoy * .62, -.06), N = 5; let a = tb, ra = hr * .95 * S;
  for (let i = 1; i <= N; i++) { const t = i / N, u = 1 - t, b = [u * u * tb[0] + 2 * u * t * m1[0] + t * t * uc[0], u * u * tb[1] + 2 * u * t * m1[1] + t * t * uc[1], u * u * tb[2] + 2 * u * t * m1[2] + t * t * uc[2]], rb = hr * S * (.95 * Math.pow(u, .85) + .06); boru(a, b, ra, rb, 9, i % 2 ? e.sapka : e.sap2, { on: -.02 - i * .01 }); a = b; ra = rb; }
  top(null, uc[0], uc[1], uc[2], .085 * S, .085 * S, .085 * S, 6, 2, e.kure, { on: -.05, isi: .1 });
  ucsuz = false;
  /* eldekiler */
  if (e.elde === 'cekic') { const b = el[2], y = [-sin(e.ham), cos(e.ham), .12]; boru([b[0] - y[0] * .1, b[1] - y[1] * .1, b[2]], [b[0] + y[0] * .42, b[1] + y[1] * .42, b[2] + .05], .028, .028, 6, '#b9783f', { on: -.05 }); const c = [b[0] + y[0] * .46, b[1] + y[1] * .46, b[2] + .055], v = [-y[1], y[0]]; boru([c[0] - v[0] * .17, c[1] - v[1] * .17, c[2]], [c[0] + v[0] * .17, c[1] + v[1] * .17, c[2]], .09, .09, 8, '#8c97a8', { on: -.08 }); }
  if (e.elde === 'muhur') { const b = el[2]; boru([b[0], b[1] + .12, b[2]], [b[0], b[1] - .12, b[2]], .05, .05, 7, '#b9783f', { on: -.06 }); boru([b[0], b[1] - .1, b[2]], [b[0], b[1] - .2, b[2]], .12, .12, 8, '#f5c84c', { on: -.06 }); }
  if (e.elde === 'kart') { const b = el[2]; kartCiz(g, [b[0] - .1, b[1] + .16, b[2] + .1], .5, 0, sahne.kisi, 1); }
  if (e.elde === 'makara') { const b = orta(el[0], el[2], .5); boru([b[0], b[1], b[2] - .1], [b[0], b[1], b[2] + .1], .13, .13, 9, '#f5c84c', { on: -.1 }); boru([b[0], b[1], b[2] + .1], [b[0], b[1], b[2] + .13], .17, .17, 9, '#8a4a22', { on: -.12 }); }
}
/* sipariş kartı: sahnede ayrı döküm */
let kartlar = [];
function kartCiz(g, o, s, aci, ad, elde) { kartlar.push({ o, s, aci, ad }); if (!elde) kartDok(g); }
function sigdir(g, ad, gen, boy, enc) {
  /* tek satır; çok küçülürse boşluktan ikiye böl */
  const F = b => `bold ${b}px "Courier New",Courier,monospace`; g.font = F(100); const tek = gen / g.measureText(ad).width * 100; if (tek >= enc || !ad.trim().includes(' ')) return { b: min(boy, tek), S: [ad], F };
  let en = null; [...ad].forEach((c, i) => { if (c !== ' ') return; const S = [ad.slice(0, i), ad.slice(i + 1)], b = min(boy, gen / max(...S.map(x => g.measureText(x).width)) * 100); if (!en || b > en.b) en = { b, S, F }; }); return en.b > tek ? en : { b: min(boy, tek), S: [ad], F };
}
function kartDok(g) {
  for (const k of kartlar) { const c = cos(k.aci), s = sin(k.aci), q = k.s / 200; duzlem(g, k.o, [c * q, s * q, 0], [s * q, -c * q, 0], () => {
    g.fillStyle = 'rgba(20,6,4,.35)'; g.fillRect(-94, 6, 200, 104); g.fillStyle = '#f8ebcf'; g.fillRect(-100, 0, 200, 104); g.fillStyle = '#c8303b'; g.fillRect(-100, 0, 200, 25); g.fillStyle = '#fff2d8'; g.font = 'bold 19px "Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SİPARİŞ', 0, 13);
    g.fillStyle = '#2c1216'; const f = sigdir(g, k.ad || '', 184, 46, 30); g.font = f.F(f.b); f.S.forEach((x, i) => g.fillText(x, 0, 66 + (i - (f.S.length - 1) / 2) * f.b * 1.02)); g.fillStyle = '#f5c84c'; g.beginPath(); g.arc(0, -3, 8, 0, TAU); g.fill();
  }); } kartlar = [];
}

/* ---------- hediye kutusu (birim en 1) ---------- */
function kutuCiz(g, o) {
  const M = mk(null, o.x, o.y, o.z, o.rx || 0, o.yaw || 0, o.rz || 0, o.s), sq = o.ez || 0, H = .7 * (1 - sq), W = .5 * (1 + sq * .4), kap = o.kapak, R = o.renk || '#c4262c', wr = o.sar === undefined ? 1 : o.sar, al = o.altin || '#f5c84c';
  const ek = W * 1.012, kenar = (i, j) => { if (wr > .99) for (const [a, b, c, d] of [[-1, -1, 1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1], [1, 1, 1, -1]].slice(i, j)) { const y = b === d, k = .93; cikartma(M, [a * ek, H, b * ek, c * ek, H, d * ek, c * ek * (y ? 1 : k), H, d * ek * (y ? k : 1), a * ek * (y ? 1 : k), H, b * ek * (y ? k : 1)], '#e8545a', 3, 0, 0, 0, [0, 1, 0]); } };
  if (o.acik) {
    const ic = [[[-W, 0, -W], [W, 0, -W], [W, H, -W], [-W, H, -W], [0, 0, 1]], [[W, 0, -W], [W, 0, W], [W, H, W], [W, H, -W], [-1, 0, 0]], [[-W, 0, W], [-W, 0, -W], [-W, H, -W], [-W, H, W], [1, 0, 0]]];
    for (const q of ic) cikartma(M, [...q[0], ...q[1], ...q[2], ...q[3]], o.kurum ? '#4a3a34' : '#a8642c', 50, 0, 0, o.kurum ? 0 : .35 * (o.nur || 0), q[4]);
    cikartma(M, [-W, H * .3, W, W, H * .3, W, W, H * .3, -W, -W, H * .3, -W], o.kurum ? '#1b1719' : '#ffe39a', 49, 0, 0, o.kurum ? 0 : 1.4 * (o.nur || 0), [0, 1, 0]); kenar(0, 2); dok(g); if (o.icerik) o.icerik();
  }
  if (wr < 1) kt(M, 0, H / 2, 0, W, H / 2, W, '#c08a52', 1, { acik: o.acik });
  if (wr > 0) { const h = H * wr; kt(M, 0, h / 2, 0, W * 1.006, h / 2, W * 1.006, R, 1, { acik: 1, on: -.02 }); }
  dok(g);
  const e = W * 1.012, yn = [[[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [1, 0, 0]], [[-1, 0, 0], [0, 0, -1]], [[0, 0, 1], [-1, 0, 0]]];
  const yuz = (i, L, r, d = 1, isi = 0) => { const [u, n] = yn[i], Q = []; for (let k = 0; k < L.length; k += 2) Q.push(u[0] * L[k] + n[0] * e, L[k + 1], u[2] * L[k] + n[2] * e); cikartma(M, Q, r, d, 0, 0, isi, n); };
  if (wr > .3 && o.desen !== 0) for (let i = 0; i < 4; i++) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const x = (a - 1.5) * .235 , y = .13 + b * .2 + (a & 1) * .1; if (y > H * wr - .05 || abs(x) < .1) continue; const k = .03; yuz(i, [x, y - k, x + k, y, x, y + k, x - k, y], o.desen || '#f3cfa0', 5); }
  const kr = o.kurdele === undefined ? 1 : o.kurdele, kw = .085;
  if (kr > 0) for (let i = 0; i < 4; i++) { const ust = H, alt = o.coz ? 0 : H * (1 - kis(kr * 2 - 1)); const U = o.coz ? H * kis(kr * 2) : ust; if (U - alt > .01) yuz(i, [-kw, alt, kw, alt, kw, U, -kw, U], al, 4); }
  dok(g);
  if (o.acik) { kenar(2, 4); dok(g); }
  /* kapak */
  if (kap) {
    const K = kap.M || mk(M, 0, H + (kap.y || 0), 0, kap.rx || 0, 0, kap.rz || 0), kh = .2, kW = W * 1.09;
    if (kap.isikli) { const c = uy(M, 0, H, 0); iz(...c); const r = o.s * kam.F / pD; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = kis(kap.isikli); g.drawImage(resimler().sicak, pX - r * 1.3, pY - r * .7, r * 2.6, r * 1.4); g.restore(); }
    kt(K, 0, kh / 2 - .02, 0, kW, kh / 2, kW, o.renk2 || '#dd3a41'); dok(g);
    if (kr > 0) {
      const b = o.coz ? 1 - kis(kr * 2 - 1) : 0, Y2 = kh - .015, uz = o.coz ? 1 : kis(kr * 2);
      for (const [a, c] of [[1, 0], [0, 1]]) for (const s of [-1, 1]) { const p0 = kW * b * s, p1 = kW * uz * s; if (abs(p1 - p0) < .01) continue; const L = a ? [p0, Y2, -kw, p1, Y2, -kw, p1, Y2, kw, p0, Y2, kw] : [-kw, Y2, p0, kw, Y2, p0, kw, Y2, p1, -kw, Y2, p1]; cikartma(K, L, al, 3, 0, 0, 0, [0, 1, 0]); }
      if (b < 1 && uz === 1) for (let i = 0; i < 4; i++) { const [u, n] = yn[i], q = kW * 1.006, Q = []; for (const [x, y] of [[-kw, -.02], [kw, -.02], [kw, kh - .02], [-kw, kh - .02]]) Q.push(u[0] * x + n[0] * q, y, u[2] * x + n[2] * q); cikartma(K, Q, al, 2, 0, 0, 0, n); }
      dok(g);
      const f = o.fiyonk === undefined ? 1 : o.fiyonk;
      if (f > .02) {
        for (const s of [-1, 1]) { const N = []; for (let i = 0; i <= 9; i++) { const t = i / 9 * TAU, r = (1 - cos(t)) / 2; N.push([s * r * .46 * f, Y2 + .06 + sin(t) * .17 * f + r * .16 * f, r * .08 * s]); } serit(K, N, [0, .045, .1], al); 
          const T = [], uk = o.coz ? .3 + (1 - f) * .75 : .3; for (let i = 0; i <= 5; i++) { const t = i / 5; T.push([s * (t * uk * .7), Y2 + .02 + sin(t * PI) * .05 - (abs(t * uk) > .75 ? (t * uk - .75) * .8 : 0), t * uk + .02]); } serit(K, T, [.075, 0, -.045 * s], al, -.04); }
        top(K, 0, Y2 + .06, 0, .085 * f + .02, .08 * f + .01, .1, 7, 3, al, { on: -.15 }); dok(g);
      }
    }
    if (o.muhur) { const q = kW * 1.02, b = o.muhur, L = [], I = []; for (let i = 0; i < 14; i++) { const t = i / 14 * TAU, r = (.15 + (i % 3) * .012) * b; L.push(cos(t) * r, .02 + sin(t) * r, q); I.push(cos(t) * .1 * b, .02 + sin(t) * .1 * b, q + .005); } cikartma(K, L, '#8d1522', 2); cikartma(K, I, '#b8202f', 1.5); dok(g); const c = uy(K, 0, .02, q + .01), u = uy(K, .01 * b, .02, q + .01), v = uy(K, 0, .02 - .01 * b, q + .01); duzlem(g, c, [u[0] - c[0], u[1] - c[1], u[2] - c[2]], [v[0] - c[0], v[1] - c[1], v[2] - c[2]], () => { g.fillStyle = '#ffd98a'; g.font = 'bold 17px "Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, .5); }); }
  }
}

/* ---------- isim levhası dokusu ---------- */
function levhaYap(ad, troll) {
  const W = 900, H = 330, on = tuval(W, H), ark = tuval(W, H), kr = tuval(W, H);
  const yol = g => { g.beginPath(); g.moveTo(52, 8); g.lineTo(W - 52, 8); g.lineTo(W - 8, 60); g.lineTo(W - 8, H - 60); g.lineTo(W - 52, H - 8); g.lineTo(52, H - 8); g.lineTo(8, H - 60); g.lineTo(8, 60); g.closePath(); };
  const tahta = (g, a, b) => { yol(g); g.save(); g.clip(); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const y = GR[i * 3] * H; g.strokeStyle = `rgba(${troll ? '0,0,0' : '110,55,15'},${.05 + GR[i * 3 + 1] * .16})`; g.lineWidth = 1 + GR[i * 3 + 2] * 2.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 60) g.lineTo(x, y + sin(x * .006 + i) * 9); g.stroke(); } g.restore(); g.lineWidth = 9; g.strokeStyle = troll ? '#241b1b' : '#7a451c'; yol(g); g.stroke(); g.save(); g.translate(W / 2, H / 2); g.scale(.955, .87); g.translate(-W / 2, -H / 2); g.lineWidth = 4; g.strokeStyle = troll ? '#8a6a4a' : '#c4262c'; yol(g); g.stroke(); g.restore(); for (const x of [70, W - 70]) { g.fillStyle = '#3a1d0c'; g.beginPath(); g.arc(x, 62, 15, 0, TAU); g.fill(); g.strokeStyle = '#f5c84c'; g.lineWidth = 6; g.stroke(); } };
  const g = on.getContext('2d'), h = ark.getContext('2d'), k = kr.getContext('2d');
  troll ? tahta(g, '#b48a5e', '#7d5836') : tahta(g, '#ffe2ad', '#e9b56e'); troll ? tahta(h, '#8d6a48', '#5f4229') : tahta(h, '#e2b273', '#b98042'); k.fillStyle = troll ? '#2b1e18' : '#6b3c18'; yol(k); k.fill();
  g.textAlign = h.textAlign = 'center'; g.textBaseline = h.textBaseline = 'middle';
  g.fillStyle = troll ? '#2a1510' : '#7a1a24'; g.font = 'bold 36px "Courier New",Courier,monospace'; g.fillText(troll ? 'KÖMÜR ALACAĞIN KİŞİ' : 'HEDİYE ALACAĞIN KİŞİ', W / 2, 62);
  const f = sigdir(g, ad, W - 90, 170, 92); g.font = f.F(f.b); f.S.forEach((x, i) => { const y = H / 2 + 28 + (i - (f.S.length - 1) / 2) * f.b * .98; g.fillStyle = 'rgba(255,240,205,.6)'; g.fillText(x, W / 2 + 2, y + 4); g.fillStyle = '#2c1010'; g.fillText(x, W / 2, y); });
  h.fillStyle = troll ? '#2b1a14' : '#8a1a26'; h.font = 'bold 190px "Courier New",Courier,monospace'; h.fillText('?', W / 2, H / 2 + 12);
  if (troll) for (const q of [g, h]) for (let i = 0; i < 26; i++) { const x = GR[i + 700] * W, y = GR[i + 800] < .5 ? GR[i + 900] * 40 : H - GR[i + 900] * 55, r = 14 + GR[i + 950] * 34; q.save(); yol(q); q.clip(); q.globalAlpha = .5; q.drawImage(resimler().kurum, x - r, y - r, r * 2, r * 2); q.restore(); }
  return { on, ark, kr, W, H };
}

const CSS = `
.ckl-1{--al:#f5c84c;--kr:#f8ebcf;position:relative;z-index:1;color:var(--kr);font:16px/1.4 "Courier New",Courier,monospace;max-width:720px;margin:0 auto;padding-bottom:20px}
.ckl-1 *{box-sizing:border-box;margin:0}
.ckl-1 .sahne{position:relative;left:50%;transform:translateX(-50%);width:min(100vw - 20px,1080px);height:var(--sh,360px);border-radius:18px;overflow:hidden;background:#0b0c14;box-shadow:0 0 0 1px #8f6b3e,0 0 70px rgba(245,160,60,.16),0 18px 50px rgba(0,0,0,.6)}
.ckl-1 canvas{display:block;width:100%;height:100%;touch-action:manipulation}
.ckl-1 .ust{position:absolute;left:0;right:0;top:0;padding:9px 14px 26px;display:flex;align-items:baseline;gap:10px;pointer-events:none;background:linear-gradient(rgba(8,5,10,.82),rgba(8,5,10,.5) 55%,transparent)}
.ckl-1 h1{font-size:clamp(19px,5.4vw,27px);line-height:1.2;color:var(--al);letter-spacing:-.5px}
.ckl-1 .sur{font-size:14px;color:#d9c9a6}
.ckl-1 .pano{position:relative;z-index:1;padding:10px 14px 0;max-width:620px;margin:0 auto}
.ckl-1 .msj{min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;text-wrap:balance}
.ckl-1 .msj.uy{color:#ffb3a8}
.ckl-1 button,.ckl-1 input{font:inherit;min-height:44px;border-radius:10px}
.ckl-1 button{cursor:pointer;font-weight:700;color:var(--kr);background:#1b2236;border:1px solid #59647f;padding:6px 12px;touch-action:manipulation}
.ckl-1 button:hover{border-color:var(--al)}
.ckl-1 :is(button,input,summary):focus-visible{outline:3px solid #8fd0ff;outline-offset:2px}
.ckl-1 .kisiler{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-height:118px;overflow-y:auto;padding:4px;scrollbar-color:#8f6b3e transparent}
.ckl-1 .kisiler button{background:var(--kr);color:#2c1216;border:0;border-top:5px solid #c8303b;border-radius:4px 4px 7px 7px;padding:3px 11px 5px;max-width:100%;overflow-wrap:anywhere;transition:transform .15s}
.ckl-1 .kisiler button:hover{transform:translateY(-2px)}
.ckl-1 .kisiler button[aria-pressed=true]{background:var(--al);box-shadow:0 0 0 3px #0a0d18,0 0 0 5px var(--al)}
.ckl-1 .kisiler button.cekti{background:#26304a;color:#b9c4da;border-top-color:#38d996}
.ckl-1 .ana{display:block;width:100%;max-width:440px;margin:10px auto 0;min-height:54px;font-size:18px;background:linear-gradient(#ffdb75,#eeb52f);color:#2b1a02;border:0;box-shadow:0 4px 0 #9a6a14,0 10px 26px rgba(245,170,50,.25)}
.ckl-1 .ana:active{transform:translateY(3px);box-shadow:0 1px 0 #9a6a14}
.ckl-1 .ana:disabled{background:#3a3f50;color:#c5cad8;box-shadow:none;cursor:default}
.ckl-1 .sonuc{text-align:center;padding:2px 0}
.ckl-1 .sonuc strong{display:block;font-size:clamp(20px,6vw,28px);line-height:1.2;color:var(--al);overflow-wrap:anywhere}
.ckl-1 .sonuc p{font-size:15px;margin-top:6px;color:#e9dcc2;text-wrap:balance}
.ckl-1 .alet{display:flex;justify-content:center;align-items:flex-start;gap:8px;flex-wrap:wrap;margin-top:14px}
.ckl-1 details{flex:0 1 auto}.ckl-1 details[open]{flex-basis:100%;order:2}
.ckl-1 summary{min-height:44px;display:flex;align-items:center;justify-content:center;padding:0 12px;border:1px solid #59647f;border-radius:10px;background:#1b2236;font-weight:700;cursor:pointer;list-style:none}
.ckl-1 summary::-webkit-details-marker{display:none}
.ckl-1 .ic{padding:12px 0}
.ckl-1 form{display:flex;gap:8px}
.ckl-1 input{flex:1;min-width:0;background:#0b1020;color:var(--kr);border:1px solid #59647f;padding:0 12px}
.ckl-1 ul{list-style:none;padding:0;margin:10px 0!important}
.ckl-1 li{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid #2a3248;overflow-wrap:anywhere;min-width:0}
.ckl-1 li button{background:none;border:0;color:#ffb3a8;flex:none}
.ckl-1 .alt{display:flex;justify-content:space-between;gap:8px}
.ckl-1 .trl{background:none;border:0;font-weight:400;font-size:14px;color:#98a2b8}
.ckl-1 [hidden]{display:none!important}
@media (prefers-reduced-motion:reduce){.ckl-1 *{transition:none!important}}
`;

function kur(kok, m) {
  const h = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; };
  const koku = h('div', 'ckl-1'), stil = h('style', '', CSS), sahneE = h('div', 'sahne'), cv = h('canvas'), ust = h('div', 'ust'), bas = h('h1', '', 'Yılbaşı Çekilişi'), pano = h('div', 'pano'), msj = h('div', 'msj'), kisiler = h('div', 'kisiler'), ana = h('button', 'ana'), sonuc = h('div', 'sonuc'), sAd = h('strong'), sSaka = h('p'), alet = h('div', 'alet'), jin = h('button', '', '♪ Jingle çal'), det = h('details'), sum = h('summary'), ic = h('div', 'ic'), form = h('form'), inp = h('input'), ekle = h('button', '', 'Ekle'), ul = h('ul'), alt = h('div', 'alt'), sif = h('button', '', 'Baştan başlat'), trl = h('button', 'trl');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Elf atölyesi: üç elf hediye paketliyor'); msj.setAttribute('role', 'status'); sonuc.setAttribute('role', 'status'); kisiler.setAttribute('role', 'group'); kisiler.setAttribute('aria-label', 'Kendini seç'); inp.placeholder = 'Yeni isim'; inp.setAttribute('aria-label', 'Yeni isim'); inp.maxLength = 24; inp.autocomplete = 'off'; for (const b of [ana, jin, sif, trl]) b.type = 'button';
  ust.append(bas, h('span', 'sur', 'v3.0')); sahneE.append(cv, ust); sonuc.append(sAd, sSaka); form.append(inp, ekle); alt.append(sif, trl); ic.append(form, ul, alt); det.append(sum, ic); alet.append(jin, det); pano.append(msj, sonuc, kisiler, ana, alet); koku.append(stil, sahneE, pano); kok.append(koku);

  const g = cv.getContext('2d'), R = resimler(), mq = matchMedia('(prefers-reduced-motion: reduce)'); let az = mq.matches;
  const elf = ELFLER.map(elfYap), PAR = [], S = { t: 0, kisi: null };
  const paket = new Map(); let pisO = '', pisD = '';
  let W = 0, H = 0, dpr = 1, pis = null, pisir_ = null, parla = 0, faz = 'bos', ft = 0, sure = 3600, bant = 0, bantH = 0, cark = 0, hizlan = 1, bitti = false, levha = null, troll = false, yak = 0, titre = 0, kart = null, kartD = null, plan = null, vurSay = -1, ses0 = 0, olay = {}, bak = null, raf = 0, son = 0, gorunur = true, kapandi = false, kos = 1, ort = 0, sayi = 0, gizle = 0, loş = 0;
  const cam = {};
  const ses = a => { try { m.ses(a); } catch (_) { } };

  function olcu() {
    const r = cv.getBoundingClientRect(); if (r.width < 10) return; const d = min(2, devicePixelRatio || 1) * kos, w = Math.round(sahneE.clientWidth * d), hh = Math.round(sahneE.clientHeight * d); if (w === W && hh === H) return;
    W = cv.width = w; H = cv.height = hh; dpr = d; Object.assign(cam, { F: KZ * min(W / 5.75, H / 5.55), cx: W / 2, cy: H * (W > H * 1.4 ? .49 : .505) }); Object.assign(kam, cam);
    const an = [sahneE.clientWidth, sahneE.clientHeight].join(); if (pis && an === pisO) return; pisO = an; paket.clear(); if (sakli && sakli.an === an + d) { pis = sakli.c; pisir_ = null; if (az) { parla = 1; ciz1(); } return; } pisD = an + d;
    if (!pis) parla = 0; const ss = min(1.8, sqrt(1.7e6 / (W * H))); pisir_ = pisir(W, H, max(1, ss), { ...cam }); if (az) { let s; do s = pisir_.next(); while (!s.done); pis = s.value; sakli = { an: pisD, c: pis }; pisir_ = null; parla = 1; ciz1(); } 
  }

  /* ---------- parçacık ---------- */
  const pat = (tur, x, y, z, n, o) => { for (let i = 0; i < n && PAR.length < 220; i++) { const a = rnd(TAU), v = rnd(.3, 1) * (o.v || 1); PAR.push({ tur, x: x + rnd(-1, 1) * (o.d || .1), y: y + rnd(-1, 1) * (o.d || .1) * .5, z: z + rnd(-1, 1) * (o.d || .1), vx: cos(a) * v * (o.yat || 1), vy: rnd(.5, 1) * (o.up || 1), vz: sin(a) * v * .6 * (o.yat || 1), r: rnd(TAU), vr: rnd(-9, 9), b: rnd(.7, 1.3) * (o.b || .05), o: 0, om: rnd(.75, 1.2) * (o.om || 1), g: o.g === undefined ? 5 : o.g, c: o.c ? o.c[floor(rnd(o.c.length))] : 0, s: o.s || 0 }); } };
  const KONF = ['#f5c84c', '#38d996', '#ff4d5a', '#f8ebcf', '#4d9be0'];

  /* ---------- gösterinin saati ---------- */
  const AN = { muhur: .85, coz: 1.02, pat: 1.72, levha: 1.8, don: 2.35, dur: 3.2, son: 3.55 };
  function bitir() { if (bitti) return; bitti = true, bittiZ = performance.now(); hizlan = 1; arayuz(); }
  function bir(ad, fn) { if (!olay[ad]) { olay[ad] = 1; fn(); } }
  const HERO = { x: 0, y: .02, z: 1.8, s: 1.28 };

  function git(e, x, z, dt, hz = 2.6) { const dx = x - e.x, dz = z - e.z, d = hypot(dx, dz), a = min(d, hz * dt); e.hizi = d > .02 ? hz : 0; if (d > .02) { e.x += dx / d * a; e.z += dz / d * a; e.yurF += a * 7.5; e.hyaw = Math.atan2(dx, dz); } return d < .03; }
  const yerel = (e, x, y, z) => { const dx = x - e.x, dz = z - e.z, c = cos(e.yaw), s = sin(e.yaw); return [(dx * c - dz * s) / e.s, (y - e.y) / e.s, (dx * s + dz * c) / e.s]; };
  const el = (e, i, x, y, z) => { const [a, b, c] = yerel(e, x, y, z), q = e.q; if (i) { q.bx = a; q.byy = b; q.bz = c; } else { q.ax = a; q.ay = b; q.az = c; } };
  const elL = (e, i, a, b, c) => { const q = e.q; if (i) { q.bx = a; q.byy = b; q.bz = c; } else { q.ax = -a; q.ay = b; q.az = c; } };
  const bakEt = (e, x, y, z, k = 1) => { const a = Math.atan2(x - e.x, z - e.z) - e.yaw, d = hypot(x - e.x, z - e.z), yy = e.y + (e.bac + e.gov + .3) * e.s; e.q.by = kis(Math.atan2(sin(a), cos(a)), -1.15, 1.15) * k; e.q.be = kis(-Math.atan2(y - yy, d), -.55, .5) * k; };

  function ayakta(e) { if (e.otur) { const q = e.q, b = e.bac; q.hy += b; q.cy = q.dy = b + .07; q.cz = q.dz = -.12; q.hz = -.12; q.cx = -.13; q.dx = .13; } }
  function dans(e, t) {
    const q = e.q, b = t * 5.6 * 1.55 * .5 + e.faz * 0, i = e.no, s = sin(b * 2), sh = e.bac + e.gov, a = abs(sin(b * 2)); ayakta(e);
    q.hy += a * .07 - .05; q.yat = sin(b) * .14; q.br = -sin(b) * .22; q.hx = sin(b) * .12; q.sev = 1; q.ag = .5; q.gul = 1;
    const kal = floor(b / PI + 50) % 4;
    if (i === 0) { elL(e, 0, .42, sh + .28 + s * .2, .1); elL(e, 1, .42, sh + .28 - s * .2, .1); if (kal < 2) q.cy += max(0, s) * .3, q.cz += max(0, s) * .22; else q.dy += max(0, -s) * .3, q.dz += max(0, -s) * .22; e.hyaw = e.ev[2] + (kal === 3 ? (b / PI % 1) * TAU : 0) * 0 + sin(b) * .5; }
    else if (i === 1) { elL(e, 0, .62, sh - .3 + s * .24, .22); elL(e, 1, .62, sh - .3 - s * .24, .22); q.don = sin(b) * .4; q.cy += max(0, s) * .16; q.dy += max(0, -s) * .16; e.hyaw = e.ev[2] + cos(b) * .35; }
    else { elL(e, 0, .2, sh + .42, .12); elL(e, 1, .2, sh + .42, .12); q.ax += sin(b) * .28; q.bx += sin(b) * .28; q.cy += max(0, s) * .18; q.dy += max(0, -s) * .18; e.hyaw = e.ev[2] + sin(b) * .4; }
  }
  function sevin(e, t) { const q = e.q, b = t * 7 + e.faz, z = abs(sin(b)), sh = e.bac + e.gov; ayakta(e); e.zipH = z * (e.otur ? .1 : e.sakal ? .2 : .3); elL(e, 0, .6, sh + .5 + z * .08, .12); elL(e, 1, .6, sh + .5 + z * .08, .12); q.ag = .9; q.gul = 1; q.sev = e.no === 0 ? 0 : 1; q.be = -.18; q.br = sin(b * .5) * .14; q.cy += z * .06; q.kas = .4; }
  function kikir(e, t) { const q = e.q, b = sin(t * 21 + e.faz) * .5 + .5, sh = e.bac + e.gov, dl = sin(t * 1.7 + e.faz) > .1; q.hy -= b * .035 + .03; q.eg = .2 + b * .05; q.be = .02; q.sev = 1; q.gul = 1; q.br = sin(t * 2.2 + e.faz) * .13;
    if (e.no === 1) { elL(e, 0, .2, e.bac + .26 + b * .05, .5); elL(e, 1, .2, e.bac + .26 + b * .05, .5); q.ag = .75 + b * .25; q.eg = dl ? -.16 : .22; }
    else { elL(e, 1, .04, sh + .1 + b * .02, e.bas + .16); if (dl) { elL(e, 0, .1, sh - .32, .3); q.ag = .1; } else { elL(e, 0, .55, sh - .05, .5); q.ag = .1; } if (e.otur) { q.cz += sin(t * 9) * .12; q.dz -= sin(t * 9) * .12; } } }
  function mera(e, t, k) { const q = e.q, sh = e.bac + e.gov, n = sin(t * 30) * .012 * k; q.goz = 1.25; q.ag = .22 + k * .25; q.gul = 0; q.kas = .5; q.eg = .16; q.hy -= .05; elL(e, 0, .2 + n, sh + .04, e.bas + .1); elL(e, 1, .2 - n, sh + .04, e.bas + .1); }

  function elfDurum(e, dt) {
    const t = S.t, q = e.q; dinlen(e, t); e.elde = null; e.zipH = 0; let hx = e.ev[0], hz = e.ev[1], yaw = e.ev[2], hz0 = 2.6;
    const dn = m.tempo && m.tempo() > 1.1 && (faz === 'bos' || faz === 'kart' || faz === 'hazir' || faz === 'ac' && bitti);
    /* gözler imleci izler */
    if (bak) { bakEt(e, bak[0], bak[1], 5, .75); } else { q.by = sin(t * .37 + e.faz * 2) * .5; q.be = sin(t * .5 + e.faz) * .1; }
    if (faz === 'bos' || faz === 'kart') {
      const c = (t + e.faz * 1.7) % 9;
      if (e.no === 0 && c > 7 && c < 8.2) { elL(e, 1, .1, e.bac + e.gov + .28, e.bas + .06); q.by = .1; q.kas = .5; }
      if (e.no === 1 && c > 5.5 && c < 7.6) { elL(e, 0, .06, e.bac + e.gov - .12 + sin(t * 5) * .09, .44); q.goz = .55; q.by = 0; }
      if (e.no === 2 && c > 6 && c < 7.6) { elL(e, 1, .5, e.bac + e.gov + .3 + sin(t * 11) * .05, .2); q.bx += sin(t * 11) * .14; q.ag = .4; q.gul = 1; }
      if (faz === 'kart' && e.no === 0 && plan) {
        const p = plan;
        if (p.a === 0) { hx = -.62; hz = 1.62; e.elde = 'kart'; elL(e, 1, .24, e.bac + e.gov - .1, .45); hz0 = 3.4; p.t = 0; if (hypot(e.x - hx, e.z - hz) < .05) p.a = 1; }
        else if (p.a === 1) { p.t += dt; hx = -.62; hz = 1.62; yaw = 2.2; q.hy -= .22; q.eg = .5; el(e, 1, .02, .66, 1.12); q.gul = 1; if (p.t < .34) e.elde = 'kart'; else if (!kart) { kart = { ad: S.kisi, a: .55, v: 0 }; ses('kagit'); } if (p.t > .62) p.a = 2; }
        else if (p.a === 2) { hz0 = 3; if (hypot(e.x - hx, e.z - hz) < .06) plan = null; }
        e.no === 0 && (bak = p.a < 2 ? null : bak);
      } else if (faz === 'kart') { bakEt(e, 0, .5, 1.1, .8); q.gul = 1; if (e.no === 1 && ft < 1.8) { elL(e, 0, .48, e.bac + .75 + sin(ft * 9) * .05, .35); } }
    }
    if (faz === 'is') {
      const p = ft / sure * 1000; hz0 = 3.2;
      if (e.no === 0) { hx = -1.12; hz = .5; yaw = 1.2; bakEt(e, 0, 1.2, .5); q.gul = .3; q.kas = -.5;
        if (p > .3 && p < .7) { const b = t * 8; q.eg = .28; el(e, 0, -.42 + cos(b) * .12, 1.18 + sin(b) * .22, .88); el(e, 1, -.42 + cos(b + PI) * .12, 1.18 + sin(b + PI) * .22, .3); }
        else if (p >= .7 && p < .93) { const b = t * 13; q.eg = .34; el(e, 0, -.2 + sin(b) * .13, 1.66 + abs(cos(b)) * .1, .66); el(e, 1, -.2 - sin(b) * .13, 1.66 + abs(cos(b)) * .1, .42); q.goz = .6; }
        else if (p <= .3) { bakEt(e, 1 - p * 3, 1.5, -1.3); e.elde = 'makara'; elL(e, 0, .1, e.bac + .4, .42); elL(e, 1, .1, e.bac + .4, .42); } else { elL(e, 1, .3, e.bac + e.gov + .3, .2); q.ag = .5; q.gul = 1; } }
      else if (e.no === 1) { hx = 1.26; hz = .55; yaw = -1.2; bakEt(e, 0, 1.1, .5); q.kas = -.8; q.gul = .1;
        if (p < .36) { e.elde = 'cekic'; e.ham = kar(e.ham, .2, .2); elL(e, 1, .45, e.bac + .5, .25); bakEt(e, 1 - p * 3, 1.4, -1.3); }
        else if (p < .72) { e.elde = 'cekic'; const f = ((p - .36) / .09) % 1, n = floor((p - .36) / .09), u = f < .55 ? yum(f / .55) : 1 - ara(.55, .72, f); e.ham = kar(1.5, -.5, u); el(e, 1, .78 + u * .14, 1.36 + u * .5, .56); el(e, 0, .46, 1.02, .8); q.eg = .3 - u * .28; q.hy += u * .05; q.ag = (1 - u) * .3; if (f > .7 && n !== vurSay) { vurSay = n; S.ez = .13; titre = max(titre, .35); ses('tik'); pat('kvl', .36, 1.42, .6, 7, { v: 1.8, up: 2.6, b: .035, om: .45, c: ['#ffe39a', '#ffc04a'] }); pat('konf', 0, 1.3, .6, 4, { v: 1.4, up: 2.2, b: .05, om: .9, c: ['#c4262c', '#f8ebcf'] }); } }
        else if (p < .86) { elL(e, 0, .25, e.bac + .34, .45); elL(e, 1, .25, e.bac + .34, .45); }
        else { e.elde = 'muhur'; const u = p < .92 ? yum(ara(.86, .92, p)) : 1 - ara(.92, .945, p) * 1; el(e, 1, .42, 1.55 + u * .7, 1.02); q.eg = .3 - u * .2; if (p > .945) bir('muhur', () => { S.ez = .2; titre = .8; ses('tik'); pat('toz', 0, 1.35, 1, 6, { v: 1, up: .8, b: .16, om: .6, g: 0 }); }); } }
      else { q.don = sin(t * 9) * .1; bakEt(e, 0, 1, .5); q.gul = 1; q.ag = .35; const b = sin(t * 9) * .22; elL(e, 0, .42, e.bac + .46 + b, .3); S.kol = b; q.eg = .16 + b * .5; elL(e, 1, .3, e.bac + .1, .12); }
    }
    if (faz === 'hazir' || faz === 'ac') {
      if (e.no === 0) { hx = -1.58; hz = .95; yaw = .75; } else if (e.no === 1) { hx = 1.68; hz = .95; yaw = -.75; }
      if (faz === 'hazir') { if (!bak) bakEt(e, 0, 1, 1.9, .8); q.gul = 1; if (ft < 1.5) { q.ag = .5; } else if (e.no === 0) { el(e, 1, -.95, 1.35 + sin(t * 4) * .05, 1.7); } else if (e.no === 1) { elL(e, 0, .12, e.bac + e.gov + .06, .4); elL(e, 1, .4, e.bac + .2, .1); q.gul = .7; q.by *= .4; } }
      else if (ft < AN.pat) { mera(e, t, ara(0, AN.pat, ft)); bakEt(e, 0, .9, 1.9, .9); if (e.no === 1 && ft > .8) { q.goz = .12; } }
      else if (troll) { if (ft < AN.pat + .45) { q.ag = 1; q.goz = 1.3; elL(e, 0, .55, e.bac + e.gov + .2, .1); elL(e, 1, .55, e.bac + e.gov + .2, .1); q.eg = -.2; } else { kikir(e, t); bakEt(e, 0, 2, 4, .5); } }
      else if (ft < AN.dur) { q.goz = 1.3; q.ag = .75; q.kas = .8; q.gul = .3; elL(e, 0, .3, e.bac + e.gov + .06, .3); elL(e, 1, .3, e.bac + e.gov + .06, .3); bakEt(e, 0, 3.2, 2.2); } else if (ft < AN.dur + 5) { sevin(e, t); } else { bakEt(e, bak ? bak[0] : 0, 2.4, 3, .7); q.gul = 1; if (e.no === 2 || sin(t * .8 + e.faz) > .4) { elL(e, 1, .3 + sin(t * 9) * .1, e.bac + e.gov + .36, .15); q.sev = 1; } }
    }
    if (dn) dans(e, t);
    if (gizle > 0 && !dn && faz === 'bos') { elL(e, 1, .36 + sin(t * 12) * .14, e.bac + e.gov + .38, .15); q.ag = .4; q.gul = 1; }
    if (e.durt > 0) { e.durt -= dt; e.zipH = max(e.zipH, sin(kis(e.durt / .5) * PI) * .35); q.ag = 1; q.goz = 1.3; q.kas = 1; elL(e, 0, .6, e.bac + e.gov + .2, .1); elL(e, 1, .6, e.bac + e.gov + .2, .1); }
    if (!e.otur) { const v = git(e, hx, hz, dt, hz0); if (v && !dn) e.hyaw = yaw; if (!v) { const f = e.yurF; q.cy += max(0, sin(f)) * .17; q.cz += cos(f) * .22; q.dy += max(0, -sin(f)) * .17; q.dz -= cos(f) * .22; q.hy += abs(cos(f)) * .05; q.eg += .1; if (!e.elde) { q.az -= cos(f) * .25; q.bz += cos(f) * .25; } q.by = 0; q.be = 0; } } else if (!dn) e.hyaw = yaw;
    let dy = e.hyaw - e.yaw; dy = Math.atan2(sin(dy), cos(dy)); e.yaw += dy * (1 - exp(-dt * 11)); e.zip += (e.zipH - e.zip) * (1 - exp(-dt * 24));
    const k = 1 - exp(-dt * (faz === 'is' ? 26 : 13)); for (const a of POZ) e.p[a] += (q[a] - e.p[a]) * k; e.p.sev = q.sev;
    e.kirp -= dt; e.kirpik = e.kirp < .11 ? 1 : 0; if (e.kirp < 0) e.kirp = rnd(1.8, 5);
    /* şapka ucu yayı */
    const M = mk(mk(mk(null, e.x, e.y + e.zip, e.z, 0, e.yaw, 0, e.s), e.p.hx, e.bac + e.p.hy, e.p.hz, e.p.eg, e.p.don, e.p.yat), 0, e.gov + e.bas * .78, .02, e.p.be, e.p.by, e.p.br), hd = uy(M, e.no === 1 ? .3 : -.26, e.bas * .8 + e.sapBoy * .8, -.2); if (!e.uc) e.uc = hd.slice();
    for (let i = 0; i < 3; i++) { e.uv[i] += ((hd[i] - e.uc[i]) * 150 - e.uv[i] * 11) * dt; e.uc[i] += e.uv[i] * dt; } const u = hypot(hd[0] - e.uc[0], hd[1] - e.uc[1], hd[2] - e.uc[2]); if (u > .4) for (let i = 0; i < 3; i++) e.uc[i] = hd[i] + (e.uc[i] - hd[i]) * .4 / u;
  }

  function adim(dt) {
    S.t += dt; const fd = dt * (faz === 'ac' ? hizlan : 1); ft += fd; gizle = max(0, gizle - dt); S.ez = (S.ez || 0) * exp(-dt * 14); titre *= exp(-dt * 6);
    const hedefH = faz === 'is' ? 2.5 : .0; bantH += (hedefH - bantH) * (1 - exp(-dt * 7)); bant += bantH * dt; cark += (bantH * 1.5 + .22 + (m.tempo && m.tempo() > 1.1 ? 1.4 : 0)) * dt;
    if (kart) { kart.v += (-kart.a * 60 - kart.v * 3.2) * dt; kart.a += kart.v * dt; } if (kartD) { kartD.t += dt; if (kartD.t > .7) kartD = null; }
    if (faz === 'is' && Math.random() < dt * 9) pat('toz', 1.75, 5.1, -2, 1, { v: .2, up: .7, b: .24, om: 1.2, g: -.3 });
    if (faz === 'is') { const p = ft / sure * 1000; if (p > .36) bir('kon', () => { S.ez = .16; ses('kagit'); pat('toz', 0, .9, .6, 5, { v: 1.2, up: .5, b: .14, om: .5, g: 0 }); }); if (p > .73) bir('kap', () => { S.ez = .14; ses('kagit'); }); }
    if (faz === 'hazir' && ft > .62) bir('yer', () => { S.ez = .2; titre = .7; ses('tik'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pat('toz', cos(a) * .6, .08, 1.95 + sin(a) * .4, 1, { v: .1, up: .4, b: .22, om: .7, g: 0 }); } });
    if (faz === 'ac' && !az) {
      if (ft < AN.muhur) titre = max(titre, ft * .5); 
      if (ft > AN.muhur) bir('mu', () => { ses('tik'); pat('konf', 0, 1, 2.65, 12, { v: 1.4, up: 2, b: .06, om: .9, c: ['#8d1522', '#b8202f'] }); });
      if (ft > AN.coz) bir('coz', () => ses('kagit'));
      if (ft > AN.pat) bir('pat', () => { titre = 1.5; S.ez = .24; ses('patlama'); if (troll) { pat('kurum', 0, 1.1, 1.95, 26, { v: 1.7, up: 2.6, b: .42, om: 1.7, g: .5, d: .3 }); pat('komur', 0, 1.1, 1.95, 24, { v: 2.5, up: 5.6, b: .13, om: 40, g: 10, d: .2 }); } else { pat('konf', 0, 1.1, 1.95, 95, { v: 2.7, up: 7, b: .075, om: 3.4, g: 5.5, c: KONF, d: .2 }); pat('kvl', 0, 1.1, 1.95, 30, { v: 2.6, up: 6, b: .05, om: 1, g: 4, c: ['#fff1b8', '#ffd257'] }); } });
      if (ft > AN.dur) bir('dur', () => { ses(troll ? 'troll' : 'zafer'); if (!troll) pat('konf', 0, 3.6, 2, 40, { v: 3, up: 2.6, b: .07, om: 3, g: 4, c: KONF, d: .8 }); });
      if (ft > AN.son) bitir();
    }
    for (const e of elf) elfDurum(e, dt);
    const yk = faz === 'hazir' ? yum(ara(.1, .9, ft)) * .75 : faz === 'ac' ? 1 : 0; yak += (yk - yak) * (1 - exp(-dt * 5)); loş += ((faz === 'ac' ? (ft < AN.pat ? .85 : .5) : faz === 'hazir' ? .5 : 0) - loş) * (1 - exp(-dt * 4));
    for (let i = PAR.length; i--;) { const p = PAR[i]; p.o += dt; if (p.o > p.om) { PAR[i] = PAR[PAR.length - 1]; PAR.pop(); continue; } p.vy -= p.g * dt; const s = p.tur === 'konf' ? exp(-dt * 1.9) : p.tur === 'komur' ? 1 : exp(-dt * 1.4); p.vx *= s; p.vz *= s; if (p.tur === 'konf') { if (p.vy < -1.15) p.vy = -1.15; p.x += sin(p.o * 5 + p.r) * .4 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.tur === 'komur' && p.y < .95 && p.vy < 0 && abs(p.x) < .85 && abs(p.z - 1.95) < .85) { if (p.y > .7) p.om = 0; else p.z = 2.85; } if (p.y < p.b && p.tur === 'komur') { p.y = p.b; p.vy = -p.vy * .32; p.vx *= .55; p.vz *= .55; p.vr *= .5; if (abs(p.vy) < .3) { p.vy = 0; p.vr = 0; } } else if (p.y < .02 && p.tur === 'konf') { p.y = .02; p.vx = p.vz = 0; p.vr = 0; } }
    if (parla < 1 && pis) parla = min(1, parla + dt * 1.6);
  }

  const golge = (x, z, a, b, k = 1, y = .01) => { iz(x, y, z); const x0 = pX, y1 = pY, q = kam.F / pD; g.globalAlpha = k; g.drawImage(R.golge, x0 - a * q, y1 - b * q * .3, a * 2 * q, b * .6 * q); g.globalAlpha = 1; };
  const nur = (im, x, y, z, r, k) => { iz(x, y, z); const q = r * kam.F / pD; if (pX + q < 0 || pX - q > W) return; g.globalAlpha = k; g.drawImage(im, pX - q, pY - q, q * 2, q * 2); };
  function disliCiz(x, y, r, n, a, renk, koyu) {
    const pr = d => { g.beginPath(); for (let i = 0; i < n * 4; i++) { const t = a + (i - .5) / (n * 4) * TAU - TAU / n / 8 * 1, q = (i & 3) < 2 ? r * 1.12 : r * .9; iz(x + cos(t) * q, y + sin(t) * q, d); i ? g.lineTo(pX, pY) : g.moveTo(pX, pY); } g.closePath(); };
    g.fillStyle = 'rgba(4,10,8,.4)'; g.save(); g.translate(r * .1 * kam.F / 13, r * .2 * kam.F / 13); pr(-1.15); g.fill(); g.restore(); g.fillStyle = koyu; pr(-1.13); g.fill(); g.fillStyle = renk; pr(-1.05); g.fill();
    iz(x, y, -1.05); const k = kam.F / pD, X = pX, Yy = pY; g.strokeStyle = koyu; g.lineWidth = r * .07 * k; g.beginPath(); g.arc(X, Yy, r * .74 * k, 0, TAU); g.stroke(); g.fillStyle = '#123c30'; for (let i = 0; i < 5; i++) { const t = -a + i / 5 * TAU; g.beginPath(); g.arc(X + cos(t) * r * .46 * k, Yy + sin(t) * r * .46 * k, r * .17 * k, 0, TAU); g.fill(); } g.fillStyle = '#7c4d18'; g.beginPath(); g.arc(X, Yy, r * .15 * k, 0, TAU); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(X - r * .04 * k, Yy - r * .05 * k, r * .06 * k, 0, TAU); g.fill();
  }

  /* patlayan kapağın yolu */
  function kapakYol(t) { const u = t * 1.15; return mk(null, u * 1.75, 1 + 6.2 * u - 4.2 * u * u, 1.95 - u * 1.2, -u * 4.5, .42 + u * 2, -u * 5, HERO.s); }

  function ciz() {
    const t = S.t; Object.assign(kam, cam); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#120c10'; g.fillRect(0, 0, W, H); if (!pis) return;
    const z = 1 + yak * .1, fx = W / 2, fy = H * .97, sr = az ? 0 : titre * kam.F * .0022; g.setTransform(z, 0, 0, z, fx - fx * z + sin(t * 71) * sr, fy - fy * z + cos(t * 83) * sr);
    /* pencere: gece + kar */
    iz(PEN.a - .02, PEN.d + .02, -3); const px = pX, py = pY; iz(PEN.b + .02, PEN.c - .02, -3); const pw = pX - px, ph = pY - py; g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); g.drawImage(R.gece, px, py, pw, ph); g.fillStyle = '#f4faff';
    for (let i = 0; i < 46; i++) { const d = .5 + GR[i + 40] * .9, y = (GR[i] + t * .075 * d) % 1, x = (GR[i + 300] + sin(t * .5 * d + i) * .03 + 1) % 1, b = d * pw * .0085; g.globalAlpha = .5 + d * .3; g.fillRect(px + x * pw, py + y * ph, b, b); } g.globalAlpha = 1; g.drawImage(R.buz, px, py, pw, ph); g.restore();
    g.drawImage(pis, 0, 0, W, H);
    /* bant çıtaları */
    g.lineWidth = kam.F * .0022; for (let x = MAK.a - .12 - (bant % .2); x > -7.8; x -= .2) { iz(x, BANT, -1.7); if (pX < -50) break; const a = pX, b = pY; iz(x, BANT, -1); g.strokeStyle = 'rgba(150,160,185,.34)'; g.beginPath(); g.moveTo(a, b); g.lineTo(pX, pY); g.stroke(); }
    /* çarklar */
    const a1 = cark, bag = (ax, ay, t1, bx, by, t2, a) => { const q = Math.atan2(by - ay, bx - ax); return q + PI + PI / t2 - (a - q) * t1 / t2; }, a2 = bag(1.88, 2.42, 12, 2.38, 2.14, 9, a1), a3 = bag(2.38, 2.14, 9, 2.83, 2.09, 6, a2);
    disliCiz(1.88, 2.42, .33, 12, a1, '#e5ad44', '#8d5c1c'); disliCiz(2.38, 2.14, .24, 9, a2, '#c9703a', '#6f3516'); disliCiz(2.83, 2.09, .175, 6, a3, '#d9dfe8', '#6d7686');
    /* bant üstü hediyeler */
    const RN = [['#2b6fa8', '#3d86c4', '#f8ebcf'], ['#1f8a5a', '#2ba36c', '#f5c84c'], ['#e3ae37', '#f0c255', '#c4262c'], ['#efe0c0', '#fff3d8', '#c4262c']], anap = faz === 'is' ? ft / sure * 1000 : 0, L = [];
    for (let i = 0; i < 6; i++) { const yol = ((i * 1.62 + bant + .9) % 9.72 + 9.72) % 9.72, x = MAK.a + .4 - yol, k = floor((i * 1.62 + bant + .9) / 9.72), s = .46 + GR[(i * 7 + k * 3) & 255] * .14; if (x < -7 || x > MAK.a - .38) continue; if (faz === 'is' && anap < .4 && abs(x - anaX()) < .75) continue; L.push([x, s, RN[(i + k) & 3]]); }
    for (const [x, s, r] of L) { golge(x + .03, -1.33, s * .75, s * 1.3, .7, BANT + .005); iz(x, BANT, -1.35); const X = pX, Yy = pY, q = kam.F / pD, u = Math.ceil(q * .9); let c = paket.get(r[0]); if (!c || c.width !== u * 2) { c = tuval(u * 2, u * 2); const e = { ...kam }; iz(0, BANT, -1.35); kam.cx += u - pX; kam.cy += u * 1.6 - pY; kutuCiz(c.getContext('2d'), { x: 0, y: BANT, z: -1.35, s: .8, yaw: .3, renk: r[0], renk2: r[1], altin: r[2], kapak: {}, desen: 0 }); Object.assign(kam, e); paket.set(r[0], c); } const b = u * 2 * s / .8; g.drawImage(c, X - b / 2, Yy - b * .8, b, b); }
    /* ışık dizisi + ağaç + soba */
    g.globalCompositeOperation = 'lighter'; const vur = m.tempo && m.tempo() > 1.1;
    for (let i = 0; i < 25; i++) { const x = -7.2 + i * .6, k = (i % 5) / 5, y = 4.98 - sin(((x + 7.2) % 2.4) / 2.4 * PI) * .32, b = vur ? (floor(t * 4.34) + i) % 2 ? 1 : .25 : .7 + .3 * sin(t * 1.6 + i * 1.9); nur(R['k' + i % 4], x, y, -2.45, .24, b); }
    for (let i = 0; i < 17; i++) { const v = i / 17, a = i * 2.4, r = 1.02 * (1 - v) + .08; if (sin(a) < -.3) continue; nur(R['k' + i % 4], -4.95 + cos(a) * r, .65 + v * 2.75, -.1 + sin(a) * r, .17, vur ? (floor(t * 4.34) + i) % 2 ? 1 : .3 : .65 + .35 * sin(t * 2 + i * 2.1)); } nur(R.beyaz, -4.95, 3.68, -.1, .3, .9);
    nur(R.sicak, -2.6, 2.74, -2.7, .5 + sin(t * 9) * .02, .4); nur(R.beyaz, -2.6, 2.7, -2.7, .09, .9); nur(R.sicak, 5.1, 1, -.7, 1.5 + sin(t * 7) * .08 + sin(t * 13) * .05, .7); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    /* kart */
    if (kartD) { g.globalAlpha = 1 - kartD.t / .7; kartCiz(g, [0, .62 - kartD.t * kartD.t * 1.6, 1.1], 1.12, kartD.t * .9, kartD.ad); g.globalAlpha = 1; }
    if (kart) kartCiz(g, [0, .66, 1.06], 1.12, kart.a, kart.ad);
    /* makine kolu */
    const kb = S.kol && faz === 'is' ? S.kol : 0; boru([2.02, 3.02, -1.25], [2.06, 3.5 + kb * .5, -1.05], .03, .03, 6, '#8c97a8'); top(null, 2.06, 3.52 + kb * .5, -1.05, .075, .075, .075, 7, 3, '#c8303b', { isi: .15 }); dok(g);
    elfCiz(elf[2], g, S); dok(g);
    const hero = faz === 'hazir' || faz === 'ac';
    /* yoğun ortam karartması + spot */
    if (loş > .01) { g.globalAlpha = 1; iz(0, 1.2, 1.9); const q = kam.F / pD, u = g.createRadialGradient(pX, pY, q * .8, pX, pY, q * 4.6); u.addColorStop(0, 'rgba(10,4,12,0)'); u.addColorStop(1, `rgba(10,5,16,${loş * .82})`); g.fillStyle = u; g.fillRect(-W * .1, -H * .1, W * 1.2, H * 1.2); g.globalCompositeOperation = 'lighter'; iz(LAMBA[0], 4.25, 1.3); const lx = pX, ly = pY; iz(0, 0, 1.9); const v = g.createLinearGradient(0, ly, 0, pY); v.addColorStop(0, `rgba(255,190,90,${loş * .3})`); v.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(lx - q * .22, ly); g.lineTo(lx + q * .22, ly); g.lineTo(pX + q * 1.55, pY + q * .2); g.lineTo(pX - q * 1.55, pY + q * .2); g.fill(); g.globalCompositeOperation = 'source-over'; }
    const S2 = [[elf[0], elf[0].z], [elf[1], elf[1].z]].sort((a, b) => a[1] - b[1]);
    if (faz === 'is') isKutu(anap);
    for (const [e] of S2) { const k = 1 - kis(e.zip * 1.4); golge(e.x + .06, e.z - .02, e.gen * 2.4, e.gen * 3, .85 * k + .1); elfCiz(e, g, S); dok(g); if (kartlar.length) kartDok(g); }
    if (hero) heroCiz();
    if (gizle > 0 && faz === 'bos' && gizle > .55) { const u = ara(1.2, .55, gizle); golge(0, 1.95, 1.2 * (1 - u), 1.1, 1 - u); kutuCiz(g, { ...HERO, s: HERO.s * (1 - u * u) + .01, yaw: .42 + u * 5, kapak: {} }); }
    parcaCiz(false); 
    /* lamba */
    g.globalCompositeOperation = 'lighter'; nur(R.sicak, LAMBA[0], 4.1, 1.2, 2.2, .5 + sin(t * 3.1) * .02); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const sl = sin(t * .8) * .035, lx = LAMBA[0] + sl; g.strokeStyle = '#2a1a14'; g.lineWidth = kam.F * .0025; iz(LAMBA[0], 7, 1.2); const ax = pX, ay = pY; iz(lx, 4.62, 1.2); g.beginPath(); g.moveTo(ax, ay); g.lineTo(pX, pY); g.stroke(); boru([lx, 4.66, 1.2], [lx - sl * .3, 4.32, 1.2], .1, .44, 12, '#c8303b', { isi: .1 }); dok(g);
    g.globalCompositeOperation = 'lighter'; nur(R.beyaz, lx, 4.28, 1.25, .24, 1); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0); 
    if (parla < 1) { g.fillStyle = `rgba(8,6,12,${1 - yum(parla)})`; g.fillRect(0, 0, W, H); }
  }
  const anaX = () => MAK.a + .25 - S.anaYol();
  S.anaYol = () => bant - (S.bant0 || 0);
  function isKutu(p) {
    const s = .8, k1 = ara(.0, .28, p), hop = ara(.28, .36, p); let x = kar(MAK.a + .2, 0, k1), y = BANT, z = -1.35; if (hop > 0) { y = kar(BANT, .86, hop) + sin(hop * PI) * .75; z = kar(-1.35, .5, hop); }
    const o = { x, y, z, s: s * (hop < 1 ? .85 + .15 * hop : 1), yaw: .18 + hop * .24, sar: ara(.4, .7, p), acik: p < .73, renk: '#c4262c', ez: S.ez, kurdele: ara(.75, .84, p), fiyonk: tasma(ara(.83, .9, p)), muhur: p > .945 ? 1 + S.ez : 0 };
    if (p < .73) { const k = ara(.6, .73, p); if (k > 0) o.kapak = { y: (1 - k * k) * 1.1, rz: (1 - k) * .3 }; } else o.kapak = {};
    if (hop <= 0) golge(x, z + .02, .6, 1, .7, BANT + .005); else golge(.03, .52, .62, 1.05, .8 * hop, .868);
    g.save(); if (k1 < 1) { iz(MAK.a - .1, 1, -1); g.beginPath(); g.rect(-W, -H, pX + W, H * 3); g.clip(); } if (o.kapak && p < .73) { const kk = o.kapak; o.kapak = null; kutuCiz(g, o); o.kapak = kk; const h2 = { ...o, sar: 0 }; kapakTek(o, kk); } else kutuCiz(g, o); g.restore();
  }
  function kapakTek(o, k) { const M = mk(null, o.x, o.y, o.z, 0, o.yaw, 0, o.s), K = mk(M, 0, .7 + k.y, 0, 0, 0, k.rz); kt(K, 0, .08, 0, .545, .1, .545, '#dd3a41'); dok(g); }

  const arkada = p => p.tur === 'komur' && p.z < 1.2 && p.y < 1.1;
  function heroCiz() {
    for (const p of PAR) if (arkada(p)) komurCiz(p);
    const o = { ...HERO, yaw: .42, ez: S.ez, kapak: {}, muhur: 1 }, t = S.t;
    if (faz === 'hazir') { const u = ara(0, .62, ft), e = yum(u); o.x = 0; o.y = kar(.86, .02, e) + sin(u * PI) * 1.15; o.z = kar(.5, HERO.z, e); o.s = kar(.8, HERO.s, e); o.yaw = .42 + e * TAU; if (ft > 1.4) { const c = (ft - 1.4) % 2.6; if (c < .5) { o.rz = sin(c * 38) * .035 * (1 - c * 2); o.y += abs(sin(c * 19)) * .035; } } golge(.04, o.z, o.s * .95, o.s * 1.25, .4 + .6 * e); if (u > .9) isilti(.35 + .12 * sin(t * 3)); kutuCiz(g, o); return; }
    const T = ft, k = ara(0, AN.muhur, T); golge(.04, HERO.z, HERO.s * .95, HERO.s * 1.25, 1);
    if (T < AN.pat) { const a = T < AN.coz ? k : .25 + .75 * ara(AN.coz + .3, AN.pat, T); o.x += sin(T * 63) * .035 * a; o.rz = sin(T * 51) * .06 * a; o.y += abs(sin(T * 33)) * .06 * a; o.ez = S.ez + ara(AN.pat - .22, AN.pat, T) * .2; if (T > AN.muhur) o.muhur = 0; if (T > AN.coz) { const c = ara(AN.coz, AN.pat - .2, T); o.coz = 1; o.kurdele = 1 - c; o.fiyonk = 1 - ara(0, .55, c); } o.kapak = { y: a * .045 * (1 + sin(T * 40)) + ara(AN.pat - .25, AN.pat, T) * .05, isikli: troll ? 0 : a * .9 }; isilti(troll ? .1 : a * .7); if (troll && T > .4 && Math.random() < .25 && !az) pat('kurum', rnd(-.5, .5), .98, 2.5, 1, { v: .5, up: .7, b: .12, om: .6, g: 0 }); kutuCiz(g, o); return; }
    const d = T - AN.pat, r = tasma(ara(AN.levha, AN.don + .1, T)); o.kapak = null; o.muhur = 0; o.kurdele = 0; o.acik = 1; o.kurum = troll; o.nur = troll ? 0 : 1; isilti(troll ? .16 : kis(1.3 - d * .3, .75, 1.3), 1);
    if (d < 1.3) { const K = kapakYol(d); kt(K, 0, .08, 0, .545, .1, .545, '#dd3a41'); dok(g); }
    const lg = levhaYeri(r); if (r < .55) { o.icerik = () => { if (troll) komurYuz(d); levhaCiz(lg, T); }; kutuCiz(g, o); } else { o.icerik = () => { if (troll) komurYuz(d); }; kutuCiz(g, o); parcaCiz(true); levhaCiz(lg, T); }
  }
  const GEN = () => min(4.15, W / kam.F * (KZ - 2.2) * .86 / 1.1);
  function levhaYeri(r) { const bs = kar(.25, 1, kis(r)); return { y: kar(.55, 2.86, r), z: kar(1.95, 2.2, kis(r)), w: GEN() * bs }; }
  function levhaCiz(l, T) {
    if (!levha) return; const u = ara(AN.levha, AN.dur, T), don = T >= AN.dur ? 0 : (1 - (1 - Math.pow(1 - u, 2.6))) * PI * 5, s = T >= AN.dur ? sin((S.t) * 1.3) * .07 : 0, aci = don + s, c = cos(aci), si = sin(aci), y = l.y + sin(S.t * 1.7) * .035 * u, hh = l.w * levha.H / levha.W, on = c >= 0, acil = don < PI / 2;
    const vz = -si * l.w / levha.W, vx = c * l.w / levha.W, q = l.w / levha.W, rz = T >= AN.dur ? sin(S.t * 1.1) * .018 : 0, bas = (im, dz) => { const ox = -(on ? vx : -vx) * levha.W / 2 + si * dz, oz = l.z + c * dz; duzlem(g, [ox, y + hh / 2, oz], [on ? vx : -vx, rz * q, 0], [-rz * q, -q, 0], () => g.drawImage(im, 0, 0)); };
    const kal = on ? 1 : -1; for (const z of [-.07, -.045, -.02]) bas(levha.kr, z * kal); bas(on && acil ? levha.on : levha.ark, 0);
  }
  function komurYuz(d) { const b = tasma(ara(.05, .5, d)), M = mk(null, 0, .5 + b * .62 + sin(S.t * 13) * .012, HERO.z, 0, .1 + sin(S.t * 1.4) * .2, sin(S.t * 6) * .05); top(M, -.36, -.16, -.1, .24, .22, .22, 6, 3, '#2c2a33'); top(M, .36, -.14, -.05, .25, .22, .22, 6, 3, '#26242c'); top(M, 0, 0, .05, .4, .33, .32, 7, 4, '#34313c', { isi: .12 }); dok(g); for (const s of [-1, 1]) { const L = []; for (let i = 0; i < 9; i++) L.push(s * .13 + cos(i / 9 * TAU) * .075, .07 + sin(i / 9 * TAU) * .08, .37); cikartma(M, L, '#fff6e0', 2, 0, 0, .7); cikartma(M, [s * .13 - .03, .05, .38, s * .13 + .03, .05, .38, s * .13 + .03, .11, .38, s * .13 - .03, .11, .38], '#14080a', 1.5); } cikartma(M, [-.12, -.07, .38, -.06, -.12, .38, .06, -.12, .38, .12, -.07, .38], '#ff8a7a', 1.5, 2, .035, .5); dok(g); }
  function isilti(k, isin) {
    g.globalCompositeOperation = 'lighter'; nur(R.sicak, 0, isin ? 2.6 : .9, 1.8, isin ? 3.4 : 1.9, kis(k)); if (isin && !troll) { iz(0, 1, 1.8); const x = pX, y = pY, q = kam.F / pD * 5, a = min(.2, k * .17); for (let i = 0; i < 9; i++) { const b = -PI / 2 + (i - 4) * .3 + sin(S.t * .4 + i * 2) * .09, w = .05 + .03 * sin(S.t + i * 1.7); g.globalAlpha = a * (.6 + .4 * sin(S.t * .9 + i * 2.4)); g.fillStyle = '#ffcf70'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(b - w) * q, y + sin(b - w) * q); g.lineTo(x + cos(b + w) * q, y + sin(b + w) * q); g.fill(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  let cizilen = 0, yavas = false;
  function parcaCiz(arka) {
    if (arka) cizilen = 1; const at = !arka && cizilen; if (!arka) cizilen = 0;
    for (const p of PAR) {
      const on = p.tur !== 'konf' && p.z > 2.45; if (arka ? on : at && !on) continue; iz(p.x, p.y, p.z); const q = kam.F / pD, k = 1 - p.o / p.om;
      if (p.tur === 'toz' || p.tur === 'kurum') { const b = p.b * q * (1 + p.o * 1.6); g.globalAlpha = kis(k * 1.3) * (p.tur === 'toz' ? .7 : .9); g.drawImage(p.tur === 'toz' ? R.duman : R.kurum, pX - b, pY - b, b * 2, b * 2); }
      else if (p.tur === 'kvl') { g.globalAlpha = kis(k * 2); g.fillStyle = p.c; const b = p.b * q * k; g.beginPath(); g.moveTo(pX, pY - b * 1.8); g.lineTo(pX + b * .5, pY - b * .5); g.lineTo(pX + b * 1.8, pY); g.lineTo(pX + b * .5, pY + b * .5); g.lineTo(pX, pY + b * 1.8); g.lineTo(pX - b * .5, pY + b * .5); g.lineTo(pX - b * 1.8, pY); g.lineTo(pX - b * .5, pY - b * .5); g.fill(); }
      else if (p.tur === 'konf') { g.globalAlpha = kis(k * 4); const b = p.b * q, c = cos(p.r), s = sin(p.r), f = cos(p.r * 1.7); g.fillStyle = p.c; g.beginPath(); g.moveTo(pX + c * b, pY + s * b); g.lineTo(pX - s * b * f * .7, pY + c * b * f * .7); g.lineTo(pX - c * b, pY - s * b); g.lineTo(pX + s * b * f * .7, pY - c * b * f * .7); g.fill(); }
      else if (arkada(p) && (faz === 'ac')) continue; else komurCiz(p); } g.globalAlpha = 1;
  }
  function komurCiz(p) { g.globalAlpha = 1; if (p.y < .5) golge(p.x, p.z, p.b * 1.6, p.b * 2.2, .7); top(mk(null, p.x, p.y, p.z, p.r, p.r * .7, 0), 0, 0, 0, p.b * 1.1, p.b * .9, p.b, 6, 3, '#34313c', { isi: .1 }); dok(g); }

  function ciz1() { if (!az || !pis) return; for (let i = 0; i < 90; i++) adim(1 / 60); PAR.length = 0; ciz(); }
  function kare(z) {
    raf = 0; if (kapandi || document.hidden || !gorunur) return; raf = requestAnimationFrame(kare); if (yavas && z - son < 30) return; const dt = min(.1, (z - son) / 1000 || .016); son = z;
    if (pisir_) { const b = performance.now(); let s; do s = pisir_.next(); while (!s.done && performance.now() - b < (pis ? 8 : 40)); if (s.done) { pis = s.value; sakli = { an: pisD, c: pis }; pisir_ = null; son = performance.now(); } else if (!pis) return; }
    const b = performance.now(); adim(dt); ciz(); const c = performance.now() - b; ort = ort ? ort * .97 + c * .03 : c; koku.dataset.ms = ort.toFixed(2);
    if (++sayi > 150 && ort > 13 && kos < .8) yavas = true; if (sayi > 150 && ort > 10 && kos > .75) { kos *= .85; sayi = 0; ort = 0; olcu(); }
  }
  const calis = () => { if (!raf && !az && !kapandi && !document.hidden && gorunur) { son = performance.now(); raf = requestAnimationFrame(kare); } };

  /* ---------- arayüz ---------- */
  let uyari = '', bilgi = '', odak = false, sifT = 0;
  const herkes = d => d.asama === 'sec' && !d.kisi && d.isimler.length > 1 && d.cekenler.length === d.isimler.length;
  function arayuz() {
    const d = m.durum, a = d.asama, ac = a === 'acildi', gor = ac && bitti;
    msj.hidden = gor; sonuc.hidden = !gor; kisiler.hidden = a !== 'sec'; msj.classList.toggle('uy', !!uyari);
    msj.textContent = uyari || (a === 'sec' ? d.kisi ? `Siparişin asıldı, ${d.kisi}. Kurayı çek.` : bilgi || d.cekenler.length ? bilgi || 'Sıradaki kişi kendini seçsin.' : 'Elfler mesaide. Listeden kendini seç.' : a === 'cekiliyor' ? `${d.kisi} için paketleniyor. Elfe rüşvet işlemez.` : a === 'hazir' ? `${d.kisi}, kutun mühürlü. Ekranı kimse görmesin.` : 'Kutu açılıyor… Dokunursan hızlanır.');
    sAd.textContent = gor ? d.sonuc : ''; sSaka.textContent = gor ? d.saka || 'Gördüysen ekranı kapat, sıradakine ver.' : '';
    const tamam = herkes(d); ana.disabled = a === 'cekiliyor' || a === 'sec' && !d.kisi && !tamam; ana.textContent = a === 'sec' ? tamam ? 'Yeni tur başlat' : 'Gizli kura çek' : a === 'cekiliyor' ? 'Elfler paketliyor…' : a === 'hazir' ? 'Sonucu göster' : gor ? 'Sıradaki kişiye geç' : 'Hızlandır';
    if (a === 'sec') { const eskiO = document.activeElement && kisiler.contains(document.activeElement) ? document.activeElement.dataset.ad : null; kisiler.textContent = ''; for (const n of d.isimler) { const b = h('button', '', n), ck = d.cekenler.includes(n); b.type = 'button'; b.dataset.ad = n; if (ck) { b.className = 'cekti'; b.textContent = '✓ ' + n; b.setAttribute('aria-label', n + ', çekti'); } b.setAttribute('aria-pressed', d.kisi === n); b.onclick = () => { uyari = ''; m.sec(n); }; kisiler.append(b); if (n === eskiO) b.focus({ preventScroll: true }); } }
    sum.textContent = d.cekenler.length ? `Liste ${d.cekenler.length}/${d.isimler.length} ✓` : `Liste (${d.isimler.length})`; ul.textContent = ''; for (const n of d.isimler) { const l = h('li'), b = h('button', '', 'Sil'); b.type = 'button'; b.setAttribute('aria-label', n + ' adını sil'); b.onclick = () => { uyari = ''; m.sil(n); }; l.append(h('span', '', n), b); ul.append(l); }
    trl.textContent = d.troll ? 'troll: açık' : 'troll: kapalı'; trl.setAttribute('aria-pressed', !!d.troll);
  }
  const fazYap = f => { faz = f; ft = 0; olay = {}; vurSay = -1; };
  const temizleSonuc = () => { if (levha) { for (const k of ['on', 'ark', 'kr']) levha[k].width = 1; } levha = null; bitti = false; hizlan = 1; sAd.textContent = ''; sSaka.textContent = ''; };
  function dinle(d, ol) {
    bilgi = ol === 'liste' || ol === 'sifirlandi' || ol === 'troll' || d.asama === 'sec' && d.cekenler.length === d.isimler.length ? d.mesaj : ''; if (ol !== 'uyari') uyari = ''; else uyari = d.mesaj || 'Olmadı, bir daha dene.';
    const kartAt = () => { if (kart) kartD = { ad: kart.ad, t: 0 }; kart = null; plan = null; };
    if (d.asama === 'sec' && ol !== 'uyari') { if (faz === 'ac' || faz === 'hazir' || faz === 'is') { temizleSonuc(); PAR.length = 0; gizle = 1.2; loş *= .3; pat('toz', 0, .8, 2, 14, { v: 1.6, up: 1.4, b: .4, om: .8, g: 0, d: .4 }); kartAt(); fazYap('bos'); }
      if (d.kisi && (d.kisi !== S.kisi || faz === 'bos')) { kartAt(); S.kisi = d.kisi; fazYap('kart'); plan = { a: 0, t: 0 }; if (az) { kart = { ad: d.kisi, a: 0, v: 0 }; plan = null; } } else if (!d.kisi) { kartAt(); S.kisi = null; if (faz !== 'bos') fazYap('bos'); } }
    if (ol === 'cekim-basladi') { if (!kart) kart = { ad: d.kisi, a: .3, v: 0 }; plan = null; S.kisi = d.kisi; S.bant0 = bant; temizleSonuc(); fazYap('is'); ses('calis'); }
    if (ol === 'hazir') { fazYap('hazir'); ses('zil'); if (az) ft = 1; }
    if (ol === 'acildi') { troll = !!d.troll; levha = levhaYap(String(d.sonuc), troll); bitti = false; fazYap('ac'); if (!az) ses('gerilim'); if (az) { ft = 9; olay = { mu: 1, coz: 1, pat: 1, dur: 1 }; ses(troll ? 'troll' : 'zafer'); bitti = true, bittiZ = performance.now(); } }
    arayuz(); if (ol === 'cekim-basladi' || ol === 'hazir' || ol === 'acildi') { if (odak) ana.focus({ preventScroll: true }); } if (ol === 'gizlendi' && odak) { const b = kisiler.querySelector('button:not(.cekti)'); b && b.focus({ preventScroll: true }); }
    if (az) ciz1();
  }
  let bittiZ = 0; const hizlandir = () => { if (faz !== 'ac' || bitti) return; if (hizlan === 1) hizlan = 3; else { ft = max(ft, AN.son + .01); } };
  ana.onclick = () => { const d = m.durum; odak = document.activeElement === ana; uyari = ''; if (herkes(d)) m.sifirla(); else if (d.asama === 'sec') m.cek(az ? 900 : sure); else if (d.asama === 'hazir') m.ac(); else if (d.asama === 'acildi') bitti ? performance.now() - bittiZ > 700 && m.sonraki() : hizlandir(); };
  jin.onclick = () => m.jingle(); m.dinle((_, o) => { if (o === 'jingle') jin.textContent = m.caliyor ? '■ Durdur' : '♪ Jingle çal'; }); trl.onclick = () => m.troll();
  form.onsubmit = e => { e.preventDefault(); const v = inp.value; uyari = ''; m.ekle(v); if (!uyari) inp.value = ''; inp.focus(); };
  sif.onclick = () => { if (sifT && performance.now() - sifT < 3500) { sifT = 0; sif.textContent = 'Baştan başlat'; m.sifirla(); } else { sifT = performance.now(); sif.textContent = 'Emin misin? Tekrar bas'; setTimeout(() => { sif.textContent = 'Baştan başlat'; }, 3500); } };
  const yer = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; return [(x - cam.cx) / cam.F * KZ, 1.9 - (y - cam.cy) / cam.F * KZ, x, y]; };
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') bak = yer(e); }); cv.addEventListener('pointerleave', () => bak = null);
  cv.addEventListener('pointerdown', e => { if (faz === 'ac' && !bitti) return hizlandir(); if (az || !W) return; const [, , x, y] = yer(e); Object.assign(kam, cam); for (const q of elf) { iz(q.x, q.y + (q.bac + q.gov) * q.s, q.z); const k = kam.F / pD; if (abs(x - pX) < .5 * k && abs(y - pY) < 1.05 * k) { q.durt = .5; ses('tik'); break; } } });
  /* sahne, ana düğme ekranda kalacak kadar büyür */
  let sonW = 0, sonH = 0; const boyla = () => { if (innerWidth === sonW && abs(innerHeight - sonH) < 130) return; if (m.durum.asama !== 'sec' && sonW === innerWidth) return; sonW = innerWidth; sonH = innerHeight; const a = sahneE.getBoundingClientRect(), b = kisiler.hidden ? 230 : max(252, ana.getBoundingClientRect().bottom - a.bottom); koku.style.setProperty('--sh', Math.round(kis(innerHeight - a.top - scrollY - b - 12, 270, 540)) + 'px'); };
  addEventListener('resize', boyla); arayuz(); boyla();
  const ro = new ResizeObserver(olcu); ro.observe(sahneE); const io = new IntersectionObserver(l => { gorunur = l[l.length - 1].isIntersecting; calis(); }); io.observe(sahneE);
  const mqf = () => { az = mq.matches; if (az && raf) { cancelAnimationFrame(raf); raf = 0; } W = 0; olcu(); calis(); }; mq.addEventListener('change', mqf); document.addEventListener('visibilitychange', calis);
  const birak = m.dinle(dinle); olcu(); if (m.durum.kisi) dinle(m.durum, m.durum.asama === 'sec' ? 'secildi' : m.durum.asama === 'cekiliyor' ? 'cekim-basladi' : m.durum.asama); arayuz(); calis();
  return () => { kapandi = true; cancelAnimationFrame(raf); temizleSonuc(); birak && birak(); removeEventListener('resize', boyla); ro.disconnect(); io.disconnect(); mq.removeEventListener('change', mqf); document.removeEventListener('visibilitychange', calis); koku.remove(); };
}
window.CekilisTemalari = window.CekilisTemalari || {};
window.CekilisTemalari[1] = { ad: 'Elf Atölyesi', kur, ses: (window.CekilisSesleri || {})[1] };
})();

window.initCekilis = () => {
  "use strict";
  const kok = document.getElementById("cekilisKok"), tema = window.CekilisTemalari[1];
  if (!kok) return null;
  const motor = window.CekilisMotor({ ses: tema.ses }), temizle = tema.kur(kok, motor);
  return () => { temizle(); motor.kapat(); };
};
