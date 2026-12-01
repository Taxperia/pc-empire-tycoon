# Veri Şeması ve Kayıt Formatı

## Şu anki durum: JSON kayıt (SQLite değil)

Tasarım belgesi (§75) SQLite öneriyor. v0.1'de bilinçli olarak **sürümlü JSON** kullanılıyor:

- Tek oyunculu, çevrimdışı; tüm durum zaten bellekte ve tek bir serileştirilebilir nesne.
- Yerel derleme gerektiren SQLite modülü (better-sqlite3) Electron sürümüne bağlı paketleme sorunları getiriyor.
- Atomik yazma + yedek ile bozulmaya karşı güvenli.

SQLite'a geçiş planı aşağıda. Model bunu kolaylaştırmak için ilişkisel tutuldu (her varlığın `id`'si var, ilişkiler id ile).

## Dosya düzeni (Electron)

`<userData>/saves/<yuva>.save.json` · `.save.json.bak` (önceki sürüm) · `.save.json.tmp` (yazım sırasında) · `.meta.json` (liste için özet: şirket, tarih, nakit, sürüm).

Tarayıcıda (`npm run dev`) aynı içerik localStorage'a yazılır.

## Format

Kayıt dosyası `GameState` nesnesinin kendisidir (JSON); kök düzeyindeki `version` alanı kayıt sürümünü taşır (şu an `5`).

Sürüm geçişleri: `0→1` pazar birikimi alanı; `1→2` (v0.2.0) parça kategorileri: başlangıçtan önceki yıllara ait parça teknolojileri araştırılmış sayılır, kurulmuş olması gereken parça üreticisi rakipler dünyaya eklenir. `2→3` (v0.3.0) dizüstü ve sunucular: geçmiş yılların ilgili teknolojileri bilinir sayılır, rakip sistem üreticileri yeni ürün hatlarını alır. `3→4` (v0.4.0) çevre birimleri: geçmiş yılların çevre birimi teknolojileri bilinir sayılır, kurulmuş olması gereken çevre birimi üreticisi rakipler eklenir. `4→5` (v0.5.0) şirket operasyonları: boş `operations` nesnesi (fabrikalar, hammadde endeksleri, navlun, tedarikçi, nakliye), defterde yeni `manufacturing`, `warranty`, `logistics`, `depreciation` satırları, geçmiş operasyon teknolojileri bilinir sayılır. Ürünlerde isteğe bağlı `qc`, `warrantyMonths`, `defectRate`, `pendingDefects`, `warrantyBase`, `failRate`, `issue` alanları; üretim siparişlerinde `factoryId`, `done`, `defectRate`, `workPerUnit`. PC ürünleri isteğe bağlı `spec.parts` alanında takılı parça referanslarını (`ComponentRef` + `attrs`) taşır.

`deserialize`: sürüm oyunun bildiğinden yeniyse reddeder, eskiyse `MIGRATIONS` zincirini sırayla uygular, ardından `validateState` zorunlu alanları ve oyuncu şirketini kontrol eder, nakit/stok/fiyat gibi sayıları sonlu ve geçerli değerlere çeker. Ana dosya okunamazsa `.bak` denenir ve kullanıcıya bildirilir.

## GameState (özet)

| Alan | Tip | Açıklama |
|---|---|---|
| `version` | number | Kayıt sürümü |
| `day` | number | Başlangıçtan itibaren gün (360 gün/yıl) |
| `rng` | number | RNG durumu |
| `nextId` | number | Kimlik sayacı |
| `settings` | GameSettings | Yıl, mod, tarih, zorluk, gerçekçilik, seed, sandbox |
| `playerId` | string | |
| `founder` | Founder | Ad, yaş, eğitim, yetenekler, risk |
| `companies[]` | Company | id, ad, ülke, renk, nakit, itibar, bilinirlik, hayran, ofis, `ai?` (strateji, odak, gecikme), iflas |
| `employees[]` | Employee | id, ad, departman, yetenek, deneyim, maaş, moral |
| `candidates[]` | Candidate | İlan bitiş günüyle |
| `researched` | string[] | Oyuncunun araştırdığı teknolojiler (rakiplerin teknoloji seviyesi yıl ve gecikmeden türetilir) |
| `research[]` | ResearchProject | techId, ilerleme, maliyet |
| `products[]` | Product | id, companyId, kategori, `spec` (CpuSpec / GpuSpec / PcSpec), `stats`, durum, fiyat, stok, ortalama maliyet, siparişler, satış sayaçları, inceleme |
| `loans[]` | Loan | banka, anapara, bakiye, faiz, kalan ay, taksit |
| `ledger` | Ledger | İçinde bulunulan ayın gelir/gider kalemleri |
| `reports[]` | MonthlyReport | Aylık kapanış (en fazla 1200) |
| `economy` | Economy | evre, faiz, enflasyon, talep, fiyat endeksi |
| `market` | MarketSnapshot | Segment/şirket bazında geçen ay satışları |
| `news[]` | NewsItem | Çeviri anahtarı + parametreler |
| `stats`, `taxLossCarry`, `gameOver` | | |
| `operations` | Operations | Aşama 6 (sürüm 5): fabrikalar, hammadde endeksleri, navlun, tedarikçi, nakliye, aylık özet |
| `capital` | Capital | Aşama 7 (sürüm 6): `stocks` (şirket başına hisse sayısı, fiyat, adil değer, günlük 120 / aylık 240 kapanış, temettü), `books` (rakiplerin son 24 ay geliri ve kârı), `holdings` (oyuncunun payları: adet, maliyet), `subsidiaries` (kâr aktarım oranı), `talks` (pazarlık durumu, durum tespiti), `own` (oyuncunun hisseleri, kurucu payı, temettü oranı, beklenti, onay), endeks ve yatırımcı havası |
| `deals` | Deals | Aşama 7 (sürüm 6): `tenders` (açık ve son 40 sonuçlanmış ihale, oyuncunun teklifi), `contracts` (teslim edilen, son tarih, ceza), kazanılan/kaybedilen sayıları |

Şirketlere `parentId` (bağlı olduğu şirket) ve `merged`, rakip yapay zekâsına `priceBias` (ana şirketin fiyat politikası), gelir tablosuna `investment` (temettü ve gerçekleşen hisse kâr/zararı, gelir kalemi) eklendi. Sürüm 5 kayıtlar boş borsa/ihale durumuyla yükselir; hisseler ilk ay kapanışında oluşur.

Metin içeren her şey (haber, hata) **çeviri anahtarı + parametre** olarak saklanır; kayıtlar dilden bağımsızdır.

## SQLite'a geçiş planı (Aşama 10 veya veri hacmi gerektirdiğinde)

Tablolar: `meta`, `companies`, `employees`, `products`, `product_specs` (JSON sütun), `orders`, `research`, `loans`, `reports`, `news`, `market_history`. Sıcak durum yine bellekte tutulur; kayıt bir işlem (transaction) içinde tablolara yazılır. Uzun dönem geçmiş (aylık raporlar, haberler) SQLite'ta sorgulanabilir hale gelir ve kayıt dosyası küçülür.
