# Ürün Editörleri

Editör üç panellidir: solda adımlar ve şablonlar, ortada parametrik ürün görseli (ön/arka) ve alt istatistik şeridi, sağda o adımın seçenekleri. Her değişiklik anında motorun `evaluate` + `validate` + `previewMarket` fonksiyonlarıyla yeniden hesaplanır. Taslak otomatik olarak saklanır; mevcut bir üründen kopyalanabilir.

Araştırılmamış seçenekler kilitli görünür ve "Gerekli: …" ipucu gösterir.

## CPU (`systems/cpu.ts`)

| Seçenek | Etkisi |
|---|---|
| Hedef (masaüstü/dizüstü/sunucu) | Uygun segment; dizüstü (mobil) işlemciler perakende satılmaz, dizüstülere OEM olarak girer |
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

CPU ve GPU kendi ürünlerinden (üretim maliyetiyle) veya rakiplerin satıştaki ürünlerinden (OEM, %25 indirimli) seçilir. Anakart, soğutucu, kasa, RAM, depolama ve PSU yuvalarının her biri ya **genel parça** (tedarikçiden, eski davranış) ya da satıştaki gerçek bir parça ürünüdür. Parça takılınca o yuvanın genel ayarları gizlenir ve değerler parçadan gelir (`syncPcParts`). İşletim sistemi lisansı ayrıca seçilir.

Uyumluluk kontrolleri: işlemci yok, RAM nesli uyuşmuyor, RAM kapasitesi geçersiz, PSU yetersiz / sınırda, soğutucu yetersiz, kasa ısıyı atamıyor, dönemine göre az RAM, ekran kartı ve iGPU yok (uyarı). Parçalarla ek olarak: anakart bellek türü işlemciyle uyuşmuyor, RAM modülü yuva sayısını aşıyor, anakart kasaya sığmıyor, NVMe için M.2 yuvası yok, VRM işlemciyi zor besliyor (uyarı), radyatör kasaya sığmıyor, ATX PSU mini kasada (uyarı).

## PC parçaları (`systems/parts.ts`)

Altı parça kategorisi (anakart, RAM, SSD/HDD, PSU, kasa, soğutucu) tek bir alan şemasıyla (`PART_FIELDS`) tanımlanır. Her alanın adımı (tasarım / ek özellikler), kontrol türü, biçimi ve seçenekleri vardır; seçenekler yıla bağlı olabilir ve bir teknolojiye kilitlenebilir. Aynı şema şunları besler:

- editör arayüzü (`PartOptions.tsx`): alanlar, kilit açıklamaları, biçimlendirme;
- doğrulama (`validatePart`): seçenek var mı, araştırıldı mı, ek kurallar (OC için performans yonga seti, SFX en fazla 1000 W);
- otomatik tasarımcı (`designPart`): şablonlar ve yapay zekâ rakipler için katman başına seçenek aralığından pay alır.

Hesaplayıcılar her parçayı benchmark'lara, maliyete, güce, ısıya ve dayanıklılığa çevirir: VRM fazı başına ~25 W, PSU verimi sınıfa göre %72–92, kasa ve soğutucu ısı atma kapasitesi (W), RAM hız çarpanı ve SSD sıralı hızı PC hesaplarına `ComponentRef.attrs` ile taşınır.

Çıktılar: sistem oyun / ofis / içerik üretimi testleri, sistem gücü, birim maliyet.

## Dizüstü (`systems/laptop.ts`)

İşlemci ve ekran kartı ürünlerden seçilir (mobil işlemciler ◆ ile öne çıkar); geri kalan her şey şemadan (`LAPTOP_FIELDS`) gelir: ekran (boyut, TN/IPS/OLED, çözünürlük, yenileme), gövde malzemesi, RAM (lehimli olabilir), depolama ve SSD yuvası, fan ve ısı borusu, GPU güç limiti (TGP), batarya, klavye, kamera, Wi-Fi, parmak izi, Thunderbolt, USB-C şarj, MUX ve işletim sistemi. Ekran, kamera ve okuyucu gibi tedarikçi parçaları yıla göre açılır; ince metal gövde, ayrık GPU, USB-C şarj ve MUX araştırma ister.

Model: soğutma kapasitesi (fan, ısı borusu, malzeme) işlemci + GPU ısısını karşılamazsa ikisi de yavaşlar. Batarya süresi = Wh / hafif kullanım tüketimi (ekran boyutu, panel, çözünürlük, yenileme, işlemci, MUX). Ağırlık ve kalınlık batarya, soğutma, GPU ve malzemeden hesaplanır. Benchmarklar: dizüstü oyun/ofis/içerik, batarya, taşınabilirlik, ekran kalitesi. Segmentler: bütçe, ince ve hafif, oyuncu, mobil iş istasyonu.

