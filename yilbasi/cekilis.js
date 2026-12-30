/* Yılbaşı Çekilişi v3.0: Karakter Sahnesi. Sırayla: motor (kura kuralları, 8-bit sesler), sahne, sayfaya bağlama. */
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

/* Tema 2 — "Karakter Sahnesi". Sahnedeki her şey tek aralıklı karakterlerden kurulu nokta bulutudur.
   İşlemci noktaları taşır ve ışıklandırır, WebGL çizer; WebGL yoksa aynı liste Canvas 2D ile çizilir. */
(function () {
"use strict";
const TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, sqrt, PI } = Math;
const rnd = (s) => { const x = sin(s * 9999.13) * 43758.5453; return x - floor(x); };
const R = Math.random, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const out = (p) => 1 - (1 - p) ** 3, io = (p) => p * p * (3 - 2 * p);
const back = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const FONT = '"Courier New","Liberation Mono",Courier,monospace';
const CEKIM = 3400, ATIS = .56, ADIM = 120 / 208; // ADIM: melodide iki vuruş (sn), elfler buna basar
// CEKIM, ATIS: // toplam örme süresi (ms), bir elfin atış aralığı (sn)

/* ---------- Karakter atlası: kırmızı kanal harf, yeşil kanal arkadaki koyu dolgu ---------- */
const HARF = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ", KAR = "*+#@=%&.:oO^-()?!~/$XWQ0123456789'" + HARF;
const DISK = 120, ISIK = 121, KARE = 122, HN = 48;
const no = (c) => max(0, KAR.indexOf(c));
const H0 = KAR.length - HARF.length, rHarf = () => H0 + floor(R() * HARF.length);
function atlas() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const x = c.getContext("2d"), z = 64; x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 512);
  x.font = `900 ${HN}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.globalCompositeOperation = "lighter";
  const buyuk = "*.:'^~-";
  for (let i = 0; i < 128; i++) {
    const cx = i % 16 * z + 32, cy = floor(i / 16) * z + 32;
    x.save(); x.beginPath(); x.rect(cx - 32, cy - 32, z, z); x.clip();
    if (i < KAR.length) {
      const g = x.createRadialGradient(cx, cy, 15, cx, cy, 29); g.addColorStop(0, "#0f0"); g.addColorStop(1, "#000");
      x.fillStyle = g; x.fillRect(cx - 32, cy - 32, z, z);
      x.fillStyle = x.strokeStyle = "#f00"; x.lineWidth = 2.5;
      const s = buyuk.includes(KAR[i]) ? 1.45 : 1, dy = KAR[i] === "*" ? 7 : KAR[i] === "^" ? 8 : KAR[i] === "." ? -12 : KAR[i] === "'" ? 12 : 2;
      x.translate(cx, cy); x.scale(s, s); x.fillText(KAR[i], 0, dy); x.strokeText(KAR[i], 0, dy);
    } else if (i === DISK) { x.fillStyle = "#ff0"; x.beginPath(); x.arc(cx, cy, 25, 0, TAU); x.fill(); }
    else if (i === KARE) { x.fillStyle = "#ff0"; x.fillRect(cx - 24, cy - 24, 48, 48); }
    else if (i === ISIK) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 31); g.addColorStop(0, "#f00"); g.addColorStop(.25, "#730000"); g.addColorStop(.55, "#260000"); g.addColorStop(1, "#000");
      x.fillStyle = g; x.fillRect(cx - 32, cy - 32, z, z);
    }
    x.restore();
  }
  return c;
}

/* ---------- Çizim listesi ---------- */
const EN = 11000, AL = 12; // x y boy hücre | r g b a | ek dolgu dönüş -
const ham = new Float32Array(EN * AL), sirali = new Float32Array(EN * AL), kova = new Uint16Array(EN), say = new Uint32Array(1026);
let nn = 0;
function koy(x, y, s, h, r, g, b, a, ek = 0, dol = 0, don = 0, der = 9) { // der: derinlik (büyük = önde)
  if (nn >= EN || a < .01 || s < .3) return;
  const i = nn * AL;
  ham[i] = x; ham[i + 1] = y; ham[i + 2] = s; ham[i + 3] = h; ham[i + 4] = r; ham[i + 5] = g; ham[i + 6] = b; ham[i + 7] = a;
  ham[i + 8] = ek; ham[i + 9] = dol; ham[i + 10] = don; kova[nn++] = clamp((der + 5) * 110, 0, 1023);
}
function sirala() {
  say.fill(0); for (let i = 0; i < nn; i++) say[kova[i] + 1]++;
  for (let i = 1; i < 1025; i++) say[i] += say[i - 1];
  for (let i = 0; i < nn; i++) { const k = say[kova[i]]++ * AL, j = i * AL; for (let q = 0; q < 11; q++) sirali[k + q] = ham[j + q]; }
}
function cizer(cv, zorla2d) {
  const at = atlas(), gl = !zorla2d && cv.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return cizer2d(cv, at);
  let pr, buf, u, sinir = 512;
  function hazirla() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec4 p,c,e;uniform vec3 u;varying vec4 vc;varying vec4 ve;varying vec2 vk;
      void main(){gl_Position=vec4(p.x/u.x*2.-1.,1.-p.y/u.y*2.,0.,1.);gl_PointSize=min(p.z*u.z,${1023}.);vc=c;
      ve=vec4(e.xy,cos(e.z),sin(e.z));vk=vec2(mod(p.w,16.),floor(p.w/16.));}`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec4 vc,ve;varying vec2 vk;uniform sampler2D t;
      void main(){vec2 q=gl_PointCoord-.5;q=vec2(q.x*ve.z+q.y*ve.w,q.y*ve.z-q.x*ve.w);if(max(abs(q.x),abs(q.y))>.49)discard;
      vec4 m=texture2D(t,(vk+q+.5)/vec2(16.,8.));float d=m.g*ve.y,a=max(m.r,d)*vc.a;
      vec3 k=vc.rgb*mix(1.,mix(.52,1.,m.r),step(.01,ve.y));gl_FragColor=vec4(k*a,a*(1.-ve.x));}`));
    gl.linkProgram(pr); gl.useProgram(pr); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, sirali.byteLength, gl.DYNAMIC_DRAW);
    ["p", "c", "e"].forEach((n, i) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, AL * 4, i * 16); });
    u = gl.getUniformLocation(pr, "u"); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    sinir = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  }
  hazirla();
  const kayip = (e) => e.preventDefault();
  cv.addEventListener("webglcontextlost", kayip); cv.addEventListener("webglcontextrestored", hazirla);
  return {
    tur: "webgl", get sinir() { return sinir; },
    ciz(w, h, d) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(u, w, h, d);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sirali.subarray(0, nn * AL)); gl.drawArrays(gl.POINTS, 0, nn);
    },
    birak() { cv.removeEventListener("webglcontextlost", kayip); cv.removeEventListener("webglcontextrestored", hazirla); const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }
  };
}
function cizer2d(cv, at) { // yedek: renkleri yuvarlayıp boyanmış küçük resimleri saklar
  const X = cv.getContext("2d"), px = at.getContext("2d").getImageData(0, 0, 1024, 512).data, bellek = new Map();
  function resim(h, r, g, b, dol) {
    const k = ((h * 16 + r) * 16 + g) * 16 * 2 + b * 2 + dol; let c = bellek.get(k); if (c) return c;
    if (bellek.size > 2500) bellek.clear();
    c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), im = x.createImageData(32, 32);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
      const o = ((floor(h / 16) * 64 + j * 2) * 1024 + h % 16 * 64 + i * 2) * 4, m = px[o] / 255, a = max(m, dol * px[o + 1] / 255), f = dol ? .52 + .48 * m : 1, q = (j * 32 + i) * 4;
      im.data[q] = r * 17 * f; im.data[q + 1] = g * 17 * f; im.data[q + 2] = b * 17 * f; im.data[q + 3] = a * 255;
    }
    x.putImageData(im, 0, 0); bellek.set(k, c); return c;
  }
  const y = (v) => Math.round(clamp(v) * 15);
  return {
    tur: "2d", sinir: 1023, birak() { bellek.clear(); },
    ciz(w, h, d) {
      X.setTransform(d, 0, 0, d, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = "source-over"; X.clearRect(0, 0, w, h); let ek = 0;
      for (let n = 0, i = 0; n < nn; n++, i += AL) {
        const L = sirali, s = L[i + 2], e = L[i + 8] > .5 ? 1 : 0, im = resim(L[i + 3], y(L[i + 4]), y(L[i + 5]), y(L[i + 6]), L[i + 9] > .5 ? 1 : 0);
        if (e !== ek) X.globalCompositeOperation = (ek = e) ? "lighter" : "source-over";
        X.globalAlpha = min(1, L[i + 7]); const t = L[i + 10];
        if (t) { X.translate(L[i], L[i + 1]); X.rotate(t); X.drawImage(im, -s / 2, -s / 2, s, s); X.setTransform(d, 0, 0, d, 0, 0); }
        else X.drawImage(im, L[i] - s / 2, L[i + 1] - s / 2, s, s);
      }
    }
  };
}

/* ---------- 3B yardımcıları: matris 3x4, satır düzeni ---------- */
const M = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
function carp(o, a, b) {
  for (let r = 0; r < 12; r += 4) { const x = a[r], y = a[r + 1], z = a[r + 2], t = a[r + 3];
    for (let c = 0; c < 4; c++) o[r + c] = x * b[c] + y * b[4 + c] + z * b[8 + c] + (c === 3 ? t : 0); }
  return o;
}
const G1 = M();
function euler(o, x, y, z, ax, ay, az) { // taşı * Ry * Rx * Rz
  const a = sin(ax), A = cos(ax), b = sin(ay), B = cos(ay), c = sin(az), C = cos(az);
  o[0] = B * C + b * a * c; o[1] = -B * c + b * a * C; o[2] = b * A; o[3] = x;
  o[4] = A * c; o[5] = A * C; o[6] = -a; o[7] = y;
  o[8] = -b * C + B * a * c; o[9] = b * c + B * a * C; o[10] = B * A; o[11] = z; return o;
}
const uygula = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
function cubuk(o, A, B) { // -y ekseni A'dan B'ye bakan kemik
  let yx = A[0] - B[0], yy = A[1] - B[1], yz = A[2] - B[2], l = Math.hypot(yx, yy, yz) || 1; yx /= l; yy /= l; yz /= l;
  let xx = yy * 1 + .0001, xy = -yx, xz = 0; // y × z
  l = Math.hypot(xx, xy) || 1; xx /= l; xy /= l;
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  o[0] = xx; o[1] = yx; o[2] = zx; o[3] = A[0]; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = A[1]; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = A[2];
}
function ik(A, H, a, b, px, py, pz) { // iki kemik: dirseği bul, ucu menzile kırp
  let dx = H[0] - A[0], dy = H[1] - A[1], dz = H[2] - A[2], l = Math.hypot(dx, dy, dz) || .001; const L = clamp(l, abs(a - b) + .02, a + b - .004);
  dx /= l; dy /= l; dz /= l; H = [A[0] + dx * L, A[1] + dy * L, A[2] + dz * L];
  const u = (a * a - b * b + L * L) / (2 * L), h = sqrt(max(0, a * a - u * u)), k = px * dx + py * dy + pz * dz;
  px -= k * dx; py -= k * dy; pz -= k * dz; l = Math.hypot(px, py, pz) || 1;
  return [[A[0] + dx * u + px / l * h, A[1] + dy * u + py / l * h, A[2] + dz * u + pz / l * h], H];
}

/* ---------- Nokta bulutu üretimi ---------- */
function Bulut() { return { x: [], y: [], z: [], a: [], b: [], c: [], k: [], r: [], h: [], s: [], n: 0 }; }
function nokta(B, k, x, y, z, a, b, c, renk, ch, s = 1) {
  const l = Math.hypot(a, b, c) || 1; B.x.push(x); B.y.push(y); B.z.push(z); B.a.push(a / l); B.b.push(b / l); B.c.push(c / l); B.k.push(k);
  B.r.push(typeof renk === "string" ? hex(renk) : renk); B.h.push(typeof ch === "number" ? ch : no(ch)); B.s.push(s); B.n++;
}
const sec = (s, i) => s[floor(rnd(i + 3.7) * s.length)];
function elips(B, k, cx, cy, cz, rx, ry, rz, d, f) { // f(ux,uy,uz,i) → [renk, karakter, boy] ya da null
  const n = Math.round(4 * PI * ((rx * ry) ** 1.6 / 3 + (rx * rz) ** 1.6 / 3 + (ry * rz) ** 1.6 / 3) ** (1 / 1.6) / (d * d));
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y), t = i * 2.39996, x = cos(t) * r, z = sin(t) * r, q = f(x, y, z, i); if (q) nokta(B, k, cx + x * rx, cy + y * ry, cz + z * rz, x / rx, y / ry, z / rz, q[0], q[1], q[2]); }
}
function boru(B, k, y0, r0, y1, r1, d, f, zk = 1, cx = 0, cz = 0) { // f(açı, v, satır, i)
  const L = abs(y1 - y0), sat = max(1, Math.round(L / (d * .92)));
  for (let j = 0; j <= sat; j++) { const v = j / sat, r = mix(r0, r1, v), m = max(3, Math.round(TAU * r / d));
    for (let i = 0; i < m; i++) { const t = (i + (j & 1) * .5) / m * TAU, q = f(t, v, j, i); if (q) nokta(B, k, cx + cos(t) * r, mix(y0, y1, v) + (q[3] || 0), cz + sin(t) * r * zk, cos(t), (r0 - r1) / L * Math.sign(y1 - y0), sin(t) / zk, q[0], q[1], q[2]); } }
}

/* ---------- Elf: 20 kemik ---------- */
const TEN = "#ffcfa3", TEN2 = "#f2a878", KREM = "#fff6e2", ALTIN = "#ffd257";
const TIP = [
  { ad: "Yıldız", bacak: .42, kalca: .075, govde: .34, gr: .128, etek: .2, kafa: .2, omuz: .15, kol: .165, sapka: [.2, .2, .19], sr: .185, ton: "#ff4d5a", ton2: "#c92e40", sap: "#2fd08c", sap2: "#1a9c67", cor: ["#38d996", "#fff6e2"], sac: "#e8792b", ay: "#2fae78" },
  { ad: "Diyez", bacak: .28, kalca: .115, govde: .35, gr: .195, etek: .265, kafa: .215, omuz: .205, kol: .165, sapka: [.14, .15, .15], sr: .2, ton: "#2fc486", ton2: "#1c8f60", sap: "#ff4d5a", sap2: "#c22c3d", cor: ["#ff4d5a", "#fff6e2"], sac: "#f3f1ea", ay: "#c9333f" }
];
function elfKur(s, sakalli) {
  const B = Bulut(), d = .036, RR = s.kafa;
  // gövde
  elips(B, 1, 0, s.govde * .48, 0, s.gr, s.govde * .56, s.gr * .86, d, (x, y, z, i) => y > .86 ? null : z > .35 && abs(x) < .16 && y > -.5 && i % 3 === 0 ? [ALTIN, "o", 1.05] : [y > .1 ? s.ton : s.ton2, sec("#%&#", i)]);
  // etek: zikzak uçlu
  boru(B, 0, .05, s.gr * .98, -.17, s.etek, d, (t, v) => { const z = abs(((t / TAU * 9) % 1) - .5) * 2; return v > .62 + z * .4 ? null : v > .4 + z * .36 ? [KREM, "*"] : [v < .5 ? s.ton2 : s.ton, "#"]; }, .9);
  boru(B, 0, .035, s.gr * 1.05, .085, s.gr * 1.05, d, (t) => abs(t - PI / 2) < .34 ? [ALTIN, "@", 1.2] : ["#7a4a22", "="], .9);
  // yaka: sivri uçlar
  boru(B, 1, s.govde * .98, s.gr * .5, s.govde * .74, s.gr * 1.12, d, (t, v) => v > .45 + abs(((t / TAU * 7) % 1) - .5) * 1.1 ? null : [s.sap, "+", 1.05], .9);
  // kafa
  elips(B, 2, 0, 0, 0, RR, RR * .94, RR * .92, d * .92, (x, y, z, i) => y > .62 ? null : [z < -.25 && y > -.75 ? s.sac : TEN, z < -.25 ? "/" : sec("%#&", i)]);
  elips(B, 2, 0, -.03, RR * .95, .034, .03, .034, .022, () => ["#ff9f7d", "@", 1.1]);
  for (const q of [-1, 1]) { // uzun sivri kulaklar
    for (let j = 0; j < 9; j++) { const v = j / 8, w = .062 * (1 - v) + .006, a = q * (RR * .86 + v * .185), y = -.01 + v * v * .1, z = -.01 - v * .05;
      for (let i = -1; i <= 1; i++) for (const n of [1, -1]) nokta(B, 2, a, y + i * w * .75, z + n * .012, q * .25, .15 * i, n, i || n < 0 ? TEN : TEN2, i ? "%" : "="); }
    // perçem
    for (let j = 0; j < 7; j++) nokta(B, 2, q * (RR * .3 + j * .018), RR * .56 - j * j * .0016, RR * .84 - j * .012, 0, .3, 1, s.sac, "/", 1.25);
  }
  if (sakalli) {
    elips(B, 2, 0, -.15, RR * .62, .15, .17, .085, d * .9, (x, y, z, i) => z < -.2 || y > .5 && abs(x) < .5 ? null : [y < -.4 ? "#dfe6ee" : s.sac, sec("&%$", i), 1.05]);
    for (const q of [-1, 1]) elips(B, 2, q * .055, -.068, RR * .97, .06, .024, .03, .026, () => ["#ffffff", "~", 1.15]);
  } else for (const q of [-1, 1]) { // örgüler
    const k = q < 0 ? 18 : 19;
    for (let j = 0; j < 4; j++) elips(B, k, 0, -.035 - j * .056, 0, .04 - j * .004, .037, .036, .027, (x, y, z, i) => [j & 1 ? "#ff9a47" : s.sac, "X"]);
    elips(B, k, 0, -.255, 0, .024, .04, .024, .024, () => [s.sap, "*", 1.2]);
  }
  // şapka: kıvrılan üç bölüm, tüylü bant
  const S = s.sapka, sr = s.sr, r1 = sr * .72, r2 = sr * .42;
  const sf = (t, v, j, i) => [(j % 4 === 2) ? s.sap2 : s.sap, sec("#=%", i * 7 + j)];
  boru(B, 3, 0, sr, S[0], r1, d, sf); boru(B, 4, 0, r1, S[1], r2, d, sf); boru(B, 5, 0, r2, S[2], .022, d, sf);
  for (let j = 0; j < 3; j++) { const m = Math.round(TAU * sr / .03); for (let i = 0; i < m; i++) { const t = (i + j * .5) / m * TAU, u = (j - 1) * .9; nokta(B, 3, cos(t) * (sr + .012 + cos(u) * .018), (j - 1) * .03 + .004, sin(t) * (sr + .012 + cos(u) * .018), cos(t), u * .7, sin(t), KREM, "*", 1.35); } }
  elips(B, 5, 0, S[2] + .035, 0, .043, .043, .043, .026, (x, y) => [abs(y) < .2 ? "#fff3c4" : ALTIN, "@", 1.05]);
  // kollar ve eldivenler
  for (const [u, f, h] of [[6, 7, 8], [9, 10, 11]]) {
    boru(B, u, .02, .055, -s.kol, .05, d, (t, v, j, i) => [s.ton, sec("#%", i + j)]);
    boru(B, f, 0, .05, -s.kol + .035, .045, d, () => [s.ton2, "#"]);
    boru(B, f, -s.kol + .05, .058, -s.kol + .015, .06, .03, () => [KREM, "*", 1.3]);
    elips(B, h, 0, -.03, 0, .046, .055, .046, .03, (x, y, z, i) => [s.sap, "@"]); elips(B, h, 0, -.005, .045, .02, .03, .022, .024, () => [s.sap, "o"]);
  }
  // bacaklar ve kıvrık ayakkabılar
  const b2 = s.bacak / 2;
  for (const [u, f, h] of [[12, 13, 14], [15, 16, 17]]) {
    const cz = (o) => (t, v, j) => [s.cor[(j + o) >> 1 & 1], "="];
    boru(B, u, 0, .056, -b2, .05, .031, cz(0)); boru(B, f, 0, .05, -b2, .042, .031, cz(2));
    elips(B, h, 0, .022, .045, .058, .048, .105, .031, (x, y, z, i) => [y < -.55 ? "#7a4a22" : s.ay, sec("#%", i)]);
    for (let j = 0; j < 8; j++) { const t = j / 7 * 3.6, r = .042, m = j > 5 ? 3 : 5; for (let i = 0; i < m; i++) { const q = i / m * TAU, w = .03 * (1 - j / 10), a = t - PI / 2; nokta(B, h, cos(q) * w, .06 + sin(a) * r + sin(q) * sin(a) * w, .145 + cos(a) * r + sin(q) * cos(a) * w, cos(q), sin(q) * sin(a), sin(q) * cos(a), s.ay, "%"); } }
    elips(B, h, 0, .085, .115, .02, .02, .02, .022, () => [ALTIN, "@", 1.15]);
    boru(B, h, .055, .052, .085, .058, .03, () => [KREM, "*", 1.2]);
  }
  return B;
}
/* Duruş: kök, gövde, kafa, eller (göğüs uzayı), ayaklar (kök uzayı) */
const P = { y: 0, don: 1, yat: 2, eg: 3, bur: 4, ky: 5, kp: 6, kr: 7, lx: 8, ly: 9, lz: 10, rx: 11, ry: 12, rz: 13, lax: 14, lay: 15, laz: 16, rax: 17, ray: 18, raz: 19, lap: 20, rap: 21, n: 22 };
function Elf(i) {
  const s = TIP[i], yon = i ? -1 : 1, B = elfKur(s, i === 1), K = Array.from({ length: 20 }, M), G = M(), q = new Float32Array(P.n), h = new Float32Array(P.n);
  const e = { s, B, K, q, h, yon, x: 0, z: 0, olcek: i ? 1.04 : 1, el: [0, 0, 0], agiz: ")", goz: "o", ruzgar: [0, 0], onx: 0, ony: 0, ilk: true, isikR: hex(ALTIN), sw: 0, sv: 0 };
  e.otur = function (dt, hiz) {
    const k = e.ilk ? 1 : 1 - Math.exp(-dt * hiz); for (let a = 0; a < P.n; a++) q[a] += (h[a] - q[a]) * k; e.ilk = false;
    const kok = G; euler(kok, e.x, q[P.y] + s.bacak + .05, e.z, 0, q[P.don], 0); for (let a = 0; a < 3; a++) { kok[a] *= e.olcek; kok[4 + a] *= e.olcek; kok[8 + a] *= e.olcek; } kok[7] *= e.olcek;
    carp(K[0], kok, euler(G1, 0, 0, 0, q[P.eg] * .35, q[P.bur] * .4, q[P.yat] * .4));
    carp(K[1], K[0], euler(G1, 0, .06, 0, q[P.eg], q[P.bur], q[P.yat]));
    carp(K[2], K[1], euler(G1, 0, s.govde + s.kafa * .72, .015, q[P.kp], q[P.ky], q[P.kr]));
    // şapka yayı: kafa hareketinden geri kalır
    const hx = K[2][3], hy = K[2][7]; if (dt > 0) { const vx = (hx - e.onx) / dt, vy = (hy - e.ony) / dt; e.sv += (-e.sw * 90 - e.sv * 9 - clamp(vx, -3, 3) * 9 + clamp(vy, -3, 3) * 5) * dt; e.sw = clamp(e.sw + e.sv * dt, -.8, .8); } e.onx = hx; e.ony = hy;
    const w = e.sw, yan = yon * .42; // uç dışa ve arkaya düşer
    carp(K[3], K[2], euler(G1, 0, s.kafa * .52, -.012, -.12, 0, yan * .2 + w * .15));
    carp(K[4], K[3], euler(G1, 0, s.sapka[0], 0, -.1, 0, yan * .6 + w * .5));
    carp(K[5], K[4], euler(G1, 0, s.sapka[1], 0, -.05, 0, yan * 1.25 + w * .9));
    for (const [n, o] of [[18, -1], [19, 1]]) carp(K[n], K[2], euler(G1, o * s.kafa * .86, -.09, .035, -.08, 0, o * .22 + w * .5 - q[P.kr]));
    for (const [u, o, a] of [[6, -1, P.lx], [9, 1, P.rx]]) {
      const A = [o * s.omuz, s.govde * .8, 0], r = ik(A, [q[a], q[a + 1], q[a + 2]], s.kol, s.kol, o * .8, -.7, -.45);
      cubuk(G1, A, r[0]); carp(K[u], K[1], G1); cubuk(G1, r[0], r[1]); carp(K[u + 1], K[1], G1); G1[3] = r[1][0]; G1[7] = r[1][1]; G1[11] = r[1][2]; carp(K[u + 2], K[1], G1);
    }
    for (const [u, o, a, p] of [[12, -1, P.lax, P.lap], [15, 1, P.rax, P.rap]]) {
      const A = [o * s.kalca, 0, 0], r = ik(A, [q[a], q[a + 1] - s.bacak - q[P.y], q[a + 2]], s.bacak / 2 + .012, s.bacak / 2 + .012, o * .3, 0, 1);
      cubuk(G1, A, r[0]); carp(K[u], kok, G1); cubuk(G1, r[0], r[1]); carp(K[u + 1], kok, G1); carp(K[u + 2], kok, euler(G1, r[1][0], r[1][1] - .02, r[1][2], q[p], o * .42, 0));
    }
  };
  return e;
}
function durus(e, S, t, dt) { // sahne durumuna göre hedef duruş
  const h = e.h, s = e.s, y = e.yon, i = y > 0 ? 0 : 1, a = S.asama, T = S.t, dans = S.tempo > 1; let hiz = 9;
  const el = (sol, x, yy, z) => { const k = sol ? P.lx : P.rx; h[k] = x; h[k + 1] = yy; h[k + 2] = z; };
  const ayak = (sol, x, yy, z, p = 0) => { const k = sol ? P.lax : P.rax; h[k] = x; h[k + 1] = yy; h[k + 2] = z; h[sol ? P.lap : P.rap] = p; };
  h.fill(0); const g = s.govde, o = s.omuz, ic = y > 0 ? 0 : 1; // ic: kutuya yakın el (sağdaki elfte sol)
  h[P.don] = y * .28; ayak(1, -s.kalca * 1.25, 0, 0); ayak(0, s.kalca * 1.25, 0, 0);
  el(1, -o - .11, g * .1, .07); el(0, o + .11, g * .1, .07);
  const nef = sin(t * 2.1 + i * 2); h[P.y] = nef * .006 - .012; h[P.eg] = nef * .012; e.agiz = ")"; e.goz = (t * .37 + i * .43) % 1 < .035 ? "-" : "o";
  const salla = (n) => { el(ic, (ic ? -1 : 1) * (o + .16), g + .26 + abs(sin(t * n)) * .02, .08); const k = ic ? P.lx : P.rx; h[k] += sin(t * n) * .07; };
  if (dans && a !== "cekiliyor") {
    hiz = 18; const dt2 = S.dans, b = dt2 * PI / ADIM + (i ? PI : 0), z = abs(sin(b)), n = floor(dt2 / ADIM), tur = floor(n / 8) % 2, f = dt2 / ADIM / 8 % 1;
    h[P.y] = z * .13 - .03; h[P.yat] = sin(b) * .13; h[P.kr] = -sin(b) * .2; e.agiz = "D"; e.goz = n % 4 === 3 ? "^" : "o";
    h[P.don] = tur && f < .5 ? y * .2 + y * io(f * 2) * TAU : y * .2 + sin(b * .5) * .3; if (tur && f < .5) hiz = 30; else if (tur && f < .56 && e.q[P.don] * y > 5) e.q[P.don] -= y * TAU;
    el(1, -o - .16, g * .75 + sin(b) * .3, .1); el(0, o + .16, g * .75 - sin(b) * .3, .1);
    const tek = sin(b) > 0; ayak(1, -s.kalca * 1.5, tek ? z * .16 : 0, tek ? z * .16 : 0, tek ? -.5 * z : 0); ayak(0, s.kalca * 1.5, tek ? 0 : z * .16, tek ? 0 : z * .16, tek ? 0 : -.5 * z);
  } else if (a === "sec") {
    const c = (t + i * 3.7) % 9;
    h[P.ky] = c < 2 ? y * .55 : c < 4 ? -y * .25 : 0; h[P.kr] = sin(t * .8 + i) * .05; h[P.yat] = sin(t * .9 + i * 2) * .025;
    if (S.troll > 0) { kis(); }
    else if (S.selam > 0) { salla(11); e.agiz = "D"; e.goz = "^"; h[P.kr] = y * .14; h[P.y] = abs(sin(t * 7)) * .05; }
    else if (c > 6.6 && c < 8.2) { if (i) { el(0, .05, g * .55, s.gr + .06); el(1, -.05, g * .5, s.gr + .06); h[P.kp] = .12; } else { h[P.lap] = 0; ayak(0, s.kalca * 1.3, abs(sin(t * 8)) * .02, .06, -abs(sin(t * 8)) * .5); el(1, -o - .02, g * .12, .02); el(0, o + .02, g * .12, .02); } }
  } else if (a === "cekiliyor") {
    hiz = 22; const u = S.atis[i]; // 0 geril, .35 fırlat, 1 topla
    const yy = u < .35 ? io(u / .35) : 0, at = u < .35 ? 0 : 1 - io((u - .35) / .65);
    h[P.don] = y * .5; h[P.bur] = -y * yy * .5 + y * at * .38; h[P.eg] = -.1 * yy + at * .28; h[P.y] = yy * .035 - at * .035; e.agiz = u < .35 ? "o" : "D"; e.goz = u > .3 && u < .6 ? "^" : "o"; h[P.ky] = y * .12;
    const d = ic ? -1 : 1; // atan el, yere yakın toplayan öbür el
    el(ic, d * (o + .06), u < .35 ? mix(g * .4, g + .27, yy) : mix(g * .4, g * .95, at), u < .35 ? mix(.12, -.12, yy) : mix(.12, .32, at));
    el(!ic, -d * (o + .06), g * .15 + at * .1, .16); ayak(ic, d * s.kalca * 1.3, 0, .1); ayak(!ic, -d * s.kalca * 1.4, yy * .04, -.08, yy * .4);
  } else if (a === "hazir") {
    if (i === 0) { h[P.don] = y * .22; el(1, -.02, g - .045, s.kafa + .05); el(0, o + .02, g * .13, .02); h[P.kr] = .1; e.agiz = "-"; e.goz = t % 3.1 < 1.1 ? "-" : "o"; h[P.eg] = .04; } // şşşt
    else { h[P.don] = y * .62; h[P.eg] = .2; h[P.ky] = y * .1; h[P.kp] = .12; h[P.y] = -.03 + abs(sin(t * 3)) * .02; el(1, -.07, g * .6, s.gr + .1); el(0, .07, g * .6, s.gr + .1); e.agiz = "o"; } // merakla eğilir
  } else {
    const son = S.bit, trl = S.kayit && S.kayit.troll;
    if (T < son) { // merak: yukarı bakar
      const urk = T > .4 && T < .95; h[P.don] = y * .5; h[P.kp] = -.3; h[P.eg] = urk ? -.22 : -.06; h[P.y] = urk ? .08 : 0; e.agiz = "O"; e.goz = "O"; hiz = urk ? 20 : 9;
      if (urk) { el(1, -o - .2, g * 1.1, .14); el(0, o + .2, g * 1.1, .14); } else { el(1, -.09, g * .92, s.gr + .08); el(0, .09, g * .92, s.gr + .08); }
      if (trl && T > S.kayit.dus) kis();
    } else if (trl) kis();
    else if (T < son + 7) { hiz = 20; const b = (t * 2.4 + i * .5) % 1, z = 4 * b * (1 - b); h[P.y] = z * .2 - (b < .12 || b > .9 ? .05 : 0); const w = sin(t * 15) * .04; el(1, -o - .12 - w, g + .27, .06); el(0, o + .12 + w, g + .27, .06); ayak(1, -s.kalca * 1.6, z * .2, -z * .06, z * .5); ayak(0, s.kalca * 1.6, z * .2, -z * .06, z * .5); h[P.kp] = -.1; e.agiz = "D"; e.goz = "^"; }
    else { h[P.kr] = sin(t * 2 + i) * .12; h[P.yat] = sin(t * 2 + i) * .06; e.agiz = "D"; e.goz = t % 2.6 < 1.3 ? "^" : "o"; if (t % 6 < 2) salla(9); }
  }
  function kis() { // kıs kıs: el ağızda, omuzlar titrer
    hiz = 20; const z = abs(sin(t * 17 + i)); h[P.don] = y * .3; h[P.y] = -.05 + z * .028; h[P.eg] = .17; h[P.kp] = .1; h[P.kr] = y * (.16 + sin(t * 2.3) * .06); e.agiz = "D"; e.goz = "^";
    if (i) { el(1, -.12, g * .22, s.gr + .06); el(0, .12, g * .22, s.gr + .06); h[P.eg] = .02 + z * .08; h[P.kp] = -.12; } else { el(1, -.055, g + .06, s.kafa + .06); el(0, .15 + z * .02, g * .2, s.gr + .05); }
  }
  e.otur(dt, hiz);
}

const LAMBA = ["#ff4d5a", "#f5c84c", "#38d996", "#60a5fa", "#f472b6"].map(hex);
/* ---------- Durağan parçalar ---------- */
function kutuNoktalari(B, w, h, d, f, x0 = 0, y0 = 0, z0 = 0, don = 0, ad = .042) { // dört yan + üst
  const c = cos(don), s = sin(don), ek = (x, y, z, a, b, n, u, v, yuz) => { const q = f(u, v, yuz, B.n); if (q) nokta(B, 0, x0 + x * c + z * s, y0 + y, z0 - x * s + z * c, a * c + n * s, b, -a * s + n * c, q[0], q[1], q[2]); };
  const nx = Math.round(w / ad), ny = Math.round(h / ad), nz = Math.round(d / ad);
  for (let j = 0; j <= ny; j++) { const v = j / ny; for (let i = 0; i < nx; i++) { const u = (i + .5) / nx - .5; ek(u * w, v * h, d / 2, 0, 0, 1, u, v, 0); ek(u * w, v * h, -d / 2, 0, 0, -1, u, v, 1); } for (let i = 0; i < nz; i++) { const u = (i + .5) / nz - .5; ek(w / 2, v * h, u * d, 1, 0, 0, u, v, 2); ek(-w / 2, v * h, u * d, -1, 0, 0, u, v, 3); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = (i + .5) / nx - .5, v = (j + .5) / nz - .5; ek(u * w, h, v * d, 0, 1, 0, u, v, 4); }
}
function kutuKur() { // başrol: harflerden örülü krem kutu, kırmızı kurdele, altın mühür
  const B = Bulut(), kr = "#ff4557", f = (u, v, y, i) => abs(u) < .1 || y === 4 && abs(v) < .1 ? [kr, "#", 1.05] : [i % 7 ? "#ffe9c2" : "#f5c84c", H0 + floor(rnd(i) * HARF.length), 1];
  kutuNoktalari(B, .62, .4, .62, f); kutuNoktalari(B, .7, .13, .7, f, 0, .4);
  for (const q of [-1, 1]) for (let j = 0; j < 16; j++) { const t = j / 16 * TAU, x = q * (.13 + cos(t) * .115), y = .625 + sin(t) * .075 + q * x * .25; for (let i = -1; i <= 1; i++) nokta(B, 0, x, y, i * .038, cos(t) * q, sin(t), i * .8 + .3, i ? "#e02f43" : "#ff6a76", "#", 1.1); }
  elips(B, 0, 0, .6, 0, .052, .05, .055, .032, () => ["#ff7a84", "@"]);
  elips(B, 0, 0, .235, .325, .105, .105, .035, .034, (x, y, z) => z < -.1 ? null : [x * x + y * y > .55 ? "#e0a92c" : "#ffdc70", x * x + y * y > .55 ? "*" : "%", 1.05]);
  B.sira = B.y.map((y, i) => clamp((y / .72) * .86 + rnd(i + 5) * .14)); return B;
}
function sahneKur() {
  const B = Bulut(), sis = (c, k) => { const a = hex(c), b = [.045, .09, .17]; return a.map((v, i) => mix(b[i], v, k)); };
  // kızak
  const z0 = -1.15;
  for (const z of [z0 + .36, z0 - .36]) { for (let i = 0; i < 80; i++) { const u = i / 79, q = u > .82 ? (u - .82) / .18 * 4.3 : 0; const x = q ? .98 + sin(q) * .2 : mix(-1.15, .98, u / .82), y = q ? .24 - cos(q) * .2 : .04; for (let k = 0; k < 2; k++) nokta(B, 0, x, y + k * .035, z, 0, .5, 1, sis(ALTIN, .8), "=", 1.15); } for (const x of [-.7, 0, .6]) for (let j = 0; j < 5; j++) nokta(B, 0, x, .08 + j * .04, z, 0, 0, 1, sis("#8f6b3e", .9), "#", 1.1); }
  for (const [z, n] of [[z0 + .38, 1], [z0 - .38, -1]]) for (let x = -1.05; x <= 1.02; x += .046) { const u = (x + 1.05) / 2.07, ust = .52 + .42 * max(0, .32 - u) * 2.4 + .5 * max(0, u - .8); for (let y = .24 + .3 * max(0, u - .85); y <= ust; y += .046) nokta(B, 0, x, y, z, 0, .1, n, sis(y > ust - .05 ? ALTIN : "#d02c40", .82), y > ust - .05 ? "*" : "#", 1.05); }
  // hediye dağı
  const renk = [["#4b8df0", "#fff3c4"], ["#f06bb0", "#fff3c4"], ["#2fbf83", "#ff4d5a"], ["#f5c84c", "#c92e40"], ["#8f6cf0", "#fff3c4"], ["#e8435a", "#f8ebcf"]];
  [[-.62, .4, -.05, .42, .38, 0, .3], [-.1, .4, .02, .46, .44, 3, -.2], [.46, .4, 0, .44, .36, 1, .25], [-.36, .78, 0, .38, .36, 2, -.35], [.2, .84, -.02, .4, .34, 0, .3], [-.06, 1.16, -.02, .32, .3, 5, .5], [.62, .76, -.05, .26, .24, 4, -.3], [-.8, .78, -.1, .24, .26, 3, .1]].forEach(([x, y, z, w, h, r, don]) =>
    kutuNoktalari(B, w, h, w, (u, v, yy, i) => abs(u) < .11 || yy === 4 && abs(v) < .11 ? [sis(renk[r][1], .85), "#"] : [sis(renk[r][0], .78), sec("#%=&", i)], x, y, z0 + z, don, .05));
  // çamlar
  for (const [x, z, s] of [[-1.75, -1.7, 1.75], [1.8, -1.9, 1.95], [-2.7, -1.2, 1.5], [2.75, -1.1, 1.35], [-3.6, -2, 2], [3.7, -2.1, 1.8]]) for (let i = 0; i < 330; i++) {
    const y = .06 + .94 * (1 - sqrt(1 - rnd(i + s * 91) * .985)), f = ((1 - y) * 6) % 1, r = (1 - y) * .4 * (.58 + .42 * f) + .01, a = i * 2.39996, k = rnd(i * 3 + s) > .93;
    nokta(B, k ? 1 : 0, x + cos(a) * r * s, y * s, z + sin(a) * r * s, cos(a), .35, sin(a), k ? hex(["#ff4d5a", "#f5c84c", "#60a5fa"][i % 3]) : sis(f > .6 && rnd(i + 7) > .4 ? "#dcebff" : f > .5 ? "#4fd3a0" : "#1f7a4d", .62), k ? "@" : f > .6 ? "*" : sec("+=*#%&", i), 1.75); }
  return B;
}
const zemin = (() => { const a = []; for (let i = 0; i < 620; i++) { const z = -3.2 + rnd(i + 11) ** .8 * 5.2; a.push([(rnd(i + 5) - .5) * (z < -1 ? 9 : 6.4), z, no(".:*."[i & 3]), .5 + rnd(i + 21) * .5, rnd(i + 31) * TAU]); } return a; })();

/* ---------- Ad yazısı: harfleri hücrelere örnekler, satıra böler ---------- */
let ornekC = null; const harfBellek = new Map();
function harfNok(ch, fs, g) { // merkez etrafında [x,y,...]
  const k = ch + fs + "|" + g; if (harfBellek.has(k)) return harfBellek.get(k);
  if (!ornekC) { const c = document.createElement("canvas"); c.width = 240; c.height = 320; ornekC = c.getContext("2d", { willReadFrequently: true }); }
  const X = ornekC, w = Math.ceil(fs * .7), h = Math.ceil(fs * 1.35); X.clearRect(0, 0, w, h); X.font = `900 ${fs}px ${FONT}`; X.textAlign = "center"; X.textBaseline = "alphabetic"; X.fillStyle = X.strokeStyle = "#fff"; X.lineWidth = fs * .045; X.lineJoin = "round";
  // Üst işaretler elle konur: örneklemede gövdeye yapışıp İ'yi t gibi göstermesin
  const ust = { "İ": "I", "Ö": "O", "Ü": "U", "Ğ": "G" }[ch], c2 = ust || ch; X.fillText(c2, w / 2, fs * .98); X.strokeText(c2, w / 2, fs * .98);
  if (ust) { const q = max(g * 2, fs * .13), y = fs * .98 - X.measureText("I").actualBoundingBoxAscent - max(g * 2.1, fs * .1) - q / 2; for (const k of ch === "İ" ? [0] : ch === "Ğ" ? [-1, 0, 1] : [-.95, .95]) X.fillRect(w / 2 + k * q - q / 2, y - q / 2 + (ch === "Ğ" && k ? -q * .45 : 0), q, q); }
  const d = X.getImageData(0, 0, w, h).data, a = []; for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) if (d[(floor(y) * w + floor(x)) * 4 + 3] > 110) a.push(x - w / 2, y - fs * .66);
  if (harfBellek.size > 400) harfBellek.clear(); harfBellek.set(k, a); return a;
}
function yerlestir(ad, W, H, tavan) { // → {fs,g,yuva:[{ch,x,y}]}
  const ks = ad.split(" ").filter(Boolean), aday = [];
  const ekle = (sat, ceza) => { const n = max(...sat.map((x) => [...x].length)); aday.push({ sat, p: min(W / (n * .62), H / (sat.length * 1.12), tavan) * ceza, fs: floor(min(W / (n * .62), H / (sat.length * 1.12), tavan)) }); };
  ekle([ks.join(" ")], 1);
  for (let m = 1; m < 1 << min(6, ks.length - 1); m++) { const s = [ks[0]]; for (let i = 1; i < ks.length; i++) if (m >> (i - 1) & 1) s.push(ks[i]); else s[s.length - 1] += " " + ks[i]; if (s.length < 4) ekle(s, 1); }
  if (ks.some((k) => [...k].length > 13)) { const s = []; for (const k of ks) { const h = [...k]; if (h.length > 13) { const o = Math.ceil(h.length / 2); s.push(h.slice(0, o).join("") + "-", h.slice(o).join("")); } else s.push(k); } ekle(s, .85); }
  const b = aday.sort((x, y) => y.p - x.p)[0], fs = b.fs, g = Math.round(max(3, fs / 15.5) * 4) / 4, yuva = [];
  b.sat.forEach((s, r) => { const h = [...s]; h.forEach((ch, i) => { if (ch !== " ") yuva.push({ ch, x: (i - (h.length - 1) / 2) * fs * .62, y: (r - (b.sat.length - 1) / 2) * fs * 1.12 }); }); });
  return { fs, g, yuva };
}

/* ---------- Tema ---------- */
const CSS = `
.ckl-2{position:relative;font-family:${FONT};color:#e6edf7;width:100%;max-width:720px;margin:0 auto;font-size:15px;line-height:1.45;-webkit-tap-highlight-color:transparent}
.ckl-2 *{box-sizing:border-box;margin:0;padding:0;font-family:inherit}
.ckl-2 canvas{position:absolute;top:0;pointer-events:none;-webkit-mask-image:linear-gradient(#0000,#000 5%,#000 88%,#0000);mask-image:linear-gradient(#0000,#000 5%,#000 88%,#0000)}
.ckl-2 .sahne{position:relative;display:flex;flex-direction:column;padding:0 14px 10px}
.ckl-2 .ust{display:flex;align-items:center;justify-content:space-between;gap:8px;position:relative}
.ckl-2 h1{font-size:clamp(19px,5.6vw,28px);line-height:1.1;color:#f5c84c;text-shadow:0 0 18px #f5c84c55;letter-spacing:-.02em}
.ckl-2 .jingle{min-width:98px}
.ckl-2 .bos{flex:1;min-height:250px}
.ckl-2 .panel{position:relative;z-index:1;display:flex;flex-direction:column;gap:10px;align-items:stretch;width:100%;max-width:520px;margin:0 auto}
.ckl-2 .panel::before{content:"";position:absolute;inset:-26px -14px -10px;background:radial-gradient(closest-side,#04070ef2 55%,#04070e00);z-index:-1;pointer-events:none}
.ckl-2 .mesaj{text-align:center;min-height:22px;text-wrap:balance;text-shadow:0 1px 6px #04070e}
.ckl-2 .sonuc{text-align:center;font-size:17px;font-weight:700;color:#ffe9a8;overflow-wrap:anywhere}
.ckl-2 .saka{text-align:center;color:#f8ebcf;text-wrap:balance}
.ckl-2 button,.ckl-2 input{min-height:44px;font-size:15px;font-weight:700;border-radius:4px;border:1px solid #8fa1b866;background:#0c1626e6;color:#e6edf7;padding:8px 12px;cursor:pointer}
.ckl-2 input{font-size:16px;cursor:text;min-width:0;flex:1}
.ckl-2 input::placeholder{color:#9fb0c6;opacity:1}
.ckl-2 button:focus-visible,.ckl-2 input:focus-visible,.ckl-2 summary:focus-visible{outline:3px solid #fff;outline-offset:2px}
.ckl-2 .kisiler{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;max-height:172px;overflow-y:auto;padding:3px;scrollbar-width:thin;scrollbar-color:#8f6b3e #0000}
.ckl-2 .kisiler button{padding:6px 12px;max-width:100%;overflow-wrap:anywhere}
.ckl-2 .kisiler button[aria-pressed=true]{background:#f5c84c;color:#1a1204;border-color:#fff3c4;box-shadow:0 0 18px #f5c84c66}
.ckl-2 .kisiler .cekti{color:#8fe3bf;border-color:#38d99666;background:#0b221be6}
.ckl-2 .ana{min-height:54px;font-size:18px;background:#f5c84c;color:#1a1204;border:0;box-shadow:0 0 0 1px #fff3c4 inset,0 6px 26px #f5c84c40}
.ckl-2 .ana:active{transform:translateY(2px)}
.ckl-2 .ana:disabled,.ckl-2 .ana[aria-disabled=true]{background:#1a2536;color:#b4c2d6;box-shadow:0 0 0 1px #8fa1b855 inset;cursor:default}
.ckl-2 .ana.koyu{background:#0c1626e6;color:#ffe9a8;box-shadow:0 0 0 1px #f5c84c99 inset}
.ckl-2 .alt{position:relative;padding:4px 14px 22px;max-width:548px;margin:0 auto}
.ckl-2 summary{min-height:44px;display:flex;align-items:center;gap:10px;cursor:pointer;color:#c6d2e2;list-style:none}
.ckl-2 summary::-webkit-details-marker{display:none}
.ckl-2 summary::before{content:"+";color:#f5c84c;font-weight:700;font-size:20px}
.ckl-2 details[open] summary::before{content:"-"}
.ckl-2 .liste{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0 18px;max-height:300px;overflow-y:auto;margin:8px 0}
.ckl-2 .liste li{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #8fa1b833;overflow-wrap:anywhere;min-width:0}
.ckl-2 .liste button{border:0;background:none;color:#ff9aa2;min-width:44px;flex:none}
.ckl-2 form{display:flex;gap:8px;margin:6px 0 10px}
.ckl-2 .dip{display:flex;align-items:center;justify-content:space-between;color:#9fb0c6;font-size:14px}
.ckl-2 .dip button{border:0;background:none;color:#8595ac;min-width:52px;font-size:14px}
.ckl-2 [hidden]{display:none!important}
@media (max-height:700px){.ckl-2 .bos{min-height:210px}.ckl-2 .kisiler{max-height:106px}}`;

function kur(kok, m) {
  const el = (t, s, y, ...c) => { const e = document.createElement(t); if (s) e.className = s; if (y != null) e.textContent = y; e.append(...c); return e; };
  const dug = (s, y, f) => { const b = el("button", s, y); b.type = "button"; b.onclick = f; return b; };
  const sakin = matchMedia("(prefers-reduced-motion: reduce)");
  const stil = el("style", "", CSS), cv = el("canvas"); cv.setAttribute("aria-hidden", "true");
  const jingle = dug("jingle", "♪ Jingle", () => { m.jingle(); uyan(); });
  const bos = el("div", "bos"), mesaj = el("p", "mesaj"), sonuc = el("p", "sonuc"), saka = el("p", "saka"), kisiler = el("div", "kisiler"), ana = dug("ana", "", basAna), iki = dug("", "", () => m.sonraki());
  mesaj.setAttribute("role", "status"); sonuc.setAttribute("aria-live", "assertive"); kisiler.setAttribute("role", "group"); kisiler.setAttribute("aria-label", "Sen kimsin?");
  const panel = el("div", "panel", null, mesaj, sonuc, saka, kisiler, ana, iki);
  const sahne = el("div", "sahne", null, el("header", "ust", null, el("h1", "", "Yılbaşı Çekilişi"), jingle), bos, panel);
  const ozet = el("summary"), liste = el("ul", "liste"), gir = el("input"), form = el("form", "", null, gir, el("button", "", "Ekle"));
  gir.maxLength = 40; gir.placeholder = "İsim ekle"; gir.setAttribute("aria-label", "İsim ekle"); gir.autocomplete = "off"; gir.enterKeyHint = "done";
  form.onsubmit = (e) => { e.preventDefault(); if (m.ekle(gir.value)) gir.value = ""; };
  const troll = dug("troll", "", () => m.troll());
  const det = el("details", "", null, ozet, form, liste, dug("", "Çekilişi sıfırla", () => m.sifirla()));
  const alt = el("div", "alt", null, det, el("div", "dip", null, el("span", "", "v3.0"), troll));
  const kutu = el("div", "ckl-2", null, stil, cv, sahne, alt); kok.append(kutu);

  let D = m.durum, W = 0, H = 0, dpr = 1, ustY = 60, altY = 400, hAltY = 400, gecY = 0, S0 = 100, raf = 0, bitti = false, once = 0, saat = 0, yavas = 0, kisik = false;
  const elfler = [Elf(0), Elf(1)], kup = kutuKur(), dekor = sahneKur(), N = kup.n;
  const S = { asama: D.asama, t: 0, bit: 0, kayit: null, tempo: 1, atis: [1, 1], selam: 0, troll: 0, hiz: 1, isik: 0, kutuA: 0, olcek: 1, parla: 0, sars: 0, tel: 0, dans: 0 };
  let ciz = cizer(cv, kutu.ownerDocument.defaultView.__ckl2d), parca = [], ucan = null, toz = [];

  /* ---- yerleşim ---- */
  let sonW = 0, sonIH = 0, tavanDpr = 2;
  function olc(zor) {
    const iw = document.documentElement.clientWidth, ih = innerHeight; if (!zor && iw === sonW && abs(ih - sonIH) < 130) return; sonW = iw; sonIH = ih;
    const r = kutu.getBoundingClientRect(), ust = r.top + scrollY;
    sahne.style.minHeight = clamp(ih - ust - 6, 540, 860) + "px";
    W = min(iw, 1240); H = clamp(ih - ust, 560, 900) + 40; dpr = min(devicePixelRatio || 1, tavanDpr);
    cv.style.width = W + "px"; cv.style.height = H + "px"; cv.style.left = (iw - W) / 2 - r.left + "px"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    panelOlc(); altY = hAltY; if (S.kayit) hedefKur(); 
    if (sakin.matches) tekKare();
  }
  function panelOlc() { ustY = bos.offsetTop + sahne.offsetTop; hAltY = panel.offsetTop + sahne.offsetTop - 10; }

  /* ---- arayüz ---- */
  let bitZ = 0; // sonuç göründüğü an; art arda dokunuş sonucu yanlışlıkla kapatmasın
  function basAna() {
    if (herkes()) m.sifirla(); else if (D.asama === "sec") m.cek(sakin.matches ? 700 : CEKIM);
    else if (D.asama === "hazir") m.ac();
    else if (D.asama === "acildi") { if (S.t < S.bit) atla(); else if (performance.now() - bitZ > 700) m.sonraki(); }
  }
  const herkes = () => D.asama === "sec" && !D.kisi && D.isimler.length > 1 && D.cekenler.length === D.isimler.length; // tur bitti
  const atla = () => { S.hiz = S.hiz > 1 ? 40 : 5; };
  const goster = (e, v) => { e.hidden = !v; };
  function yaz() {
    const a = D.asama, son = a === "acildi" && S.t >= S.bit;
    mesaj.textContent = a === "acildi" ? (son ? "Hediye alacağın kişi:" : "Harfler çözülüyor...") : D.mesaj;
    goster(sonuc, son); goster(saka, son && D.saka); sonuc.textContent = son ? D.sonuc : ""; saka.textContent = son && D.saka ? D.saka : "";
    goster(kisiler, a === "sec"); goster(iki, a === "hazir"); iki.textContent = "Vazgeç, sıradakine geç";
    ana.disabled = a === "sec" && !D.kisi && !herkes(); ana.setAttribute("aria-disabled", a === "cekiliyor"); ana.classList.toggle("koyu", a === "acildi");
    ana.textContent = a === "sec" ? herkes() ? "Yeni tur başlat" : "Gizli kura çek" : a === "cekiliyor" ? "Elfler harfleri örüyor..." : a === "hazir" ? "Sonucu göster" : son ? "Sıradaki kişiye geç" : "Hızlandır";
    ozet.textContent = `Liste: ${D.cekenler.length}/${D.isimler.length} kişi çekti`; troll.textContent = D.troll ? "}:)" : ":)"; troll.setAttribute("aria-label", "Troll Modu"); troll.setAttribute("aria-pressed", D.troll); troll.title = D.troll ? "Troll Modu açık" : "Troll Modu kapalı";
  }
  function listele() {
    const ek = document.activeElement, odak = ek && kisiler.contains(ek) ? ek.textContent : null, ks = kisiler.scrollTop, ls = liste.scrollTop; kisiler.textContent = liste.textContent = "";
    for (const ad of D.isimler) {
      const c = D.cekenler.includes(ad), b = dug(c ? "cekti" : "", (c ? "✓ " : "") + ad, () => m.sec(ad)); b.setAttribute("aria-pressed", D.kisi === ad); if (c) b.setAttribute("aria-label", ad + ", çekti"); kisiler.append(b); if (odak === b.textContent) b.focus({ preventScroll: true });
      const x = dug("", "✕", () => m.sil(ad)); x.setAttribute("aria-label", ad + " adını sil"); liste.append(el("li", "", null, el("span", "", (c ? "✓ " : "") + ad), x));
    }
    kisiler.scrollTop = ks; liste.scrollTop = ls;
  }

  /* ---- durum değişimleri ---- */
  function degis(d, olay) {
    if (olay === "jingle") { S.dans = 0; jingle.textContent = m.caliyor ? "■ Durdur" : "♪ Jingle"; uyan(); return; }
    const on = S.asama, odakAna = panel.contains(document.activeElement) && d.asama !== D.asama; D = d;
    if (d.asama !== on) {
      S.asama = d.asama; S.t = 0; S.hiz = 1;
      if (d.asama === "cekiliyor") { ucan = Array.from({ length: N }, () => null); S.vur = -1; parca = []; S.kayit = null; }
      if (d.asama === "hazir") { S.parla = 1; m.ses("zil"); }
      if (d.asama === "acildi") { ucan = null; coz(d); m.ses("kagit"); }
      if (d.asama === "sec") { if (on === "acildi" || on === "hazir") tozla(); parca = []; S.kayit = null; ucan = null; S.bit = 0; harfBellek.clear(); }
    }
    if (olay === "secildi") { S.selam = 1.7; m.ses("zil"); }
    if (olay === "troll") { S.troll = d.troll ? 1.8 : 0; m.ses(d.troll ? "troll" : "tik"); }
    if (olay === "liste" || olay === "sifirlandi") m.ses("tik");
    if (olay === "gizlendi") m.ses("kagit");
    if (olay !== "uyari") listele(); yaz(); panelOlc(); if (odakAna) { const h = ana.disabled ? kisiler.querySelector("button:not(.cekti)") : ana; if (h) h.focus({ preventScroll: true }); }
    if (sakin.matches) { if (d.asama === "acildi") { bitZ = performance.now(); S.t = S.bit + 9; yaz(); panelOlc(); } tekKare(); } else uyan();
  }

  /* ---- sonuç gösterisi ---- */
  const adKutusu = () => { const w = min(W - 28, 860), a = ustY + 6, b = ustY + (gecAlt() - ustY) * .45; return { x: W / 2, y: (a + b) / 2, w, h: b - a }; };
  const gecAlt = () => min(hAltY, H - 190);
  const tavan = () => clamp(W * .27, 60, 150);
  function coz(d) {
    const ad = d.sonuc.toLocaleUpperCase("tr-TR"), kt = adKutusu(), n = yerlestir(ad, kt.w, kt.h, tavan()).yuva.length, K = { ad, troll: d.troll, kilit: [], dus: 9, son: 0 }; S.kayit = K;
    if (d.troll) { // yanıltma: kısa süre başka bir ada benzer; harfler tamamen rastgele
      const u = "LNRZVD", v = "AEİU", c = (s) => s[floor(R() * s.length)]; K.sahte = c(u) + c(v) + c(u) + c(v) + c("LNR");
      K.sk = [1.5, 1.8, 2.1, 9, 9]; K.dus = 2.5; for (let i = 0; i < n; i++) K.kilit.push(3.45 + i * .15); K.son = 3.45 + n * .15 + .1;
    } else { const a = min(.3, 1.35 / n); for (let i = 0; i < n; i++) K.kilit.push(1.65 + i * a + (i === n - 1 ? .22 : 0)); K.son = K.kilit[n - 1] + .12; }
    S.bit = K.son + .45; hedefKur();
  }
  function hedefKur() { // harf yuvalarını ve parçacık hedeflerini kurar (boyut değişince yeniden)
    const K = S.kayit, a = adKutusu(); K.kutu = a; const tv = tavan(); K.y = yerlestir(K.ad, a.w, a.h, tv); if (K.troll) K.y2 = yerlestir(K.sahte, a.w, a.h, tv);
    const liste2 = [], gen = (Y, say2) => { Y.yuva.forEach((v, i) => { v.nok = harfNok(v.ch, Y.fs, Y.g); v.kap = max(v.nok.length / 2, Math.round(harfNok("M", Y.fs, Y.g).length / 2 * .82)); for (let k = 0; k < v.kap; k++) say2.push([i, k]); }); };
    gen(K.y, liste2); const l2 = []; if (K.troll) gen(K.y2, l2);
    const gerek = max(liste2.length, l2.length), top = max(gerek, 760); if (parca.length !== top) { const es = parca; parca = []; for (let i = 0; i < top; i++) parca.push(es[i] || { r: R(), r2: R(), r3: R(), c: i % 5, x: 0, y: 0, ch: rHarf(), kx: 0, ky: 0 }); }
    const kar = (n, t) => { const ix = Array.from({ length: t }, (_, i) => i); for (let i = t - 1; i > 0; i--) { const j = floor(rnd(i + n) * (i + 1)), q = ix[i]; ix[i] = ix[j]; ix[j] = q; } return ix; };
    const sr = kar(3, top); parca.forEach((p) => { p.h = p.h2 = null; }); liste2.forEach((q, i) => { parca[sr[i]].h = q; }); l2.forEach((q, i) => { parca[sr[i]].h2 = q; });
  }
  function tozla() { for (const p of parca) if (toz.length < 260 && (p.h || R() < .3) && R() < .6) toz.push({ x: mix(W * .1, W * .9, R()), y: mix(ustY, altY * .7, R()), vx: (R() - .5) * 60, vy: -20 - R() * 50, l: .5 + R() * .7, h: no("*"), c: [.8, .9, 1], s: 8 }); }
  const konfeti = (k) => { if (sakin.matches) return; const c = k ? ["#ff8a3c", "#8a94a6", "#ffb35c"] : ["#f5c84c", "#38d996", "#ff4d5a", "#ffffff", "#60a5fa"]; for (let i = 0; i < 110; i++) toz.push({ x: W / 2 + (R() - .5) * min(W, 700) * .9, y: ustY + R() * 40 - 20, vx: (R() - .5) * 90, vy: 20 + R() * 90, l: 1.6 + R() * 1.6, h: no("*+#o%"[i % 5]), c: hex(c[i % c.length]), s: 8 + R() * 8, w: (R() - .5) * 8 }); };

  /* ---- çizim ---- */
  let CX = 0, BY = 0, cY = 0, sY = 0, cP = 1, sP = 0, SC = 100; const F = 6.5, q3 = [0, 0, 0, 1];
  function iz(x, y, z) { const a = x * cY - z * sY, b = x * sY + z * cY, d = b * cP + y * sP, k = F / (F - d); q3[0] = CX + a * SC * k; q3[1] = BY - (y * cP - b * sP) * SC * k; q3[2] = d; q3[3] = k; return q3; }
  let kx = 0, ky = .5, kz = .35, sicak = 0; // kutunun ışığı
  function nk(X, Y, Z, a, b, c, r, h, s, par, sil) { // ışıklı tek nokta
    const nz = (a * sY + c * cY) * cP + b * sP; if (nz < -.12) return;
    const p = iz(X, Y, Z); let dx = kx - X, dy = ky - Y, dz = kz - Z; const l2 = dx * dx + dy * dy + dz * dz, il = 1 / sqrt(l2 + .01), w = sicak * max(0, (a * dx + b * dy + c * dz) * il + .15) / (.45 + l2 * 1.2);
    const on = max(0, b * .42 + c * .8 - a * .25), kn = max(0, 1 - nz), ke = kn * kn * kn * (b > -.3 ? .5 : .1), g = (.36 + on * .86) * par;
    koy(p[0], p[1], s * p[3], h, r[0] * (g + w * 1.25) + ke * .35 * par, r[1] * (g + w * .92) + ke * .5 * par, r[2] * (g * 1.04 + w * .5) + ke * .75 * par, sil * (nz < .06 ? .55 + nz * 4 : 1), 0, 1, 0, p[2]);
  }
  function elfCiz(e, t) {
    const B = e.B, s = .054 * SC * e.olcek; let sk = -1, m = null, z = 0;
    for (let i = 0; i < B.n; i++) { const k = B.k[i]; if (k !== sk) { m = e.K[k]; sk = k; z = 1 / e.olcek; }
      const x = B.x[i], y = B.y[i], w = B.z[i], a = B.a[i], b = B.b[i], c = B.c[i];
      nk(m[0] * x + m[1] * y + m[2] * w + m[3], m[4] * x + m[5] * y + m[6] * w + m[7], m[8] * x + m[9] * y + m[10] * w + m[11], (m[0] * a + m[1] * b + m[2] * c) * z, (m[4] * a + m[5] * b + m[6] * c) * z, (m[8] * a + m[9] * b + m[10] * c) * z, B.r[i], B.h[i], s * B.s[i], 1.14, 1); }
    // yüz: karakterlerden ifade
    const K = e.K[2], r = e.s.kafa, fz = (K[2] * sY + K[10] * cY) / e.olcek;
    if (fz > .12) {
      const rot = -Math.atan2(K[4], K[0]) , f = clamp((fz - .12) * 4), yuz = (x, y, z, sz, h, cr, a, don = 0, ek = 0) => { const p = uygula(K, x, y, z); iz(p[0], p[1], p[2]); koy(q3[0], q3[1], sz * SC * q3[3], h, cr[0], cr[1], cr[2], a * f, ek, 0, rot + don, q3[2] + .1); };
      const gz = .078, gy = .022, gr = [.09, .07, .13], bey = [1, 1, 1];
      for (const q of [-1, 1]) {
        yuz(q * .118, -.052, r * .8, .1, DISK, [1, .36, .38], .42);
        if (e.goz === "o" || e.goz === "O") { const b = e.goz === "O" ? 1.25 : 1; yuz(q * gz, gy, r * .87, .098 * b, DISK, bey, 1); yuz(q * gz + .004, gy - .004, r * .9, .07 * (b > 1 ? .9 : 1), DISK, gr, 1); yuz(q * gz + .014, gy + .014, r * .92, .026, DISK, bey, 1); }
        else yuz(q * gz, gy - (e.goz === "^" ? .012 : 0), r * .9, e.goz === "^" ? .115 : .1, no(e.goz === "^" ? "(" : "-"), gr, 1, e.goz === "^" ? PI / 2 : 0);
        yuz(q * (gz + .004), gy + (e.goz === "O" ? .088 : .07), r * .9, .09, no("-"), e.yon > 0 ? [.62, .27, .08] : [.95, .95, .92], 1, q * .22);
      }
      const ay = e.yon > 0 ? -.095 : -.108, az = r * (e.yon > 0 ? .9 : 1.06), kr = [.45, .05, .09];
      if (e.agiz === "D") { yuz(0, ay, az, .125, no("D"), kr, 1, PI / 2); yuz(0, ay - .008, az + .01, .035, DISK, [1, .45, .48], 1); }
      else if (e.agiz === ")") yuz(0, ay, az, .12, no(")"), kr, 1, PI / 2);
      else yuz(0, ay, az, e.agiz === "O" ? .09 : e.agiz === "o" ? .07 : .08, no(e.agiz === "-" ? "-" : "O"), kr, 1);
    }
    if (S.asama === "hazir" && e.yon > 0 && fz > .12) { const c = hex(e.s.sap), p = uygula(e.K[8], 0, -.02, .03), h = uygula(K, 0, -.075, r + .07); for (let j = 0; j < 6; j++) { const u = j / 5; iz(mix(p[0], h[0], u), mix(p[1], h[1], u), mix(p[2], h[2], u)); koy(q3[0], q3[1], .058 * SC, no("o"), c[0] * 1.1, c[1] * 1.1, c[2] * 1.1, clamp(S.t * 3 - .6), 0, 1, 0, q3[2] + .2); } } // "şşşt" parmağı
    // titreşen çıngırak ışıkları
    const ti = .72 + .28 * sin(t * 5 + e.yon) * sin(t * 2.3 + e.yon * 2), par = S.tempo > 1 ? 1.35 : 1, p = uygula(e.K[5], 0, e.s.sapka[2] + .035, 0); iz(p[0], p[1], p[2]);
    koy(q3[0], q3[1], .42 * SC * ti * par, ISIK, 1, .78, .3, .6 * ti, 1, 0, 0, q3[2] + .25); koy(q3[0], q3[1], .13 * SC * ti, no("*"), 1, .97, .8, ti, 1, 0, t, q3[2] + .26);
    for (const k of [14, 17]) { const b = uygula(e.K[k], 0, .085, .115); iz(b[0], b[1], b[2]); koy(q3[0], q3[1], .17 * SC * ti, ISIK, 1, .76, .3, .5 * ti, 1, 0, 0, q3[2] + .1); }
  }
  function kare(dt, sure = dt) { // sure: gösterinin saati; kare kaçsa da gerçek zamanı izler, gösteri ağır çekime girmez
    nn = 0; saat += dt; const t = saat, K = S.kayit, a = S.asama; S.t += sure * S.hiz; const T = S.t; S.tempo = m.tempo(); S.dans += sure; S.selam -= dt; S.troll -= dt;
    altY += (hAltY - altY) * (dt ? 1 - Math.exp(-dt * 5) : 1);
    // sahne ölçeği: sonuçta kamera geri çekilir, ada yer açar
    const bosluk = altY - ustY, hedO = a === "acildi" ? min(1, bosluk * .53 / (1.62 * min(bosluk / 2, W / 2.36))) : 1; S.olcek += (hedO - S.olcek) * (dt ? 1 - Math.exp(-dt * 4) : 1);
    SC = min(bosluk / 2, W / 2.36, 300) * S.olcek; const yaw = sin(t * .23) * .09, pit = .17; cY = cos(yaw); sY = sin(yaw); cP = cos(pit); sP = sin(pit); CX = W / 2; BY = altY - SC * .1;
    S.sars *= Math.exp(-dt * 6); if (S.sars > .01) { CX += sin(t * 71) * S.sars * 7; BY += sin(t * 83) * S.sars * 5; }
    const gen = clamp(W / SC / 2 - .49, .7, 1.12); elfler[0].x = -gen; elfler[1].x = gen; elfler[0].z = elfler[1].z = .12;
    // atış saati: iki elf sırayla
     if (a === "cekiliyor") { for (const i of [0, 1]) S.atis[i] = ((T / ATIS + i * .5) % 1); const v = floor((T / ATIS - .42) * 2); if (v !== S.vur) { S.vur = v; if (T < CEKIM / 1000 - .5) m.ses("tik"); } }
    const karart = a === "acildi" ? 1 - .5 * clamp(T * 1.2) : 1; let kutuIsik = a === "cekiliyor" ? .25 + T / CEKIM * 1000 * .75 : a === "hazir" ? 1 + sin(t * 2.6) * .3 : a === "acildi" ? (T < .45 ? 1.2 + T * 4 : max(.9, 3 - (T - .45) * 3)) : .12;
    S.isik += (kutuIsik - S.isik) * (dt ? 1 - Math.exp(-dt * 12) : 1); sicak = S.isik;
    if (a === "acildi" && T > .5) { ky = 1.6; kz = .6; } else { ky = .4; kz = .35; } if (K && K.troll && T > K.dus && T < K.son) sicak *= .5;
    ay(t, karart);
    for (let i = 0; i < dekor.n; i++) { const g = dekor.k[i]; if (g) { const w = .55 + .45 * sin(t * 2.4 + i), p = iz(dekor.x[i], dekor.y[i], dekor.z[i]); if (p[0] < -20 || p[0] > W + 20 || dekor.c[i] < -.1) continue; const r = dekor.r[i]; koy(p[0], p[1], .2 * SC, ISIK, r[0], r[1], r[2], .5 * w * karart, 1, 0, 0, p[2]); koy(p[0], p[1], .07 * SC, dekor.h[i], r[0], r[1], r[2], w * karart, 0, 0, 0, p[2]); }
      else { const x = CX + dekor.x[i] * SC; if (x > -90 && x < W + 90) nk(dekor.x[i], dekor.y[i], dekor.z[i], dekor.a[i], dekor.b[i], dekor.c[i], dekor.r[i], dekor.h[i], .057 * SC * dekor.s[i], .72 * karart, 1); } }
    // ışık teli: sonuçta yukarı kalkıp ada yer açar
    S.tel += ((a === "acildi" ? 1 : 0) - S.tel) * (dt ? 1 - Math.exp(-dt * 5) : 1); if (S.tel < .97) { const yay = max(2, Math.round(W / 210)), g = W / yay, n = 26; for (let i = 0; i <= yay * n; i++) { const u = (i % n) / n, x = i / n * g, y = ustY + 8 + 4 * u * (1 - u) * min(46, H * .055) + sin(t * .9 + x * .012) * 2.5 - S.tel * 130, k = 1 - S.tel; koy(x, y, 9, no("="), .3, .5, .42, .8 * k, 0, 0, (.5 - u) * .7);
      if (i % 5 === 2) { const r = LAMBA[floor(i / 5) % 5], w = S.tempo > 1 ? +(floor(S.dans / ADIM) % 2 === floor(i / 5) % 2) * .8 + .2 : .55 + .45 * sin(t * 1.8 + i * 1.7); koy(x, y + 9, 52, ISIK, r[0], r[1], r[2], .6 * w * k, 1); koy(x, y + 9, 13, no("@"), mix(r[0], 1, w * .45), mix(r[1], 1, w * .45), mix(r[2], 1, w * .45), (.5 + w * .5) * k); } } }
    // zemin karı, kutunun ışığını alır
    for (const z of zemin) { const p = iz(z[0], z[1] < -1 ? .05 * sin(z[0] * 1.7) : 0, z[1]); if (p[0] < -10 || p[0] > W + 10 || p[1] > H) continue; const u = z[0] * z[0] + (z[1] - .2) ** 2, w = sicak * .55 / (.35 + u), b = .34 + .16 * sin(t * 1.3 + z[4]); koy(p[0], p[1], (.05 + z[3] * .035) * SC * p[3], z[2], b * .72 + w, b * .85 + w * .74, b * 1.1 + w * .34, .9, 0, 0, 0, p[2] - .4); }
    for (const e of elfler) { iz(e.x, 0, e.z); koy(q3[0], q3[1], SC * .75, ISIK, 0, 0, .02, .9, 0, 0, 0, q3[2] - .35); durus(e, S, t, dt); elfCiz(e, t); }
    kutuCiz(T, t); if (K) adCiz(K, T, t, dt); 
    // öndeki kar ve tozlar
    for (let i = 0; i < 46; i++) { const d = .4 + rnd(i + 7) * .6, y = (rnd(i + 70) + t * (.03 + d * .05)) % 1 * H, x = ((rnd(i + 700) + sin(t * .5 + i) * .012 + t * .006) % 1) * W; koy(x, y, 5 + d * 8, no(d > .8 ? "*" : "+"), .85, .92, 1, (.2 + d * .45) * (K ? .5 : 1)); }
    for (const p of toz) { p.l -= dt; p.vy += 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; koy(p.x, p.y, p.s, p.h, p.c[0], p.c[1], p.c[2], clamp(p.l * 1.6), 0, 0, p.w ? t * p.w : 0); } toz = toz.filter((p) => p.l > 0);
    sirala(); ciz.ciz(W, H, dpr);
  }
  function ay(t, k) { // karakterlerden dolunay ve hale
    const r = SC * (W > 700 ? .4 : .5), x = CX + SC * (W > 700 ? .8 : .42), y = max(ustY + r + 14, BY - SC * 1.72); koy(x, y, min(r * 6, ciz.sinir / dpr), ISIK, .32, .45, .75, .5 * k, 1, 0, 0, -5);
    for (let i = 0; i < 230; i++) { const q = sqrt((i + .5) / 230), a = i * 2.39996, u = cos(a) * q, v = sin(a) * q, kr = rnd(floor(u * 3 + 9) * 7 + floor(v * 3 + 9)) * .3, b = (.66 - kr * .8 + (u * -.12 - v * .12)) * k; koy(x + u * r, y + v * r, r * .17, no("+*%=*"[i % 5]), b * .82, b * .93, b * 1.12, .9, 0, 0, 0, -4.9); }
  }
  function kutuCiz(T, t) {
    const a = S.asama, B = kup, K = S.kayit; if (a === "acildi" && T > .45) return;
    let ol = 1, bas = 1, tit = 0; if (a === "hazir") { const p = clamp(T * 2.2); ol = 1 + sin(t * 2.6) * .022 + (1 - p) * .14 * sin(p * 14); } if (a === "acildi") { const p = T / .45; bas = 1 - .22 * io(p); ol = 1 + .1 * p; tit = p * .02; }
    const dn = a === "hazir" ? sin(t * .7) * .22 : a === "cekiliyor" ? -.35 + T * .1 : .25, c = cos(dn), s = sin(dn), par = a === "cekiliyor" ? 1.05 : a === "sec" ? 0 : 1.15 + (S.parla *= .96) * .8, bs = .058 * SC;
    if (a !== "sec") { iz(0, .35, 0); koy(q3[0], q3[1], SC * 2.3 * ol, ISIK, 1, .66, .22, .34 * S.isik, 1, 0, 0, -.6); if (a !== "cekiliyor") for (let i = 0; i < 14; i++) { const g = i / 14 * TAU + t * .12; koy(q3[0] + cos(g) * SC * .72, q3[1] + sin(g) * SC * .62, SC * .1, no("*+.'"[i & 3]), 1, .82, .4, .35 + .35 * sin(t * 3 + i * 2), 1, 0, g, -.55); } }
    const T0 = CEKIM / 1000 - 1, hepsi = a !== "cekiliyor";
    for (let i = 0; i < N; i++) {
      let x = B.x[i] * ol, y = B.y[i] * ol * bas, z = B.z[i] * ol; if (tit) { x += (rnd(i + T * 50) - .5) * tit; y += (rnd(i + 9 + T * 50) - .5) * tit; } const X = x * c + z * s, Z = -x * s + z * c + .2, A = B.a[i] * c + B.c[i] * s, C = -B.a[i] * s + B.c[i] * c, r = B.r[i];
      if (a === "sec") { // boş kutu: soluk taslak
        const kn = (abs(abs(B.x[i]) - .31) < .03 || abs(abs(B.x[i]) - .35) < .03) + (abs(abs(B.z[i]) - .31) < .03 || abs(abs(B.z[i]) - .35) < .03) + (B.y[i] < .02 || B.y[i] > .5); if (kn < 2 || C < -.1 && B.b[i] < .5) continue;
        const p = iz(X, y, Z), w = (D.kisi ? .62 : .34) + .14 * sin(t * 2 - B.y[i] * 6); koy(p[0], p[1], bs * p[3], no("+"), .98, .82, .42, w, 0, 0, 0, p[2]); continue; }
      if (hepsi) { let h = B.h[i], pr = par; const dal = B.x[i] + B.y[i] - ((t * .55) % 2.6) + .6; if (abs(dal) < .07) pr *= 1.5; if (h >= H0 && a === "hazir" && rnd(i + floor(t * 5)) > .985) h = rHarf(); nk(X, y, Z, A, B.b[i], C, r, h, bs * B.s[i], pr, 1); continue; }
      // örülme: harf, o an atan elfin elinden çıkar
      const no2 = floor(B.sira[i] * T0 / ATIS * 2), bt = (no2 * .5 + .4) * ATIS + rnd(i + 77) * .13; if (T < bt) continue; let u = ucan[i];
      if (!u) { const kim = no2 & 1, e = elfler[kim], p = uygula(e.K[kim ? 8 : 11], 0, -.03, .03); u = ucan[i] = { p, k: hex([["#38d996", "#f5c84c", "#ffffff"], ["#ff5f6b", "#f5c84c", "#ffffff"]][kim][i % 3]), h: rHarf(), w: (R() - .5) * 14, y: .22 + R() * .5, s: .38 + R() * .22, o: (R() - .5) * .22 }; }
      const p = (T - bt) / u.s; if (p >= 1) { const f = max(0, 1 - (p - 1) * 2.2); nk(X, y, Z, A, B.b[i], C, r, B.h[i], bs * B.s[i] * (1 + f * .5), par + f * 1.4, 1); continue; }
      const e = p * (1.35 - .35 * p), yy = mix(u.p[1], y, e) + 4 * p * (1 - p) * u.y, zz = mix(u.p[2], Z, e) + 4 * p * (1 - p) * .25; iz(mix(u.p[0], X, e), yy + u.o * p * (1 - p) * 4, zz); koy(q3[0], q3[1], mix(.12, .075, p) * SC, u.h, u.k[0], u.k[1], u.k[2], clamp(p * 6), 0, .6, u.w * (1 - p), q3[2] + .1);
    }
  }
  function adCiz(K, T, t, dt) {
    const A = K.kutu, zx = CX, zy = BY - SC * .35, ALT = [1, .86, .42], olc2 = min(W, 640), kis = K.troll; if (T < .6) for (let i = 0; i < 2 && (K.isi = K.isi || 0) < HARF.length; i++) harfNok(HARF[K.isi++], (kis ? K.y2 : K.y).fs, (kis ? K.y2 : K.y).g); if (T < .45) return;
    if (!K.pat) { K.pat = 1; S.sars = 1; m.ses("patlama"); }
    const pt = T - .45; if (pt < .5) { const f = 1 - pt / .5; for (const z of [1, .55]) koy(zx, zy, min(ciz.sinir / dpr, SC * (3.4 + pt * 5) * z), ISIK, 1, z < 1 ? .97 : .74, z < 1 ? .85 : .32, f * f * 1.2, 1); }
    // yazının arkasını hafif karart: okunurluk
    koy(A.x, A.y, min(ciz.sinir / dpr, A.w * 1.5), ISIK, .01, .02, .05, .38 * clamp(T - .8), 0, 0, 0, 8.7);
    const Y = K.y, dus = K.troll && T > K.dus, once2 = K.troll && !dus, Yy = once2 ? K.y2 : Y, kl = once2 ? K.sk : K.kilit, tk = floor(T * 14);
    kl.forEach((z, i) => { const a = (once2 ? "s" : "k") + i; if (T >= z && !K[a]) { K[a] = 1; m.ses("tik"); } });
    const dal = (T - K.son) / .6, yig = BY + SC * .02, bekle = dus;
    if (dus && !K.d) { K.d = 1; m.ses("troll"); S.sars = .7; for (const p of parca) { p.fx = p.x; p.fy = p.y; p.x0 = zx + (p.r2 + p.r - 1) * SC * .62; p.y0 = yig - (1 - abs(p.r2 + p.r - 1)) * p.r3 * SC * .34; } }
    if (T >= K.son && !K.z) { K.z = 1; m.ses(K.troll ? "troll" : "zafer"); S.sars = .4; konfeti(K.troll); }
    // karışık harfler: yuva başına karede bir kez seçilir; kalıplar patlamadan önce ısıtılmaya başlar
    if (!K.tohum) K.tohum = 1 + R() * 99;
    Yy.yuva.forEach((v, i) => { v.gec = T >= kl[min(i, kl.length - 1)] || bekle ? v.nok : harfNok(HARF[floor(rnd(i * 17 + floor(tk / 1.4) * 3.1 + K.tohum) * HARF.length)], Yy.fs, Yy.g); });
    for (let i = 0; i < parca.length; i++) {
      const p = parca[i], h = once2 ? p.h2 : p.h; if (pt < p.r * .22) { p.x = zx + (p.r2 - .5) * SC * .6; p.y = zy + (p.r3 - .5) * SC * .5; }
      // girdap: hortum gibi yükselir
      const sur = clamp((pt - p.r * .22) / 1.0), yk = out(sur), don = p.r2 * TAU + pt * (5.4 - p.r3 * 2.2), yc = (.14 + yk * .42 * (.3 + p.r3 * .5 + p.r2 * .5)) * olc2 * (1 - .2 * sur), gx = zx + cos(don) * yc * .8, gd = sin(don), gy = mix(zy, A.y + (p.r3 - .5) * A.h * .9, yk) + gd * yc * .16;
      let x = gx, y = gy, s = (8 + p.r * 6) * (1 + gd * .35) * (1 + max(0, .6 - pt) * 1.3) * (W > 700 ? 1.25 : 1), a = (.55 + gd * .4) + max(0, 1 - pt * 1.6) * .5, r = .97, g = .84, b = .5, ch = p.ch, dl = 0, rot = p.r * 6 + pt * 3; if (p.c === 1) { r = .3; g = .9; b = .62; } else if (p.c === 2) { r = 1; g = .4; b = .45; } else if (p.c === 3) { r = g = b = .95; }
      if (h && !(bekle && T < K.kilit[min(h[0], K.kilit.length - 1)] - .45)) {
        const v = Yy.yuva[h[0]], z = kl[min(h[0], kl.length - 1)], kilitli = T >= z, gel = bekle ? clamp((T - (z - .45) - p.r * .12) / .33) : clamp((pt - .62 - p.r * .45) / .42); const n = v.gec;
        const nN = n.length / 2, fz = h[1] >= nN, id = h[1] % nN * 2, tx = A.x + v.x + n[id], ty = A.y + v.y + n[id + 1], e = io(gel);
        if (p.hx == null || gel < .05) { p.hx = tx; p.hy = ty; } const hz = kilitli ? 26 : 34, kk = dt ? 1 - Math.exp(-dt * S.hiz * hz) : 1; p.hx += (tx - p.hx) * kk; p.hy += (ty - p.hy) * kk;
        const bx = bekle ? p.x0 : gx, by = bekle ? p.y0 : gy; x = mix(bx, p.hx, e); y = mix(by, p.hy, e) - (bekle ? sin(e * PI) * 40 : 0); const hs = Yy.g * 1.62; s = mix(s, hs, e); rot *= 1 - e; dl = e; a = mix(a, 1, e); if (fz) a *= 1 - (kilitli ? clamp((T - z) * 8) : 0);
        if (kilitli) { const f = max(0, 1 - (T - z) * 2.6), uz = (n[id + 1] / Yy.fs + .4), w = dal > -.2 && dal < 1.6 ? Math.exp(-60 * (((x - A.x) / A.w + .5) * .8 + uz * .15 - dal) ** 2) : 0, par = .95 + .07 * sin(t * 3 + x * .03); ch = K.troll && bekle ? no("#%@&"[i & 3]) : rnd(i) > .55 ? no("#@%&"[i & 3]) : p.ch;
          if (bekle) { const kor = clamp(uz * 1.25 - .28 + sin(t * 4 + p.r * 9) * .16); r = mix(.62, 1, kor); g = mix(.66, .5, kor); b = mix(.74, .16, kor); } else { r = 1.06; g = mix(1, .8, uz); b = mix(.82, .32, uz); if (once2) { r *= .95; } }
          const q = max(f, w); r = mix(r * par, 1, q); g = mix(g * par, 1, q); b = mix(b * par, .92, q); s *= 1 + q * .4; y -= w * 7;
          if (once2 && T > K.dus - .3) { const j = (T - K.dus + .3) / .3; if (rnd(i + tk) < j) { r = .45; g = .48; b = .55; x += (rnd(i + tk * 2) - .5) * 10 * j; } } }
        else { const pr = .55 + .3 * rnd(i + tk); if (!bekle) { r = mix(r, .36 * pr * 1.5, e); g = mix(g, .86 * pr * 1.3, e); b = mix(b, .78 * pr * 1.3, e); ch = rnd(i + tk) > .7 ? rHarf() : p.ch; } else { r = .75; g = .5; b = .4; ch = no("#"); } }
      } else if (bekle) { // kömüre dönüp düşer, yığılır
        const d = T - K.dus; const yx = zx + ((p.r2 + p.r) - 1) * SC * .62, yy = yig - (1 - abs(p.r2 + p.r - 1)) * p.r3 * SC * .34; const dg = clamp(d / (.42 + p.r * .28)); p.x0 = yx; p.y0 = yy;
        const e = dg * dg; x = mix(p.fx, yx, io(dg)) ; y = mix(p.fy, yy, e) - sin(dg * PI) * 26 * p.r3; if (dg >= 1) { const z = d - .42 - p.r * .28; y -= abs(sin(z * 13)) * 9 * Math.exp(-z * 7) * (1 + p.r2); }
        const kor = .5 + .5 * sin(t * 5 + p.r * 20) > .82 ? 1 : 0; r = kor ? 1 : .36 + p.r * .2; g = kor ? .48 : .39 + p.r * .2; b = kor ? .15 : .47 + p.r * .2; ch = no("#%@&"[i & 3]); s = SC * .075 * (.8 + p.r * .5); a = 1; rot = p.r * 6; dl = 1;
      } else { const e = clamp((pt - 1.2) / 1.1); a *= mix(1, .4, e); const w = mix(1, 1.3, e); x = zx + (gx - zx) * w; if (pt > 2.2) { a *= clamp(1 - (pt - 2 - p.r) * .9); } if (a <= .01) { if (!bekle) { p.x = x; p.y = y; } continue; } }
      if (!bekle) { p.x = x; p.y = y; }
      if (kis && !bekle && !h) a *= .8; koy(x, y, s, ch, r, g, b, a, 0, dl > .5 ? .85 : 0, rot, 8.8 + (h ? .2 : gd * .1 - .2));
    }
    // kilitlenen yazının hâlesi
    if (dal > 0) koy(A.x, A.y, min(ciz.sinir / dpr, A.w * 1.1), ISIK, K.troll ? .9 : 1, K.troll ? .32 : .7, .12, .2 + .5 * max(0, 1 - dal * 1.4), 1, 0, 0, 8.6);
  }

  /* ---- döngü ---- */
  let bitYazildi = false;
  function kontrol() { const b = D.asama === "acildi" && S.t >= S.bit; if (b !== bitYazildi) { bitYazildi = b; if (b) { bitZ = performance.now(); yaz(); panelOlc(); } } }
  function tekKare() { kare(0); kontrol(); }
  function dongu(z) {
    raf = 0; if (bitti || document.hidden || sakin.matches) return; raf = requestAnimationFrame(dongu); const ara = z - once; if (kisik && ara < 30) return; once = z;
    const b = performance.now(); kare(clamp(ara / 1000, 0, .05), clamp(ara / 1000, 0, .5)); kontrol(); const s = performance.now() - b; kutu.__ms = s; 
    // sürekli ağır kalıyorsa önce çözünürlük iner, yetmezse saniyede 30 kareye düşer
    yavas = s > 11 || ara > 24 && ara < 200 ? yavas + 1 : max(0, yavas - 1); if (yavas > 50) { yavas = 0; if (tavanDpr > 1.3) { tavanDpr = 1.3; olc(true); } else kisik = true; }
  }
  function uyan() { if (!raf && !bitti && !sakin.matches && !document.hidden) { once = performance.now(); raf = requestAnimationFrame(dongu); } }
  const gor = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else uyan(); }, boy = () => olc(false), mod = () => { if (sakin.matches) { if (D.asama === "acildi") S.t = S.bit + 9; tekKare(); } else uyan(); };
  const dokun = (e) => { if (D.asama === "acildi" && S.t < S.bit && !e.target.closest("button,summary,input")) atla(); };
  kutu.addEventListener("pointerdown", dokun); document.addEventListener("visibilitychange", gor); addEventListener("resize", boy); sakin.addEventListener("change", mod);
  const birak = m.dinle(degis); listele(); yaz(); olc(true); uyan();
  if (kutu.ownerDocument.defaultView.__ckl2test) kutu.ownerDocument.defaultView.__ckl2test({ S, kare, get nn() { return nn; }, tur: ciz.tur, bosCiz() { ciz = { tur: 'bos', sinir: 1023, ciz() {}, birak() {} }; }, dur() { bitti = true; cancelAnimationFrame(raf); }, kontrol });
  return () => { bitti = true; cancelAnimationFrame(raf); birak(); document.removeEventListener("visibilitychange", gor); removeEventListener("resize", boy); sakin.removeEventListener("change", mod); ciz.birak(); parca = []; S.kayit = null; harfBellek.clear(); kutu.remove(); };
}
window.CekilisTemalari = window.CekilisTemalari || {};
window.CekilisTemalari[2] = { ad: "Karakter Sahnesi", kur };
})();

window.initCekilis = () => {
  "use strict";
  const kok = document.getElementById("cekilisKok");
  if (!kok) return null;
  const motor = window.CekilisMotor(), temizle = window.CekilisTemalari[2].kur(kok, motor);
  return () => { temizle(); motor.kapat(); };
};
