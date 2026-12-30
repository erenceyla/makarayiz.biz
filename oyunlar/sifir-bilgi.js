/* makarayiz.biz — online takım kelime oyunu. Kaynak: oyun.src.js, derleme: build.py. Veri: oda sunucusunda kelime/$r */
(function () {
"use strict";
const OYUN_ADI = "Sıfır Bilgi"; // oyunun görünen adı yalnızca burada
const OYUN_ALTBASLIK = "Bilgi Yok. Bağlantı Var."; // yalnızca giriş ekranında
const SURUM = "v1.0"; // SURUMLER.md ile aynı tut
const BAGLANTI = "/assets/baglanti.js?v=2"; // window.Makara: kimlikAl, ref, ZAMAN
const SAVE = "makarayiz_kelime_oda_v1", WAIT = 10000, EMIN = 600;
// Gizli Kelime — özgün seçilmiş Türkçe kelime havuzu (700 kelime)
window.CK_KELIMELER=[
"YÜZ","DİL","GÖZ","KOL","BEL","DİZ","BURUN","KULAK","PARMAK","TIRNAK",
"DİRSEK","TOPUK","ÇENE","YANAK","DUDAK","KAŞ","SIRT","OMUZ","BİLEK","BOĞAZ",
"DAMAR","KEMİK","YÜREK","BEYİN","AVUÇ","SAÇ","SAKAL","BIYIK","KİRPİK","DİŞ",
"ÇAY","KAHVE","SİMİT","BÖREK","MANTI","DOLMA","SARMA","KÖFTE","PİLAV","TURŞU",
"AYRAN","SALEP","BOZA","LOKUM","BAKLAVA","KADAYIF","HELVA","PEKMEZ","PEYNİR","KAYMAK",
"BAL","YAĞ","TUZ","ŞEKER","BİBER","KİMYON","NANE","SUSAM","CEVİZ","FINDIK",
"FISTIK","LEBLEBİ","KESTANE","MISIR","NOHUT","MERCİMEK","PATLICAN","KABAK","SOĞAN","SARIMSAK",
"DOMATES","HAVUÇ","LAHANA","ISPANAK","MARUL","LİMON","PORTAKAL","ELMA","ARMUT","AYVA",
"NAR","İNCİR","ÜZÜM","KİRAZ","VİŞNE","ERİK","KAYISI","ŞEFTALİ","KARPUZ","KAVUN",
"DUT","MUZ","ÇİLEK","ZEYTİN","YUMURTA","SUCUK","LAHMACUN","PİDE","TOST","ÇORBA",
"MENEMEN","YOĞURT","DONDURMA","ÇİKOLATA","SAKIZ","REÇEL","HAMUR","MAYA","ŞERBET","KEBAP",
"GÖZLEME","MUHALLEBİ","KEDİ","ASLAN","KAPLAN","AYI","KURT","TİLKİ","TAVŞAN","SİNCAP",
"KİRPİ","FARE","DEVE","EŞEK","KATIR","ÖKÜZ","KEÇİ","KOYUN","HOROZ","TAVUK",
"KAZ","ÖRDEK","HİNDİ","KARGA","MARTI","LEYLEK","KARTAL","BAYKUŞ","SERÇE","GÜVERCİN",
"PAPAĞAN","PENGUEN","YILAN","TİMSAH","KURBAĞA","SALYANGOZ","AKREP","ÖRÜMCEK","KARINCA","ARI",
"SİNEK","KELEBEK","BÖCEK","BALİNA","AHTAPOT","YENGEÇ","HAMSİ","PALAMUT","MİDYE","FİL",
"ZÜRAFA","MAYMUN","BUKALEMUN","KAPI","PENCERE","PERDE","HALI","KİLİM","KOLTUK","SEHPA",
"MASA","RAF","DOLAP","ÇEKMECE","AYNA","YASTIK","YORGAN","BATTANİYE","DÖŞEK","BEŞİK",
"AVİZE","LAMBA","MUM","SOBA","OCAK","FIRIN","TENCERE","TAVA","KAZAN","CEZVE",
"FİNCAN","BARDAK","TABAK","KAŞIK","ÇATAL","BIÇAK","TEPSİ","SÜZGEÇ","HAVAN","RENDE",
"OKLAVA","SÜPÜRGE","KOVA","LEĞEN","MANDAL","ÜTÜ","SABUN","HAVLU","TARAK","FIRÇA",
"MUSLUK","DUŞ","KÜVET","SÜNGER","ÇÖP","TERLİK","MERDİVEN","ASANSÖR","BALKON","ÇATI",
"BACA","DUVAR","TAVAN","KİLİT","ANAHTAR","ZİL","ÇEKİÇ","ÇİVİ","VİDA","TESTERE",
"PENSE","KEPÇE","KÜREK","KAZMA","BALTA","TORNA","MAKARA","İP","HALAT","ZİNCİR",
"HALKA","KANCA","YAY","OK","KALKAN","ZIRH","MIKNATIS","PUSULA","TERAZİ","CETVEL",
"METRE","MAKAS","İĞNE","İPLİK","DÜĞME","FERMUAR","KUMAŞ","YAMA","DANTEL","BONCUK",
"KUTU","ÇUVAL","SEPET","ÇANTA","VALİZ","CÜZDAN","ŞEMSİYE","GÖZLÜK","SAAT","YÜZÜK",
"KOLYE","KÜPE","BİLEZİK","TAÇ","ŞAPKA","KASKET","ATKI","ELDİVEN","ÇORAP","ÇİZME",
"PALTO","CEKET","YELEK","GÖMLEK","KRAVAT","PAPYON","KEMER","ETEK","PİJAMA","MAYO",
"CEP","YAKA","ASTAR","DENİZ","DALGA","KUM","PLAJ","ADA","LİMAN","İSKELE",
"KÖRFEZ","FENER","ÇAPA","YELKEN","DÜMEN","VAPUR","SANDAL","TEKNE","DALGIÇ","KAPTAN",
"KORSAN","MERCAN","İNCİ","DAĞ","TEPE","VADİ","OVA","YAYLA","MAĞARA","UÇURUM",
"ŞELALE","NEHİR","DERE","GÖL","KUYU","ÇÖL","ORMAN","BAHÇE","TARLA","KAYA",
"TAŞ","TOPRAK","ÇAMUR","VOLKAN","BUZ","KAR","DOLU","YAĞMUR","BULUT","ŞİMŞEK",
"RÜZGAR","FIRTINA","SİS","GÜNEŞ","AY","YILDIZ","GEZEGEN","GÖKKUŞAĞI","GÖLGE","KIVILCIM",
"DUMAN","KÜL","ALEV","ÇAM","ÇINAR","SÖĞÜT","KAVAK","MEŞE","KÖK","DAL",
"YAPRAK","GÖVDE","TOHUM","DİKEN","ÇİÇEK","LALE","PAPATYA","SÜMBÜL","MENEKŞE","KAKTÜS",
"MANTAR","YOSUN","SAMAN","BUĞDAY","PAMUK","KÖPRÜ","TÜNEL","KULE","KALE","SARAY",
"HAN","HAMAM","ÇARŞI","PAZAR","MEYDAN","SOKAK","CADDE","KAVŞAK","KALDIRIM","DURAK",
"GAR","PERON","OTOGAR","OTOPARK","KASABA","MAHALLE","APARTMAN","GECEKONDU","KULÜBE","ÇADIR",
"ÇİFTLİK","AHIR","DEĞİRMEN","FABRİKA","ATÖLYE","DEPO","BAKKAL","MANAV","KASAP","ECZANE",
"KIRAATHANE","LOKANTA","PASTANE","OTEL","HASTANE","OKUL","MÜZE","STADYUM","TİYATRO","SİNEMA",
"SİRK","LUNAPARK","DOLMUŞ","OTOBÜS","TAKSİ","TRAMVAY","TREN","KAMYON","TRAKTÖR","BİSİKLET",
"FAYTON","KIZAK","KAYAK","UÇAK","ROKET","PARAŞÜT","BALON","TEKERLEK","DİREKSİYON","FREN",
"DEBRİYAJ","VİTES","KORNA","PEDAL","MOTOR","BENZİN","PLAKA","EHLİYET","TRAFİK","RAY",
"VAGON","KANAT","BERBER","TERZİ","FALCI","ÇOBAN","AŞÇI","GARSON","HAKEM","KALECİ",
"ANTRENÖR","POSTACI","İTFAİYECİ","PİLOT","ŞOFÖR","MUAVİN","DOKTOR","DİŞÇİ","AVUKAT","TANIK",
"HIRSIZ","DEDEKTİF","KİRACI","MÜDÜR","PATRON","ÇIRAK","USTA","ÇİFTÇİ","MADENCİ","RESSAM",
"HEYKEL","PALYAÇO","SİHİRBAZ","CAMBAZ","MANKEN","DUBLÖR","SAZ","DAVUL","ZURNA","KEMENÇE",
"KEMAN","PİYANO","GİTAR","FLÜT","DÜDÜK","NOTA","KORO","PLAK","KASET","HALAY",
"HORON","ZEYBEK","MASAL","FIKRA","ROMAN","ŞİİR","BİLMECE","KUKLA","SAHNE","MASKE",
"KOSTÜM","ALKIŞ","BİLET","FRAGMAN","DİZİ","KAMERA","FİLM","FOTOĞRAF","ÇERÇEVE","TABLO",
"BOYA","PALET","TOP","GOL","PENALTI","OFSAYT","KORNER","FORMA","KUPA","MADALYA",
"TRİBÜN","MAÇ","FİLE","RAKET","GÜREŞ","BOKS","TAVLA","ZAR","PUL","DAMA",
"SATRANÇ","PİYON","VEZİR","KART","JOKER","TOMBALA","MİSKET","TOPAÇ","UÇURTMA","SALINCAK",
"KAYDIRAK","SAKLAMBAÇ","ÇELİK","DEFTER","KALEM","SİLGİ","KİTAP","SÖZLÜK","HARF","HECE",
"CÜMLE","VİRGÜL","NOKTA","ÜNLEM","KARNE","SINAV","TEBEŞİR","TAHTA","SIRA","ZARF",
"MEKTUP","DAMGA","MÜHÜR","İMZA","GAZETE","DERGİ","MANŞET","TAKVİM","HARİTA","ATLAS",
"PASAPORT","DOSYA","ATAŞ","BANT","ŞERİT","TELEFON","EKRAN","KLAVYE","TUŞ","KABLO",
"PRİZ","FİŞ","PİL","ŞARJ","ANTEN","RADYO","KUMANDA","ROBOT","DRON","UYDU",
"VİRÜS","ŞİFRE","LİNK","OYUNCU","PANO","REKLAM","MESAJ","ÇEYİZ","DÜĞÜN","GELİN",
"DAMAT","KAYNANA","KOMŞU","DEDE","TORUN","BEBEK","İKİZ","MİSAFİR","DÜNÜR","KINA",
"NAZAR","FAL","RÜYA","ŞAKA","DEDİKODU","YALAN","SIR","İPUCU","TUZAK","TOKAT",
"KUYRUK","ÇIĞLIK","HAPŞIRIK","GIDIK","KAHKAHA","MİRAS","BAHŞİŞ","VERESİYE","KUMBARA","HAZİNE",
"ALTIN","GÜMÜŞ","BAKIR","DEMİR","ÇELENK","KRİSTAL","ELMAS","HAYALET","DEV","CÜCE",
"CADI","EJDERHA","PRENSES","KRAL","KRALİÇE","ŞÖVALYE","MUMYA","VAMPİR","UZAYLI","HAVUZ",
"BORU","POMPA","HORTUM","VANA","BASKÜL","MERCEK","DÜRBÜN","TELESKOP","MİKROSKOP","TERMOMETRE",
"AŞI","HAP","ŞURUP","ALÇI","SARGI","KÖŞE","KENAR","ÇİZGİ","DAİRE","KÜP",
"KÜRE","ÜÇGEN","DÜĞÜM","ÇİFT","PARÇA","KALIP","BASKI","YOL","PARK","AĞ",
"OLTA","YEM","KAFES","YUVA","KOVAN","PENÇE","GAGA","TÜY","POST","HÖRGÜÇ"
];

/* Özgün simgeler. Renk currentColor'dan gelir. Kaynak: Tasarım */
window.CK_SIMGE = {
  kirmizi: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M2.5 2 9 6h6l6.5-4-1 11.5L12 22.5 3.5 13.5zM6.6 11l1.3 3 3 .7zM17.4 11l-4.3 3.7 3-.7zM10.3 18.2 12 20l1.7-1.8z"/></svg>`,
  mavi: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M3.5 2C6 4 9 4.5 12 4.5S18 4 20.5 2c1 3.4 1 7 1 10.5a9.5 9.5 0 0 1-19 0C2.5 9 2.5 5.4 3.5 2zM8 7.8a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM16 7.8a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM12 13.8l-1.7 2.2L12 18.8l1.7-2.8z"/><circle cx="8.4" cy="11.1" r="1.4"/><circle cx="15.6" cy="11.1" r="1.4"/></svg>`,
  tarafsiz: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M6.5 1.5h11c.3 3-2.7 4.8-2.7 7.5s3 3.5 3 6.5c0 1.9-1 3.3-2.3 4h-7c-1.3-.7-2.3-2.1-2.3-4 0-3 3-3.8 3-6.5S6.2 4.5 6.5 1.5zM8.4 3.2c.2.9.6 1.7 1.1 2.5h5c.5-.8.9-1.6 1.1-2.5z"/><path d="M3.5 20.5h17c-.5 1.3-1.8 2-3.5 2H7c-1.7 0-3-.7-3.5-2z"/></svg>`,
  tuzak: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M1 11.5C3.5 6.5 6.5 3 9 3c1.3 0 2.2.8 3 .8S13.7 3 15 3c2.5 0 5.5 3.5 8 8.5-2.3 6-6.5 10-11 10s-8.7-4-11-10zM4.5 11.3c1.7 4.5 4.5 7.2 7.5 7.2s5.8-2.7 7.5-7.2c-1-1.9-2.3-3.5-3.5-4.3v2.5H8V7c-1.2.8-2.5 2.4-3.5 4.3z"/><path d="M7.5 15.3c1-1.8 2.7-2.5 4.5-1.5 1.8-1 3.5-.3 4.5 1.5-1.3 1.5-2.9 2.3-4.5 2.3s-3.2-.8-4.5-2.3z"/></svg>`,
  mod: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zM12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6.8 13a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM17.2 13a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 11.2a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z"/></svg>`,
  anlatici: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.2" d="M4 13v-2a8 8 0 0 1 16 0v2M19.5 17c0 2.5-2 4-5 4"/><rect x="2" y="11.5" width="5" height="7.5" rx="2"/><rect x="17" y="11.5" width="5" height="7.5" rx="2"/><rect x="10" y="19" width="5" height="4" rx="2"/></svg>`,
  ajan: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M5.5 9.5a6.5 6.5 0 0 1 13 0c0 4.5-4 5-4.5 8.5-.4 2.7-1.8 4-3.8 4-1.9 0-3.2-1.3-3.4-3M9 10a3 3 0 0 1 6 0c0 2-2.5 2.2-2.5 4.5"/></svg>`
};

const YEDEK = "ELMA,MASA,KÖPRÜ,ANAHTAR,BULUT,FENER,PUSULA,LİMON,YELKEN,DAVUL,MERDİVEN,KAPLAN,SABUN,YASTIK,TREN,KUMBARA,VOLKAN,KİBRİT,ORMAN,PERDE,ÇEKİÇ,BALINA,SAAT,ZARF,KAKTÜS,ÇORBA,UÇURTMA,MIKNATIS,HARİTA,PENGUEN,TESTERE,GÖZLÜK,KESTANE,ROBOT,ŞATO,BİSİKLET,MANTAR,KALKAN,PALTO,DEFTER,HALAT,MUM,AYNA,TARAK,KÜREK,ISPANAK,OTOBÜS,YILAN,FIRTINA,TİYATRO".split(",");
const HAVUZ = (Array.isArray(window.CK_KELIMELER) && window.CK_KELIMELER.length >= 25) ? window.CK_KELIMELER : YEDEK;
const SIMGE = window.CK_SIMGE || {};
const AD = { k: "kirmizi", m: "mavi", t: "tarafsiz", x: "tuzak" }, TAKIM = { k: "Kırmızı", m: "Mavi" }, RENK = { k: "kırmızı", m: "mavi", t: "tarafsız", x: "tuzak" };
const ROL = { anlatici: "Santral", ajan: "Kulak", izleyici: "izleyici" };
const HARF = { kirmizi: "◆", mavi: "●", tarafsiz: "–", tuzak: "✖", mod: "★", anlatici: "◉", ajan: "○" };
const diger = t => t === "k" ? "m" : "k";
/* Yalnızca temel yerleşim; tasarim.css arkadan gelir ve üstüne yazar */
const CSS = `:where(#codenamesRoot) :where(.ck-takimlar){display:grid;grid-template-columns:1fr 1fr;gap:8px}
:where(#codenamesRoot) :where(.ck-tahta){display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
:where(#codenamesRoot) :where(.ck-kart){min-height:54px;font-size:11px}
:where(#codenamesRoot) :where(button,input,select){min-height:44px}
:where(#codenamesRoot) :where(.ck-satir){display:flex;flex-wrap:wrap;gap:8px}
#codenamesRoot .ck-oyuncu .ck-btn{width:auto;min-height:44px;margin-left:auto;padding:4px 8px;font-size:13px}
#codenamesRoot .ck-oyuncu.ben .ck-btn{color:inherit}
#codenamesRoot .ck-satir{align-items:end}#codenamesRoot .ck-satir .ck-alan{margin:0;max-width:100%}
#codenamesRoot .ck-oyuncu.koptu{flex-wrap:wrap}#codenamesRoot .ck-oyuncu.koptu .ck-btn{width:100%;order:2}
#codenamesRoot .ck-home>.ck-altbaslik{color:#f8ebcf;font-weight:700;margin-top:-8px}
#codenamesRoot .ck-ipucu .ck-hata{grid-column:1/-1}
#codenamesRoot .ck-ipucu .ck-hata:empty,#codenamesRoot .ck-yan:empty{display:none}
#codenamesRoot .ck-kopuk{padding:8px;border:1px dashed currentColor;border-radius:10px;margin-bottom:8px}
#codenamesRoot .ck-gecmis li.iptal b{text-decoration:line-through}
#codenamesRoot>.ck-mesaj{max-width:760px;margin:12px auto 0}
#codenamesRoot .ck-ipucu.onizleme{grid-template-columns:minmax(0,1fr) auto}#codenamesRoot .ck-ipucu.onizleme .ck-btn{grid-column:auto;overflow-wrap:anywhere}
#codenamesRoot details{border:1px solid var(--cizgi,#2b3a58);border-radius:10px;background:var(--panel,#121e34);font-size:15px}
#codenamesRoot summary{display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 12px;cursor:pointer;font-weight:700;list-style:none;touch-action:manipulation}
#codenamesRoot summary::-webkit-details-marker{display:none}
#codenamesRoot summary::after{content:"▾";margin-left:auto;color:var(--altin,#f5c84c)}#codenamesRoot details[open]>summary::after{content:"▴"}
#codenamesRoot details>:not(summary){padding:0 12px 12px}
#codenamesRoot .ck-kural ol{padding-left:34px}#codenamesRoot .ck-kural li{margin:4px 0}
#codenamesRoot .ck-simgeler{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}#codenamesRoot .ck-simgeler>span{display:flex;align-items:center;gap:6px}
#codenamesRoot .ck-kadro>summary>small{margin-left:auto;flex:none;font-size:14px;font-weight:400;color:var(--sonuk,#aebbd4)}#codenamesRoot .ck-kadro>summary::after{margin-left:0}
#codenamesRoot .ck-kadro-ic{display:grid;grid-template-columns:1fr 1fr;gap:12px}#codenamesRoot .ck-kadro-ic h3{display:flex;gap:6px;align-items:center}#codenamesRoot .ck-kadro-ic p{overflow-wrap:anywhere;margin-top:4px}
#codenamesRoot [data-ton=kirmizi]{color:var(--kir-acik,#ff9a97)}#codenamesRoot [data-ton=mavi]{color:var(--mav-acik,#8cc6f7)}
@media(min-width:900px){#codenamesRoot .ck-game>.ck-tahta{grid-row:2/12}#codenamesRoot .ck-game>:is(.ck-yan,.ck-alt,.ck-kadro,.ck-kural){grid-column:2}}
/* Gizli Kelime tasarımı. Tüm seçiciler #codenamesRoot altında.
   Açılmamış kart: köşesi kesik kâğıt fiş. Açık kart: takım renginde, güvenlik zarfı desenli. */
#codenamesRoot{--zemin:#0b1424;--panel:#121e34;--cizgi:#2b3a58;--yazi:#edf2fc;--sonuk:#aebbd4;--altin:#f5c84c;--krem:#fbf3df;--bronz:#8f6b3e;
--kir:#a3202c;--kir-acik:#ff9a97;--kir-kagit:#f4c9bd;--mav:#1a5a94;--mav-acik:#8cc6f7;--mav-kagit:#c3dcec;--not:#665d50;--not-kagit:#e2d8c2;--tuz:#08080b;--tuz-kagit:#b9b4ac;
--sira:var(--bronz);--sira-acik:var(--altin);--kagit:#f6ead0;--murekkep:#251a14;
color:var(--yazi);font:16px/1.45 "Courier Prime","Courier New",monospace;text-align:left}
#codenamesRoot[data-sira=kirmizi]{--sira:var(--kir);--sira-acik:var(--kir-acik)}
#codenamesRoot[data-sira=mavi]{--sira:var(--mav);--sira-acik:var(--mav-acik)}
#codenamesRoot *,#codenamesRoot *::before,#codenamesRoot *::after{box-sizing:border-box;min-width:0}
#codenamesRoot [hidden]{display:none!important}
#codenamesRoot :is(h1,h2,h3,p,ul,ol){margin:0;padding:0}
#codenamesRoot h1{font-size:32px;line-height:1.05;color:var(--altin)}
#codenamesRoot h2{font-size:18px;line-height:1.3;color:var(--altin)}
#codenamesRoot h3{font-size:15px;line-height:1.3;color:var(--sonuk);font-weight:700}
#codenamesRoot svg{width:1.25em;height:1.25em;display:block;flex:none}
#codenamesRoot :is(button,input,select,summary,a):focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 7px #0b1424}

/* Düğme ve form */
#codenamesRoot .ck-btn{font:inherit;font-weight:700;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #51658f;background:#1b2a47;color:var(--yazi);cursor:pointer;touch-action:manipulation}
#codenamesRoot .ck-btn.ana{background:var(--altin);border-color:var(--altin);color:#2b2002}
#codenamesRoot .ck-btn.sakin{background:transparent}
#codenamesRoot .ck-btn.tehlike{background:#3a1420;border-color:#a8485a;color:#ffc4c4}
#codenamesRoot .ck-btn:active{transform:translateY(1px)}
#codenamesRoot .ck-btn:disabled{background:#17223a;border-color:#2b3a58;color:#93a2c0;cursor:not-allowed}
#codenamesRoot .ck-alan{display:block;margin:0 0 12px;font-size:15px;color:var(--sonuk)}
#codenamesRoot :is(.ck-alan,.ck-ipucu) :is(input,select){font:inherit;font-size:16px;width:100%;min-height:44px;margin-top:4px;padding:8px 12px;border-radius:10px;border:1px solid #51658f;background:#0b1424;color:var(--yazi);color-scheme:dark}
#codenamesRoot input::placeholder{color:#93a2c0;opacity:1}
#codenamesRoot .ck-hata{min-height:24px;font-size:15px;color:#ffaaaa}
#codenamesRoot .ck-mesaj{font-size:15px;line-height:1.35;color:var(--yazi);min-height:21px;overflow-wrap:anywhere}

/* Giriş */
#codenamesRoot .ck-home{display:grid;gap:14px;max-width:760px;margin:auto}
#codenamesRoot .ck-home>p{color:var(--sonuk);max-width:52ch}
#codenamesRoot .ck-form{padding:16px;border-radius:14px;background:var(--panel);border:1px solid var(--cizgi)}
#codenamesRoot .ck-form h2{margin-bottom:10px}
#codenamesRoot .ck-form .ck-btn{width:100%}
@media(min-width:720px){#codenamesRoot .ck-home{grid-template-columns:1fr 1fr;align-items:start}#codenamesRoot .ck-home>:not(.ck-form){grid-column:1/-1}}

/* Lobi */
#codenamesRoot .ck-lobby{display:grid;gap:12px;max-width:760px;margin:auto}
#codenamesRoot .ck-satir{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#codenamesRoot .ck-takimlar{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#codenamesRoot .ck-takim{--r:var(--kir);--ra:var(--kir-acik);display:flex;flex-direction:column;gap:12px;padding:0 10px 12px;border-radius:14px;background:var(--panel);border:2px solid var(--r);overflow:hidden}
#codenamesRoot .ck-takim[data-takim=mavi]{--r:var(--mav);--ra:var(--mav-acik)}
#codenamesRoot .ck-takim>h2{display:flex;align-items:center;gap:8px;margin:0 -10px;padding:9px 10px;background:var(--r);color:var(--krem);font-size:17px}
#codenamesRoot .ck-rol{display:grid;gap:6px;align-content:start}
#codenamesRoot .ck-rol>h3{display:flex;align-items:center;gap:6px;color:var(--ra)}
#codenamesRoot .ck-oyuncu{display:flex;align-items:center;gap:6px;min-height:36px;padding:6px 9px;border-radius:8px;background:#1b2a47;font-size:15px;line-height:1.25;overflow-wrap:anywhere}
#codenamesRoot .ck-oyuncu svg{color:var(--altin)}
#codenamesRoot .ck-oyuncu.ben{background:var(--kagit);color:var(--murekkep);font-weight:700}
#codenamesRoot .ck-oyuncu.ben svg{color:#77520a}
#codenamesRoot .ck-oyuncu.koptu{background:transparent;border:1px dashed #7485a8;color:#aebbd4}
#codenamesRoot .ck-oyuncu.koptu::after{content:"koptu";margin-left:auto;font-size:13px}
#codenamesRoot .ck-rol .ck-btn{width:100%;font-size:14px;padding:8px 4px;border-style:dashed}

/* Oyun yerleşimi */
#codenamesRoot .ck-game{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);max-width:720px;margin:auto}
#codenamesRoot .ck-durum{display:grid;grid-template-columns:62px minmax(0,1fr) 62px;gap:8px;align-items:stretch}
#codenamesRoot .ck-skor{--r:var(--kir);--ra:var(--kir-acik);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:70px;border-radius:10px;border:2px solid var(--r);background:var(--zemin);color:var(--ra);font:700 27px/1 Georgia,"Times New Roman",serif}
#codenamesRoot .ck-skor[data-takim=mavi]{--r:var(--mav);--ra:var(--mav-acik)}
#codenamesRoot .ck-skor svg{width:23px;height:23px}
#codenamesRoot[data-sira=kirmizi] .ck-skor[data-takim=kirmizi],#codenamesRoot[data-sira=mavi] .ck-skor[data-takim=mavi]{background:var(--r);color:var(--krem);border-color:var(--ra)}
#codenamesRoot .ck-orta{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center}
#codenamesRoot .ck-sira{font-size:15px;line-height:1.25;font-weight:700;color:var(--sira-acik)}
#codenamesRoot .ck-verilen{font-size:20px;line-height:1.15;font-weight:700;color:var(--yazi);overflow-wrap:anywhere}
#codenamesRoot .ck-verilen b{display:inline-grid;place-items:center;min-width:1.45em;height:1.45em;margin-left:6px;border-radius:50%;background:var(--altin);color:#2b2002;font:700 .85em/1 Georgia,serif}
#codenamesRoot .ck-kalan{font-size:14px;color:var(--sonuk)}
#codenamesRoot .ck-sayac{font-variant-numeric:tabular-nums;font-weight:700;color:var(--yazi)}
#codenamesRoot .ck-sayac{white-space:nowrap}
#codenamesRoot .ck-sayac[data-asama]{margin-left:4px;padding:1px 7px;border-radius:6px;background:#1b2a47}
#codenamesRoot .ck-sayac[data-asama]::before{font-weight:400;color:var(--sonuk)}
#codenamesRoot .ck-sayac[data-asama=ipucu]::before{content:"ipucu "}
#codenamesRoot .ck-sayac[data-asama=tahmin]::before{content:"tahmin "}
#codenamesRoot .ck-sayac.az{color:#ffaaaa;text-decoration:underline}

/* Masa ve kartlar */
#codenamesRoot .ck-tahta{--p:16px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:7px;border-radius:12px;border:3px solid var(--sira);background:
linear-gradient(45deg,var(--bronz) var(--p),transparent 0) 0 100%/50% 50% no-repeat,linear-gradient(135deg,var(--bronz) var(--p),transparent 0) 0 0/50% 50% no-repeat,linear-gradient(225deg,var(--bronz) var(--p),transparent 0) 100% 0/50% 50% no-repeat,linear-gradient(315deg,var(--bronz) var(--p),transparent 0) 100% 100%/50% 50% no-repeat,#1a2740;transition:border-color .3s}
#codenamesRoot .ck-kart{--yuz:var(--kagit);--ink:var(--murekkep);container-type:size;position:relative;display:block;width:100%;height:clamp(54px,calc((100vh - 350px)/5),82px);margin:0;padding:0;border:0;border-radius:5px;overflow:hidden;font:inherit;color:var(--ink);background:linear-gradient(225deg,#1a2740 9px,var(--yuz) 0);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
@supports(height:1svh){#codenamesRoot .ck-kart{height:clamp(54px,calc((100svh - 350px)/5),82px)}}
#codenamesRoot .ck-kart:disabled{cursor:default;opacity:1}
#codenamesRoot .ck-kelime{position:absolute;z-index:2;left:0;right:0;top:50%;transform:translateY(-50%);padding:2px 0;text-align:center;font-weight:700;line-height:1.05;letter-spacing:-.055em;font-size:10px;color:inherit;overflow-wrap:normal;hyphens:none}
/* --n: kelimedeki en uzun parçanın harf sayısı */
@supports(width:1cqi){#codenamesRoot .ck-kelime{font-size:clamp(10px,min(calc(93cqi/(var(--n,11)*.55)),23cqi,30cqb),27px)}}
/* Kapalı fişin alt kenarındaki delikler */
#codenamesRoot .ck-kart::after{content:"";position:absolute;z-index:1;left:12%;right:12%;bottom:9%;height:4px;background:radial-gradient(circle,#9b8458 1.6px,transparent 2px) 0 0/10px 4px repeat-x}
@media(hover:hover){#codenamesRoot .ck-kart[data-durum=kapali]:enabled:hover{--yuz:#fff8e6}}
#codenamesRoot .ck-isaretler{position:absolute;z-index:3;left:3px;top:3px;display:flex;gap:2px;font-size:13px;line-height:1}
#codenamesRoot .ck-isaretler:empty{display:none}
#codenamesRoot .ck-isaretler>*{display:grid;place-items:center;min-width:17px;height:17px;padding:0 2px;border-radius:9px;background:#16233d;color:#fff;font-weight:700}
#codenamesRoot .ck-kart.isaretli{--yuz:#ffd968;box-shadow:0 0 0 3px #fff;z-index:2}
#codenamesRoot .ck-kart.isaretli::after{height:3px;background:var(--murekkep)}

/* Renk tanımları: her rengin bir simgesi ve bir deseni var */
#codenamesRoot .ck-kart[data-renk=kirmizi]{--dolu:var(--kir);--ton:var(--kir-kagit);--desen:repeating-linear-gradient(45deg,#d4616580 0 2px,transparent 2px 8px);--db:auto;--simge:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fbf3df'%3E%3Cpath fill-rule='evenodd' d='M2.5 2 9 6h6l6.5-4-1 11.5L12 22.5 3.5 13.5zM6.6 11l1.3 3 3 .7zM17.4 11l-4.3 3.7 3-.7zM10.3 18.2 12 20l1.7-1.8z'/%3E%3C/svg%3E")}
#codenamesRoot .ck-kart[data-renk=mavi]{--dolu:var(--mav);--ton:var(--mav-kagit);--desen:radial-gradient(circle at 50% 50%,transparent 2.4px,#6aa9dd90 2.6px 3.6px,transparent 3.9px);--db:10px 10px;--simge:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fbf3df'%3E%3Cpath fill-rule='evenodd' d='M3.5 2C6 4 9 4.5 12 4.5S18 4 20.5 2c1 3.4 1 7 1 10.5a9.5 9.5 0 0 1-19 0C2.5 9 2.5 5.4 3.5 2zM8 7.8a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM16 7.8a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM12 13.8l-1.7 2.2L12 18.8l1.7-2.8z'/%3E%3Ccircle cx='8.4' cy='11.1' r='1.4'/%3E%3Ccircle cx='15.6' cy='11.1' r='1.4'/%3E%3C/svg%3E")}
#codenamesRoot .ck-kart[data-renk=tarafsiz]{--dolu:var(--not);--ton:var(--not-kagit);--desen:repeating-linear-gradient(0deg,#9a8e7a70 0 1px,transparent 1px 6px);--db:auto;--simge:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fbf3df'%3E%3Cpath fill-rule='evenodd' d='M6.5 1.5h11c.3 3-2.7 4.8-2.7 7.5s3 3.5 3 6.5c0 1.9-1 3.3-2.3 4h-7c-1.3-.7-2.3-2.1-2.3-4 0-3 3-3.8 3-6.5S6.2 4.5 6.5 1.5zM8.4 3.2c.2.9.6 1.7 1.1 2.5h5c.5-.8.9-1.6 1.1-2.5z'/%3E%3Cpath d='M3.5 20.5h17c-.5 1.3-1.8 2-3.5 2H7c-1.7 0-3-.7-3.5-2z'/%3E%3C/svg%3E")}
#codenamesRoot .ck-kart[data-renk=tuzak]{--dolu:var(--tuz);--ton:var(--tuz-kagit);--desen:repeating-linear-gradient(45deg,#6d6a66 0 2px,transparent 2px 12px),repeating-linear-gradient(-45deg,#6d6a66 0 2px,transparent 2px 12px);--db:auto;--simge:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fbf3df'%3E%3Cpath fill-rule='evenodd' d='M1 11.5C3.5 6.5 6.5 3 9 3c1.3 0 2.2.8 3 .8S13.7 3 15 3c2.5 0 5.5 3.5 8 8.5-2.3 6-6.5 10-11 10s-8.7-4-11-10zM4.5 11.3c1.7 4.5 4.5 7.2 7.5 7.2s5.8-2.7 7.5-7.2c-1-1.9-2.3-3.5-3.5-4.3v2.5H8V7c-1.2.8-2.5 2.4-3.5 4.3z'/%3E%3Cpath d='M7.5 15.3c1-1.8 2.7-2.5 4.5-1.5 1.8-1 3.5-.3 4.5 1.5-1.3 1.5-2.9 2.3-4.5 2.3s-3.2-.8-4.5-2.3z'/%3E%3C/svg%3E")}

/* Anlatıcı, açılmamış: kâğıt hâlâ kâğıt, altında renkli etiket */
#codenamesRoot .ck-kart[data-durum=kapali][data-renk]{--yuz:var(--ton)}
#codenamesRoot .ck-kart[data-durum=kapali][data-renk] .ck-kelime{top:33%}
#codenamesRoot .ck-kart[data-durum=kapali][data-renk]::after{left:0;right:0;bottom:0;height:36%;background:var(--simge) 50% 50%/auto 82% no-repeat,var(--dolu)}

/* Santral ekranını saklarsa renkler kâğıt altında kalır */
#codenamesRoot .ck-tahta.sakli .ck-kart[data-durum=kapali]{--yuz:var(--kagit)}
#codenamesRoot .ck-tahta.sakli .ck-kart[data-durum=kapali] .ck-kelime{top:50%}
#codenamesRoot .ck-tahta.sakli .ck-kart[data-durum=kapali]::after{left:12%;right:12%;bottom:9%;height:4px;background:radial-gradient(circle,#9b8458 1.6px,transparent 2px) 0 0/10px 4px repeat-x}

/* Açılmış: bütün yüz dolu renk ve desen */
#codenamesRoot .ck-kart[data-durum=acik]{--ink:var(--krem);background:var(--desen) 0 0/var(--db),var(--dolu);box-shadow:inset 0 0 0 2px #0006;animation:ck-cevir .46s cubic-bezier(.4,.1,.3,1) backwards}
#codenamesRoot .ck-kart[data-durum=acik][data-renk=tuzak]{box-shadow:inset 0 0 0 2px var(--krem)}
#codenamesRoot .ck-kart[data-durum=acik] .ck-kelime{top:34%;background:var(--dolu);animation:ck-murekkep .46s backwards}
#codenamesRoot .ck-kart[data-durum=acik]::after{left:50%;right:auto;bottom:5%;height:42%;width:44cqb;transform:translateX(-50%);background:var(--simge) 50% 50%/auto 84% no-repeat,var(--dolu);border-radius:5px;animation:ck-gel .46s backwards}
#codenamesRoot .ck-kart[data-durum=acik]::before{content:"";position:absolute;z-index:1;inset:0;background:var(--kagit);opacity:0;animation:ck-kagit .46s backwards}
#codenamesRoot[data-rol=anlatici] .ck-kart[data-durum=acik] .ck-kelime{text-decoration:line-through;text-decoration-thickness:2px}
@keyframes ck-cevir{0%{transform:perspective(420px) rotateY(0)}50%{transform:perspective(420px) rotateY(90deg) scale(1.08)}50.01%{transform:perspective(420px) rotateY(-90deg) scale(1.08)}100%{transform:perspective(420px) rotateY(0)}}
@keyframes ck-kagit{0%,50%{opacity:1}50.01%,100%{opacity:0}}
@keyframes ck-gel{0%,50%{opacity:0}50.01%,100%{opacity:1}}
@keyframes ck-murekkep{0%,50%{color:#251a14;background:transparent}50.01%,100%{color:#fbf3df;background:var(--dolu)}}

/* Alt şerit: anlatıcıda ipucu formu, ajanda eylemler */
#codenamesRoot .ck-ipucu{display:grid;grid-template-columns:minmax(0,1fr) 68px auto;gap:8px;align-items:end;margin:0}
#codenamesRoot .ck-ipucu label{font-size:14px;color:var(--sonuk)}
#codenamesRoot .ck-ipucu :is(input,select){padding:8px}
#codenamesRoot .ck-ipucu-sayi{text-align:center}
#codenamesRoot .ck-eylem{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
#codenamesRoot .ck-eylem>.ck-btn:only-child{grid-column:1/-1}
#codenamesRoot .ck-eylem .ck-btn{overflow-wrap:anywhere}
#codenamesRoot .ck-gecmis{list-style:none;padding:4px 12px;border-radius:12px;background:var(--panel);border:1px solid var(--cizgi);font-size:15px;max-height:260px;overflow-y:auto;scrollbar-color:#51658f transparent}
#codenamesRoot .ck-gecmis:empty{display:none}
#codenamesRoot .ck-gecmis li{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;padding:8px 0;border-top:1px solid var(--cizgi)}
#codenamesRoot .ck-gecmis li:first-child{border:0}
#codenamesRoot .ck-gecmis li[data-takim=kirmizi]>:is(svg,b){color:var(--kir-acik)}
#codenamesRoot .ck-gecmis li[data-takim=mavi]>:is(svg,b){color:var(--mav-acik)}
#codenamesRoot .ck-gecmis li span{color:var(--sonuk)}

/* Sonuç */
#codenamesRoot .ck-sonuc{--r:var(--kir);display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;align-items:center;padding:12px 14px;border-radius:12px;background:var(--r);border:3px solid var(--bronz);color:var(--krem);animation:ck-damga .32s ease-out backwards}
#codenamesRoot .ck-sonuc[data-takim=mavi]{--r:var(--mav)}
#codenamesRoot .ck-sonuc>svg{width:64px;height:64px;grid-row:1/3}
#codenamesRoot .ck-sonuc h2{font:700 28px/1.1 Georgia,"Times New Roman",serif;color:inherit;align-self:end}
#codenamesRoot .ck-sonuc p{font-size:15px;line-height:1.35;align-self:start}
#codenamesRoot .ck-sonuc .ck-satir{grid-column:1/-1;margin-top:8px}
#codenamesRoot .ck-sonuc .ck-btn{flex:1}
#codenamesRoot .ck-sonuc .ck-btn.sakin{border-color:var(--krem);color:var(--krem)}
@keyframes ck-damga{from{transform:scale(1.12);opacity:0}}

@media(min-width:900px){
#codenamesRoot .ck-game{max-width:1120px;grid-template-columns:minmax(0,1fr) 300px;grid-template-rows:auto auto auto 1fr;gap:12px 16px;align-items:start}
#codenamesRoot :is(.ck-durum,.ck-sonuc){grid-column:1/-1}
#codenamesRoot .ck-durum{grid-template-columns:120px minmax(0,1fr) 120px}
#codenamesRoot .ck-skor{flex-direction:row;gap:12px;font-size:38px}
#codenamesRoot .ck-skor svg{width:36px;height:36px}
#codenamesRoot .ck-sira{font-size:17px}#codenamesRoot .ck-verilen{font-size:28px}
#codenamesRoot .ck-tahta{--p:26px;grid-column:1;grid-row:2/5;gap:8px;padding:14px}
#codenamesRoot .ck-kart{height:clamp(64px,calc((100vh - 290px)/5),124px)}
#codenamesRoot .ck-game>:is(.ck-ipucu,.ck-eylem,.ck-mesaj,.ck-gecmis){grid-column:2}
#codenamesRoot .ck-ipucu{grid-template-columns:1fr 84px}
#codenamesRoot .ck-ipucu .ck-btn{grid-column:1/-1}
#codenamesRoot .ck-eylem{grid-template-columns:1fr}
#codenamesRoot .ck-gecmis{max-height:46vh}
}
@media(prefers-reduced-motion:reduce){#codenamesRoot *,#codenamesRoot *::before,#codenamesRoot *::after{animation:none!important;transition:none!important}}
@media(forced-colors:active){#codenamesRoot .ck-kart{border:1px solid;forced-color-adjust:none}}

#codenamesRoot .ck-surum{font-size:14px;font-weight:400;color:#aebbd4;white-space:nowrap}
`;
const loaded = {};
const load = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; s.remove(); no(new Error("yüklenemedi")); }; document.head.append(s); }));