## Sunucu (`systems/server.ts`)

İşlemci (soket sayısı kadar) ve isteğe bağlı GPU hızlandırıcı (kart sayısı kadar) ürünlerden seçilir. Şema (`SERVER_FIELDS`): form faktörü (kule, 1U, 2U, 4U, blade), soket (1/2/4), soket başına bellek modülü, modül kapasitesi, ECC, disk sayısı/türü/kapasitesi, RAID, ağ (1–100 GbE), hızlandırıcı sayısı (0–8), yedekli PSU, hot-swap, BMC. Form faktörü soket, modül, disk ve GPU sınırlarını ve soğutmayı belirler. Birden fazla soket yalnızca sunucu işlemcisiyle çalışır.

Benchmarklar: işlem gücü, bellek, depolama, yapay zekâ eğitimi, kesintisiz çalışma, rack yoğunluğu (U başına işlem). Segmentler: küçük işletme, kurumsal, yapay zekâ.

## Rakipler aynı editörü kullanır

Rakip PC'ler de gerçek parçalardan kurulur (`fitParts`): kasa, anakart (bellek türü, form faktörü, VRM), RAM (yuva, kapasite), depolama (M.2), soğutucu (güç, radyatör) ve PSU (güç) uyumlu olanlar arasından seçilir; birleşim uyumluluk kontrolünden geçmezse genel parçalara dönülür.

`designs.ts` içindeki `designCpu/designGpu` (ve PC karşılığı) hem şablonları hem rakip yapay zekâsının ürünlerini üretir; dönemin TDP zarfı ve teknoloji seviyesiyle sınırlıdır.

## Çevre birimleri (`systems/peripherals.ts`)

Sekiz kategori, parçalarla aynı şema sistemini kullanır (`PERIPHERAL_FIELDS`, adımlar: kimlik, tasarım, ek özellikler, test ve özet). Tedarikçiden alınan bileşenler yıla göre açılır; kategoriyi tanımlayan teknolojiler araştırma ister.

| Kategori | Alanlar | Benchmarklar | Segmentler |
|---|---|---|---|
| Monitör | boyut, en-boy, panel (CRT/TN/VA/IPS/OLED/Mini-LED), çözünürlük, yenileme, ayak, HDR, uyarlanabilir senkron, kavis, USB-C, hoparlör, VESA, KVM | görüntü, hareket netliği, ergonomi | ofis, oyuncu, profesyonel |
| Klavye | anahtar türü ve hissi, düzen, tuş kapağı, gövde, bağlantı, yoklama, hot-swap, hızlı tetik, conta, makro/medya tuşu, bilek desteği, RGB | his, tepki, özellik | ekonomik, ofis, oyuncu |
| Fare | sensör, DPI, yoklama, tuş, ağırlık, şekil, bağlantı, optik anahtar, PTFE, ağırlık ayarı, RGB | nişan, konfor | ekonomik, ofis, oyuncu |
| Kulaklık | sürücü, bağlantı, mikrofon, gövde, yastık, batarya, ANC, sanal surround, RGB | ses, konfor | ekonomik, oyuncu, premium |
| Mikrofon | kapsül, yön deseni, örnekleme, bit derinliği, bağlantı (analog/USB/XLR), ayak, pop filtresi, şok emici, kulaklık çıkışı | kayıt kalitesi, çok yönlülük | ekonomik, yayıncı, stüdyo |
| Web kamerası | çözünürlük, FPS, sensör, görüş açısı, mikrofon, otomatik odak, HDR, gizlilik kapağı, düşük ışık | görüntü, özellik | ekonomik, ofis, yayıncı |
| Hoparlör | kanal (2.0/2.1/5.1), güç, sürücü, bağlantı, kabin, RGB | ses kalitesi, güç | ekonomik, orta, premium |
| Oyun kumandası | çubuk düzeni, analog çubuk (potansiyometre/Hall), titreşim, bağlantı, yoklama, batarya, tetik kilidi, arka tuş, doku | his, tepki | ekonomik, orta, profesyonel |

Ödünleşimler: LCD paneller 1997'de pahalı başlar, yıllar içinde ucuzlar; OLED en iyi görüntüyü verir ama pahalıdır ve iz kalma riski dayanıklılığı düşürür; hafif fare nişanı iyileştirir; kablosuz bağlantı konfor katar ama maliyet ve (Bluetooth'ta) gecikme getirir. Kural: CRT kavisli, HDR ya da USB-C olamaz.

## Planlanan editörler

Direksiyon seti, UPS, yazıcı ve tuş tuş görsel klavye editörü (Aşama 5 eksikleri); işletim sistemi ve yazılım (Aşama 8). Bkz. [ROADMAP.md](ROADMAP.md).
