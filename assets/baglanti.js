/* Oyunların oda sunucusuyla konuşmasını sağlar (WebSocket). window.Makara = { kimlikAl, ref, ZAMAN } */
(function () {
"use strict";
// Site eski adresinden (GitHub Pages) açılsa da odalar Cloudflare sunucusunda çalışır.
const SUNUCU = /(^|\.)makarayiz\.biz$/.test(location.hostname) ? "wss://makarayiz-biz.erenceylan-19.workers.dev" : "";
const KOK = SUNUCU || location.origin.replace(/^http/, "ws"), ZAMAN = { ".sv": "timestamp" };
const hatlar = {}, dinleyen = new Set(); let fark = 0, kisi = null, acik = true;
function gizli() { let k = null; try { k = localStorage.getItem("makarayiz_kimlik"); } catch (e) {} if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join(""); try { localStorage.setItem("makarayiz_kimlik", k); } catch (e) {} } return k; }
const anahtar = gizli();
async function kimlikAl() { if (kisi) return kisi; const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("makarayiz:" + anahtar)); return kisi = Array.from(new Uint8Array(h)).slice(0, 14).map(b => b.toString(16).padStart(2, "0")).join(""); }
const durum = v => { if (acik !== v) { acik = v; dinleyen.forEach(f => f({ val: () => v })); } };
const Hata = () => Object.assign(new Error("PERMISSION_DENIED"), { code: "PERMISSION_DENIED" }), Kopuk = () => Object.assign(new Error("Bağlantı yok"), { code: "NETWORK" });

class Hat { // bir oda için tek bağlantı
  constructor(kok) { this.kok = kok; this.n = 0; this.bekle = {}; this.dinle = {}; this.kisi = 0; this.dene = 0; this.ac(); }
  ac() {
    clearTimeout(this.z); this.hazir = new Promise((ok, no) => { this.ok = ok; this.no = no; }); this.hazir.catch(() => {});
    const w = this.w = new WebSocket(KOK + "/ws/" + this.kok.split("/").map(encodeURIComponent).join("/")); const sure = setTimeout(() => w.close(), 10000);
    w.onopen = async () => { try { const s = await this.yolla({ op: "selam", kimlik: anahtar }); clearTimeout(sure); fark = s.saat - Date.now(); this.dene = 0; this.canli = Date.now(); this.ok();
      for (const id in this.dinle) { this.dinle[id].g = 1; this.ham({ op: "dinle", id, p: this.dinle[id].p }); } durum(true); } catch (e) {} };
    w.onmessage = e => { this.canli = Date.now(); if (e.data === "pong") return; const m = JSON.parse(e.data);
      if (m.id !== undefined) { const d = this.dinle[m.id]; if (!d) return; if (m.hata) { delete this.dinle[m.id]; if (d.c) d.c(Hata()); } else d.f(resim(m.v)); return; }
      const b = this.bekle[m.n]; if (b) { delete this.bekle[m.n]; m.hata ? b.no(Hata()) : b.ok(m); } };
    w.onclose = () => { if (this.w !== w) return; clearTimeout(sure); clearInterval(this.nabiz); this.no(Kopuk()); for (const k in this.bekle) this.bekle[k].no(Kopuk()); this.bekle = {};
      if (this.bitti) return; durum(false); this.z = setTimeout(() => this.ac(), Math.min(8000, 400 * 2 ** this.dene++)); };
    clearInterval(this.nabiz); this.nabiz = setInterval(() => { if (w.readyState !== 1) return; if (Date.now() - this.canli > 28000) return this.kes(); w.send("ping"); }, 9000);
  }
  kes() { const w = this.w; w.onmessage = null; const f = w.onclose; w.onclose = null; try { w.close(); } catch (e) {} if (f) f(); }
  ham(o) { if (this.w.readyState === 1) this.w.send(JSON.stringify(o)); }
  yolla(o) { return new Promise((ok, no) => { if (this.w.readyState !== 1) return no(Kopuk()); o.n = ++this.n; this.bekle[o.n] = { ok, no }; this.w.send(JSON.stringify(o)); }); }
  async iste(o) { await this.hazir; return this.yolla(o); }
}
const resim = v => ({ val: () => v, exists: () => v !== null && v !== undefined });
function hat(p) { const y = p.split("/"), k = y[0] + "/" + y[1]; let h = hatlar[k]; if (!h || h.bitti) { for (const x in hatlar) if (x !== k && !Object.keys(hatlar[x].dinle).length) kapat(x); h = hatlar[k] = new Hat(k); } return h; }
function kapat(k) { const h = hatlar[k]; if (!h) return; h.bitti = true; delete hatlar[k]; clearTimeout(h.z); clearInterval(h.nabiz); try { h.w.close(); } catch (e) {} }
const duz = (p, o) => { const r = {}; for (const k in o) r[p + "/" + k] = o[k]; return r; };
let sira = 0;
function ref(p) {
  if (p === ".info/connected") return { on(e, f) { dinleyen.add(f); setTimeout(() => f({ val: () => acik })); return f; }, off() { dinleyen.clear(); } };
  if (p === ".info/serverTimeOffset") return { on(e, f) { const t = setInterval(() => f({ val: () => fark }), 5000); this.t = t; f({ val: () => fark }); saatler.push(t); return f; }, off() { saatler.forEach(clearInterval); saatler.length = 0; } };
  return {
    child: c => ref(p + "/" + c),
    set: v => hat(p).iste({ op: "yaz", v: { [p]: v === undefined ? null : v } }),
    update: o => hat(p).iste({ op: "yaz", v: duz(p, o) }),
    remove: () => hat(p).iste({ op: "yaz", v: { [p]: null } }),
    get: async () => resim((await hat(p).iste({ op: "oku", p })).v),
    on(e, f, c) { const h = hat(p), id = "d" + ++sira; f.__d = [h, id]; h.dinle[id] = { p, f, c }; h.hazir.then(() => { if (h.dinle[id] && h.w.readyState === 1 && !h.dinle[id].g) { h.dinle[id].g = 1; h.ham({ op: "dinle", id, p }); } }, () => {}); return f; },
    off(e, f) { if (f && f.__d) { const [h, id] = f.__d; delete h.dinle[id]; h.ham({ op: "birak", id }); } },
    onDisconnect: () => ({ update: o => hat(p).iste({ op: "kopunca", v: duz(p, o) }), cancel: () => hat(p).iste({ op: "kopma-sil" }) })
  };
}
const saatler = [];
document.addEventListener("visibilitychange", () => { if (!document.hidden) for (const k in hatlar) { const h = hatlar[k]; if (h.w.readyState > 1) h.ac(); else if (Date.now() - h.canli > 20000) h.kes(); } });
window.Makara = { kimlikAl, ref, ZAMAN };
})();
