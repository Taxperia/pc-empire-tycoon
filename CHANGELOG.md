# Değişiklik Günlüğü

Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/). Sürümleme: SemVer.

## [0.6.0] – 2026-12-01

Aşama 7: dünya ekonomisi.

### Eklendi
- Yatırım sayfası: borsa (günlük hisse fiyatları, endeks, yatırımcı havası, fiyat grafikleri, temettü, hisse bölünmesi), hisse alım satımı (fiyat etkisi, komisyon, %30 sınırı)
- Şirketim: halka arz (koşullar, arz oranı), yeni hisse, geri alım, temettü politikası, çeyrek beklentileri, yıllık genel kurul, kurucu kontrolü ve serveti
- Satın alma: çoğunluk veya tam satın alma teklifi, prim pazarlığı (karşı teklif, ret), durum tespiti (prim aralığı, gizli borçlar), rekabet kurulu
- Holding: yan kuruluşların marka stratejisi, fiyat politikası, ürün alanları, kâr aktarımı, sermaye aktarma, birleşme (ürün, teknoloji, çalışan, marka), satış
- Rakipler zor durumdaki rakipleri satın alabiliyor; rakipler temettü dağıtıyor
- İhaleler ve anlaşmalar: kamu, üniversite, okul, veri merkezi, kurumsal, OEM işlemci/ekran kartı ve toplu siparişler; performans ve kalite şartı, bütçe, teslim süresi, gecikme cezası; sözleşmeler stoktan öncelikli teslim edilir
- Dünya haritası: yakınlaştırma ve kaydırma, merkez, fabrikalar, rakip merkezleri, sözleşmeli üretici, lojistik rotaları, 9 veri katmanı, ülke paneli
- Ülke verileri: konum, bölge, büyüme, teknoloji ilgisi; ülke bazlı satış ve pazar payı
- Gelir tablosunda yatırım geliri; şirket değerine ve kredi limitine hisse portföyü
- 7 sermaye ve ihale testi

### Değişti
- Kayıt sürümü 6 (eski kayıtlar otomatik yükseltilir)

## [0.5.0] – 2026-11-30

Aşama 6: şirket operasyonları.

### Eklendi
- Operasyonlar sayfası: fabrikalar, tedarik ve lojistik, kalite ve garanti
- Kendi fabrikaların: montaj, bileşen ve çevre birimi fabrikaları; ülke (işçilik), hat, 4 otomasyon seviyesi, vardiya, bakım, makine durumu, arızalar, günlük kapasite, üretim sırası, amortisman, satış
- Yarı iletken fabrikası: süreç düğümü, wafer kapasitesi, güncel verime göre yonga maliyeti, süreç yenileme, boş kapasiteyi başka şirketlere satma
- 10 hammadde fiyat endeksi ve ürün malzeme listeleri; gerçek tarihli tedarik krizleri; rakiplerin maliyeti de etkilenir
- Tedarikçi seviyesi, nakliye yolu (deniz/demiryolu/kara/hava), gümrük vergisi, depolama gideri
- Ürün başına kalite kontrol seviyesi ve garanti süresi; garanti talepleri, kronik sorunlar, yazılım güncellemesi ve geri çağırma; arızalar itibarı ve talebi etkiler
- Gelir tablosunda fabrika giderleri, garanti, depolama ve amortisman satırları; özkaynakta fabrika varlıkları
- 7 teknoloji (kendi fabrikası, endüstriyel robotlar, esnek üretim, akıllı fabrika, istatistiksel kalite kontrol, Altı Sigma, yarı iletken fabrikası)
- 15 operasyon testi

### Değişti
- Kayıt sürümü 5 (eski kayıtlar otomatik yükseltilir)
- Sözleşmeli üretim süresi artık üretim + tedarikçi teslimi + nakliyeden oluşuyor

## [0.4.0] – 2026-11-30

Aşama 5: çevre birimleri.

### Eklendi
- 8 yeni ürün kategorisi: monitör, klavye, fare, kulaklık, mikrofon, web kamerası, hoparlör, oyun kumandası (şema tabanlı editör, kilitler, canlı tahmin)
- Her çevre birimi için önden ve arkadan parametrik SVG görseli
- 23 yeni teknoloji ("Çevre birimleri" araştırma dalı: LCD, VA/IPS/OLED/Mini-LED, HDR, uyarlanabilir senkron, optik/Hall anahtar, optik/lazer sensör, 2,4 GHz, Bluetooth, ANC…)
- 19 benchmark, 24 pazar segmenti, 6 kurgusal çevre birimi üreticisi rakip
- Çevre birimi testleri (5 dönemde her kademe geçerli tasarım, ödünleşimler, rakip pazarı, kayıt göçü, çeviri kapsamı)

### Değişti
- Kayıt sürümü 4 (eski kayıtlar otomatik yükseltilir)
- "Planlanan" listesinde çevre birimleri yerine direksiyon, UPS ve yazıcı

