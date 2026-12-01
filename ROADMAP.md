# Yol Haritası

Aşamalar tasarım belgesinin §79 bölümünü izler. Her aşama sonunda: testler geçer, oyun çalışır, [FEATURES.md](FEATURES.md) ve [CHANGELOG.md](CHANGELOG.md) güncellenir.

Durum işaretleri: ✅ tamam · 🟡 kısmen · ⬜ başlanmadı

## Aşama 1 – Temel altyapı · ✅ (bir sapmayla)

Electron + React + TS + Vite + Tailwind + Zustand, güvenli preload, tasarım sistemi ve temalar, ana menü, yeni oyun sihirbazı, kayıt/yükleme (atomik + yedek + sürüm geçişi), zaman ve hız, dashboard.
Sapma: SQLite yerine sürümlü JSON (gerekçe ve geçiş planı [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)).

## Aşama 2 – Temel oyun döngüsü · ✅

Personel (4 departman, moral, adaylar), 11 seviye ofis, 132 teknolojilik araştırma ağacı, CPU editörü, geliştirme, sözleşmeli üretim, lansman ve satış, finans ve bankacılık, rakip yapay zekâsı (temel). Ek olarak bu aşamada GPU ve masaüstü PC editörleri de geldi.

## Aşama 3 – Donanım editörleri · ✅ (v0.2.0)

| Özellik | Spec | Durum |
|---|---|---|
| GPU | §9 | ✅ (bağlantı noktaları, sürücü/yazılım özellikleri hariç) |
| Anakart | §10 | ✅ (bellek türü, form faktörü, yonga seti, VRM, yuvalar, PCIe, M.2, USB, Wi-Fi, LAN, OC, RGB). Soket yok: uyum bellek türü üzerinden |
| RAM | §11 | ✅ (tür, modül kapasitesi, kit, hız sınıfı, gecikme, soğutucu, ECC, RGB) |
| SSD / HDD | §12 | ✅ (HDD/SATA SSD/NVMe, kapasite, devir, önbellek, NAND türü, DRAM, kanal, PCIe) |
| PSU | §13 | ✅ (güç, 80 Plus sınıfı, modülerlik, fan, ATX/SFX, korumalar) |
| Kasa | §14 | ✅ (boyut, malzeme, hava akışı, fan, radyatör, filtre, aletsiz montaj, RGB) |
| Soğutma | §15 | ✅ (düşük profil, kule, çift kule, AIO; ısı borusu, radyatör, fan, bakır taban) |
| PC editörü gerçek parçalardan seçer | §16 | ✅ (kendi ve rakip ürünleri; genel parça seçeneği duruyor) |

v0.2.1 ile rakip PC üreticileri satıştaki gerçek parçaları (oyuncununkiler dahil) kullanıyor ve her PC satışında bileşen üreticisine OEM geliri gidiyor.

## Aşama 4 – Bilgisayar sistemleri · ✅ (v0.3.0)

| Özellik | Spec | Durum |
|---|---|---|
| Hazır masaüstü, uyumluluk, sistem benchmarkları | §20 | ✅ |
| Dizüstü editörü | §21 | ✅ ekran boyutu/panel/çözünürlük/yenileme, gövde malzemesi, RAM (lehimli), depolama ve SSD yuvası, fan, ısı borusu, TGP, batarya, klavye, kamera, Wi-Fi, parmak izi, Thunderbolt, USB-C şarj, MUX, işletim sistemi. Hoparlör, mikrofon, menteşe, tamir edilebilirlik puanı yok |
| Mobil işlemciler | §21 | ✅ CPU editöründe "Dizüstü" hedefi; rakip CPU üreticileri mobil hat çıkarır, yalnızca OEM satılır |
| Sunucu editörü | §26 | ✅ kule/1U/2U/4U/blade, 1–4 soket, bellek modülü, ECC, disk sayısı/türü, RAID, yedekli PSU, hot-swap, BMC, 1–100 GbE, 0–8 GPU hızlandırıcı |
| İş istasyonu | §20 | 🟡 ayrı editör yok: masaüstü "pro" ve mobil iş istasyonu segmentleriyle karşılanıyor |
| Mini PC | §20 | 🟡 ayrı editör yok: masaüstünde mini kasa |
| All-in-One, el tipi, NAS, süper bilgisayar | §20 | ⬜ |

