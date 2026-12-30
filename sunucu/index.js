// Cloudflare Worker: site dosyalarını sunar, /ws/oyun/oda isteklerini ilgili odaya bağlar.
export { Oda } from "./oda.js";
const IZINLI = /^(makarayiz\.biz|www\.makarayiz\.biz|localhost|127\.0\.0\.1|[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev)$/;
const OYUNLAR = ["tombala", "kelime"];
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (!u.pathname.startsWith("/ws/")) return env.ASSETS.fetch(req);
    let y; try { y = u.pathname.slice(4).split("/").map(decodeURIComponent); } catch { return new Response("Geçersiz adres", { status: 400 }); }
    if (y.length !== 2 || !OYUNLAR.includes(y[0]) || !y[1] || y[1].length > 40 || /[.#$[\]/]/.test(y[1])) return new Response("Geçersiz adres", { status: 400 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket gerekli", { status: 426 });
    let h = ""; try { h = new URL(req.headers.get("Origin")).hostname; } catch {} if (h !== u.hostname && !IZINLI.test(h)) return new Response("İzin yok", { status: 403 });
    const kok = y[0] + "/" + y[1], ad = new URL(req.url); ad.searchParams.set("kok", kok);
    return env.ODA.get(env.ODA.idFromName(kok)).fetch(new Request(ad, req));
  }
};
