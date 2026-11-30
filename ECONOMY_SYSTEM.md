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

## Bilinen eksikler

- Kaçan satışlar rakiplere yönlendirilmiyor.
- Döviz, ülke bazlı pazarlar, gümrük ve lojistik Aşama 6–7'de.