const el = (t, c, x, ...k) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; e.append(...k.filter(Boolean)); return e; };
const simge = k => { if (!SIMGE[k]) { const s = el("span", "ck-simge", HARF[k]); s.setAttribute("aria-hidden", "true"); return s; } const t = document.createElement("template"); t.innerHTML = SIMGE[k]; return t.content.firstElementChild; };
const list = o => Object.entries(o || {}).filter(([, v]) => v != null);
/* Kriptografik rastgele: 0..n-1, yanlılık olmadan */
const rnd = n => { const a = new Uint32Array(1), m = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; };
const karistir = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---- İpucu denetimi (ARASTIRMA.md) ---- */
const nrm = s => s.normalize("NFC").trim().toLocaleUpperCase("tr-TR").replace(/Â/g, "A").replace(/Î/g, "İ").replace(/Û/g, "U");
const duz = s => s.replace(/[ÇĞIİÖŞÜ]/g, c => ({ Ç: "C", Ğ: "G", I: "I", İ: "I", Ö: "O", Ş: "S", Ü: "U" })[c]);
const EK = /^(L[AE]R|[CÇ][IİUÜ]|L[IİUÜ]K?|S[IİUÜ]Z|[CÇ][IİUÜ]K|[CÇ][AE]|[DT][AE]N?|[YN]?[IİUÜ]|[YN]?[AE]|N?[IİUÜ]N|[IİUÜ]?M|[IİUÜ]?M[IİUÜ]Z|[IİUÜ]?N[IİUÜ]Z|S[IİUÜ]|K[IİUÜ]|Y?L[AE])+$/;
function kokler(w) {
  const k = [w], s = w.slice(-1), b = w.slice(0, -1), y = { P: "B", Ç: "C", T: "D", K: "Ğ" }[s];
  if (y) k.push(b + y); if (/NK$/.test(w)) k.push(b + "G");
  if (/[AEIİOÖUÜ][^AEIİOÖUÜ][IİUÜ][^AEIİOÖUÜ]$/.test(w)) k.push(w.slice(0, -2) + s); return k;
}
const SOZ = new Set(HAVUZ);
function denetle(ipucu, kapali) {
  const c = nrm(ipucu); if (!/^[A-PR-VYZÇĞİÖŞÜ]{2,20}$/.test(c)) return { d: "engel", w: null }; let u = null;
  for (const h of kapali) {
    const w = nrm(h); if (c === w) return { d: "engel", w: h };
    for (const [a, b] of [[w, c], [c, w]]) if (a.length >= 2) for (const k of kokler(a))
      if (b.startsWith(k) && EK.test(b.slice(k.length))) { if (a === w && w.length >= 4 && !SOZ.has(c)) return { d: "engel", w: h }; u = u || h; }
    if (duz(c) === duz(w) || (w.length >= 3 && c.includes(w)) || (c.length >= 3 && w.includes(c))) u = u || h;
  }
  return u ? { d: "uyar", w: u } : { d: "tamam", w: null };
}
/* 25 kelime: önceki elin kelimeleri atlanır, biri ötekinin başlangıcı olan çift konmaz */
function kelimeSec(onceki) {
  const x = new Set(onceki), al = [];
  for (const w of [...karistir(HAVUZ.filter(w => !x.has(w))), ...karistir(HAVUZ.filter(w => x.has(w)))]) { if (al.length === 25) break; if (!al.some(a => a.startsWith(w) || w.startsWith(a))) al.push(w); }
  return al;
}
const semaKur = ilk => karistir((ilk.repeat(9) + diger(ilk).repeat(8) + "t".repeat(7) + "x").split(""));

