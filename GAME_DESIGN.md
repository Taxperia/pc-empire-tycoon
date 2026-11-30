# Oyun Tasarımı

Kaynak: [docs/DESIGN_SPEC_TR.md](docs/DESIGN_SPEC_TR.md) (82 bölümlük ana tasarım belgesi). Bu dosya, belgenin şu an koda dökülmüş halini ve verilen tasarım kararlarını özetler.

## Temel fantezi

Oyuncu bir donanım şirketinin kurucusudur. Kararları teknik (ne tasarlayacağım?), ticari (kaça satacağım, kaç adet üreteceğim?) ve kurumsal (kimi işe alacağım, borçlanacak mıyım?) düzlemdedir. Hiçbir kaydırıcı "bedava" değildir: her performans artışı maliyet, güç, ısı, kalıp alanı veya üretim verimi olarak geri döner.

## Ana döngü

1. Araştır → yeni süreç, mimari, bellek, özellik aç
2. Tasarla → editörde ürün oluştur, canlı tahminleri gör
3. Geliştir → mühendislik gücüne bağlı süre ve geliştirme maliyeti
4. Üret → sözleşmeli üreticiye sipariş ver (hacim indirimi, teslim süresi)
5. Lansman → inceleme puanı, marka bilinirliği, satış
6. Finansla → kâr, kredi, ofis büyütme, daha fazla personel

## Oyun modları

| Mod | Durum |
|---|---|
| Kariyer (iflas = oyun sonu) | Var |
| Sandbox (iflas kontrolü yok) | Var (sınırsız para / hile ayarları yok) |
| Gerçek tarih (teknolojiler gerçek tarihinden en fazla 1 yıl önce, tarihsel krizler) | Var |
| Alternatif tarih (erken araştırma pahalı, ekonomi kendi döngüsünde) | Var |
| Senaryo modu | Planlandı (Aşama 10) |

## Kurucu

Ad, yaş, eğitim, 7 yetenek (35 puan dağıtılır), risk eğilimi. Yetenekler kurucunun departman katkısına, kredi notuna ve marka kazanımına girer. Kurucu şirketin ilk "çalışanı"dır; personel yokken her işi o yapar.

## Uzmanlık alanları

İşlemci, ekran kartı, bilgisayar, yarı iletken, genel. Başlangıç teknolojilerini ve sermayeyi etkiler.

## Ürünler (şu an)

- **CPU**: ISA, mikro mimari, süreç, çekirdek, SMT, chiplet, frekans, L2/L3, 3D önbellek, bellek türü/kanal, TDP, iGPU, NPU
- **GPU**: mimari, shader, frekans, bellek türü/VRAM/veri yolu, soğutucu/fan, TBP, RT ve AI çekirdekleri
- **Masaüstü PC**: kendi veya rakip CPU/GPU'su (OEM fiyatı), soğutucu, kasa, RAM, depolama, PSU, işletim sistemi lisansı

Diğer 20+ kategori (anakart, RAM, SSD, monitör, dizüstü, işletim sistemi...) "Yeni ürün" ekranında *planlandı* olarak görünür ve tıklanamaz.

## Rakipler

16 kurgusal şirket (Vectra Microsystems, Helion Semiconductor, Quantra Graphics, Novabyte Computers…). Her biri strateji (premium, düşük fiyat, performans…), odak kategorileri ve teknoloji gecikmesine sahiptir. Ürünlerini oyuncuyla **aynı tasarım ve maliyet fonksiyonlarıyla** üretirler; hile yapmazlar. Nakdi tükenen rakip iflas eder; zamanla yeni girişimler pazara girer.

## Kazanma / kaybetme

Kariyer modunda nakit 3 ay üst üste eksi kalırsa şirket iflas eder. Kazanma koşulu ve başarımlar Aşama 10'da.

## Bilinçli sapmalar

- **SQLite yerine JSON kayıt**: tek kullanıcılı, çevrimdışı oyunda atomik JSON dosyası daha basit ve taşınabilir. Veri modeli ilişkisel tasarlanmıştır; SQLite'a geçiş [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) içinde planlı.
- **360 günlük takvim** (12 × 30): aylık muhasebe ve hız bağımsızlığı için.
- Benchmark adları (Forge, Arena, Prism, Vista, Raybench, Neuro) özgündür.