## Aşama 5 – Çevre birimleri · ✅ (v0.4.0)

| Özellik | Spec | Durum |
|---|---|---|
| Monitör | §16 | ✅ boyut, en-boy oranı, panel (CRT/TN/VA/IPS/OLED/Mini-LED), çözünürlük, yenileme hızı, ayak, HDR, uyarlanabilir senkron, kavis, USB-C, hoparlör, VESA, KVM. Parlaklık/renk gamı ayrı parametre değil, panel türünden geliyor |
| Klavye | §17 | ✅ anahtar türü (membran/mekanik/optik/Hall) ve hissi, düzen, tuş kapağı, gövde, bağlantı, yoklama hızı, hot-swap, hızlı tetik, conta montaj, makro/medya tuşu, bilek desteği, RGB. Tuş tuş görsel klavye editörü yok |
| Fare | §18 | ✅ sensör (top/optik/lazer), DPI, yoklama, tuş sayısı, ağırlık, şekil, bağlantı, optik anahtar, PTFE, ağırlık ayarı, RGB |
| Kulaklık, mikrofon, webcam, hoparlör, gamepad | §19 | ✅ her biri kendi alanları, benchmarkları ve 3 pazar segmentiyle |
| Rakipler | §40 | ✅ 6 kurgusal çevre birimi uzmanı (monitör, giriş aygıtları, ses) |
| Direksiyon seti, UPS, yazıcı | §19 | ⬜ |
| PC ile paket satış (monitör + klavye + fare) | §19 | ⬜ |

## Aşama 6 – Şirket operasyonları · ✅ (v0.5.0)

| Özellik | Spec | Durum |
|---|---|---|
| Kendi fabrikaların (montaj, bileşen, çevre birimi) | §28 | ✅ ülke seçimi (işçilik maliyeti), hat sayısı, 4 otomasyon seviyesi, 1–3 vardiya, bakım, makine durumu ve arızalar, günlük kapasite ve üretim sırası, sabit giderler, amortisman, satış. Enerji/su/çevresel etki ayrı değer değil |
| Sözleşmeli üretim | §28 | ✅ sabit gider yok; birim maliyet üreticinin kâr payını içerir |
| Yarı iletken fabrikası ve foundry | §29 | ✅ süreç düğümü, wafer kapasitesi, düğüm yaşına göre değişen verim, yonga başına maliyet, süreç yenileme, boş kapasiteyi başka şirketlere satma (fabless / IDM / foundry oynanışı). EUV/DUV, 3D paketleme ayrı seçenek değil; foundry talebi tek tek rakip siparişleri yerine toplam talep |
| Hammadde ve tedarik | §30 | ✅ 10 hammadde fiyat endeksi, ürün başına malzeme listesi, gerçek tarihli krizler (DRAM, nadir toprak, yonga kıtlığı, navlun krizi), 3 tedarikçi seviyesi (fiyat, teslim süresi, kusur). Uzun vadeli sözleşme ve asgari sipariş yok |
| Lojistik | §30 | ✅ deniz/demiryolu/kara/hava (maliyet ve süre), gümrük vergisi, depolama gideri. Bölgesel dağıtım merkezleri ve kendi depoların yok |
| Kalite kontrol | §31 | ✅ 4 seviye (maliyet, süre, kusur), araştırmayla açılır. Deneme üretimi ve ayrı test türleri yok |
| Garanti ve teknik servis | §32 | ✅ 6–60 ay garanti, garanti talepleri ve onarım maliyeti, kronik sorunlar, yazılım güncellemesi, geri çağırma, itibar ve talep etkisi; operasyon ekibi servis maliyetini düşürür |
| Rakiplerin fabrikaları | §40 | ⬜ rakiplerin maliyeti soyut; hammadde, garanti ve ürün sorunları onları da etkiler |
| İzometrik fabrika görseli | §61 | ⬜ |