window.initCodenames = function () {
const root = document.getElementById("codenamesRoot"); if (!root) return () => {};
if (!document.getElementById("codenamesStyles")) { const s = el("style"); s.id = "codenamesStyles"; s.textContent = CSS; document.head.append(s); }
const btn = (x, c, f, kim) => { const b = el("button", "ck-btn " + (c || ""), x); b.type = "button"; if (f) b.onclick = f; if (kim) b.dataset.is = kim; return b; };
const alan = (x, ad, max, p) => { const i = el("input"); i.name = ad; i.maxLength = max; i.placeholder = p; i.autocomplete = "off"; return el("label", "ck-alan", x, i); };
/* Geri alınamayan düğmeler: ilk dokunuş sorar, ikincisi yapar */
const eminBtn = (x, c, f, kim) => { let t = 0, ilk = 0; const b = btn(x, c, () => { if (t && Date.now() - ilk < EMIN) return; if (t) { clearTimeout(t); t = 0; b.textContent = x; return f(); } b.textContent = "Emin misin?"; ilk = Date.now(); t = setTimeout(() => { t = 0; b.textContent = x; }, 3000); }, kim); return b; };

let dead = false;
const mesaj = el("p", "ck-mesaj"); mesaj.setAttribute("aria-live", "polite");
const say = t => { if (!dead) mesaj.textContent = t; };

/* ---- Oda durumu ---- */
let db, uid, base = null, S = null, K = null, keyEl = null, keyOff = null, off = [], clock = 0, online = false, entering = false, goneT, resumed = false, epoch = 0, sonDeneme = {}, sakli = false;
const TS = () => Makara.ZAMAN, now = () => Date.now() + clock;
const save = v => { try { v ? localStorage.setItem(SAVE, JSON.stringify(v)) : localStorage.removeItem(SAVE); } catch (e) {} };
const P = () => (S && S.players) || {}, nm = u => (P()[u] || {}).name || "Ayrılan oyuncu";
const isMod = () => !!S && S.mod === uid;
const anl = t => (S.anlatici || {})[t] || null;
const anlaticiyim = () => anl("k") === uid || anl("m") === uid;
const rolOf = u => { const p = P()[u] || {}; if (!p.takim) return ""; return anl(p.takim) === u ? "anlatici" : (S.phase !== "lobby" && (S.gordu || {})[u]) ? "izleyici" : "ajan"; };
const benT = () => (P()[uid] || {}).takim || "", burada = u => { const p = P()[u]; return !!p && !!p.online && !p.left; };
const kelime = i => (S.kelimeler || {})[i] || "", acik = i => (S.open || {})[i] || null;
const ajanlar = t => list(P()).filter(([u, p]) => p.takim === t && rolOf(u) === "ajan" && burada(u)).map(x => x[0]);
const roomId = n => n.trim().toLocaleLowerCase("tr").replace(/[.#$\[\]\/\s\x00-\x1f\x7f]+/g, "-").slice(0, 40);
const ipucuNow = () => (S.ipucu || {})[S.tur.no] || null;
const ilkHak = p => p.s > 0 ? p.s + 1 : 99, sayiYaz = s => s === -1 ? "∞" : String(s);
const siraAjani = () => S.phase === "oyun" && S.tur.takim === benT() && rolOf(uid) === "ajan" && S.tur.asama === "tahmin";
const turBitebilir = () => { const p = ipucuNow(); return S.tur.asama === "tahmin" && !!p && !S.guess && S.tur.hak < ilkHak(p); };
const itirazEdebilir = () => { const p = S.phase === "oyun" && S.tur.asama === "tahmin" && ipucuNow(); return !!p && !S.guess && S.tur.hak === ilkHak(p) && anl(diger(S.tur.takim)) === uid && ((S.itiraz || {})[diger(S.tur.takim)] || 0) < 2; };
/* Süreyi ilerleten anlatıcı: sıradaki; tahminde o koptuysa öteki. Kopuksa süre durur, dönünce yeniden sayılır */
const esasAnl = () => S.tur.asama === "ipucu" || burada(anl(S.tur.takim)) ? anl(S.tur.takim) : anl(diger(S.tur.takim));
const bitisAni = () => Math.max(S.tur.bas, (P()[esasAnl()] || {}).at || 0) + S.sure * 1000 + (S.tur.asama === "ipucu" && S.tur.no <= 2 ? 60000 : 0);
const sonrakiTur = () => ({ no: S.tur.no + 1, takim: diger(S.tur.takim), asama: "ipucu", hak: 0, bas: TS() });
const YOK = "Bağlantı yok. Geri gelince tekrar dene.";
const fail = e => { console.warn(OYUN_ADI + ":", e && e.message); say(!online || (e && e.code === "NETWORK") ? YOK : "Bu işlem yapılamadı, oda bu arada değişmiş olabilir."); };
/* Kopukken verilen komut kuyruğa girmez: geri gelince habersiz çalışmasın */
const bagli = () => !!base && (online || (say(YOK), false));
/* Oda altına yazar. Sonuç true/false döner */
const yaz = (u, hata) => base && !online ? ((hata || fail)(Object.assign(new Error(YOK), { code: "NETWORK" })), Promise.resolve(false)) : base ? base.child("room").update(u).then(() => true, e => { (hata || fail)(e); return false; }) : Promise.resolve(false);
const canli = () => { if (base && isMod()) base.child("info/at").set(TS()).catch(() => {}); };
function eksik() {
  for (const t of ["k", "m"]) { if (!anl(t) || !burada(anl(t))) return TAKIM[t] + " takıma anlatıcı lazım."; if (!ajanlar(t).length) return TAKIM[t] + " takıma en az bir ajan lazım."; }
  return "";
}
const TEMIZ = () => { const u = { key: null }; for (const x of ["gordu", "open", "ipucu", "tur", "guess", "kalan", "kazanan", "isaret", "itiraz"]) u["room/" + x] = null; return u; };

/* ---- Lobi işlemleri ---- */
function rolSec(t, rol) {
  const u = { ["players/" + uid + "/takim"]: t };
  for (const x of ["k", "m"]) if (anl(x) === uid && !(x === t && rol === "anlatici")) u["anlatici/" + x] = null;
  if (rol === "anlatici" && anl(t) !== uid) u["anlatici/" + t] = uid;
  yaz(u, () => say("Bu yeri az önce başkası aldı."));
}
function takimlariKaristir() {
  const o = karistir(list(P()).filter(([u]) => burada(u)).map(x => x[0]));
  if (o.length < 4) return say("Karıştırmak için " + (4 - o.length) + " kişi daha lazım.");
  const u = { "anlatici/k": o[0], "anlatici/m": o[1] }, ters = rnd(2);
  list(P()).forEach(([p]) => u["players/" + p + "/takim"] = "");
  o.forEach((p, i) => u["players/" + p + "/takim"] = (i < 2 ? i : (i + ters) % 2) ? "m" : "k");
  yaz(u).then(ok => ok && say("Takımlar karıştırıldı."));
}
function anlaticiyiDondur() { // her takımda sıradaki bağlı oyuncu anlatıcı olur
  const u = {}, ad = [];
  for (const t of ["k", "m"]) { const c = list(P()).filter(([x, p]) => p.takim === t && burada(x)).map(x => x[0]).sort(), y = c[(c.indexOf(anl(t)) + 1) % c.length]; if (y && y !== anl(t)) { u["anlatici/" + t] = y; ad.push(TAKIM[t] + ": " + nm(y)); } }
  if (!ad.length) return say("Döndürmek için bir takımda en az iki oyuncu olmalı."); yaz(u).then(ok => ok && say("Yeni anlatıcılar. " + ad.join(", ") + "."));
}
function baslat() {
  if (!bagli()) return;
  const e = eksik(); if (e) return say(e + (S.phase === "bitti" ? " Lobiye dönüp takımları düzenle." : ""));
  const kel = {}; kelimeSec(list(S.kelimeler).map(x => x[1])).forEach((w, i) => kel[i] = w);
  base.update(Object.assign(TEMIZ(), { "room/phase": "kur", "room/ilk": S.ilk ? diger(S.ilk) : "km"[rnd(2)], "room/el": (S.el || 0) + 1, "room/kelimeler": kel })).then(canli, fail);
}
function lobiyeDon() {
  if (!bagli()) return;
  const u = Object.assign(TEMIZ(), { "room/phase": "lobby" });
  list(P()).forEach(([k, p]) => { if (p.left) { u["room/players/" + k] = null; for (const t of ["k", "m"]) if (anl(t) === k) u["room/anlatici/" + t] = null; } });
  base.update(u).then(canli, fail);
}
const lobiyiKapat = () => bagli() && base.update({ info: null, code: null, join: null, key: null, room: null }).catch(fail);

/* ---- Anlatıcının cihazı: şemayı kurar, okur, tahminleri açar ---- */
function kuruluma() { // mod başlatınca başlayan takımın anlatıcısı şemayı üretir; 2,5 sn içinde olmazsa öteki anlatıcı
  if (!S || S.phase !== "kur" || !anlaticiyim()) return;
  const el0 = S.el; if (sonDeneme.kur) return; sonDeneme.kur = true;
  sonra(anl(S.ilk) === uid ? 0 : 2500, () => {
    if (!S || S.phase !== "kur" || S.el !== el0) return;
    const s = semaKur(S.ilk), key = { s: s.join("") }; s.forEach((r, i) => key[i] = r);
    base.update({ ["key/" + el0]: key, ["room/gordu/" + uid]: true, "room/phase": "oyun", "room/tur": { no: 1, takim: S.ilk, asama: "ipucu", hak: 0, bas: TS() }, "room/kalan": { [S.ilk]: 9, [diger(S.ilk)]: 8 } })
      .catch(() => sonra(1500, () => { sonDeneme.kur = false; kuruluma(); }));
  });
}
function semayiBirak() { if (keyOff) keyOff(); keyOff = null; keyEl = null; K = null; }
function semayiOku() {
  const bitti = S && S.phase === "bitti";
  if (!S || !(bitti || (S.phase === "oyun" && anlaticiyim()))) return semayiBirak();
  if (keyEl === S.el) return;
  semayiBirak(); const e0 = keyEl = S.el, b = base;
  const tekrar = () => { if (keyEl === e0 && base === b) { semayiBirak(); sonra(1200, () => { if (S) { semayiOku(); ciz(); } }); } };
  if (!anlaticiyim()) { // el bitti: herkes yalnızca biten elin şemasını bir kez okur
    b.child("key/" + e0).get().then(s => { if (!dead && base === b && keyEl === e0) { const v = s.val(); K = v && v.s ? v.s.split("") : null; ciz(); } }, tekrar); return;
  }
  // önce "şemayı gördü" kaydı yazılır; kural bu kayıt olmadan okutmaz, kaydı olan bu elde bir daha ajan olamaz
  ((S.gordu || {})[uid] ? Promise.resolve() : b.child("room/gordu/" + uid).set(true)).then(() => {
    if (dead || base !== b || keyEl !== e0) return;
    const r = b.child("key/" + e0), cb = r.on("value", s => { if (keyEl !== e0) return; const v = s.val(); K = v && v.s ? v.s.split("") : null; ciz(); hakem(); }, tekrar);
    keyOff = () => r.off("value", cb);
  }, tekrar);
}
function hakem() { // sıradaki takımın anlatıcısı hemen, öteki 2 sn sonra açar; kural ilk açanı kabul eder
  if (!S || S.phase !== "oyun" || !S.guess || !K || !anlaticiyim()) return;
  const kimlik = () => S.el + ":" + S.tur.no + ":" + S.guess.i, id = kimlik(); if (sonDeneme.ac === id) return; sonDeneme.ac = id;
  sonra(anl(S.tur.takim) === uid ? 0 : 2000, function ac() {
    if (!S || S.phase !== "oyun" || !S.guess || id !== kimlik()) return; if (!K) { sonDeneme.ac = ""; return; }
    const { i, u } = S.guess, r = K[i], t = S.tur, y = { ["open/" + i]: { r, u, no: t.no, t: TS() }, guess: null };
    let kazanan = r === "x" ? diger(t.takim) : null;
    if (r === "k" || r === "m") { y["kalan/" + r] = S.kalan[r] - 1; if (S.kalan[r] === 1) kazanan = r; }
    if (kazanan) { y.phase = "bitti"; y.kazanan = kazanan; y["skor/" + kazanan] = ((S.skor || {})[kazanan] || 0) + 1; }
    else if (r === t.takim && t.hak > 1) y.tur = { no: t.no, takim: t.takim, asama: "tahmin", hak: t.hak - 1, bas: t.bas };
    else y.tur = sonrakiTur();
    yaz(y, () => sonra(1500, ac));
  });
}

/* ---- Oyun hamleleri ---- */
let onizle = 0; // önizleme açıldığı an; 0 = yazma hâli
function ipucuSil() { onizle = 0; g.kelime.value = g.sayi.value = g.hata.textContent = ""; }
function ipucuVer(e) {
  e.preventDefault(); const k = nrm(g.kelime.value), s = +g.sayi.value; g.hata.textContent = "";
  if (!S || S.phase !== "oyun" || S.tur.asama !== "ipucu" || S.tur.takim !== benT() || rolOf(uid) !== "anlatici") return;
  const r = denetle(k, [...Array(25).keys()].filter(i => !acik(i)).map(kelime));
  if (r.d === "engel") { g.hata.textContent = r.w ? "Masadaki " + r.w + " kelimesi ya da onun ekli hâli ipucu olamaz." : "İpucu tek kelime olmalı: 2-20 harf; boşluk, rakam, tire ve Q, W, X yok."; return; }
  if (g.sayi.value === "") { g.hata.textContent = "Kaç kelimeyi anlattığını seç."; g.sayi.focus(); return; }
  if (!onizle) { onizle = Date.now(); if (r.d === "uyar") g.hata.textContent = r.w + " ile aynı kökten mi? Değilse gönder."; ciz(); g.gonder.focus(); return; }
  if (Date.now() - onizle < EMIN || !bagli()) return;
  yaz({ ["ipucu/" + S.tur.no]: { k, s, takim: S.tur.takim, u: uid, t: TS() }, tur: { no: S.tur.no, takim: S.tur.takim, asama: "tahmin", hak: s > 0 ? s + 1 : 99, bas: TS() } })
    .then(ok => { if (ok) ipucuSil(); });
}
const isaretim = () => { const m = (S.isaret || {})[uid]; return m && m.no === S.tur.no && !acik(m.i) ? m.i : null; };
function kartaBas(i) {
  if (!S || S.phase !== "oyun" || acik(i)) return;
  if (!siraAjani()) return say(rolOf(uid) === "ajan" ? (S.tur.takim === benT() ? "Önce anlatıcının ipucu vermesi gerek." : "Sıra karşı takımda.") : "Kelimeleri yalnızca ajanlar seçer.");
  if (S.guess) return say(nm(S.guess.u) + " az önce " + kelime(S.guess.i) + " kelimesini seçti.");
  if (!bagli()) return;
  base.child("room/isaret/" + uid).set(isaretim() === i ? null : { i, no: S.tur.no }).catch(() => {});
}
function tahminEt() {
  const i = isaretim(); if (i == null || !siraAjani() || S.guess) return;
  yaz({ guess: { i, u: uid, no: S.tur.no, t: TS(), ac: list(S.open).length }, ["isaret/" + uid]: null }, () => say(!online ? YOK : S && S.guess ? nm(S.guess.u) + " senden önce " + kelime(S.guess.i) + " kelimesini seçti." : "Tahminin geçmedi. Başkası senden önce seçti ya da sıra değişti."));
}
const turuBitir = () => { if (S && siraAjani() && turBitebilir()) yaz({ tur: sonrakiTur() }); };
const itirazEt = () => { if (!S || !itirazEdebilir()) return; const d = diger(S.tur.takim); yaz({ ["ipucu/" + S.tur.no + "/iptal"]: true, ["itiraz/" + d]: ((S.itiraz || {})[d] || 0) + 1, tur: sonrakiTur() }, () => say("İtiraz geçmedi, ilk tahmin yapılmış olabilir.")); };
const turuGec = () => { if (isMod() && S.phase === "oyun") yaz({ tur: sonrakiTur(), guess: null }); };
const takimaGir = t => yaz({ ["players/" + uid + "/takim"]: t });
const anlaticiYap = (t, u) => yaz(Object.assign({ ["anlatici/" + t]: u }, S.phase === "oyun" && S.tur.takim === t ? { tur: Object.assign({}, S.tur, { bas: TS() }) } : {}), () => say("Bu yer az önce doldu ya da anlatıcı geri döndü."));
/* Anlatıcı ayrıldıysa hemen, koptuysa 10 sn sonra takımdaki bir ajan yerine geçebilir */
const tekrarsiz = t => S.phase !== "lobby" && !ajanlar(t).length; // takımda tahmin edecek bağlı kimse yok
const uzunKopuk = t => { const p = P()[anl(t)]; return !p || !!p.left || (!p.online && now() - p.at > WAIT + 500); };

/* ---- Ekranlar ---- */
const anahtar = new Map();
/* İçerik değişmediyse dokunmaz: odak ve "Emin misin?" kaybolmaz */
function doldur(kutu, k, uret) {
  k = JSON.stringify(k); if (anahtar.get(kutu) === k) return; anahtar.set(kutu, k);
  const f = document.activeElement, is = f && kutu.contains(f) && f.dataset.is; kutu.replaceChildren(...uret().filter(Boolean));
  if (is) { const y = [...kutu.querySelectorAll("[data-is]")].find(x => x.dataset.is === is); if (y) y.focus(); }
}
const form = (sinif, baslik, alanlar, dugme, f) => {
  const h = el("p", "ck-hata"), b = el("button", "ck-btn ana", dugme), e = el("form", "ck-form " + sinif, null, el("h2", "", baslik), ...alanlar, h, b); h.setAttribute("aria-live", "polite"); e.noValidate = true; e.onsubmit = v => { v.preventDefault(); f(); };
  return Object.assign(e, { hata: h, dugme: b, al: n => e.elements[n].value.trim() });
};
const fKur = form("ck-kur", "Lobi kur", [alan("Lobi adı", "lobi", 28, "Örnek: Cuma gecesi"), alan("Lobi şifresi", "sifre", 20, "Arkadaşlarına söyle"), alan("Adın", "ad", 16, "Oyunda görünecek ad")], "Lobi kur ve gir", kur);
const fGir = form("ck-katil", "Lobiye katıl", [alan("Lobi adı", "lobi", 28, "Davet linkinde yazar"), alan("Lobi şifresi", "sifre", 20, "Arkadaşından iste"), alan("Adın", "ad", 16, "Oyunda görünecek ad")], "Katıl", gir);
const kural = () => el("details", "ck-kural", null, el("summary", "", "Nasıl oynanır?"),
  el("ol", "", null, ...["Her takımda bir Santral (anlatıcı) vardır, ötekiler Kulak (ajan) olur. Renkleri yalnız Santraller görür.", "Santral tek kelime ve bir sayı söyler: RÜZGAR, 3. Sayı, kaç kelimeyi anlattığıdır.", "Kulaklar karta dokunup işaretler, sonra “kartını aç” ile onaylar. En çok sayının bir fazlası kadar tahmin yapılır.", "Kendi renginiz çıkarsa sürer, başka renk turu bitirir. Bütün kelimelerini önce bulan takım kazanır, tuzağı açan kaybeder."].map(x => el("li", "", x))),
  el("div", "ck-simgeler", null, ...[["kirmizi", "Kırmızı takım"], ["mavi", "Mavi takım"], ["tarafsiz", "Tarafsız, tur biter"], ["tuzak", "Tuzak, oyun biter"], ["anlatici", "Santral"], ["ajan", "Kulak"], ["mod", "Mod"]].map(([k, x]) => el("span", "", null, simge(k), el("span", "", x)))));
const inv = new URLSearchParams(location.search).get("lobi");
if (inv) { fGir.elements.lobi.value = inv.slice(0, 28); fGir.querySelector("h2").after(el("p", "ck-davet", "“" + inv.slice(0, 28) + "” lobisine davet edildin. Şifreyi ve adını gir.")); }
const tanitim = el("p", "", "Anlatıcı tek kelimelik ipucu verir, ajanlar masadaki doğru kelimeleri bulur. Tuzağa basan takım anında kaybeder. En az dört kişi gerekir.");
const home = el("div", "ck-home", null, el("h1", "", OYUN_ADI + " ", el("small", "ck-surum", SURUM)), el("p", "ck-altbaslik", OYUN_ALTBASLIK), ...(inv ? [fGir, fKur, tanitim, kural()] : [tanitim, kural(), fKur, fGir]));
const lobby = el("div", "ck-lobby"), game = el("div", "ck-game");
root.replaceChildren(home, lobby, game, mesaj);

const g = { durum: el("div", "ck-durum"), sonuc: el("div", "ck-sonuc"), tahta: el("div", "ck-tahta"), kelime: el("input", "ck-ipucu-kelime"), sayi: el("select", "ck-ipucu-sayi"), hata: el("p", "ck-hata"), yan: el("div", "ck-yan"), gecmis: el("ul", "ck-gecmis"), alt: el("div", "ck-satir ck-alt") };
g.kelime.maxLength = 20; g.kelime.placeholder = "Tek kelime"; g.kelime.autocomplete = "off"; g.kelime.name = "ipucu"; g.sayi.name = "sayi"; g.hata.setAttribute("aria-live", "polite");
{ const o = el("option", "", "–"); o.value = ""; o.setAttribute("aria-label", "Sayı seç"); g.sayi.append(o); }
for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, -1]) { const o = el("option", "", sayiYaz(v)); o.value = v; if (v < 0) o.setAttribute("aria-label", "Sınırsız"); g.sayi.append(o); }
g.sayi.onchange = () => { g.hata.textContent = ""; if (g.sayi.value === "-1") say("Sınırsız: ajanların tahmin sınırı olmaz, sayı söylemezsin."); if (g.sayi.value === "0") say("0: bu ipucuyla ilgili kelimelere dokunmayın demek. Tahmin sınırı olmaz."); };
g.form = el("form", "ck-ipucu", null, el("label", "", "İpucu", g.kelime), el("label", "", "Sayı", g.sayi), g.gonder = el("button", "ck-btn ana", "Önizle"), g.degis = btn("Değiştir", "sakin", () => { onizle = 0; g.hata.textContent = ""; ciz(); g.kelime.focus(); }, "degis"), g.hata); g.form.onsubmit = ipucuVer; g.kelime.oninput = () => g.hata.textContent = "";
g.onay = btn("Kelime seç", "ana", tahminEt, "onay"); g.bitir = btn("Turu bitir", "sakin", turuBitir, "turbitir");
g.goz = btn("Renkleri gizle", "sakin", () => { sakli = !sakli; ciz(); }, "goz"); g.itiraz = eminBtn("İtiraz et", "sakin", itirazEt, "itiraz");
g.eylem = el("div", "ck-eylem", null, g.onay, g.bitir, g.goz, g.itiraz);
g.sira = el("div", "ck-sira"); g.verilen = el("div", "ck-verilen"); g.hakY = el("span", "ck-hak"); g.sayac = el("span", "ck-sayac"); g.kalan = el("div", "ck-kalan", null, g.hakY, g.sayac);
g.skor = {}; for (const t of ["k", "m"]) { const n = el("span"), e = el("div", "ck-skor", null, simge(AD[t]), n); e.dataset.takim = AD[t]; e.setAttribute("role", "img"); g.skor[t] = { e, n }; }
g.durum.append(g.skor.k.e, el("div", "ck-orta", null, g.sira, g.verilen, g.kalan), g.skor.m.e);
/* Kart düğmeleri bir kez kurulur, sonra yalnızca nitelikleri değişir */
g.kart = [...Array(25).keys()].map(i => { const w = el("span", "ck-kelime"), m = el("span", "ck-isaretler"), b = el("button", "ck-kart", null, w, m); b.type = "button"; b.dataset.i = i; b.onclick = () => kartaBas(i); g.tahta.append(b); return { b, w, m }; });
g.iptal = eminBtn("Eli iptal et", "tehlike", lobiyeDon, "iptal"); g.gec = eminBtn("Turu geç", "sakin", turuGec, "gec"); g.alt.append(g.gec, g.iptal, eminBtn("Çık", "sakin", quit, "cik"));
g.ben = el("summary"); g.kadroIc = el("div", "ck-kadro-ic"); g.kadro = el("details", "ck-kadro", null, g.ben, g.kadroIc);
game.append(g.durum, g.sonuc, g.kadro, g.tahta, g.form, g.eylem, g.yan, g.gecmis, kural(), g.alt);

const kurallar = kural(); // lobi yeniden çizilse de açık kalır
function lobiCiz() {
  const mod = isMod(), e = eksik(), n = list(P()).filter(([u]) => burada(u)).length;
  doldur(lobby, [S.name, S.mod, list(P()).map(([u, p]) => [u, p.name, p.online, p.left, p.takim]), S.anlatici, S.sure, S.skor], () => {
    const oyuncu = ([u, p]) => {
      const d = el("div", "ck-oyuncu" + (u === uid ? " ben" : "") + (u === S.mod ? " mod" : "") + (burada(u) ? "" : " koptu"), null, u === S.mod && simge("mod"), el("span", "", p.name));
      if (u === S.mod) d.title = "Mod";
      if (mod && u !== uid && !burada(u)) d.append(btn("Çıkar", "sakin", () => { const y = { ["players/" + u]: null }; for (const t of ["k", "m"]) if (anl(t) === u) y["anlatici/" + t] = null; yaz(y); }, "at" + u));
      return d;
    };
    const hepsi = list(P()).filter(([, p]) => !p.left).sort((a, b) => a[1].name.localeCompare(b[1].name, "tr"));
    const takim = t => {
      const rol = (r, ad, dugme) => {
        const kim = hepsi.filter(([u, p]) => p.takim === t && (anl(t) === u) === (r === "anlatici")), d = el("div", "ck-rol", null, el("h3", "", null, simge(r), el("span", "", ad)), ...kim.map(oyuncu)); d.dataset.rol = r;
        if (!kim.some(([u]) => u === uid) && (r === "ajan" || !kim.length)) d.append(btn(dugme, "sakin", () => rolSec(t, r), r + t)); return d;
      };
      const d = el("div", "ck-takim", null, el("h2", "", null, simge(AD[t]), el("span", "", TAKIM[t] + ((S.skor || {})[t] ? ": " + S.skor[t] : ""))), rol("anlatici", "Santral (anlatıcı)", "Anlatıcı ol"), rol("ajan", "Kulaklar (ajan)", "Ajan ol")); d.dataset.takim = AD[t]; return d;
    };
    const bos = hepsi.filter(([, p]) => !p.takim), sec = el("select"); sec.name = "sure"; sec.dataset.is = "sure";
    for (const [v, x] of [[0, "Kapalı"], [60, "60 saniye"], [90, "90 saniye"], [120, "120 saniye"]]) { const q = el("option", "", x); q.value = v; sec.append(q); }
    sec.value = S.sure; sec.disabled = !mod; sec.onchange = () => yaz({ sure: +sec.value });
    const kimler = hepsi.filter(([u]) => u !== uid && burada(u)), dev = el("select"); dev.name = "devret"; dev.append(el("option", "", "Kişi seç")); kimler.forEach(([u, p]) => { const q = el("option", "", p.name); q.value = u; dev.append(q); });
    dev.onchange = () => { const u = dev.value, ad = nm(u); if (kimler.some(x => x[0] === u)) bagli() && base.child("room/mod").set(u).then(() => say("Modu " + ad + " adlı oyuncuya devrettin."), fail); };
    const bas = btn("Oyunu başlat", "ana", baslat, "baslat"); bas.disabled = !!e;
    return [el("h1", "", S.name), el("div", "ck-satir", null, btn("Davet linki", "", davet, "davet"), btn("Çık", "sakin", quit, "cik"), mod && eminBtn("Lobiyi kapat", "tehlike", lobiyiKapat, "kapat")),
      el("div", "ck-takimlar", null, takim("k"), takim("m")), bos.length > 0 && el("div", "ck-rol ck-bosta", null, el("h3", "", "Takım seçmeyenler"), ...bos.map(oyuncu)),
      el("div", "ck-satir", null, el("label", "ck-alan", "Süre", sec), mod && btn("Takımları karıştır", "", takimlariKaristir, "karistir"), mod && btn("Anlatıcıyı döndür", "", anlaticiyiDondur, "dondur"), mod && kimler.length > 0 && el("label", "ck-alan", "Modu devret", dev)),
      el("p", "ck-eksik", n < 4 ? "Başlamak için " + (4 - n) + " kişi daha lazım." : e || (mod ? "Herkes hazır." : nm(S.mod) + " oyunu başlatacak.")), mod && bas, kurallar];
  });
}
function oyunCiz() {
  const oyun = S.phase === "oyun", bitti = S.phase === "bitti", t = S.tur, rol = rolOf(uid), ip = t && ipucuNow(), benim = !!t && t.takim === benT(), sema = (bitti || rol === "anlatici") && K, skor = x => (S.skor || {})[x] || 0;
  g.durum.hidden = bitti; g.sonuc.hidden = !bitti;
  for (const x of ["k", "m"]) { const n = S.kalan ? S.kalan[x] : "–"; g.skor[x].n.textContent = n; g.skor[x].e.setAttribute("aria-label", TAKIM[x] + " takım: " + n + " kelime kaldı, " + skor(x) + " oyun kazandı"); g.skor[x].e.title = "Kazandığı oyun: " + skor(x); }
  g.sira.textContent = !t ? "Masa kuruluyor…" : benim && (rol === "anlatici" ? t.asama === "ipucu" : siraAjani()) ? (rol === "anlatici" ? "Sıra sende" : "Sıra sizde") : TAKIM[t.takim] + (t.asama === "ipucu" ? (burada(anl(t.takim)) ? " anlatıcı düşünüyor" : " anlatıcı koptu, bekleniyor") : tekrarsiz(t.takim) ? " ajan koptu, bekleniyor" : " ajanlar arıyor");
  const versin = !!t && benim && rol === "anlatici" && t.asama === "ipucu"; g.goz.style.gridColumn = itirazEdebilir() ? "" : "1/-1";
  doldur(g.verilen, [ip && ip.k, ip && ip.s, versin], () => versin ? [document.createTextNode("İpucu ver")] : ip ? [document.createTextNode(ip.k), el("b", "", sayiYaz(ip.s))] : []);
  g.hakY.textContent = oyun && t.asama === "tahmin" ? (t.hak > 10 ? "Tahmin sınırı yok" : t.hak + (S.sure ? " hak" : " tahmin kaldı")) : "";
  // İşaretler yalnızca sıradaki takımın kendi üyelerine çizilir
  const isaretler = {}; if (oyun && t.asama === "tahmin" && benim) list(S.isaret).forEach(([u, m]) => { if (m.no === t.no && (P()[u] || {}).takim === t.takim) (isaretler[m.i] = isaretler[m.i] || []).push(u); });
  const ben = oyun && siraAjani() ? isaretim() : null;
  g.tahta.classList.toggle("sakli", !!sema && sakli && !bitti);
  g.kart.forEach(({ b, w, m }, i) => {
    const k = kelime(i), a = acik(i), r = a ? a.r : sema ? K[i] : null, kim = isaretler[i] || [], bekler = !!S.guess && S.guess.i === i;
    if (w.textContent !== k) { w.textContent = k; w.style.setProperty("--n", Math.max(1, ...k.split(" ").map(x => x.length))); }
    const d = a ? "acik" : "kapali"; if (b.dataset.durum !== d) b.dataset.durum = d;
    if (r) { if (b.dataset.renk !== AD[r]) b.dataset.renk = AD[r]; } else delete b.dataset.renk;
    b.classList.toggle("isaretli", ben === i || bekler); b.setAttribute("aria-pressed", ben === i); b.disabled = !!a || bitti;
    doldur(m, kim.map(u => [u, nm(u)]), () => kim.map(u => el("span", "", [...nm(u)][0].toLocaleUpperCase("tr"))));
    b.setAttribute("aria-label", k + (a ? ", açıldı, " + RENK[r] : ", kapalı" + (r && (bitti || !sakli) ? ", " + RENK[r] : "")) + (kim.length ? ", işaretleyen: " + kim.map(nm).join(", ") : ""));
  });
  doldur(g.ben, [benT(), rol], () => { const x = el("span", "", "Sen: " + (benT() ? TAKIM[benT()] + " " + ROL[rol] : "takımsız izleyici")); x.dataset.ton = AD[benT()] || ""; return [benT() && simge(rol === "anlatici" ? "anlatici" : "ajan"), x, el("small", "", "Takımlar")]; });
  doldur(g.kadroIc, [list(P()).map(([u, p]) => [u, p.name, p.takim, burada(u), p.left, rolOf(u)]), S.skor], () => ["k", "m"].map(x => { const h = el("h3", "", null, simge(AD[x]), el("span", "", TAKIM[x] + ": " + skor(x) + " galibiyet")); h.dataset.ton = AD[x];
    return el("div", "", null, h, ...list(P()).filter(([, p]) => p.takim === x && !p.left).sort((c, d) => (rolOf(d[0]) === "anlatici") - (rolOf(c[0]) === "anlatici") || c[1].name.localeCompare(d[1].name, "tr")).map(([u, p]) => el("p", "", p.name + ", " + { anlatici: "Santral", ajan: "Kulak", izleyici: "renkleri gördü, bu el izliyor" }[rolOf(u)] + (burada(u) ? "" : " (koptu)")))); }));
  const ajanda = oyun && siraAjani(); g.form.hidden = !(oyun && benim && rol === "anlatici" && t.asama === "ipucu"); if (g.form.hidden) onizle = 0;
  g.form.classList.toggle("onizleme", !!onizle); g.kelime.parentNode.hidden = g.sayi.parentNode.hidden = !!onizle; g.degis.hidden = !onizle; g.gonder.textContent = onizle ? nrm(g.kelime.value) + ", " + (g.sayi.value === "-1" ? "sınırsız" : g.sayi.value) + " · Gönder" : "Önizle";
  g.onay.hidden = g.bitir.hidden = !ajanda; g.goz.hidden = !(sema && oyun); g.goz.textContent = sakli ? "Renkleri göster" : "Renkleri gizle"; g.itiraz.hidden = !itirazEdebilir();
  g.eylem.hidden = g.onay.hidden && g.goz.hidden && g.itiraz.hidden;
  if (ajanda) { g.onay.disabled = ben == null || !!S.guess || !online; g.onay.textContent = !online ? "Bağlantı bekleniyor" : S.guess ? kelime(S.guess.i) + " açılıyor…" : ben == null ? "Kelime seç" : kelime(ben) + " kartını aç"; g.bitir.disabled = !online || !turBitebilir(); g.bitir.title = g.bitir.disabled ? "En az bir tahminden sonra açılır" : ""; }
  // Kopan anlatıcının yerine oyuncu seçme (mod) ve geç gelenin takım seçmesi
  const ajansiz = oyun ? ["k", "m"].filter(tekrarsiz) : [], yedek = (x, u) => list(P()).some(([v, p]) => v !== u && p.takim === x && burada(v) && rolOf(v) === "ajan"), kopuk = bitti ? [] : ["k", "m"].filter(x => !burada(anl(x))), aday = x => list(P()).filter(([u, p]) => p.takim === x && burada(u) && u !== anl(x) && yedek(x, u)).map(u => u[0]);
  doldur(g.yan, [benT(), S.mod, nm(S.mod), kopuk.map(x => [x, uzunKopuk(x), aday(x).map(u => [u, nm(u)])]), bitti, ajansiz], () => [
    !benT() && !bitti && el("div", "ck-satir", null, el("p", "", "Oyun sürüyor. Bir takıma ajan olarak katılabilirsin."), ...["k", "m"].map(x => btn(TAKIM[x] + " takıma katıl", "", () => takimaGir(x), "gir" + x))),
    ...ajansiz.map(x => el("p", "ck-kopuk ck-ajansiz", TAKIM[x] + " takımda bağlı ajan kalmadı, dönmesi bekleniyor. " + (isMod() ? "10 saniye sonra sırası geçilebilir ya da el iptal edilebilir." : "Uzarsa " + nm(S.mod) + " sırayı geçebilir ya da eli iptal edebilir."))),
    ...kopuk.map(x => el("div", "ck-satir ck-kopuk", null, el("p", "", TAKIM[x] + " takımın anlatıcısı koptu. " + (!isMod() ? (x === benT() && aday(x).includes(uid) ? "10 saniyede dönmezse yerine geçebilirsin." : aday(x).length ? nm(S.mod) + " yerine birini seçebilir." : "Dönmesi bekleniyor.") : aday(x).length ? "Dönmesini bekle ya da yerine birini seç. Seçilen kişi bu elde bir daha ajan olamaz." : "Yerine geçerse tahmin edecek ajan kalmaz. Dönmesini bekle ya da eli iptal et.")), ...(isMod() ? aday(x).map(u => btn(nm(u) + " anlatıcı olsun", "", () => anlaticiYap(x, u), "anl" + u)) : []), !isMod() && x === benT() && uzunKopuk(x) && aday(x).includes(uid) && eminBtn("Anlatıcı ol", "ana", () => anlaticiYap(x, uid), "ol" + x)))]);
  if (bitti) {
    g.sonuc.dataset.takim = AD[S.kazanan]; const tz = list(S.open).find(([, a]) => a.r === "x");
    doldur(g.sonuc, [S.el, S.kazanan, S.mod, nm(S.mod)], () => [simge(AD[S.kazanan]), el("h2", "", TAKIM[S.kazanan] + " kazandı"),
      el("p", "", (tz ? TAKIM[diger(S.kazanan)] + " takım tuzağı açtı: " + kelime(tz[0]) + "." : "Bütün " + RENK[S.kazanan] + " kelimeler bulundu.") + " Skor: Kırmızı " + skor("k") + ", Mavi " + skor("m") + "." + (isMod() ? "" : " Yeni oyunu " + nm(S.mod) + " başlatacak.")),
      isMod() && el("div", "ck-satir", null, btn("Yeni oyun", "ana", baslat, "yeni"), btn("Lobiye dön", "sakin", lobiyeDon, "lobi"))]);
  }
  const turlar = list(S.ipucu).sort((a, b) => b[0] - a[0]);
  doldur(g.gecmis, [turlar, S.open, S.el], () => turlar.map(([no, p]) => {
    const ac = list(S.open).filter(([, a]) => a.no === +no).sort((a, b) => a[1].t - b[1].t);
    const li = el("li", p.iptal ? "iptal" : "", null, simge(AD[p.takim]), el("b", "", p.k + " " + sayiYaz(p.s)), el("span", "", p.iptal ? "itiraz edildi" : ac.map(([i, a]) => kelime(i) + " (" + RENK[a.r] + ")").join(", ") || "tahmin yok")); li.dataset.takim = AD[p.takim]; return li;
  }));
  g.iptal.hidden = !isMod() || bitti; tik();
}
function ciz() {
  if (dead) return; const p = S ? S.phase : "home";
  home.hidden = !!S; lobby.hidden = p !== "lobby"; game.hidden = !S || p === "lobby";
  const d = root.dataset; if (S && benT()) { d.takim = AD[benT()]; d.rol = rolOf(uid); } else { delete d.takim; delete d.rol; }
  if (S && p === "oyun") d.sira = AD[S.tur.takim]; else delete d.sira;
  // Ajanda düğmeler mesajdan önce, anlatıcıda sonra gelir
  if (game.hidden) { if (mesaj.parentNode !== root) root.append(mesaj); }
  else { const once = rolOf(uid) === "anlatici" ? g.eylem : g.yan; if (mesaj.nextSibling !== once) once.before(mesaj); }
  if (S) p === "lobby" ? lobiCiz() : oyunCiz();
}
/* Sayaç. Süre bitince bağlı oyuncular sırayla dener, kural yalnızca ilkini kabul eder */
let sureT = 0;
/* Sıradaki takım oynayamıyor mu (10 sn'den uzun): ajanı yok, ipucunda anlatıcısı yok ya da tahminde kartı açacak kimse yok */
function tikali() {
  const t = S.tur.takim, taze = p => !p.left && (p.online || p.at > now() - WAIT - 500), anlYok = x => !burada(anl(x)) && !taze(P()[anl(x)] || { left: true });
  return !list(P()).some(([u, p]) => p.takim === t && rolOf(u) === "ajan" && taze(p)) || (anlYok(t) && (S.tur.asama === "ipucu" || anlYok(diger(t))));
}
function tik() {
  const oyun = !dead && S && S.phase === "oyun"; g.gec.hidden = !oyun || !isMod() || !tikali(); g.sayac.hidden = !oyun || !S.sure;
  if (!oyun || !S.sure) return;
  g.sayac.dataset.asama = S.tur.asama;
  if (!burada(esasAnl())) { g.sayac.textContent = "durdu"; g.sayac.classList.remove("az"); return; }
  const k = bitisAni() - now(), s = Math.max(0, Math.ceil(k / 1000)); g.sayac.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); g.sayac.classList.toggle("az", s <= 10);
  const sira = Math.max(0, list(P()).filter(([u]) => burada(u)).map(x => x[0]).sort().indexOf(uid));
  if (online && k < -(300 + sira * 500 + (S.guess ? 8000 : 0)) && Date.now() - sureT > 1500) { sureT = Date.now(); yaz({ tur: sonrakiTur(), guess: null }, () => {}); }
}
const tikT = setInterval(() => { S && (S.phase === "oyun" || S.phase === "kur") && (!(burada(anl("k")) && burada(anl("m"))) || (S.phase === "oyun" && (tekrarsiz("k") || tekrarsiz("m")))) ? ciz() : tik(); }, 500);

