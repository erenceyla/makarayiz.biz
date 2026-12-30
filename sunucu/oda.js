// Her lobi için bir "Oda" nesnesi. Veri ağacını tutar, kuralları uygular, değişiklikleri bağlı cihazlara yollar.
// Kurallar sunucu/kurallar/*.json dosyalarından derlenir: node sunucu/derle.mjs
import { KURALLAR } from "./kurallar.gen.js";

const BOS = 12 * 3600e3, NABIZ = 30e3, SESSIZ = 50e3, EN_BUYUK = 32768;
const bol = p => String(p).split("/").filter(Boolean);
const al = (o, p) => { for (const k of p) { if (o == null || typeof o !== "object" || !Object.hasOwn(o, k)) return null; o = o[k]; } return o === undefined ? null : o; };
const temiz = o => { if (o === null || typeof o !== "object") return o; const r = {}; for (const k of Object.keys(o)) { const v = temiz(o[k]); if (v !== null && v !== undefined) r[k] = v; } return Object.keys(r).length ? r : null; };
const zaman = (v, t) => { if (v === null || typeof v !== "object") return v; if (v[".sv"] === "timestamp") return t; const r = {}; for (const k of Object.keys(v)) r[k] = zaman(v[k], t); return r; };
const kotu = o => o !== null && typeof o === "object" && Object.keys(o).some(k => k === "__proto__" || k === "" || /[.#$[\]/]/.test(k) && k !== ".sv" || kotu(o[k]));

class Bak { // kuralların okuduğu anlık görüntü
  constructor(kok, yol) { this.k = kok; this.y = yol; }
  val() { const v = al(this.k, this.y); return v; }
  exists() { return this.val() !== null; }
  child(s) { if (typeof s !== "string") throw new Error("yol"); return new Bak(this.k, [...this.y, ...bol(s)]); }
  parent() { if (!this.y.length) throw new Error("kök"); return new Bak(this.k, this.y.slice(0, -1)); }
  hasChild(s) { return this.child(s).exists(); }
  hasChildren(l) { const v = this.val(); return v !== null && typeof v === "object" && (l ? l.every(k => this.child(k).exists()) : true); }
  isString() { return typeof this.val() === "string"; }
  isNumber() { return typeof this.val() === "number"; }
  isBoolean() { return typeof this.val() === "boolean"; }
}
const sor = (f, c) => { if (typeof f === "boolean") return f; try { return f(c) === true; } catch { return false; } };

export class Motor {
  constructor(agac) { this.db = agac || {}; }
  gez(yol, cb) { // kural ağacında yolu izler
    let r = KURALLAR, v = {};
    for (let i = 0; ; i++) {
      cb(r, yol.slice(0, i), v, i === yol.length); if (i === yol.length) return;
      const k = yol[i]; let n = Object.hasOwn(r, k) ? r[k] : undefined;
      if (n === undefined) { const w = Object.keys(r).find(x => x[0] === "$"); if (!w) return; v = { ...v, [w]: k }; n = r[w]; }
      if (typeof n !== "object") return; r = n;
    }
  }
  okur(uid, yol) {
    let e = false; const now = Date.now(), root = new Bak(this.db, []);
    this.gez(yol, (r, at, v) => { if (!e && r[".read"] !== undefined) e = sor(r[".read"], { ...v, auth: { uid }, now, root, data: new Bak(this.db, at) }); });
    return e;
  }
  yaz(uid, istek) { // hepsi ya da hiçbiri
    const now = Date.now(); let N = structuredClone(this.db); const yollar = Object.keys(istek).map(bol);
    for (const [i, y] of yollar.entries()) {
      if (!y.length || y.includes("__proto__")) return false;
      let o = N; for (const k of y.slice(0, -1)) { if (!Object.hasOwn(o, k) || o[k] === null || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
      const v = Object.values(istek)[i]; if (kotu(v)) return false; o[y[y.length - 1]] = zaman(v, now);
    }
    N = temiz(N) || {}; const root = new Bak(this.db, []);
    const C = (at, v) => ({ ...v, auth: { uid }, now, root, data: new Bak(this.db, at), newData: new Bak(N, at) });
    for (const y of yollar) {
      let izin = false, ters = false, alt = null, av = null;
      this.gez(y, (r, at, v, son) => {
        if (!izin && r[".write"] !== undefined) izin = sor(r[".write"], C(at, v));
        if (!son && r[".validate"] !== undefined && al(N, at) !== null && !sor(r[".validate"], C(at, v))) ters = true;
        if (son) { alt = r; av = v; }
      });
      const in_ = (r, at, v) => {
        const x = al(N, at); if (x === null || ters) return;
        if (r[".validate"] !== undefined && !sor(r[".validate"], C(at, v))) { ters = true; return; }
        if (typeof x === "object") for (const k of Object.keys(x)) {
          let n = Object.hasOwn(r, k) ? r[k] : undefined, q = v;
          if (n === undefined) { const w = Object.keys(r).find(z => z[0] === "$"); if (!w) continue; q = { ...v, [w]: k }; n = r[w]; }
          if (typeof n === "object") in_(n, [...at, k], q);
        }
      };
      if (alt) in_(alt, y, av);
      if (!izin || ters) return false;
    }
    this.db = N; return true;
  }
}

export class Oda {
  constructor(ctx) {
    this.ctx = ctx; this.m = null;
    if (typeof WebSocketRequestResponsePair !== "undefined") ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => { this.m = new Motor(await ctx.storage.get("agac")); });
  }
  async fetch(req) {
    const kok = new URL(req.url).searchParams.get("kok");
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(sunucu);
    sunucu.serializeAttachment({ kok, uid: null, dinle: [], kop: {}, ret: 0, t: Date.now() });
    const a = await this.ctx.storage.getAlarm(); if (a === null || a > Date.now() + NABIZ) await this.ctx.storage.setAlarm(Date.now() + NABIZ);
    return new Response(null, { status: 101, webSocket: istemci });
  }
  async webSocketMessage(ws, ham) {
    if (ham === "ping") return ws.send("pong");
    if (typeof ham !== "string" || ham.length > EN_BUYUK) return ws.close(1009, "büyük");
    let q; try { q = JSON.parse(ham); } catch { return ws.close(1003, "biçim"); }
    const s = ws.deserializeAttachment(); s.t = Date.now(); const ver = o => ws.send(JSON.stringify({ n: q.n, ...o }));
    const benim = p => { const y = bol(p); return y[0] + "/" + y[1] === s.kok; };
    if (q.op === "selam") {
      if (typeof q.kimlik !== "string" || q.kimlik.length < 32 || q.kimlik.length > 100) return ws.close(1008, "kimlik");
      s.uid = await kimlik(q.kimlik); ws.serializeAttachment(s); return ver({ uid: s.uid, saat: Date.now() });
    }
    if (!s.uid) return ws.close(1008, "selam");
    if (q.op === "yaz") {
      if (typeof q.v !== "object" || q.v === null || !Object.keys(q.v).every(benim)) return ver({ hata: 1 });
      const tamam = await this.uygula(s.uid, q.v);
      if (!tamam && ++s.ret > 60) return ws.close(1008, "çok fazla ret");
      ws.serializeAttachment(s); return ver(tamam ? {} : { hata: 1 });
    }
    if (q.op === "oku") return benim(q.p) && this.m.okur(s.uid, bol(q.p)) ? ver({ v: al(this.m.db, bol(q.p)) }) : ver({ hata: 1 });
    if (q.op === "dinle") {
      if (!benim(q.p) || s.dinle.length > 20) return ver({ hata: 1 });
      s.dinle = s.dinle.filter(d => d[0] !== q.id); if (this.m.okur(s.uid, bol(q.p))) { s.dinle.push([q.id, q.p]); ws.serializeAttachment(s); return ws.send(JSON.stringify({ id: q.id, v: al(this.m.db, bol(q.p)) })); }
      return ws.send(JSON.stringify({ id: q.id, hata: 1 }));
    }
    if (q.op === "birak") { s.dinle = s.dinle.filter(d => d[0] !== q.id); return ws.serializeAttachment(s); }
    if (q.op === "kopunca") { if (typeof q.v === "object" && q.v && Object.keys(q.v).every(benim)) { s.kop = { ...s.kop, ...q.v }; if (JSON.stringify(s).length > 12000) return ws.close(1009, "büyük"); ws.serializeAttachment(s); } return ver({}); }
    if (q.op === "kopma-sil") { s.kop = {}; ws.serializeAttachment(s); return ver({}); }
  }
  async webSocketClose(ws) { await this.koptu(ws); try { ws.close(); } catch {} }
  async webSocketError(ws) { await this.koptu(ws); }
  async koptu(ws) {
    const s = ws.deserializeAttachment(); if (!s || s.bitti) return; const kop = s.kop; ws.serializeAttachment({ ...s, bitti: 1, dinle: [], kop: {} });
    if (!s.uid || !Object.keys(kop).length) return;
    // aynı kişi başka bir sekmeden ya da yeniden bağlanarak hâlâ buradaysa kopmuş sayılmaz
    if (this.ctx.getWebSockets().some(w => { const x = w !== ws && w.deserializeAttachment(); return x && !x.bitti && x.uid === s.uid && Object.keys(x.kop).length; })) return;
    await this.uygula(s.uid, kop);
  }
  async uygula(uid, istek) {
    const eski = this.m.db; if (!this.m.yaz(uid, istek)) return false;
    for (const w of this.ctx.getWebSockets()) {
      const s = w.deserializeAttachment(); if (!s || s.bitti || !s.dinle.length) continue; let kaldi = s.dinle;
      for (const d of s.dinle) {
        const y = bol(d[1]);
        try {
          if (!this.m.okur(s.uid, y)) { w.send(JSON.stringify({ id: d[0], hata: 1 })); kaldi = kaldi.filter(x => x !== d); continue; }
          const a = JSON.stringify(al(eski, y)), b = JSON.stringify(al(this.m.db, y)); if (a !== b) w.send(`{"id":${JSON.stringify(d[0])},"v":${b}}`);
        } catch {}
      }
      if (kaldi !== s.dinle) w.serializeAttachment({ ...s, dinle: kaldi });
    }
    if (Object.keys(this.m.db).length) await this.ctx.storage.put("agac", this.m.db); else await this.ctx.storage.delete("agac");
    return true;
  }
  async alarm() { // sessizce kaybolan cihazları düşürür, boş odayı 12 saat sonra siler
    let var_ = 0;
    for (const w of this.ctx.getWebSockets()) {
      const s = w.deserializeAttachment(); if (!s || s.bitti) continue; const p = this.ctx.getWebSocketAutoResponseTimestamp?.(w);
      if (Date.now() - Math.max(s.t, p ? p.getTime() : 0) > SESSIZ) { await this.koptu(w); try { w.close(1001, "sessiz"); } catch {} } else var_++;
    }
    if (var_) { this.son = 0; return this.ctx.storage.setAlarm(Date.now() + NABIZ); }
    if (!Object.keys(this.m.db).length) return this.ctx.storage.deleteAll();
    const bos = await this.ctx.storage.get("bos"); if (!bos) { await this.ctx.storage.put("bos", Date.now()); return this.ctx.storage.setAlarm(Date.now() + BOS); }
    if (Date.now() - bos >= BOS - 60e3) { this.m = new Motor(); return this.ctx.storage.deleteAll(); }
    await this.ctx.storage.put("bos", Date.now()); return this.ctx.storage.setAlarm(Date.now() + BOS);
  }
}
async function kimlik(k) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("makarayiz:" + k)); return [...new Uint8Array(h)].slice(0, 14).map(b => b.toString(16).padStart(2, "0")).join(""); }
if (!String.prototype.matches) Object.defineProperty(String.prototype, "matches", { value(r) { return r.test(this); } });
