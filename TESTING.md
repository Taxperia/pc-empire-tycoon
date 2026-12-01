# Test

## Komutlar

```bash
npm test            # Vitest, tek sefer
npm run test:watch  # izleme modu
npm run typecheck   # renderer + electron tip kontrolü
npm run build       # tip kontrolü + üretim derlemesi
```

## Motor testleri (`tests/engine.test.ts`, 16 test)

| Alan | Ne doğrulanıyor |
|---|---|
| RNG | Deterministik ve serileştirilebilir |
| Teknoloji ağacı | Benzersiz id, geçerli ön koşullar, döngü yok; ön koşul ve tarih kilidi çalışıyor |
| CPU modeli | Sonlu istatistikler; çekirdek ↑ = maliyet ve güç ↑, MT performans ↑; sıkı TDP çok çekirdeği kısıyor; yeni mimari aynı frekansta daha hızlı |
| GPU modeli | VRAM yetersizliği yüksek çözünürlüğü düşürüyor; soğutucu sınırı kısıyor |
| PC | RAM nesli uyuşmazlığı ve yetersiz PSU reddediliyor |
| Finans | Anüite anaparayı tam ödüyor; **nakit defterle birebir uyuşuyor** |
| Uzun simülasyon | 2000'den 15 yıl: NaN yok, negatif stok yok, çökme yok |
| Determinizm | Aynı seed → aynı sonuç |
| Pazar | Paylar olasılık (0–1, toplam ≤ 1) |
| Uçtan uca | Şirket kur → işe al → araştır → CPU tasarla → geliştir → üret → sat → kaydet → yükle → aynı sonuç |
| Kayıt | Bozuk veya gelecek sürüm kayıt reddediliyor |

## Parça testleri (`tests/parts.test.ts`, 11 test)

