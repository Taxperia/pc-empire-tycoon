# Ürün Editörleri

Editör üç panellidir: solda adımlar ve şablonlar, ortada parametrik ürün görseli (ön/arka) ve alt istatistik şeridi, sağda o adımın seçenekleri. Her değişiklik anında motorun `evaluate` + `validate` + `previewMarket` fonksiyonlarıyla yeniden hesaplanır. Taslak otomatik olarak saklanır; mevcut bir üründen kopyalanabilir.

Araştırılmamış seçenekler kilitli görünür ve "Gerekli: …" ipucu gösterir.

## CPU (`systems/cpu.ts`)

| Seçenek | Etkisi |
|---|---|
| Hedef (masaüstü/sunucu) | Uygun segment |
| ISA (x86-16/32/64, ARM64, RISC-V) | Yazılım uyumluluğu (yıllara göre), verimlilik, adres alanı (32 bit → 4 GB sınırı) |
| Mikro mimari (1–14. nesil) | IPC ve çekirdek başına transistör |
| Süreç (3000 nm → 1.4 nm) | Yoğunluk, frekans tavanı, voltaj, wafer maliyeti, verim |
| Çekirdek, SMT, chiplet | Çok çekirdek performansı, alan, güç; chiplet büyük kalıpta verimi kurtarır |
| Temel/boost frekans | Tavan üstü = fabrika hız aşırtması (kalite, dayanıklılık, termal düşer) |
| L2/L3, 3D önbellek | IPC ve oyun performansı; alan |
| Bellek türü ve kanal | Bant genişliği; sistem uyumluluğu |
| TDP | Güç ∝ transistör·kapasitans·f·V²; sınır aşılırsa çok çekirdek frekansı ikili aramayla kısılır |
| iGPU, NPU | Ekran kartsız PC'ler için gerekli; yapay zekâ testleri |

Çıktılar: kalıp alanı, transistör, verim, birim maliyet, güç, termal/dayanıklılık/kalite, 7 benchmark (Forge tek/çok, Arena, Prism, derleme, Neuro, sunucu).

## GPU (`systems/gpu.ts`)

Shader sayısı, frekans, bellek türü (SDR → GDDR7, HBM), VRAM, veri yolu, soğutucu tipi ve fan sayısı, TBP sınırı, RT ve AI çekirdekleri. Yüksek çözünürlükte VRAM yetersizliği performansı düşürür; soğutucu kapasitesi ya da TBP yetmezse kart kısılır. Çıktılar: Vista düşük/orta/ultra, Raybench, Neuro GPU, Prism GPU.

## Masaüstü PC (`systems/pc.ts`)

CPU ve GPU kendi ürünlerinden (üretim maliyetiyle) veya rakiplerin satıştaki ürünlerinden (OEM, %25 indirimli) seçilir. Ayrıca soğutucu, kasa, RAM miktarı, depolama türü/kapasitesi, PSU gücü ve verimlilik sınıfı, işletim sistemi lisansı.

Uyumluluk kontrolleri: işlemci yok, RAM nesli uyuşmuyor, RAM kapasitesi geçersiz, PSU yetersiz / sınırda, soğutucu yetersiz, kasa ısıyı atamıyor, dönemine göre az RAM, ekran kartı ve iGPU yok (uyarı).

Çıktılar: sistem oyun / ofis / içerik üretimi testleri, sistem gücü, birim maliyet.

## Rakipler aynı editörü kullanır

`designs.ts` içindeki `designCpu/designGpu` (ve PC karşılığı) hem şablonları hem rakip yapay zekâsının ürünlerini üretir; dönemin TDP zarfı ve teknoloji seviyesiyle sınırlıdır.

## Planlanan editörler

Anakart, RAM, SSD/HDD, PSU, kasa, soğutma (Aşama 3); dizüstü, sunucu, iş istasyonu (Aşama 4); monitör, klavye, fare ve diğer çevre birimleri (Aşama 5); işletim sistemi ve yazılım (Aşama 8). Bkz. [ROADMAP.md](ROADMAP.md).
