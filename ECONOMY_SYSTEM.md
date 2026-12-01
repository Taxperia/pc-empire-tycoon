# Ekonomi Sistemi

Bütün para hareketleri `src/engine/systems/finance.ts` üzerinden geçer. Kural: **hiçbir para yoktan var olmaz ve kaybolmaz.** Test (`cash reconciles with the books`) her ay şu kimliği doğrular:

```
Δnakit = netKâr + SMM − üretim harcaması + çekilen kredi − ödenen anapara
```

## Fiyat seviyesi

`economy.priceIndex` 2000 = 1.0 olacak şekilde yıllık enflasyonla yürür (1978 ≈ 0.39). Başlangıç sermayesi, maaşlar, kira ve segment referans fiyatları bu endeksle ölçeklenir.

## Dünya ekonomisi (`economy.ts`)

- Dört evre: büyüme → yavaşlama → durgunluk → toparlanma. Geçiş olasılıkları aylık; gerçek tarih modunda `HISTORICAL_SHOCKS` (1982, 1991, 2001, 2008, 2020) zorla tetiklenir.
- Evre; talep çarpanını (`demand`), merkez faizini ve enflasyonu etkiler. Tedarik krizi bileşen maliyetlerini geçici olarak artırır.

## Üretim maliyeti

- **CPU/GPU kalıbı:** kalıp alanı = transistör / süreç yoğunluğu. Wafer başına kalıp sayısı kenar kaybıyla hesaplanır. Verim = e^(−alan · d0), d0 sürecin yaşıyla düşer (yeni süreç = düşük verim). Birim maliyet = wafer maliyeti / iyi kalıp + paketleme + test.
- **Bellek / depolama:** GB başına maliyet yıllar içinde öğrenme eğrisiyle düşer (`declinedCost`). DRAM GB maliyeti 2003'e kadar yılda ×0,6, sonra ×0,82 düşer (taban 0,02 $/GB).
- **PC parçaları:** malzeme + özellik maliyeti; geliştirme maliyeti = gün × 650 $ × fiyat endeksi. Rakip parça üreticileri maliyetin altına satmaz: taban fiyat = maliyet × (1,12 + faaliyet gideri payı).
- **Sözleşmeli üretim:** sipariş hacmi arttıkça birim fiyat düşer; teslim süresi hacme bağlı. Siparişler stoğa ortalama maliyetle aktifleştirilir; satışta SMM olarak giderleşir.

## Pazar (`market.ts`)

61 segment: işlemci, ekran kartı ve sistemlerde kategori başına 3–4 (bütçe / ana akım / üst seviye / profesyonel), parça ve çevre birimlerinde kategori başına 3. Her segment:

- **Büyüklük:** lojistik benimseme eğrisi × ekonomik talep × zorluk.
- **Fayda:** her ürün için
  `U = performans(log, referansa göre) − fiyatAğırlığı·log(fiyat/refFiyat) + marka + kalite/inceleme + verimlilik − hedef uyumsuzluğu`
- **Pay:** multinomial logit; ürünün erişimi `bilinirlik^1.2` ile ağırlıklanır ve bir "satın almama" seçeneği vardır (pazar her zaman tamamen satılmaz).
- **Satış:** günlük talep stoktan karşılanır; stok yetmezse kaçan satış raporlanır (şimdilik rakiplere aktarılmaz).

## İnceleme puanı

Lansmanda, ürünün segmentindeki fiyat/performans değerinden (`4.6 + 2.0·ln(değer)`) ve kalite, termal, dayanıklılıktan 1–10 arası hesaplanır.

## Marka

Bilinirlik her ay %1.5 erir; pazarlama harcaması, satış hacmi ve pazarlama ekibi gücüyle artar. İtibar inceleme puanlarına doğru kayar.

## Gelir tablosu ve vergi

Satış − SMM = brüt kâr; − araştırma, geliştirme, personel, kira, pazarlama, diğer = faaliyet kârı; − faiz − vergi = net kâr. Vergi şirketin ülkesinin oranıyla, **zarar devri** düşülerek hesaplanır.

## Bankacılık

- Kredi notu (0–100): son 6 ayın kârlılığı, borç/gelir oranı, nakit durumu, eksi nakit ayları ve kurucunun finans yeteneği.
- Limit: şirket değeri ve gelirle orantılı. 3 banka farklı faiz marjı ve vade sunar.
- Eşit taksitli (anüite) geri ödeme; erken kapatma mümkün.

## İflas

Kariyer modunda nakit 3 ay üst üste eksi → oyun sonu. Rakipler nakit −50M (fiyat endeksli) altına düşünce iflas eder.

## Rakip ekonomisi