## [0.3.0] – 2026-11-30

Aşama 4: dizüstü ve sunucu.

### Eklendi
- Dizüstü editörü: ekran, gövde, RAM, depolama, soğutma, TGP, batarya, klavye, kamera ve bağlantı özellikleri; soğutma/throttle, batarya süresi, ağırlık ve kalınlık modeli
- Sunucu editörü: kule/rack/blade, 1–4 soket, bellek, ECC, diskler, RAID, ağ, 0–8 GPU hızlandırıcı, yedekli PSU, hot-swap, BMC
- CPU editöründe mobil (dizüstü) hedef; rakip CPU üreticilerinin mobil işlemci hattı (yalnızca OEM)
- 18 yeni teknoloji, 12 benchmark, 7 pazar segmenti; rakip sistem üreticileri dizüstü ve sunucu satıyor
- Dizüstü ve sunucu görselleri, TR/EN çeviriler, 9 yeni test

### Değişti
- Kayıt sürümü 3 (eski kayıtlar otomatik yükseltilir)
- Alan şeması parçalar, dizüstüler ve sunucular için ortak (`normalizeFields`, `validateFields`, `designFields`, `SchemaFields`)
- OEM tedariki adetli: sunucu soket ve kart sayısı kadar bileşen alır

## [0.2.1] – 2026-11-30

### Eklendi
- Rakip PC üreticileri satıştaki gerçek parçaları kullanıyor (oyuncunun stoğu olan ürünleri dahil)
- OEM satışı: bir sistem satıldıkça içindeki CPU, GPU ve parçaların üreticisi gelir elde ediyor; oyuncunun bileşenleri stoktan düşüyor
- Portföyde OEM satış adedi, geliri ve ürünü kullanan rakip sistemler
- OEM testi

### Değişti
- OEM fiyatına maliyet + %25 tabanı
- Başlangıçta rakip PC'ler, parçalar piyasaya çıktıktan sonra tasarlanıyor

## [0.2.0] – 2026-11-30

Aşama 3: PC parçaları.

### Eklendi
- Anakart, RAM, SSD/HDD, PSU, kasa ve CPU soğutucu ürün editörleri (şema tabanlı; tasarım ve ek özellik adımları, kilitler, canlı tahmin)
- Her parça için parametrik SVG görseli
- PC editöründe her yuva için genel parça ya da kendi/rakip parça ürünü seçimi; 7 yeni parça uyumluluk kontrolü
- 28 yeni teknoloji (PCIe 1–6, NAND TLC/QLC, Wi-Fi, 10G/2.5G LAN, modüler/SFX/Titanium PSU, cam/mesh kasa, RGB, çift kule soğutucu…)
- 14 yeni benchmark, 18 yeni pazar segmenti, 8 kurgusal parça üreticisi rakip
- Pazar ekranında kategori seçici; genel bakışta satış yapılan parça kategorilerinin pazar payı
- Parça testleri (her dönemde geçerli tasarım, parça uyumluluğu, kayıt geçişi, çeviri kapsamı)

### Değişti
- Kayıt sürümü 2 (eski kayıtlar otomatik yükseltilir)
- DRAM maliyet eğrisi ve rakip parça fiyat tabanı yeniden dengelendi
- PSU sınıflarına Titanium eklendi

## [0.1.0] – 2026-11-30

İlk oynanabilir temel (Aşama 1–2).

### Eklendi
- Electron + React 19 + TypeScript + Vite + Tailwind + Zustand proje yapısı; güvenli preload ve atomik kayıt deposu
- Saf TypeScript simülasyon motoru, Web Worker'da çalışır; deterministik RNG; 360 günlük takvim, 6 hız
- Yeni oyun sihirbazı: şirket, kurucu ve yetenekler, dünya ayarları (1980–2025, zorluk, gerçek/alternatif tarih, seed)
- 132 teknolojilik araştırma ağacı ve yakınlaştırılabilir araştırma ekranı
- CPU, GPU ve masaüstü PC editörleri; kalıp alanı/verim/maliyet, güç ve termal model, özgün benchmarklar, uyumluluk kontrolleri, canlı pazar tahmini
- Geliştirme, sözleşmeli üretim, otomatik stok, lansman, inceleme puanı, günlük satış
- Personel, moral, adaylar; 11 seviye ofis
- Gelir tablosu, vergi ve zarar devri, kredi notu, 3 banka, krediler, iflas
- Dünya ekonomisi döngüsü ve tarihsel krizler
- 12 segmentli logit pazar ve 16 kurgusal rakip şirket
- Haberler, dashboard, portföy, finans, pazar ekranları
- Türkçe ve İngilizce arayüz; koyu, açık, AMOLED ve sistem teması
- 16 motor testi; proje dokümanları
