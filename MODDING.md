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

Fabrika türleri, üretim hızları, kalite kontrol, tedarikçi, nakliye, malzeme listeleri ve tedarik krizleri `src/engine/data/operations.ts` içindedir. PC parçalarının, çevre birimlerinin (`PERIPHERAL_FIELDS`, `systems/peripherals.ts`, etiketler `per.<kategori>.<alan>`), dizüstülerin (`LAPTOP_FIELDS`, `systems/laptop.ts`) ve sunucuların (`SERVER_FIELDS`, `systems/server.ts`) alanları aynı şema yapısını kullanır. PC parçalarının alanları ve seçenekleri `src/engine/systems/parts.ts` içindeki `PART_FIELDS` şemasındadır. Yeni bir seçenek eklemek (ör. yeni bir kasa boyutu) için ilgili alana değer, gerekiyorsa `requires` teknolojisi ve iki dile `opt.<alan>.<değer>` çevirisi eklenir; editör, doğrulama ve yapay zekâ tasarımcısı bunu otomatik kullanır. `tests/parts.test.ts` ve `tests/peripherals.test.ts` eksik çevirileri yakalar.

Örnek: yeni bir kurgusal rakip eklemek için `COMPETITORS` dizisine `{ id, name, shortName, color, country, city, foundedYear, focus, strategy, size, techLag }` satırı eklemek yeterlidir (parça üreticisi için `parts: true` ve `focus` içinde parça kategorileri).

## Planlanan mod yükleyici

- `<userData>/mods/<mod-adı>/mod.json` (ad, sürüm, oyun sürümü uyumu) + JSON veri dosyaları
- Yalnızca **veri** modları: kod çalıştırılmaz (güvenlik). Şema doğrulamasından geçmeyen mod reddedilir.
- Desteklenecek tablolar: rakipler, teknolojiler, süreçler, mimariler, segmentler, ülkeler, çeviriler
- Ana menüde mod listesi, sıralama ve açma/kapama; kayıtlar kullanılan modları listeler
