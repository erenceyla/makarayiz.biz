# Devir Notu (30.12.2026)
## Hedef
Arkadaş gruplarının birlikte oynayacağı site: önce Tombala, sonra Taboo ve Codenames.
## Son durum
- Ana sayfa ağacı `assets/bg-fx.js` içinde, karakterlerden oluşuyor.
- Tombala online. Firebase Realtime Database + anonim giriş kullanıyor (proje: makarayiz-97ed3).
- Güvenlik kuralları `database.rules.json` içinde. Bu dosya değişirse Firebase konsolunda Realtime Database > Rules bölümüne elle yapıştırılmalı.
## Değişen dosyalar
`assets/bg-fx.js`, `yilbasi/tombala.js`, `index.html` (sürüm numaraları), `database.rules.json`
## Bilinmesi gerekenler
- `index.html` içindeki `?v=` sayısı, dosya her değiştiğinde artırılmalı. Yoksa tarayıcılar eskiyi gösterir.
- Taşı modun tarayıcısı seçer, teknik bilgisi olan bir mod hile yapabilir.
## Sıradaki adım
Gerçek cihazlarla deneme, ardından Taboo.