## Aşama 7 – Dünya ekonomisi · ✅ (v0.6.0, eksikleri aşağıda)

| Özellik | Spec | Durum |
|---|---|---|
| Ekonomik döngü, faiz, enflasyon, krizler | §41 | ✅ |
| Rakip yapay zekâsı | §40 | 🟡 ürün çıkarma, fiyat, iflas, yeni girişimler, temettü ve zor durumdaki rakipleri satın alma var; fiyat savaşı ve rakiplerin ihaleye bilinçli teklif stratejisi yok (en iyi ürünlerini liste fiyatının biraz altından verirler) |
| Bankalar ve krediler | §43 | ✅ |
| Ülkeler | §41 | 🟡 15 ülke: nüfus, gelir, büyüme, teknoloji ilgisi, vergi, işçilik, bölge. Ülke bazlı satış ve pazar payı dünya talebinin ülkelere dağıtılmasıyla hesaplanır (ayrı ülke pazarları ve döviz yok) |
| Dünya haritası | §62 | ✅ yakınlaştırma/kaydırma, merkez, fabrikalar, rakip merkezleri, sözleşmeli üretici, lojistik rotaları, 9 katman (pazar payı, satış, ekonomi, teknoloji talebi, vergi, üretim, işçilik, rakip yoğunluğu, lojistik), ülke paneli. Mağaza ve depo yok (o özellikler henüz yok); kıyı çizgileri sadeleştirilmiş |
| Borsa, halka arz, yatırım | §44 | ✅ günlük hisse fiyatı (adil değere yönelir: nakit, kâr çarpanı, gelir × marka, büyüme, ekonomi evresi, yatırımcı havası), endeks, temettü, hisse bölünmesi, hisse al/sat (fiyat etkisi, komisyon), halka arz (koşullar, %10–40 arz), yeni hisse, geri alım, temettü politikası, çeyrek beklentileri, yıllık genel kurul ve hissedar onayı, kurucu kontrolü ve serveti. Yönetim kurulu oylaması ve düşmanca devralma (oyuncuya karşı) yok |
| Şirket satın alma, holding | §45 | ✅ borsadan %30'a kadar azınlık payı, çoğunluk (%51) veya tamamı için teklif, prim pazarlığı (karşı teklif, ret ve bekleme süresi), durum tespiti (prim aralığı, gizli borçlar), rekabet kurulu engeli, yan kuruluş yönetimi (marka stratejisi, fiyat politikası, ürün alanları, kâr aktarımı, sermaye aktarma), birleşme (ürünler, teknoloji, çalışanlar, marka), elden çıkarma. Kredi dışında özel satın alma finansmanı ve hisseyle ödeme yok |
| Kurumsal anlaşmalar, ihaleler | §46 | ✅ 8 müşteri türü (kamu, üniversite, okul, veri merkezi, kurumsal, OEM işlemci, OEM ekran kartı, toplu sipariş), adet, bütçe, performans ve kalite şartı, teslim süresi, gecikme cezası; rakip teklifleriyle puanlama; stoktan öncelikli teslimat; gecikme, iptal ve başarısızlık. İşletim sistemi/yazılım lisansları Aşama 8'de |

## Aşama 8 – Yazılım ve ekosistem · ⬜

İşletim sistemi ve görsel OS editörü (§22), yazılım geliştirme (§23), sürücüler, patent ve lisans (§25).

## Aşama 9 – İçerik ve sosyal sistemler · 🟡

Haberler (§47) ✅ temel; inceleme puanı (§39) ✅ tek puan. TechGram sosyal medya (§38, §64), lansman etkinlikleri (§37), ödüller ve sıralamalar (§48), ayrıntılı pazarlama kampanyaları (§36), müşteri yorumları ⬜. Ürün karşılaştırma ekranı (§59) ⬜.