/* ---- Sunucudan gelen her değişiklik ---- */
function onRoom(v) {
  if (dead || !base) return;
  if (!v) return leaveLocal(S ? "Lobi kapandı." : "");
  const old = S; S = v;
  if (!P()[uid]) return leaveLocal("Lobiden çıktın.");
  if (!P()[uid].online && online && !P()[uid].left) base.child("room/players/" + uid).update({ online: true, at: TS() }).catch(() => {});
  if (!old && resumed) say("Yeniden bağlandın, kaldığın yerden devam."); resumed = false;
  if (old) haber(old);
  if (old && old.tur && S.tur && old.tur.no !== S.tur.no) canli();
  if (!old || old.el !== S.el || (old.phase !== S.phase && S.phase === "kur")) { sonDeneme = {}; ipucuSil(); }
  semayiOku(); ciz(); kuruluma(); hakem(); watchMod();
}
function haber(o) {
  const op = o.players || {};
  for (const [u, p] of list(P())) { if (u === uid) continue; const q = op[u]; if (!q) say(p.name + " lobiye katıldı."); else if (q.online && !p.online) say(p.name + (p.left ? " ayrıldı." : " koptu." + (u === S.mod ? " Dönmezse 10 saniye sonra yeni mod seçilir." : ""))); else if (!q.online && p.online) say(p.name + " geri geldi."); }
  if (o.mod !== S.mod) say(isMod() ? "Artık mod sensin." : "Yeni mod: " + nm(S.mod) + ".");
  if (S.phase === "lobby") { if (o.phase !== "lobby") say("Lobiye dönüldü. Takımları değiştirebilirsiniz."); return; }
  if (o.phase !== "lobby") for (const t of ["k", "m"]) if ((o.anlatici || {})[t] !== (S.anlatici || {})[t]) say(anl(t) === uid ? "Artık anlatıcı sensin. Renkler ekranında, kimseye gösterme." : TAKIM[t] + " takımın yeni anlatıcısı: " + nm(anl(t)) + ".");
  if (S.phase === "oyun" && o.phase !== "oyun") { const r = rolOf(uid); say((r === "anlatici" ? TAKIM[benT()] + " takımın anlatıcısısın, ekranını sakla. " : r === "ajan" ? TAKIM[benT()] + " takımda ajansın. " : "") + TAKIM[S.ilk] + " takım başlıyor."); root.scrollIntoView({ block: "start" }); return; }
  for (const [i, a] of list(S.open)) if (!(o.open || {})[i]) {
    const t = ((S.ipucu || {})[a.no] || {}).takim;
    return say(nm(a.u) + ", " + kelime(i) + " kartını açtı: " + RENK[a.r] + ". " + (a.r === "x" ? "Oyun bitti." : S.phase === "bitti" ? TAKIM[S.kazanan] + " kazandı." : a.r === "t" ? "Tur bitti." : a.r !== t ? "Karşı takımın kelimesiydi, tur bitti." : S.tur.no === a.no ? t === benT() ? "Devam edebilirsiniz." : "Devam edebilirler." : "Tahmin hakkı bitti."));
  }
  if (S.tur && o.tur && S.phase === "oyun") {
    if (S.tur.no !== o.tur.no) return say((((S.ipucu || {})[o.tur.no] || {}).iptal ? "İpucuna itiraz edildi. " : "") + "Sıra " + TAKIM[S.tur.takim].toLowerCase() + " takımda.");
    if (S.tur.asama !== o.tur.asama) { const p = ipucuNow(); if (p) return say(TAKIM[S.tur.takim] + " takımın ipucu: " + p.k + ", " + (p.s === -1 ? "sınırsız" : p.s) + "."); }
    if (S.guess && !o.guess && S.guess.u !== uid) say(nm(S.guess.u) + ", " + kelime(S.guess.i) + " kelimesini seçti.");
  }
}
function sonra(ms, f) { const e = epoch; setTimeout(() => { if (!dead && e === epoch) f(); }, ms); }
/* Mod koparsa 10 sn sonra bağlı oyunculardan biri mod olur; her cihaz aynı kişiyi hesaplar */
function watchMod() {
  clearTimeout(goneT); if (!S || burada(S.mod)) return; const m = P()[S.mod];
  goneT = setTimeout(function pick() {
    if (dead || !S || burada(S.mod)) return; const q = P()[S.mod], c = list(P()).filter(([u]) => burada(u)).map(x => x[0]).sort(); if (!c.length || !online) return;
    const al = f => base.child("room/mod").set(uid).catch(f), w = c[(q ? q.at : 0) % c.length];
    if (w === uid) al(() => { goneT = setTimeout(pick, 1500); }); else goneT = setTimeout(() => { if (S && !burada(S.mod) && c[0] === uid) al(() => {}); }, 5000);
  }, m && !m.left ? Math.max(0, m.at + WAIT + 500 - now()) : 300);
}

