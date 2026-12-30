// kurallar/*.json -> kurallar.gen.js (Workers çalışırken metinden kod üretemez, bu yüzden önceden derlenir)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const k = new URL("./kurallar/", import.meta.url), agac = {};
for (const f of readdirSync(k).filter(f => f.endsWith(".json")).sort()) { const r = JSON.parse(readFileSync(new URL(f, k), "utf8")).rules; for (const a in r) if (a[0] !== ".") agac[a] = r[a]; }
// değişken adları alt düğümün kendi kuralında da geçerli
const kur = (o, v) => "{" + Object.entries(o).map(([a, x]) => JSON.stringify(a) + ":" + (typeof x === "object" ? kur(x, a[0] === "$" ? [...v, a] : v) : typeof x === "boolean" ? x : `({auth,now,root,data,newData${v.map(s => "," + s).join("")}})=>(${x})`)).join(",\n") + "}";
writeFileSync(new URL("./kurallar.gen.js", import.meta.url), "// OTOMATİK ÜRETİLDİ, elle değiştirme: node sunucu/derle.mjs\nexport const KURALLAR = " + kur(agac, []) + ";\n");