| Alan | Ne doğrulanıyor |
|---|---|
| Parça tasarımcısı | 1985, 1995, 2005, 2015, 2025'te her kategori ve katman için hatasız tasarım, sonlu istatistikler, pozitif maliyet |
| Kilitler | Araştırılmamış seçenek (ör. 2000'de Titanium PSU) reddediliyor |
| PC + parçalar | Anakart–işlemci bellek türü ve kasa–anakart boyut uyuşmazlığı yakalanıyor |
| OEM | Rakip sistemler gerçek parça kullanıyor; oyuncunun parçası stoktan düşüyor, en az maliyetinden satılıyor |
| Kayıt geçişi | Sürüm 1 kayıt, parça teknolojileri ve parça üreticileriyle sürüm 2'ye yükseliyor |
| Çeviri kapsamı | Her parça alanı, seçenek, teknoloji, benchmark ve segment iki dilde de çevrili |

## Sistem testleri (`tests/systems.test.ts`, 8 test)

| Alan | Ne doğrulanıyor |
|---|---|
| Tasarımcılar | 1992, 2005, 2018'de her katmanda hatasız dizüstü ve sunucu, sonlu istatistikler |
| Dizüstü | Zayıf soğutma throttle yapar; büyük batarya daha uzun sürer ama taşınabilirliği düşürür |
| Sunucu | Masaüstü işlemciyle çok soket ve kartsız hızlandırıcı reddedilir; daha çok soket daha hızlı ve pahalı |
| Rakipler | Rakip dizüstüleri mobil işlemci kullanır, mobil işlemciler OEM satar, sunucular satışta |

## Çevre birimi testleri (`tests/peripherals.test.ts`, 14 test)

| Alan | Ne doğrulanıyor |
|---|---|
| Tasarımcılar | 1985, 1995, 2005, 2015, 2025'te 8 kategori × 4 katman: kilitliyse tasarım yok, açıksa hatasız, sonlu, her benchmark pozitif |
| Katmanlar | Üst katman daha pahalı ve daha iyi |
| Normalleştirme | 1990'da OLED/4K/240 Hz seçimi döneme uygun değerlere çekilir |
| Ödünleşimler | Hafif fare daha iyi nişan alır; OLED IPS'ten iyi ve pahalı (iz kalma uyarısı); Hall anahtar membrandan hızlı; CRT kavisli/HDR olamaz |
| Pazar | 2010'dan 3 yıl: çevre birimi uzmanları iflas etmez, 8 kategorinin hepsinde satış var |
| Kayıt geçişi | Sürüm 3 kayıt, çevre birimi teknolojileri ve uzmanlarıyla sürüm 4'e yükselir |
| Çeviri kapsamı | Her alan ve her dönemdeki her seçenek iki dilde çevrili |

## Operasyon testleri (`tests/operations.test.ts`, 15 test)

| Alan | Ne doğrulanıyor |
|---|---|
| Fabrika | Kendi fabrikanda birim maliyet düşük; kapasite üretimi sınırlar; fabrika giderleri ve amortisman deftere yazılır; uyumsuz ürün reddedilir; satış defter değerinin %60'ı; bakımsız fabrika arızalanır; otomasyon ve vardiya süreyi kısaltır |
| Fab | Kendi yongaların hacimde ucuz; boş kapasite foundry geliri getirir |
| Tedarik | DRAM fiyatı RAM maliyetini artırır; premium tedarikçi pahalı ama az kusurlu; hava kargo hızlı ve pahalı; 2020 yonga ve 2021 navlun krizi doğru hammaddeyi vurur |
| Kalite | Altı Sigma pahalı, kusuru 5 kattan fazla azaltır; satışlar garanti gideri doğurur; uzun garanti talebi artırır; geri çağırma ve güncelleme sorunu çözer |
| Ekonomi | 2005'ten 8 yıl: rakipler garanti ve hammadde dalgalanmasıyla ayakta kalır |
| Kayıt ve çeviri | Sürüm 4 kayıt sürüm 5'e yükselir; tüm operasyon anahtarları iki dilde |

## Sermaye ve ihale testleri (`tests/capital.test.ts`, 7 test)

| Alan | Ne doğrulanıyor |
|---|---|
| Borsa | Rakipler listelenir, ilk ay sonrası fiyatlar sonlu ve makul, endeks günlük değişir |
| İşlem | Hisse alımı nakit düşürür, %30 sınırı uygulanır, satış kâr/zararı yatırım gelirine yazılır |
| Halka arz | Geçmişsiz şirket reddedilir; arz nakit getirir, kurucu payı %80; geri alım kontrolü artırır, yeni hisse düşürür; çeyrek sonucu işlenir |
| Satın alma | Durum tespiti ücretli ve aralık verir; düşük teklif reddedilir veya karşı teklif alır; yüksek teklif kabul edilir; yan kuruluş ayarları, sermaye aktarma, birleşme (ürün ve teknoloji aktarımı) |
| İhale | Her ay ihale açılır; kazanılan teklif sözleşmeye döner, stok önce ilk sözleşmeye gider, gecikme cezası ve iptal |
| Dünya ve kayıt | Satışlar ülkelere dağılır (ABD > İsveç); sürüm 5 kayıt sürüm 6'ya yükselir ve borsa ilk ay oluşur |

## Arayüz testi

v0.6'da Yatırım (borsa, hisse alımı, halka arz, durum tespiti ve satın alma teklifi, holding ve yan kuruluş yönetimi), İhaleler (üç sekme) ve Dünya haritası (katman değiştirme, yakınlaştırma) sayfaları sandbox oyunda Türkçe ve İngilizce olarak Playwright ile denendi; ham anahtar sızıntısı ve konsol hatası yok.

v0.5'te Operasyonlar sayfası (üç sekme, fabrika kurma), ürün ekranındaki üretim yeri/kalite/garanti alanları ve gelir tablosu Türkçe ve İngilizce olarak Playwright ile denendi; ham anahtar sızıntısı ve konsol hatası yok.

v0.4'te 8 çevre birimi editörü (tasarım, ek özellikler, test ve özet adımları) ve araştırma ekranı Türkçe ve İngilizce olarak Playwright ile denendi; ham anahtar sızıntısı ve konsol hatası yok, 2000 yılında henüz açılmamış mikrofon ve web kamerası kilitli görünüyor.

v0.2'de parça editörleri (RAM, PSU, anakart: tüm adımlar) ve PC editöründe parça seçimi Türkçe ve İngilizce olarak aynı yöntemle denendi; ham anahtar sızıntısı ve sayfa hatası yok. v0.1'de arayüz, Playwright + headless Chrome ile elle yazılmış bir senaryoyla denendi: yeni oyun → işe alım → CPU tasarımı → geliştirme → sipariş → lansman → satış; tüm sayfalarda konsol hatası yok; İngilizce arayüzde çevrilmemiş anahtar yok. Bu senaryonun depoya kalıcı E2E testi olarak eklenmesi planlı (Aşama 10).

## Yeni özellik eklerken

- Motor değişikliği → `tests/` altına davranış testi (özellikle "bedava performans yok" ve "para yoktan var olmaz" kuralları).
- Yeni çeviri anahtarı → hem `tr.ts` hem `en.ts`.
- Kayıt şeması değişikliği → `SAVE_VERSION` artır, `MIGRATIONS`'a geçiş ekle, eski kayıt testi yaz.
