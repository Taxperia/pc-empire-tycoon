# Mimari

## Katmanlar

```
┌──────────────── Electron ana süreci (electron/) ────────────────┐
│  Pencere, güvenlik politikaları, SaveStore (atomik JSON)        │
└───────────────▲─────────────────────────────────────────────────┘
                │ IPC (preload contextBridge: window.pcet.saves)
┌───────────────┴──────── Renderer (src/renderer) ────────────────┐
│ React sayfaları ── Zustand store (useGame) ── i18n / ayarlar    │
│                         │ postMessage                            │
│                 ┌───────▼────────┐                               │
│                 │  Web Worker    │  sim.worker.ts                │
│                 │  motor döngüsü │                               │
│                 └───────┬────────┘                               │
└─────────────────────────┼───────────────────────────────────────┘
                          │ import
┌─────────────────────────▼──── Motor (src/engine) ───────────────┐
│ core (rng, time, math, types) · data (içerik) · systems         │
└──────────────────────────────────────────────────────────────────┘
```

### Motor (`src/engine`)

- **Saf TypeScript.** DOM, Node veya React'e bağımlı değildir; Vitest ile doğrudan test edilir.
- **Tek durum nesnesi** `GameState`: JSON'a serileştirilebilir, sınıf/fonksiyon içermez.
- **Deterministik.** RNG (mulberry32) durumu `GameState.rng` içinde tutulur. Aynı seed + aynı komutlar = aynı sonuç (testle doğrulanır).
- **Komutlar.** Oyuncunun her eylemi `Command` birleşim tipidir (`research.start`, `product.order`, `bank.borrow`…). `applyCommand` doğrular, durumu değiştirir ve `{ok}` ya da `{ok:false, error: 'error.xxx'}` döner. Hata kodları doğrudan çeviri anahtarıdır.
- **Döngüler.** `advanceDay`: araştırma, geliştirme, üretim teslimi, günlük satış. Ay başında: marka → rakipler → pazar kapanışı → muhasebe kapanışı → maaş/kira/pazarlama → ekonomi → moral → adaylar → iflas kontrolü.
- **Veri odaklı içerik** (`data/`): süreç düğümleri, mikro mimariler, bellek türleri, teknolojiler, segmentler, rakipler, ofisler, bankalar tablolar halinde. Yeni içerik çoğunlukla bu tablolara satır eklemektir.

### Worker

`sim.worker.ts` motoru ayrı bir iş parçacığında çalıştırır. Hıza göre her tikte N gün ilerletir ve durumun anlık görüntüsünü UI'a yollar. Komutlar istek/yanıt kimliğiyle iletilir. UI hiçbir zaman durumu doğrudan değiştirmez.

### Renderer

- `store/game.ts`: ekran/sayfa, son durum, hız, kayıt yuvası, komut gönderme, toast.
- `store/settings.ts`: tema, ölçek, azaltılmış hareket, otomatik kayıt (localStorage).
- `i18n/`: tüm metinler sözlükte (tr, en). Eksik anahtar İngilizceye, o da yoksa anahtarın kendisine düşer.
- `components/ui.tsx`: tasarım sistemi bileşenleri. `ProductArt.tsx`: parametrik SVG ürün görselleri.

### Electron

`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. Renderer yalnızca preload'ın açtığı 4 kayıt fonksiyonunu görür. Ayrıntı: [SECURITY.md](SECURITY.md).

## Veri akışı örneği: ürün siparişi

1. Portföy sayfası `send({type:'product.order', productId, units})`
2. Store → worker `{type:'cmd', id, cmd}`
3. Worker `applyCommand` → nakit düşer, `orders` listesine teslim tarihiyle eklenir
4. Worker yeni durumu yollar; UI yeniden çizilir
5. Teslim günü `dailyProduction` stoğa ekler ve haber üretir

## Performans

- Motor saniyede 50 oyun günü hızında bile 16 rakip + oyuncu için rahat çalışır (15 yıllık simülasyon testte ~1 sn).
- Sayfalar `useMemo` ile pahalı pazar analizlerini önbelleğe alır. Renderer paketi ~900 KB (gzip ~266 KB); kod bölme Aşama 10'da.
