# PC Empire Tycoon

Bilgisayar endüstrisinde geçen, çevrimdışı çalışan bir şirket yönetimi simülasyonu. Küçük bir ev ofisinden başlayıp işlemci, ekran kartı ve hazır bilgisayar tasarlayan, araştırma yapan, personel çalıştıran, üretim siparişi veren ve kurgusal rakiplerle aynı pazarda yarışan bir teknoloji şirketi yönetirsin.

> Durum: **v0.6.0 – Aşama 1–7.** Oynanabilir çekirdek döngü hazır; tasarım belgesindeki (docs/DESIGN_SPEC_TR.md) özelliklerin büyük kısmı sonraki aşamalarda. Neyin bitip neyin planlandığı [FEATURES.md](FEATURES.md) ve [ROADMAP.md](ROADMAP.md) içinde dürüstçe işaretlidir.

Bu oyun özgün bir yapımdır: bütün şirketler, markalar, benchmark adları ve görseller kurgusaldır. Gerçek bir oyunun, markanın veya ürünün kopyası değildir.

## Şu an oynanabilenler

- Yeni oyun sihirbazı: şirket, kurucu (yetenek puanları), başlangıç yılı 1980–2025, sermaye, zorluk, gerçek/alternatif tarih, seed
- Zaman: 360 günlük takvim, duraklat + 6 hız (Boşluk, 1–6 kısayolları)
- 208 teknolojilik araştırma ağacı (8 kategori), paralel laboratuvarlar, gerçek tarih kilidi
- Ürün editörleri: **CPU**, **GPU**, **masaüstü PC**, **anakart**, **RAM**, **SSD/HDD**, **PSU**, **kasa**, **soğutucu**, **dizüstü**, **sunucu**, **monitör**, **klavye**, **fare**, **kulaklık**, **mikrofon**, **web kamerası**, **hoparlör**, **oyun kumandası** (canlı maliyet / güç / benchmark / uyumluluk / pazar tahmini)
- PC editörü kendi ve rakip parça ürünlerinden seçer; anakart–işlemci–RAM–kasa–soğutucu uyumluluğu kontrol edilir
- Rakip PC'ler de gerçek parçalardan kurulur; senin CPU, GPU veya parçan seçilirse her satışta OEM geliri kazanırsın
- Geliştirme → üretim siparişi → lansman → günlük satış → inceleme puanı
- Operasyonlar: kendi fabrikaların ve yarı iletken fabrikan (foundry hizmeti dahil), hammadde fiyatları, tedarikçi, nakliye, gümrük, kalite kontrol, garanti, kronik sorunlar ve geri çağırma
- Yatırım: günlük hisse fiyatlı borsa, hisse alım satımı, halka arz, yeni hisse, geri alım, temettü, yatırımcı beklentileri ve genel kurul
- Satın alma ve holding: pazarlık, durum tespiti, rekabet kurulu, yan kuruluşları kendi markasıyla yönetme ve birleşme
- İhaleler: kamu, okul, üniversite, veri merkezi, kurumsal ve OEM anlaşmaları; teslim tarihi ve gecikme cezası
- Dünya haritası: merkez, fabrikalar, rakipler, lojistik rotaları ve 9 veri katmanı
- Personel (4 departman, moral, işe alma/çıkarma), 11 seviyeli ofis
- Finans: gelir tablosu, nakit akışı, stok değeri, zarar devri, vergi, 3 banka, krediler, iflas
- Dünya ekonomisi döngüsü (büyüme/yavaşlama/durgunluk/toparlanma) ve tarihsel şoklar
- Logit tabanlı pazar (61 segment) ve aynı kurallarla ürün tasarlayan 30 kurgusal rakip (8'i parça, 6'sı çevre birimi üreticisi)
- Haberler, otomatik kayıt, bozuk kayıtta yedekten kurtarma
- Türkçe ve İngilizce arayüz, koyu / açık / AMOLED tema, arayüz ölçeği

## Kurulum

Gereksinim: Node.js 20+ (22 önerilir).

```bash
npm install
npm run dev            # tarayıcıda (http://localhost:5173), kayıtlar localStorage'a
npm run dev:electron   # masaüstü uygulaması olarak, kayıtlar diske
npm test               # motor testleri
npm run build          # tip kontrolü + renderer + electron derlemesi
npm run dist           # electron-builder ile kurulum paketi
```

## Klasör yapısı

```
electron/        Ana süreç, preload köprüsü, atomik kayıt deposu
src/engine/      Saf TypeScript simülasyon motoru (UI'dan bağımsız, test edilebilir)
  core/          RNG, takvim, matematik, tipler
  data/          Veri odaklı içerik: süreçler, mimariler, bellekler, teknolojiler, dünya
  systems/       CPU/GPU/PC modelleri, pazar, finans, araştırma, İK, rakip yapay zekâsı, kayıt
src/renderer/    React arayüzü (sayfalar, bileşenler, çeviriler, Zustand store'ları, Web Worker)
tests/           Vitest motor testleri
docs/            Tasarım belgesi (DESIGN_SPEC_TR.md)
```

## Dokümanlar

[GAME_DESIGN](GAME_DESIGN.md) · [ARCHITECTURE](ARCHITECTURE.md) · [ECONOMY_SYSTEM](ECONOMY_SYSTEM.md) · [PRODUCT_EDITORS](PRODUCT_EDITORS.md) · [DATABASE_SCHEMA](DATABASE_SCHEMA.md) · [UI_UX_GUIDELINES](UI_UX_GUIDELINES.md) · [ROADMAP](ROADMAP.md) · [FEATURES](FEATURES.md) · [TESTING](TESTING.md) · [CONTRIBUTING](CONTRIBUTING.md) · [CHANGELOG](CHANGELOG.md) · [SECURITY](SECURITY.md) · [MODDING](MODDING.md)