## Aşama 10 – Son düzenlemeler · 🟡

| Özellik | Spec | Durum |
|---|---|---|
| Dil desteği | §72 | 🟡 Türkçe + İngilizce tam; diğer diller ⬜ |
| Ayarlar | §73 | 🟡 tema, ölçek, hareket, otomatik kayıt; ses, grafik kalitesi, kısayol düzenleme ⬜ |
| Mod desteği | §70 | ⬜ (içerik veri tablolarında; yükleyici yok) – bkz. [MODDING.md](MODDING.md) |
| Eğitim / erişilebilirlik | §71 | ⬜ |
| Başarımlar | §78 | ⬜ |
| Ses ve animasyon | §68 | ⬜ ses; 🟡 temel animasyonlar |
| Senaryo modu | §4.5 | ⬜ |
| Performans (kod bölme, sanal listeler) | §76 | ⬜ |
| Paketleme | — | 🟡 electron-builder yapılandırıldı, imzalama yok |

## Bölüm → aşama eşlemesi

| Spec bölümü | Aşama |
|---|---|
| §1–3 amaç, altyapı, yeni oyun | 1 ✅ |
| §4 modlar | 1–2 ✅ (senaryo: 10) |
| §5 kurucu | 1 ✅ |
| §6 kategoriler | 3–8 |
| §7 genel editör | 2 ✅ |
| §8 CPU | 2 ✅ |
| §9 GPU | 3 ✅ |
| §10–15 anakart, RAM, depolama, PSU, kasa, soğutma | 3 |
| §16–19 çevre birimleri | 5 |
| §20 hazır PC | 4 ✅ |
| §21 dizüstü | 4 |
| §22–23 OS ve yazılım | 8 |
| §24 araştırma | 2 ✅ |
| §25 patent | 8 |
| §26–27 personel, ofis | 2 ✅ (eğitim, terfi, grev: 6) |
| §28–32 fabrika, foundry, tedarik, kalite, garanti | 6 |
| §33 fiyatlandırma | 2 ✅ (indirim kampanyaları: 9) |
| §34 segmentler | 2 ✅ |
| §35 satış ve mağaza | 6 |
| §36–39 pazarlama, lansman, sosyal medya, incelemeler | 9 |
| §40 rakip yapay zekâsı | 2 temel ✅, 7 ileri |
| §41–43 ekonomi, finans, banka | 2 ✅ |
| §44–46 borsa, satın alma, ihaleler | 7 ✅ |
| §47 haberler | 2 ✅ |
| §48 ödüller | 9 |
| §49 ürün yaşam döngüsü | 2 🟡 (geliştirme → satış → üretimden kaldırma; fiyat düşüşü otomasyonu yok) |
| §50 zaman | 1 ✅ |
| §51–58, §60, §63, §65–66 UI | 1–2 ✅ |
| §59 karşılaştırma, §61 fabrika UI, §64 TechGram | 6–9 |
| §62 dünya haritası | 7 ✅ |
| §67–68 grafik, ses | 10 |
| §69 kayıt | 1 ✅ |
| §70–73 mod, eğitim, dil, ayarlar | 10 |
| §74 ekonomik denge | sürekli |
| §75 veri tabanı | 1 (JSON), 10 (SQLite) |
| §76–77 performans, test | sürekli |
| §78 başarımlar | 10 |

## Sıradaki adım önerisi

Aşama 8: yazılım ve ekosistem (işletim sistemi ve görsel OS editörü, yazılım geliştirme, sürücüler, patent ve lisans; lisans anlaşmaları ihalelere bağlanabilir). Alternatif: Aşama 6–7'nin eksikleri (rakip fabrikaları, izometrik fabrika ekranı, gerçek ülke pazarları ve döviz, mağazalar ve depolar). Paralelde: kaçan satışların rakiplere yönlenmesi ve uzun simülasyonlarda performans iyileştirmesi.
