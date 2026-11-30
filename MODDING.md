# Mod Desteği

> Durum: **Planlandı (Aşama 10).** Şu an oyun dışarıdan mod yüklemez. Bu belge, içeriğin bugün nasıl yapılandırıldığını ve mod yükleyicinin nasıl çalışacağını anlatır.

## Bugün: veri odaklı içerik

Oyun içeriğinin büyük kısmı `src/engine/data/` içinde düz tablolardır. Kaynak koddan derleme yapan biri bu tabloları düzenleyerek içerik ekleyebilir:

| Dosya | İçerik |
|---|---|
| `hardware.ts` | Üretim süreçleri (yıl, yoğunluk, wafer maliyeti, frekans tavanı, voltaj), ISA'lar, CPU/GPU mikro mimarileri, bellek ve grafik belleği türleri, depolama |
| `technologies.ts` | Teknoloji ağacı: id, kategori, yıl, ön koşullar, açtıkları, ağırlık |
| `world.ts` | Benchmarklar, pazar segmentleri, ülkeler, rakip şirketler, ofisler, bankalar, zorluk, tarihsel krizler, isim havuzları |
| `src/renderer/i18n/*.ts` | Bütün metinler |

Örnek: yeni bir kurgusal rakip eklemek için `COMPETITORS` dizisine `{ id, name, shortName, color, country, city, foundedYear, focus, strategy, size, techLag }` satırı eklemek yeterlidir.

## Planlanan mod yükleyici

- `<userData>/mods/<mod-adı>/mod.json` (ad, sürüm, oyun sürümü uyumu) + JSON veri dosyaları
- Yalnızca **veri** modları: kod çalıştırılmaz (güvenlik). Şema doğrulamasından geçmeyen mod reddedilir.
- Desteklenecek tablolar: rakipler, teknolojiler, süreçler, mimariler, segmentler, ülkeler, çeviriler
- Ana menüde mod listesi, sıralama ve açma/kapama; kayıtlar kullanılan modları listeler