/* ---- Giriş, çıkış ---- */
async function connect() {
  if (uid) return;
  await load(BAGLANTI); db = Makara; uid = await Makara.kimlikAl();
  db.ref(".info/serverTimeOffset").on("value", s => clock = s.val() || 0);
  db.ref(".info/connected").on("value", s => { const was = online; online = !!s.val(); if (dead) return; if (online && base) { presence(); if (!was && S) say("Bağlantı geri geldi."); } else if (was && !online && S) say("Bağlantı koptu, yeniden deneniyor."); if (was !== online) ciz(); });
}
function presence() {
  const p = base.child("room/players/" + uid); p.onDisconnect().update({ online: false, at: TS() }).catch(() => {});
  if (S && P()[uid]) p.update({ online: true, at: TS() }).catch(() => {});
}
function attach() {
  const b = base, r = b.child("room"), cb = r.on("value", s => { if (base === b) onRoom(s.val()); }, () => { if (base === b) leaveLocal(S ? "Lobi kapandı." : ""); });
  off.push(() => r.off("value", cb)); presence();
}
function leaveLocal(t) {
  epoch++; semayiBirak(); off.forEach(f => f()); off = []; clearTimeout(goneT); if (base && uid) base.child("room/players/" + uid).onDisconnect().cancel().catch(() => {});
  base = null; S = null; sonDeneme = {}; sakli = false; anahtar.clear(); save(null); if (!dead) { ciz(); say(t || ""); }
}
const oyuncu0 = (name, takim) => ({ name, online: true, at: TS(), takim: takim || "" });
async function work(f, is) {
  if (entering) return; entering = true; const t = f.dugme.textContent; f.dugme.textContent = "Bağlanıyor…"; f.hata.textContent = "";
  try { await connect(); await is(); } catch (e) { if (!f.hata.textContent) { console.warn(OYUN_ADI + ":", e && e.message); f.hata.textContent = "Sunucuya bağlanılamadı. İnternetini kontrol edip tekrar dene."; } if (!S) base = null; }
  entering = false; f.dugme.textContent = t;
}
const dur = (f, t) => { f.hata.textContent = t; throw new Error(t); };
function kur() {
  const name = fKur.al("lobi"), code = fKur.al("sifre"), n = fKur.al("ad"), id = roomId(name); if (!id || !code || !n) { fKur.hata.textContent = "Üç alanı da doldur."; return; }
  work(fKur, async () => {
    const b = db.ref("kelime/" + id);
    try { await b.update({ info: { at: TS() }, code, key: null, ["join/" + uid]: code, room: { name, mod: uid, phase: "lobby", sure: 0, players: { [uid]: oyuncu0(n) } } }); }
    catch (e) { dur(fKur, /permission/i.test(e.code + e.message) ? "Bu lobi adı şu an kullanılıyor, başka bir ad dene." : "Lobi kurulamadı, tekrar dene."); }
    if (dead) return; base = b; fKur.elements.sifre.value = ""; save({ room: id }); attach(); say("Lobi hazır. Davet linkini ve şifreyi arkadaşlarına gönder.");
  });
}
function gir() {
  const id = roomId(fGir.al("lobi")), code = fGir.al("sifre"), n = fGir.al("ad"); if (!id || !code || !n) { fGir.hata.textContent = "Üç alanı da doldur."; return; }
  work(fGir, async () => {
    const b = db.ref("kelime/" + id); if (!(await b.child("info").get()).exists()) dur(fGir, "Bu isimde açık bir lobi yok.");
    try { await b.child("join/" + uid).set(code); } catch (e) { dur(fGir, "Lobi şifresi hatalı."); }
    const r = (await b.child("room").get()).val() || {}, p = r.players || {}, low = n.toLocaleLowerCase("tr");
    if (list(p).some(([u, x]) => u !== uid && !x.left && x.name.toLocaleLowerCase("tr") === low)) dur(fGir, "Bu ad lobide kullanılıyor, başka bir ad seç.");
    if (!p[uid] && list(p).filter(([, x]) => !x.left).length >= 20) dur(fGir, "Lobi dolu.");
    await b.child("room/players/" + uid).set(oyuncu0(r.phase !== "lobby" && p[uid] ? p[uid].name : n, (p[uid] || {}).takim)); // oyun sürerken ad değişmez
    if (dead) return; base = b; fGir.elements.sifre.value = ""; save({ room: id }); attach(); say(r.phase === "lobby" ? "Lobiye katıldın. Takımını seç." : "Lobiye katıldın, oyun sürüyor.");
  });
}
async function resume() {
  if (dead || base || entering) return;
  let o; try { o = JSON.parse(localStorage.getItem(SAVE)); } catch (e) {} if (!o || !o.room) return;
  say("Lobiye yeniden bağlanılıyor…"); entering = true;
  try { await connect(); const b = db.ref("kelime/" + o.room), v = (await b.child("room").get()).val(); if (dead) return; if (!v || !(v.players || {})[uid] || v.players[uid].left) throw 0; base = b; resumed = true; attach(); }
  catch (e) { // sunucuya ulaşılamadıysa oda kaydı silinmez, yeniden denenir
    if (!dead && e && (e.code === "NETWORK" || !uid)) { say("Sunucuya ulaşılamıyor, yeniden deneniyor…"); setTimeout(resume, 2000); }
    else if (!dead) { save(null); say("Önceki lobi kapanmış. Yeni bir lobi kurabilirsin."); }
  }
  entering = false;
}
function quit() {
  if (!S || !base) return; const b = base, p = "room/players/" + uid, baska = list(P()).some(([u]) => u !== uid && burada(u)); let u;
  if (isMod() && !baska) u = { info: null, code: null, join: null, key: null, room: null };
  else if (S.phase !== "lobby") u = { [p + "/online"]: false, [p + "/left"]: true, [p + "/at"]: TS() };
  else { u = { [p]: null, ["join/" + uid]: null }; for (const t of ["k", "m"]) if (anl(t) === uid) u["room/anlatici/" + t] = null; }
  leaveLocal("Lobiden çıktın."); b.update(u).catch(e => console.warn(OYUN_ADI + ":", e.message));
}
async function davet() { const u = location.origin + "/?route=codenames&lobi=" + encodeURIComponent(S.name); try { await navigator.clipboard.writeText(u); say("Davet linki kopyalandı. Şifreyi ayrıca söyle."); } catch (e) { say("Davet linki: " + u); } }

const wake = () => { if (!document.hidden && S) { watchMod(); tik(); } }; document.addEventListener("visibilitychange", wake);
ciz(); resume();

return () => { // sayfadan çıkan "koptu" sayılır, dönünce kaldığı yerden devam eder
  dead = true; epoch++; semayiBirak(); clearTimeout(goneT); clearInterval(tikT); document.removeEventListener("visibilitychange", wake); off.forEach(f => f());
  if (db) { db.ref(".info/connected").off(); db.ref(".info/serverTimeOffset").off(); }
  if (base && S) { const p = base.child("room/players/" + uid); p.onDisconnect().cancel().catch(() => {}); p.update({ online: false, at: TS() }).catch(() => {}); }
  root.replaceChildren();
};
};
})();