Rakipler aynı maliyet ve pazar kurallarıyla çalışır; gelirlerinin kategoriye göre bir payını (CPU %16, GPU %12, PC %6; parçalarda kategoriye göre daha düşük, çevre birimlerinde %8–10) faaliyet gideri olarak öder ve ürün fiyatına göre pazarlama yaparlar.

## Çevre birimleri

Çevre birimleri bağımsız perakende üründür (OEM'e girmez). Her kategorinin benimsenme eğrisi ayrıdır: klavye ve fare 1990'ların ortasında, kulaklık ve oyun kumandası 2005 civarında, web kamerası 2010'da, mikrofon 2012'de olgunlaşır. Monitör fiyatları 1978'de 2000 seviyesinin 3 katıyla başlar; LCD panel maliyeti 1997'den itibaren yılda ~%10 düşer. Rakip çevre birimi üreticileri, parça uzmanları gibi üç perakende segmentte ürün çıkarır ve fiyat tabanı maliyet + faaliyet gideri + %12'dir. 1985–2024 arası 6 yıllık denemelerde hiçbir çevre birimi üreticisi iflas etmedi.

## OEM tedarik

Dizüstü ve sunucular da aynı kuralla tedarik eder; sunucu her satışta soket sayısı kadar işlemci ve kart sayısı kadar hızlandırıcı alır. Mobil işlemcilerin perakende pazarı yoktur, gelirleri tamamen OEM'dendir.

Rakip PC üreticileri sistem tasarlarken satıştaki CPU, GPU ve parçalardan (oyuncunun stoğu olan ürünleri dahil) fiyat/performansa göre seçer; uygun ürün yoksa o yuvada genel parça kalır. OEM fiyatı tasarım anında sabitlenir: liste fiyatının %75'i, ama maliyetin %25 üstünden az değil. Sistem her satıldığında her bileşen üreticisi o kadar adet satmış olur: rakipler siparişe göre üretir, oyuncunun bileşeni stoktan düşer. Oyuncunun stoğu bitmişse rakip genel parçaya geçer ve satış kaçırılmış sayılır. OEM satışları kategori pazar payına sayılır, portföyde ayrıca gösterilir.

## Operasyonlar (Aşama 6)

**Üretim yeri.** Sözleşmeli üretici (Tayvan) sabit gider istemez; birim fiyatı tasarım maliyeti, hacim indirimi ve operasyon ekibine göre belirlenir ve üreticinin %20 kâr payını içerir. Kendi fabrikanda birim maliyet bu payı içermez ama fabrikanın kurulum yatırımı (montaj ~4M + hat başına 2M, 2000 doları), aylık işçilik (ülkenin işçilik endeksiyle) ve bakım gideri vardır; yatırım 10 yılda (fab 12 yılda) amortize edilir. Kapasite: hat başına günde 400 iş birimi (1 = masaüstü PC; klavye 0,12, sunucu 4), otomasyon ×1–2,4, vardiya ×1–2,7. Bakım azaldıkça makine durumu düşer ve arıza olasılığı artar.

**Yarı iletken fabrikası.** Hat başına ayda 4000 wafer; yatırım = wafer fiyatı × 4000 × 36 ay. Kendi wafer'ının değişken maliyeti foundry fiyatının %30'u; yonga başına wafer, güncel kusur yoğunluğuyla hesaplanan verimle bulunur (süreç olgunlaştıkça ucuzlar). Boş kapasite foundry hizmeti açıksa satılır: fiyat düğüm yaşlandıkça yılda %8 düşer, talep %20–85.

**Tedarik.** Her kategorinin maliyetinin bir kısmı hammaddelere bağlıdır (ör. RAM %70 DRAM). Hammadde endeksleri her ay ortalamaya döner; gerçek tarih modunda 1988 ve 2016 DRAM, 2010 nadir toprak, 2020 yonga kıtlığı, 2021 navlun krizi gibi şoklar olur. Tedarikçi seviyesi maliyeti (×0,95–1,06), teslim süresini (3–9 gün) ve kusurları (×0,7–1,5) değiştirir. Yurt dışı üretim seçili yolla taşınır (kg başına 0,5–5 $) ve %3 gümrük öder. Stok her ay değerinin %0,8'i artı kg başına kira kadar depolama gideri çıkarır.

**Kalite ve garanti.** Kusur oranı tasarım zorluğu ve kalitesinden başlar (tipik %1–2); kalite kontrol (×0,25–1,8), tedarikçi, otomasyon, vardiya ve makine durumu çarpar. Kusurlu birimlerin %30'u her ay arızalanır; garanti süresi içindekiler ve yıpranma arızaları (dayanıklılığa göre) onarım maliyeti doğurur. Uzun garanti alıcıyı çeker; görünür arıza oranı ve çözülmemiş sorunlar talebi ve itibarı düşürür. Kusur oranı %1,5'i geçen ürünlerde kronik sorun çıkabilir: yazılım sorunu güncellemeyle (geliştirme maliyetinin %15'i, 30 gün), donanım kusuru geri çağırmayla çözülür. Rakipler de aynı kurallarla garanti öder ve sorunlarını 1–3 ayda çözer. Denemelerde rakiplerin garanti gideri gelirlerinin %0,4–1,7'si.

## Sermaye piyasaları (Aşama 7)

**Hisse fiyatı.** Rakiplerin aylık geliri satılan ürünlerden, kârı nakit değişiminden (ödenen temettü ve aktarımlar geri eklenerek) çıkarılır. Adil değer = nakit × 0,9 (borç tam) + yıllık kâr × F/K + yıllık gelir × 0,35 × marka gücü; zarar iki katıyla düşülür. F/K = 12 × ekonomi evresi (×0,75–1,15) × (1 + büyüme) × (1 + yatırımcı havası), 4–30 arası. Günlük getiri = piyasa hareketi (evre eğilimi + gürültü + hava) + adil değere doğru %2,5 + şirkete özel gürültü (%1,3). İlk ay hisse sayısı fiyat $20–100 olacak şekilde belirlenir; fiyat $400'ü (2000 doları) geçince 4'e bölünür. Kârlı şirketler yıllık kârlarının %30'unu (araştırma/agresif stratejide %10) çeyreklik temettü olarak dağıtır.

**İşlemler.** Alımlar fiyatı pay oranının 3 katı kadar yükseltir, satışlar düşürür; %0,5 komisyon. Borsadan en fazla %30 alınabilir. Gerçekleşen kâr/zarar ve temettüler gelir tablosunda "yatırım geliri" olarak vergilendirilir; payların piyasa değeri şirket değerine ve kredi limitine eklenir.

**Halka arz.** Koşullar: 12 aylık geçmiş, 12 ayda 25M gelir, 60M şirket değeri (2000 doları). Arz fiyatı şirket değeri / hisse × 0,9; %6 komisyon. Halka açıldıktan sonra her çeyrek kâr beklentiyle karşılaştırılır (sapma × %8, −%15…+%12 fiyat etkisi); yıllık genel kurulda onay = 50 + yıllık getiri × 120. Kurucu payı %50'nin altındayken onay %30'un altına düşerse itibar 2 puan düşer.

**Satın alma.** Yönetim kurulunun istediği prim: %32 ± gizli %8; zor durumda −%18, zarardaysa −%8, büyüme × 0,2, mevcut pay × −0,35, tamamı için +%5, halka kapalıysa +%5 (%3–75 arası). İstenen primin 10 puan altına kadar karşı teklif gelir, daha düşükte 90 gün görüşme kapanır. Hedeflerin %45'inde değerinin %3–15'i kadar gizli borç vardır: durum tespiti (değerin %0,2'si) bunu bulur ve fiyattan düşer, yoksa devirden sonra gider yazılır. Grubun bir kategoride %60'ı aşması rekabet kurulunca engellenir. Yan kuruluşlar kendi yapay zekâsıyla çalışır; aylık kârın seçilen kısmı pay oranında oyuncuya geçer. Birleşmede satıştaki ürünler (bir aylık stokla), şirketin teknoloji seviyesindeki teknolojiler, ofis kapasitesine sığan çalışanlar ve marka gücü aktarılır.

**İhaleler.** Her ay 1–3 ihale açılır. Bütçe, şartı karşılayan ürünlerin medyan fiyatı × hacim indirimi (×0,85–1) × 1,0–1,2. Puan = fiyat ağırlığı × (1 − fiyat/bütçe) × 3 + performans ağırlığı × (performans − şart) × 2 + marka ağırlığı × itibar − arıza oranı × 20. Rakipler en iyi uygun ürünlerini liste fiyatının %84–97'siyle verir. Gecikmede her ay kalan değerin %5–20'si ceza, 120 gün sonra sözleşme %20 ek cezayla düşer.

**Ülkeler.** Ülke pazar ağırlığı = nüfus^0,7 × gelir^1,3 × teknoloji ilgisi. Her şirketin satışı bu ağırlık × yerel varlıkla (merkez ülke ×3, aynı bölge ×1,6) ülkelere dağıtılır.

## Bilinen eksikler

- Kaçan satışlar rakiplere yönlendirilmiyor.
- Döviz ve ayrı ülke pazarları yok; ülke satışları dünya talebinin dağıtımıdır.
