# Devir Notu (30.12.2026)
## Hedef
Arkadaş gruplarının birlikte oynayacağı site: önce Tombala, sonra Taboo ve Codenames.
## Son durum
- Ana sayfa ağacı `assets/bg-fx.js` içinde, karakterlerden oluşuyor.
- Tombala online. Sunucu bizim: Cloudflare Worker + Durable Objects (`sunucu/`). Her lobi ayrı bir oda nesnesidir.
- Tarayıcı tarafı `assets/baglanti.js` ile bağlanır. Firebase kullanılmıyor.
- Güvenlik kuralları `sunucu/kurallar/*.json` içinde. Değişirse `node sunucu/derle.mjs` çalıştırılmalı.
- Yayın ayarı `wrangler.jsonc` içinde. Site dosyaları ve sunucu birlikte yayınlanır.
## Değişen dosyalar
`assets/bg-fx.js`, `yilbasi/tombala.js`, `index.html` (sürüm numaraları), `sunucu/`, `wrangler.jsonc`, `assets/baglanti.js`
## Bilinmesi gerekenler
- `index.html` içindeki `?v=` sayısı, dosya her değiştiğinde artırılmalı. Yoksa tarayıcılar eskiyi gösterir.
- Taşı modun tarayıcısı seçer, teknik bilgisi olan bir mod hile yapabilir.
## Sıradaki adım
Gerçek cihazlarla deneme, ardından Taboo.
