# PC Empire Tycoon – Kapsamlı Oyun Geliştirme Ana Promptu

## 1. Projenin amacı

PC Empire Tycoon isimli, kapsamlı, gerçekçi, modern, profesyonel ve detaylı bir bilgisayar teknolojisi şirketi yönetim simülasyonu geliştir.

Oyun, Devices Tycoon, Software Inc., Game Dev Tycoon, Computer Tycoon ve PC Building Simulator oyunlarındaki başarılı mekaniklerden ilham almalıdır. Ancak kendine özgü bir kimliğe, ekonomik sisteme, kullanıcı arayüzüne ve oynanış mekaniklerine sahip olmalıdır.

Oyuncu küçük bir teknoloji şirketi kurarak bilgisayar, bilgisayar bileşenleri, çevre birimleri, işletim sistemleri ve bilgisayar yazılımları üretebilmelidir. Ürünlerini dünya çapında pazarlayabilmeli, rakip şirketlerle rekabet edebilmeli, fabrikalar kurabilmeli, teknolojiler araştırabilmeli ve zaman içerisinde dünyanın en büyük teknoloji şirketlerinden biri olabilmelidir.

Oyunda akıllı telefon, tablet, televizyon, akıllı saat, otomobil ve elektrikli scooter gibi bilgisayar sektörüne doğrudan ait olmayan ürünler kesinlikle bulunmamalıdır.

Oyun yalnızca bir ürün oluşturma editöründen ibaret olmamalıdır. Derin ekonomik simülasyon, şirket yönetimi, gerçekçi teknoloji gelişimi, üretim, tedarik zinciri, rekabet, finans, insan kaynakları, yatırım, pazarlama ve yazılım geliştirme sistemlerine sahip olmalıdır.

---

# 2. Teknik altyapı

Oyunu öncelikli olarak Windows, Linux ve macOS üzerinde çalışabilecek bir masaüstü uygulaması olarak geliştir.

Önerilen teknoloji altyapısı:

- Electron
- React
- TypeScript
- Vite
- Tailwind CSS
- Zustand
- SQLite
- Drizzle ORM
- Recharts veya Apache ECharts
- Framer Motion
- Lucide Icons
- PixiJS veya Canvas API
- Web Workers veya Worker Threads
- Vitest
- Playwright
- Electron Builder

Oyun büyük oranda çevrimdışı çalışmalıdır. İnternet bağlantısı zorunlu olmamalıdır.

Oyun motoru, ekonomik simülasyon ve kullanıcı arayüzü birbirinden bağımsız katmanlar olarak geliştirilmelidir.

Teknolojik veriler, şirketler, araştırmalar, ürün kategorileri, ekonomik parametreler ve olaylar veri odaklı bir mimariyle yönetilmelidir.

Yeni bir ürün kategorisi veya teknoloji eklemek için oyun motorunun tamamını değiştirmek gerekmemelidir.

TypeScript strict mode kullanılmalıdır.

Electron güvenlik kurallarına uygun geliştirilmelidir:

- Context isolation etkin olmalıdır.
- Node integration kapalı olmalıdır.
- Renderer işlemleri doğrudan işletim sistemi kaynaklarına erişmemelidir.
- Güvenli preload API kullanılmalıdır.
- IPC mesajları doğrulanmalıdır.
- Oyun kayıtları güvenli şekilde saklanmalıdır.

Ekonomik hesaplamalar ve rakip şirket simülasyonları kullanıcı arayüzünün donmasına neden olmamalıdır.

---

# 3. Yeni oyun oluşturma

Oyuncu yeni oyuna başlarken kendi teknoloji şirketini oluşturabilmelidir.

Şirket oluşturma seçenekleri:

- Şirket adı
- Şirket kısa adı
- Şirket logosu
- Özel logo yükleme
- Şirket sloganı
- Şirket rengi
- Kuruluş ülkesi
- Kuruluş şehri
- Kuruluş yılı
- Başlangıç sermayesi
- Şirket para birimi
- Şirket uzmanlık alanı
- Kurucu karakter
- Zorluk seviyesi
- Ekonomik gerçekçilik seviyesi
- Teknolojik gerçekçilik seviyesi
- Rakip şirket sayısı
- Rastgele dünya oluşturma
- Dünya oluşturma seed değeri

Şirket uzmanlık alanları:

- İşlemci üreticisi
- Ekran kartı üreticisi
- Anakart üreticisi
- Bellek üreticisi
- Depolama üreticisi
- Bilgisayar üreticisi
- Çevre birimleri üreticisi
- Soğutma sistemleri üreticisi
- Güç kaynağı üreticisi
- Monitör üreticisi
- Yazılım şirketi
- Yarı iletken üreticisi
- Sunucu ve kurumsal donanım üreticisi
- Genel teknoloji şirketi

Oyuncu başlangıçta seçtiği sektöre mahkûm olmamalıdır. Araştırmalar ve yatırımlar sonucunda diğer sektörlere girebilmelidir.

---

# 4. Oyun modları

## 4.1. Gerçek tarih modu

Oyuncu 1980, 1990, 2000, 2005, 2010, 2015, 2020, 2025 veya desteklenen başka bir yılda şirketini kurabilmelidir.

Teknolojiler tarihsel gelişimlerine göre açılmalıdır.

Örneğin:

- DDR bellek nesilleri
- AGP ve PCI Express
- SATA ve NVMe
- Çok çekirdekli işlemciler
- 64 bit işlemci mimarileri
- LCD, LED, OLED ve Mini LED
- Ray Tracing
- Yapay zekâ hızlandırıcıları
- Modern USB standartları
- Wi-Fi nesilleri
- Gelişmiş üretim süreçleri

Oyuncu geçmiş bir yılda geleceğe ait teknolojileri araştırma ve üretim koşulları sağlanmadan kullanamamalıdır.

## 4.2. Alternatif tarih modu

Teknolojik gelişim, oyuncunun ve rakip şirketlerin araştırmaları sonucunda alternatif bir şekilde ilerlemelidir.

Oyuncu bazı teknolojileri gerçek dünyadaki tarihlerinden önce keşfedebilmelidir.

## 4.3. Sandbox modu

- Sınırsız para
- Tüm teknolojileri açma
- Anında araştırma
- Anında üretim
- Personel sınırını kaldırma
- Rakipleri kapatma
- İflası devre dışı bırakma
- Özel ekonomik ayarlar
- Özel teknoloji tarihleri
- Sınırsız cihaz tasarlama

## 4.4. Kariyer modu

Sınırlı sermayeyle başlayan oyuncu tüm ekonomik zorluklarla mücadele ederek şirketini büyütmelidir.

## 4.5. Senaryo modu

Hazır görev ve senaryolar oluştur.

- İflas etmek üzere olan şirketi kurtar.
- Dünyanın en hızlı işlemcisini üret.
- Düşük bütçeli bilgisayar pazarında lider ol.
- Ekran kartı pazarının yüzde 50'sini ele geçir.
- Yerli bilgisayar markası oluştur.
- Rakip şirketi satın al.
- Dünyanın en çok kullanılan bilgisayar işletim sistemini geliştir.
- İlk milyar dolarlık gelirini elde et.
- Ekonomik krizden sağ çık.

---

# 5. Kurucu karakter ve yetenek sistemi

Oyuncu şirketin kurucusunu oluşturabilmelidir.

Karakter özellikleri:

- Ad ve soyad
- Yaş
- Doğum ülkesi
- Eğitim seviyesi
- Üniversite bölümü
- İş geçmişi
- Teknik uzmanlık
- Liderlik
- Karizma
- Finans bilgisi
- Programlama bilgisi
- Mühendislik bilgisi
- Tasarım bilgisi
- Pazarlama bilgisi
- Risk alma eğilimi

En az 100 farklı yetenek içeren kapsamlı bir yetenek ağacı oluştur.

Yetenek kategorileri:

1. Yönetim ve liderlik
2. Finans ve ekonomi
3. Mühendislik ve üretim
4. Araştırma ve teknoloji
5. Pazarlama ve marka
6. Yazılım geliştirme
7. Yatırım ve şirket satın alma
8. Tedarik ve lojistik
9. Uluslararası ticaret
10. İnovasyon

Yetenekler araştırma süresini azaltma, çalışan performansını artırma, üretim maliyetlerini düşürme, satışları artırma ve yatırım fırsatları sağlama gibi gerçek oyun etkilerine sahip olmalıdır.

---

# 6. Üretilebilecek ürün kategorileri

Oyunda yalnızca bilgisayar ve bilgisayarla doğrudan ilişkili donanımlar bulunmalıdır.

## Bilgisayar sistemleri

- Masaüstü bilgisayar
- Oyuncu bilgisayarı
- Ofis bilgisayarı
- İş istasyonu
- Mini PC
- All-in-One bilgisayar
- Dizüstü bilgisayar
- Oyuncu dizüstü bilgisayarı
- Ultrabook
- Netbook
- El tipi oyun bilgisayarı
- Sunucu
- NAS cihazı
- Süper bilgisayar
- Endüstriyel bilgisayar
- Thin Client

## Dahili bilgisayar bileşenleri

- İşlemci (CPU)
- Ekran kartı (GPU)
- Entegre grafik birimi (iGPU)
- Anakart
- RAM
- SSD
- HDD
- SSHD
- Güç kaynağı (PSU)
- Bilgisayar kasası
- İşlemci hava soğutucusu
- Sıvı soğutma sistemi
- Kasa fanı
- Termal macun
- Ses kartı
- Ağ kartı
- Wi-Fi kartı
- Capture Card
- RAID kontrolcüsü
- USB genişletme kartı
- Optik disk sürücüsü
- Yapay zekâ hızlandırıcı kartı
- NPU
- FPGA kartı

## Çevre birimleri

- Monitör
- Klavye
- Fare
- Mousepad
- Oyuncu kulaklığı
- Bilgisayar hoparlörü
- Mikrofon
- Webcam
- Gamepad
- Direksiyon seti
- Joystick
- Grafik tablet
- VR bilgisayar gözlüğü
- USB Hub
- Docking Station
- Harici SSD
- Harici HDD
- USB bellek
- KVM Switch
- Kart okuyucu
- Yazıcı
- Tarayıcı
- UPS
- Harici ekran kartı kutusu
- Dizüstü bilgisayar soğutucusu

## Kurumsal donanımlar

- Rack sunucu
- Tower sunucu
- Blade sunucu
- Veri merkezi işlemcisi
- Sunucu ekran kartı
- ECC bellek
- Kurumsal SSD
- Veri merkezi depolama sistemi
- Ağ anahtarı
- Router
- Güvenlik duvarı cihazı
- Sunucu güç kaynağı
- Sunucu kasası
- Yapay zekâ sunucusu

Her ürün kategorisinin kendine ait detaylı tasarım editörü, araştırma ağacı, maliyet hesaplamaları, performans metrikleri ve müşteri kitlesi olmalıdır.

---

# 7. Genel ürün geliştirme editörü

Devices Tycoon'daki cihaz geliştirme ekranlarının mantığından esinlenen kapsamlı bir ürün editörü oluştur.

Her ürün geliştirme süreci aşağıdaki aşamalardan oluşmalıdır:

1. Ürün kategorisi
2. Ürün kimliği
3. Fiziksel tasarım
4. Teknik özellikler
5. Bileşen seçimi
6. Yazılım ve firmware
7. Kalite kontrol
8. Prototip ve test
9. Ambalaj
10. Üretim planı
11. Fiyatlandırma
12. Pazarlama
13. Lansman
14. Satış

Ürün kimliği:

- Ürün adı
- Model numarası
- Ürün serisi
- Alt marka
- Nesil
- Renk seçenekleri
- Ürün logosu
- Hedef müşteri kitlesi
- Satış bölgesi
- Garanti süresi
- Ürün açıklaması

Ürün serileri oluşturulabilmelidir.

Örneğin:

- Nova 100
- Nova 200
- Nova 300
- Nova 300 Pro
- Nova 300 Ultra
- Nova 300 Ti
- Nova 300 XT
- Nova 300 Max

Önceden oluşturulan bir ürünün teknik özellikleri yeni projeye kopyalanabilmelidir.

Aynı ürün ailesine ait farklı donanım konfigürasyonları oluşturulabilmelidir.

Editör içerisinde gerçek zamanlı olarak aşağıdaki değerler gösterilmelidir:

- Tahmini geliştirme maliyeti
- Birim üretim maliyeti
- Tahmini satış fiyatı
- Tahmini kâr
- Performans puanı
- Enerji tüketimi
- Termal performans
- Dayanıklılık
- Üretim zorluğu
- Tahmini müşteri memnuniyeti
- Pazardaki rekabet gücü
- Geliştirme süresi
- Gereken araştırma puanı
- Donanım uyumluluğu

---

# 8. İşlemci geliştirme sistemi (CPU)

Oyunun en kapsamlı donanım editörlerinden biri olmalıdır.

## Genel işlemci özellikleri

- İşlemci serisi
- Model numarası
- İşlemci nesli
- Hedef kullanım alanı
- Masaüstü
- Dizüstü
- Sunucu
- İş istasyonu
- Gömülü sistem

## Mimari özellikler

- x86
- x86-64
- ARM
- RISC-V
- Özel işlemci mimarisi
- 32 bit ve 64 bit
- Komut setleri
- Mikro mimari
- Monolitik tasarım
- Chiplet tasarımı
- Hibrit çekirdek mimarisi

## Performans özellikleri

- Fiziksel çekirdek sayısı
- Mantıksal çekirdek sayısı
- Performans çekirdekleri
- Verimlilik çekirdekleri
- Temel frekans
- Boost frekansı
- Çok çekirdekli boost
- IPC
- SMT
- Önbellek hiyerarşisi
- L1 Cache
- L2 Cache
- L3 Cache
- 3D Cache
- Bellek bant genişliği
- Bellek kanal sayısı
- Maksimum RAM kapasitesi

## Üretim özellikleri

- Üretim teknolojisi
- Nanometre sınıfı
- Transistör sayısı
- Kalıp boyutu
- Wafer maliyeti
- Üretim verimi
- Paketleme teknolojisi
- İşlemci soketi
- Entegre bellek kontrolcüsü
- PCIe nesli
- PCIe hat sayısı

## Güç ve termal özellikler

- TDP
- Maksimum güç tüketimi
- Çalışma voltajı
- Boşta güç tüketimi
- Termal sınır
- Maksimum sıcaklık
- Hız aşırtma desteği
- Enerji verimliliği
- Soğutucu gereksinimi

## Ek özellikler

- Entegre grafik birimi
- Grafik çekirdeği
- NPU
- Yapay zekâ performansı
- Sanallaştırma
- Donanımsal şifreleme
- ECC desteği
- Güvenlik teknolojileri
- Donanımsal video kodlama
- Donanımsal video çözme

## Benchmark sistemi

- Tek çekirdek performansı
- Çok çekirdek performansı
- Oyun performansı
- Render performansı
- Video düzenleme performansı
- Kod derleme performansı
- Yapay zekâ performansı
- Sunucu performansı
- Watt başına performans
- Fiyat başına performans

Gerçek ürünlerin marka ve benchmark isimlerini kopyalamak yerine özgün oyun içi test sistemleri oluştur.

İşlemci performansı sadece frekans ve çekirdek sayısına bağlı olmamalıdır. Mimari, IPC, önbellek, bellek erişimi, güç sınırları ve termal koşullar hesaplamalara dahil edilmelidir.

---

# 9. Ekran kartı geliştirme sistemi (GPU)

## Mimari özellikler

- GPU mimarisi
- GPU nesli
- Grafik işlemci modeli
- Üretim teknolojisi
- Monolitik veya chiplet tasarım
- Shader çekirdekleri
- İşlem birimleri
- Texture Units
- Render Output Units
- Ray Tracing çekirdekleri
- Yapay zekâ çekirdekleri

## Frekans özellikleri

- Temel frekans
- Boost frekansı
- Bellek frekansı
- Maksimum frekans
- Hız aşırtma kapasitesi

## Grafik belleği

- VRAM kapasitesi
- GDDR nesli
- HBM teknolojisi
- Bellek veri yolu genişliği
- Bellek bant genişliği
- Bellek önbelleği
- Bellek sıkıştırma teknolojisi

## Fiziksel tasarım

- Ekran kartı uzunluğu
- Genişliği
- Kalınlığı
- Slot sayısı
- PCB tasarımı
- Fan sayısı
- Fan çapı
- Soğutucu blok
- Isı boruları
- Vapor Chamber
- Sıvı soğutma
- Backplate
- RGB aydınlatma
- Marka logosu
- Kasa ve fan renkleri

## Bağlantı özellikleri

- PCIe nesli
- HDMI sürümü
- DisplayPort sürümü
- DVI
- VGA
- USB-C görüntü çıkışı
- Maksimum monitör sayısı
- Maksimum çözünürlük
- Görüntü yenileme sınırı
- Güç bağlantıları

## Güç özellikleri

- TDP
- TBP
- Maksimum güç tüketimi
- Önerilen PSU
- Güç fazı tasarımı
- Termal performans
- Fan sesi
- Boşta güç tüketimi

## Yazılım özellikleri

- Grafik sürücüsü
- Ray Tracing
- Yapay zekâ destekli görüntü yükseltme
- Frame Generation
- Anti-Lag
- Adaptive Sync
- Video Encoding
- Video Decoding
- Compute API
- Grafik API desteği

## Performans testleri

- 1080p oyun performansı
- 1440p oyun performansı
- 4K oyun performansı
- 8K performansı
- Ray Tracing performansı
- Render performansı
- Yapay zekâ performansı
- Video işleme performansı
- Profesyonel iş yükleri
- Fiyat-performans
- Watt başına performans

Referans GPU tasarımı, özel üretici modeli, fabrika çıkışlı overclock modelleri ve profesyonel ekran kartları oluşturulabilmelidir.

Oyuncu kendi grafik işlemcisini geliştirip başka şirketlere satabilmeli veya başka şirketlerden GPU satın alarak kendi ekran kartı modelini üretebilmelidir.

---

# 10. Anakart geliştirme sistemi

Anakart editöründe görsel PCB düzenleme sistemi bulunmalıdır.

## Genel özellikler

- ATX
- Micro-ATX
- Mini-ITX
- E-ATX
- SSI-EEB
- Özel form faktörü
- PCB katman sayısı
- PCB rengi
- Tasarım teması
- RGB aydınlatma

## İşlemci özellikleri

- İşlemci soketi
- Chipset
- Desteklenen işlemci nesilleri
- BIOS uyumluluğu
- Maksimum işlemci güç kapasitesi
- VRM faz sayısı
- VRM soğutması
- Hız aşırtma desteği

## Bellek özellikleri

- DDR nesli
- RAM slot sayısı
- Maksimum kapasite
- Maksimum frekans
- Bellek kanal sayısı
- ECC desteği
- Bellek hız aşırtma profilleri

## Genişleme yuvaları

- PCI
- AGP
- PCIe x1
- PCIe x4
- PCIe x8
- PCIe x16
- PCIe nesilleri
- M.2 yuvaları
- SATA portları
- U.2 bağlantıları

## Bağlantılar

- USB portları
- Thunderbolt
- Ethernet
- Wi-Fi
- Bluetooth
- HDMI
- DisplayPort
- Ses bağlantıları
- Ön panel bağlantıları
- Fan başlıkları
- Pompa başlıkları
- RGB ve ARGB bağlantıları

## BIOS ve firmware

- BIOS arayüzü
- UEFI
- Secure Boot
- TPM
- Fan kontrolü
- İşlemci hız aşırtma
- Bellek hız aşırtma
- BIOS Flashback
- Dual BIOS
- Hata teşhis ekranı
- Firmware güncellemeleri

Anakartın işlemci, RAM, kasa, GPU ve depolama ürünleriyle uyumluluğu gerçekçi olarak kontrol edilmelidir.

---

# 11. RAM geliştirme sistemi

- SDRAM
- DDR
- DDR2
- DDR3
- DDR4
- DDR5
- Gelecekteki DDR nesilleri
- LPDDR serileri
- DIMM
- SO-DIMM
- CAMM
- ECC
- RDIMM
- UDIMM
- LRDIMM
- Modül kapasitesi
- Bellek frekansı
- CAS Latency
- Gecikme zamanlamaları
- Çalışma voltajı
- Bellek bant genişliği
- Rank sayısı
- Bellek yongası üreticisi
- PCB kalitesi
- Soğutucu tasarımı
- RGB aydınlatma
- Hız aşırtma profilleri
- Tekli, ikili ve dörtlü bellek kitleri
- Kararlılık puanı
- Enerji tüketimi
- Garanti süresi

Bellek frekansı, gecikme, işlemci bellek kontrolcüsü ve anakart desteği performansı etkilemelidir.

---

# 12. Depolama geliştirme sistemi

## SSD editörü

- Depolama kapasitesi
- SATA SSD
- NVMe SSD
- M.2
- U.2
- PCIe genişletme kartı
- PCIe nesli
- Kontrolcü
- NAND teknolojisi
- SLC
- MLC
- TLC
- QLC
- NAND katman sayısı
- DRAM Cache
- HMB
- Sıralı okuma
- Sıralı yazma
- Rastgele okuma ve yazma
- IOPS
- TBW
- DWPD
- MTBF
- Gecikme
- Güç tüketimi
- Sıcaklık
- Soğutucu
- Donanımsal şifreleme
- Firmware
- Veri güvenilirliği

## HDD editörü

- Kapasite
- Fiziksel boyut
- Disk plakası sayısı
- RPM
- Cache kapasitesi
- SATA veya SAS
- Okuma ve yazma hızı
- CMR
- SMR
- Helyum teknolojisi
- Gürültü
- Titreşim
- Dayanıklılık
- Güç tüketimi
- NAS uyumluluğu
- Kurumsal kullanım desteği

---

# 13. Güç kaynağı geliştirme sistemi (PSU)

- Watt kapasitesi
- ATX
- SFX
- SFX-L
- TFX
- Verimlilik sertifikası
- Güç kaynağı standartları
- Modüler olmayan
- Yarı modüler
- Tam modüler
- 12V kanal yapısı
- Kapasitör kalitesi
- Fan boyutu
- Fan teknolojisi
- Fan durdurma modu
- Gürültü seviyesi
- Voltaj kararlılığı
- Ripple
- Geçici güç yükü toleransı
- Aşırı akım koruması
- Aşırı voltaj koruması
- Düşük voltaj koruması
- Kısa devre koruması
- Aşırı güç koruması
- Aşırı sıcaklık koruması
- PCIe güç bağlantıları
- CPU güç bağlantıları
- SATA bağlantıları
- Kablo uzunluğu
- Kablo kalitesi
- Renk
- RGB
- Garanti
- Tahmini kullanım ömrü

Güç kaynağı kapasitesi ve kalitesi, hazır bilgisayarların kararlılığını ve güvenliğini etkilemelidir.

---

# 14. Bilgisayar kasası geliştirme sistemi

- Full Tower
- Mid Tower
- Mini Tower
- Small Form Factor
- Açık kasa
- Rackmount
- Anakart uyumluluğu
- Maksimum GPU uzunluğu
- Maksimum CPU soğutucu yüksekliği
- PSU uyumluluğu
- Fan yuvaları
- Radyatör desteği
- Depolama yuvaları
- Kablo yönetimi
- Temperli cam
- Mesh panel
- Çelik
- Alüminyum
- Plastik
- Ön panel tasarımı
- RGB aydınlatma
- USB bağlantıları
- Toz filtresi
- Hava akışı
- Gürültü izolasyonu
- Kasa ağırlığı
- Boyutlar
- Renk seçenekleri
- Dahili fan sayısı
- Dikey ekran kartı desteği

Kasa tasarım editörü ön, yan, arka ve üst görünüm sunmalıdır.

---

# 15. Soğutma sistemleri

## Hava soğutucusu

- Single Tower
- Dual Tower
- Low Profile
- Isı borusu sayısı
- Soğutucu malzemesi
- Fan çapı
- Fan sayısı
- Fan devri
- Hava akışı
- Statik basınç
- Gürültü
- TDP kapasitesi
- Soket uyumluluğu
- RGB
- Fiziksel boyutlar

## Sıvı soğutma

- AIO
- Custom Loop
- Radyatör boyutu
- Radyatör kalınlığı
- Pompa performansı
- Soğutucu sıvı kalitesi
- Fan sayısı
- Hortum uzunluğu
- Pompa ekranı
- RGB
- Soğutma kapasitesi
- Gürültü
- Dayanıklılık
- Sızıntı riski
- Soket uyumluluğu

## Fan ve termal macun

- Fan boyutu
- Fan rulmanı
- RPM
- CFM
- Statik basınç
- PWM
- Gürültü
- RGB
- Kullanım ömrü
- Termal iletkenlik
- Macun dayanıklılığı
- Uygulama kolaylığı

---

# 16. Monitör geliştirme sistemi

- Ekran boyutu
- En-boy oranı
- Çözünürlük
- TN
- IPS
- VA
- OLED
- QD-OLED
- Mini LED
- Micro LED
- Yenileme hızı
- Tepki süresi
- Piksel yoğunluğu
- Kontrast oranı
- Parlaklık
- HDR
- Renk derinliği
- sRGB kapsamı
- DCI-P3 kapsamı
- Adobe RGB kapsamı
- Adaptive Sync
- Ekran eğriliği
- Dokunmatik ekran
- Mat veya parlak panel
- Local Dimming
- Görüntü işleme teknolojileri
- HDMI
- DisplayPort
- USB-C
- Thunderbolt
- USB Hub
- KVM
- Hoparlör
- Ayak tasarımı
- VESA desteği
- Yükseklik ayarı
- Pivot
- Eğim ayarı
- Çerçeve kalınlığı
- Güç tüketimi
- Ölü piksel oranı
- OLED yanma riski
- Garanti

Oyuncu, profesyonel tasarımcı, ofis, rekabetçi e-spor ve sinema deneyimi gibi farklı müşteri segmentlerine yönelik monitörler geliştirebilmelidir.

---

# 17. Klavye geliştirme sistemi

- Mekanik
- Membran
- Optik
- Hall Effect
- Low Profile
- Switch türü
- Switch üreticisi
- Linear
- Tactile
- Clicky
- Tuş çalışma kuvveti
- Aktüasyon mesafesi
- Rapid Trigger
- Hot Swap
- Tuş ömrü
- Polling Rate
- Gecikme
- N-Key Rollover
- Anti-Ghosting
- Full Size
- TKL
- Yüzde 75
- Yüzde 65
- Yüzde 60
- Ergonomik tasarım
- ANSI
- ISO
- Türkçe Q
- Türkçe F
- Uluslararası düzenler
- ABS keycap
- PBT keycap
- Kasa malzemesi
- Gasket Mount
- Ses izolasyonu
- Kablolu bağlantı
- Bluetooth
- 2.4 GHz
- Batarya
- RGB
- Makro tuşları
- Medya kontrolü
- Ses tekerleği
- Dahili ekran
- Bilek desteği
- Özel yazılım

Klavye editöründe tuşlar, renkler, keycap tasarımları, kasa ve aydınlatmalar görsel olarak düzenlenebilmelidir.

---

# 18. Fare geliştirme sistemi

- Optik sensör
- Lazer sensör
- Sensör modeli
- DPI
- IPS
- Maksimum hızlanma
- Polling Rate
- Lift-off Distance
- Sensör gecikmesi
- Switch türü
- Tıklama ömrü
- Tuş sayısı
- Yan tuşlar
- Makro desteği
- Scroll Wheel
- Sonsuz kaydırma
- Kablolu
- Bluetooth
- 2.4 GHz
- Batarya
- Şarj istasyonu
- Fare ağırlığı
- Ayarlanabilir ağırlık
- Ergonomik tasarım
- Sağ el
- Sol el
- Simetrik tasarım
- Palm Grip
- Claw Grip
- Fingertip Grip
- Kasa malzemesi
- Skatez
- RGB
- Firmware
- Özel fare yazılımı

---

# 19. Diğer çevre birimi editörleri

Her ürün için kapsamlı ve bağımsız tasarım ekranları oluştur.

## Oyuncu kulaklığı

Sürücü çapı, frekans aralığı, empedans, mikrofon, gürültü engelleme, surround ses, bağlantı türü, ses gecikmesi, batarya, ağırlık, malzeme ve RGB.

## Mikrofon

Kondenser, dinamik, polar pattern, örnekleme hızı, bit derinliği, hassasiyet, bağlantı, gürültü, pop filtre ve ayak tasarımı.

## Webcam

Çözünürlük, FPS, sensör, HDR, otomatik odaklama, görüş açısı, mikrofon, düşük ışık performansı, gizlilik kapağı ve görüntü işleme.

## Bilgisayar hoparlörü

Kanal sayısı, çıkış gücü, sürücü boyutu, subwoofer, frekans aralığı, ses kalitesi ve bağlantılar.

## Gamepad

Tuş düzeni, analog çubuk, Hall Effect, titreşim, tetik mekanizması, bağlantı, batarya, polling rate ve ergonomi.

## Direksiyon seti

Force Feedback, dönüş açısı, motor teknolojisi, pedal sayısı, vites kutusu, tork kapasitesi ve malzeme.

## UPS

VA kapasitesi, watt kapasitesi, batarya, çalışma süresi, çıkış tipi, voltaj regülasyonu ve koruma sistemleri.

## Yazıcı ve tarayıcı

Baskı teknolojisi, DPI, baskı hızı, renk desteği, bağlantı, çift taraflı baskı, kâğıt boyutu ve sarf malzemesi maliyeti.

Diğer çevre birimleri de kendilerine uygun teknik parametreler, üretim maliyetleri, kalite değerleri ve pazar segmentlerine sahip olmalıdır.

---

# 20. Hazır bilgisayar geliştirme sistemi

PC Building Simulator benzeri detaylı bir bilgisayar yapılandırma sistemi oluştur.

Oyuncu kendi ürettiği veya tedarikçilerden satın aldığı parçalarla hazır bilgisayar sistemleri oluşturabilmelidir.

Bileşen seçimi:

- İşlemci
- Anakart
- Ekran kartı
- RAM
- SSD
- HDD
- PSU
- Kasa
- İşlemci soğutucusu
- Kasa fanları
- Ses kartı
- Ağ kartı
- İşletim sistemi
- Klavye
- Fare
- Monitör

Bilgisayarın fiziksel görünümü 2D veya izometrik olarak oluşturulmalı ve seçilen bileşenler kasanın içinde gösterilmelidir.

## Uyumluluk kontrolü

- İşlemci soketi
- Chipset
- BIOS sürümü
- RAM nesli
- RAM kapasitesi
- RAM frekansı
- PSU kapasitesi
- PSU bağlantıları
- GPU uzunluğu
- GPU kalınlığı
- Kasa boyutu
- Anakart form faktörü
- Soğutucu yüksekliği
- Radyatör boyutu
- PCIe yuvası
- M.2 yuvası
- Termal kapasite

Uyumsuz donanımlar kullanıcıya nedenleriyle birlikte gösterilmelidir.

## Sistem performansı

- Oyun FPS tahmini
- Çözünürlüğe göre performans
- Ofis performansı
- Render performansı
- Video düzenleme
- Kod derleme
- Yapay zekâ
- Çoklu görev
- Güç tüketimi
- Sıcaklık
- Gürültü
- Darboğaz analizi
- Sistem kararlılığı
- Fiyat-performans

Oyuncu aynı bilgisayar serisi için farklı işlemci, RAM, depolama ve ekran kartı seçenekleri oluşturabilmelidir.

---

# 21. Dizüstü bilgisayar geliştirme

Dizüstü bilgisayarlar için ayrı ve kapsamlı bir editör oluştur.

- Kasa boyutu
- Kasa malzemesi
- Ekran boyutu
- Ekran paneli
- Ekran çözünürlüğü
- Yenileme hızı
- İşlemci
- Ekran kartı
- TGP
- RAM
- Lehimli RAM
- RAM slotları
- SSD
- SSD slotları
- Batarya kapasitesi
- Batarya süresi
- Şarj adaptörü
- USB-C şarj
- Klavye
- Touchpad
- Webcam
- Hoparlör
- Mikrofon
- Parmak izi okuyucu
- Wi-Fi
- Bluetooth
- Ethernet
- HDMI
- USB
- Thunderbolt
- MUX Switch
- Harici GPU desteği
- Soğutma
- Fan sayısı
- Isı boruları
- Ağırlık
- Kalınlık
- Menteşe kalitesi
- Tamir edilebilirlik
- Yükseltilebilirlik
- İşletim sistemi

Oyuncu, ofis, iş istasyonu, ultrabook ve bütçe dostu modeller farklı müşteri gruplarına hitap etmelidir.

---

# 22. İşletim sistemi geliştirme

Oyuncu Windows, macOS veya Linux benzeri kendi bilgisayar işletim sistemini geliştirebilmelidir.

## İşletim sistemi türleri

- Masaüstü işletim sistemi
- Sunucu işletim sistemi
- Oyuncu işletim sistemi
- Kurumsal işletim sistemi
- Hafif işletim sistemi
- NAS işletim sistemi
- İş istasyonu işletim sistemi

## Teknik özellikler

- Kernel mimarisi
- Dosya sistemi
- İşlemci mimarisi desteği
- RAM yönetimi
- İşlem yönetimi
- Sürücü altyapısı
- Grafik altyapısı
- Ağ desteği
- Sanallaştırma
- Güvenlik
- Şifreleme
- Kullanıcı hesabı
- Çoklu görev
- Uygulama uyumluluğu
- Oyun uyumluluğu
- Güç yönetimi
- Güncelleme altyapısı
- Geri yükleme
- Yedekleme
- Bulut senkronizasyonu

## Görsel işletim sistemi editörü

Oyuncu geliştirdiği işletim sisteminin görünümünü düzenleyebilmelidir.

- Masaüstü
- Başlat menüsü
- Görev çubuğu
- Dock
- Pencere çerçeveleri
- Pencere düğmeleri
- Sistem simgeleri
- Duvar kâğıdı
- Dosya yöneticisi
- Ayarlar
- Bildirim merkezi
- Kontrol merkezi
- Uygulama mağazası
- Giriş ekranı
- Kilit ekranı
- Sistem fontu
- Tema
- Renk paleti
- Açık ve koyu mod

Geliştirilen işletim sistemi oyun içindeki sanal bir bilgisayar ortamında etkileşimli şekilde test edilebilmelidir.

Oyuncu pencereleri açabilmeli, masaüstünde gezinebilmeli, uygulamaları başlatabilmeli ve tasarladığı arayüzü deneyimleyebilmelidir.

Gerçek bir işletim sistemi çekirdeği geliştirmek yerine oyun içerisinde çalışan güvenli ve etkileşimli bir işletim sistemi simülasyonu oluştur.

---

# 23. Yazılım geliştirme sistemi

Oyuncu bağımsız bilgisayar yazılımları geliştirebilmelidir.

Yazılım kategorileri:

- İnternet tarayıcısı
- Ofis yazılımı
- Antivirüs
- Dosya yöneticisi
- Medya oynatıcı
- Fotoğraf düzenleyici
- Video düzenleyici
- 3D modelleme yazılımı
- Kod editörü
- IDE
- Grafik tasarım yazılımı
- PDF düzenleyici
- Sistem optimizasyon yazılımı
- Benchmark yazılımı
- Donanım izleme yazılımı
- Ekran kartı sürücüsü
- Ses sürücüsü
- RGB kontrol yazılımı
- Klavye yazılımı
- Fare yazılımı
- Bulut depolama yazılımı
- Uzaktan masaüstü
- Sanallaştırma
- Yapay zekâ asistanı
- Yerel yapay zekâ modeli
- Oyun motoru
- Dijital oyun mağazası
- Uygulama mağazası
- Yedekleme yazılımı
- Kurumsal yönetim yazılımı

Her yazılım için aşağıdaki özellikler bulunmalıdır:

- Yazılım adı
- Logo
- Kullanıcı arayüzü
- Platform uyumluluğu
- Özellik seçimi
- Geliştirme süresi
- Geliştirme bütçesi
- Kaynak tüketimi
- Optimizasyon
- Güvenlik
- Kullanıcı deneyimi
- Hata sayısı
- Sürüm numarası
- Güncelleme geçmişi
- Aktif kullanıcı sayısı
- Toplam indirme sayısı
- Abonelik sayısı
- Kullanıcı değerlendirmeleri

Gelir modelleri:

- Ücretsiz
- Tek seferlik satın alma
- Aylık abonelik
- Yıllık abonelik
- Freemium
- Reklam
- Uygulama içi satın alma
- Kurumsal lisans
- OEM lisansı
- Açık kaynak ve destek hizmeti

---

# 24. Araştırma ve geliştirme sistemi

Her donanım ve yazılım kategorisi için kapsamlı araştırma ağacı oluştur.

Araştırma kategorileri:

- Yarı iletken teknolojileri
- İşlemci mimarileri
- Grafik işlemcileri
- Bellek teknolojileri
- Depolama teknolojileri
- Anakart teknolojileri
- Ekran teknolojileri
- Enerji verimliliği
- Güç kaynakları
- Soğutma
- Kasa malzemeleri
- Bağlantı teknolojileri
- Ağ teknolojileri
- İşletim sistemleri
- Programlama teknolojileri
- Yapay zekâ
- Üretim otomasyonu
- Robotik
- Kalite kontrol
- Paketleme
- Lojistik

Araştırmaların ön koşulları, maliyeti, zorluk seviyesi ve tamamlanma süresi olmalıdır.

Araştırma laboratuvarları kurulabilmelidir.

- Laboratuvar seviyesi
- Laboratuvar kapasitesi
- Araştırmacı sayısı
- Araştırma ekipmanları
- Araştırma bütçesi
- Pasif araştırma puanı
- Araştırma hızı
- Paralel araştırma projeleri

Araştırma ekranında arama, filtreleme, kategori seçme, teknoloji karşılaştırma, araştırma kuyruğu ve toplu araştırma seçenekleri bulunmalıdır.

Teknoloji ağacı yakınlaştırılıp uzaklaştırılabilen bağlantılı düğüm sistemi şeklinde görselleştirilmelidir.

---

# 25. Patent ve lisans sistemi

- Yeni teknoloji patenti oluşturma
- Patent başvurusu
- Patent süresi
- Patent maliyeti
- Teknoloji lisanslama
- İşlemci mimarisi lisansı
- Yazılım lisansı
- Başka şirketlere teknoloji satma
- Rakip teknolojileri lisanslama
- Çapraz lisans anlaşmaları
- Lisans başına gelir
- Patent ihlalleri
- Patent davaları
- Tazminatlar
- Patent satın alma
- Münhasır üretim anlaşmaları

Oyuncu geliştirdiği bir teknolojiyi sadece kendi ürünlerinde kullanmak veya rakip şirketlere lisanslayarak gelir elde etmek arasında seçim yapabilmelidir.

---

# 26. İnsan kaynakları ve çalışan sistemi

Farklı uzmanlıklara sahip çalışanlar oluştur.

Departmanlar:

- Tasarım
- Donanım mühendisliği
- Yazılım mühendisliği
- İşlemci mühendisliği
- Grafik işlemci mühendisliği
- Araştırma
- Endüstriyel tasarım
- Üretim
- Kalite kontrol
- Pazarlama
- Finans
- İnsan kaynakları
- Hukuk
- Teknik destek
- Lojistik
- Siber güvenlik
- Satış
- Veri merkezi
- Üst yönetim

Her çalışanın kendine ait özellikleri olmalıdır.

- İsim
- Yaş
- Profil görseli
- Uzmanlık
- Deneyim
- Eğitim
- Yetenek puanı
- Maaş
- Motivasyon
- Mutluluk
- Yorgunluk
- Sadakat
- Verimlilik
- İşe giriş tarihi
- Kariyer seviyesi
- Çalışma hızı

İnsan kaynakları işlemleri:

- İş ilanı oluşturma
- Aday arama
- İş görüşmesi
- İşe alma
- İşten çıkarma
- Maaş artırma
- Prim verme
- İzin verme
- Eğitim
- Terfi
- Departman değiştirme
- Takım oluşturma
- Takım lideri atama
- Uzaktan çalışma
- Otomatik işe alım
- Otomatik izin
- Otomatik prim
- Toplu çalışan geliştirme

Çalışanlar yaşlanabilmeli, emekli olabilmeli, başka şirketlerden teklif alabilmeli ve kötü çalışma koşullarında istifa edebilmelidir.

---

# 27. Ofis ve şirket merkezi

Küçük başlangıç ofislerinden dev teknoloji kampüslerine kadar en az 35 farklı bina seviyesi oluştur.

- Ev ofisi
- Garaj
- Küçük ofis
- Ortak çalışma alanı
- Kurumsal ofis
- Araştırma merkezi
- Bölgesel genel merkez
- Gökdelen
- Teknoloji kampüsü
- Küresel şirket merkezi

Bina özellikleri:

- Çalışan kapasitesi
- Departman kapasitesi
- Kira
- Satın alma fiyatı
- Bakım gideri
- Elektrik gideri
- Çalışan konforu
- İnternet altyapısı
- Araştırma bonusu
- Üretkenlik bonusu
- Güvenlik
- Enerji verimliliği

Ofisler izometrik 2D görsellerle temsil edilmelidir.

Oyuncu odaları, masaları, toplantı salonlarını, laboratuvarları, sunucu odalarını, dinlenme alanlarını ve departmanları geliştirebilmelidir.

---

# 28. Fabrika ve üretim sistemi

Oyuncu ürünlerini dış kaynaklı fabrikalarda ürettirebilmeli veya kendi fabrikalarını kurabilmelidir.

Fabrika türleri:

- Bilgisayar montaj fabrikası
- İşlemci fabrikası
- Yarı iletken fabrikası
- GPU fabrikası
- PCB fabrikası
- Anakart fabrikası
- Bellek fabrikası
- Depolama fabrikası
- Monitör fabrikası
- Kasa fabrikası
- PSU fabrikası
- Çevre birimi fabrikası
- Soğutma sistemleri fabrikası

Fabrika özellikleri:

- Üretim kapasitesi
- Üretim hattı sayısı
- Çalışan sayısı
- Otomasyon seviyesi
- Robot sayısı
- Hata oranı
- Üretim verimi
- Enerji tüketimi
- Su tüketimi
- Hammadde tüketimi
- Bakım maliyeti
- Üretim süresi
- Birim üretim maliyeti
- Çevresel etki

Üretim süreci:

1. Prototip
2. Deneme üretimi
3. Kalite kontrol
4. Seri üretim
5. Paketleme
6. Depolama
7. Dağıtım
8. Satış

Üretim sırasında arızalar, tedarik gecikmeleri, hatalı ürünler, üretim darboğazları ve kapasite problemleri oluşabilmelidir.

Oyuncu üretim hatlarını farklı ürünlere atayabilmeli, vardiya oluşturabilmeli ve otomatik stok yenileme yapabilmelidir.

---

# 29. Yarı iletken üretimi ve Foundry sistemi

Intel, TSMC veya Samsung Foundry benzeri bir yarı iletken üretim sistemi oluştur.

- Wafer boyutları
- Üretim teknolojileri
- Litografi teknolojisi
- DUV
- EUV
- Transistör yoğunluğu
- Üretim verimi
- Kalıp boyutu
- Kusur yoğunluğu
- Paketleme
- Chiplet birleştirme
- 3D paketleme
- Üretim kapasitesi
- Fabrika yatırımı
- Temiz oda altyapısı
- Wafer maliyeti
- Yonga başına maliyet

Büyük kalıp boyutları, düşük üretim verimi ve gelişmiş üretim süreçleri maliyetleri artırmalıdır.

Oyuncu diğer şirketlerden üretim siparişi alabilmeli ve kendi üretim teknolojisini başka şirketlere sunabilmelidir.

Fabless şirket, yalnızca foundry şirketi veya entegre cihaz üreticisi olarak oynanabilmelidir.

---

# 30. Tedarik zinciri ve lojistik

Tüm ürünlerin gerçekçi bir bileşen ve hammadde listesi bulunmalıdır.

- Silikon
- Bakır
- Alüminyum
- Plastik
- Çelik
- Cam
- Nadir toprak elementleri
- NAND yongaları
- DRAM yongaları
- GPU yongaları
- CPU yongaları
- PCB
- Kondansatör
- Kontrolcü
- Fan
- Sensör
- Kablo
- Ambalaj

Tedarikçi sistemi:

- Tedarikçi seçimi
- Tedarikçi kalitesi
- Birim fiyat
- Teslimat süresi
- Minimum sipariş
- Üretim kapasitesi
- Güvenilirlik
- Uzun vadeli anlaşma
- Toplu alım indirimi
- Alternatif tedarikçi

Lojistik sistemi:

- Kara taşımacılığı
- Deniz taşımacılığı
- Hava kargo
- Demiryolu
- Gümrük
- İthalat
- İhracat
- Depolar
- Bölgesel dağıtım merkezleri
- Nakliye maliyetleri
- Teslimat süreleri
- Stok yönetimi

Hammadde kıtlıkları, doğal afetler, ekonomik krizler ve ticaret anlaşmazlıkları tedarik zincirini etkileyebilmelidir.

---

# 31. Ürün testi ve kalite kontrol

Her ürün piyasaya sürülmeden önce test edilebilmelidir.

- Performans testi
- Termal test
- Dayanıklılık testi
- Güç tüketimi testi
- Kararlılık testi
- Uyumluluk testi
- Gürültü testi
- Yazılım testi
- Güvenlik testi
- Uzun süreli çalışma testi
- Üretim kalitesi testi

Oyuncu kalite kontrol seviyesini seçebilmelidir.

Düşük kalite kontrol daha ucuz ve hızlı üretim sağlarken arızalı ürün sayısını artırmalıdır.

Yüksek kalite kontrol üretim maliyetini ve süresini artırmalı fakat müşteri memnuniyetini yükseltmelidir.

Ürünlerin kronik sorunları, tasarım hataları ve firmware problemleri oluşabilmelidir.

---

# 32. Garanti ve teknik servis

- Standart garanti
- Uzatılmış garanti
- Garanti maliyetleri
- Ürün arızaları
- RMA talepleri
- Ürün tamiri
- Ürün değişimi
- Para iadesi
- Yedek parça yönetimi
- Yetkili servis
- Servis merkezleri
- Teknik destek çalışanları
- Müşteri destek talepleri
- Sürücü ve firmware güncellemeleri
- Ürün geri çağırma
- Kronik sorunları düzeltme

Hatalı ürünlerin piyasaya sürülmesi şirketin mali durumunu ve itibarını etkilemelidir.

---

# 33. Ürün fiyatlandırma

Her ürün için kapsamlı fiyatlandırma ekranı oluştur.

- Birim üretim maliyeti
- Araştırma maliyetinin ürün başına düşen payı
- Geliştirme maliyeti
- Ambalaj maliyeti
- Nakliye maliyeti
- Vergi
- Garanti rezervi
- Perakendeci payı
- Satış fiyatı
- Brüt kâr
- Net kâr
- Kâr marjı

Fiyatlandırma stratejileri:

- Düşük fiyat
- Fiyat-performans
- Premium
- Amiral gemisi
- Zararına satış
- Pazara giriş fiyatlandırması
- Rakip odaklı fiyatlandırma
- Dinamik fiyatlandırma

İndirimler, kampanyalar, kuponlar, toplu satışlar ve öğrenci indirimleri oluşturulabilmelidir.

Oyuncu her ülke için farklı satış fiyatı belirleyebilmelidir.

---

# 34. Müşteri ve pazar segmentleri

Müşteriler tek tip olmamalıdır.

Farklı müşteri profilleri oluştur:

- Bütçe dostu kullanıcılar
- Öğrenciler
- Ofis kullanıcıları
- Oyuncular
- Rekabetçi e-spor oyuncuları
- Profesyonel tasarımcılar
- Video editörleri
- Yazılımcılar
- Donanım meraklıları
- Hız aşırtma kullanıcıları
- Yapay zekâ geliştiricileri
- Küçük işletmeler
- Büyük şirketler
- Devlet kurumları
- Üniversiteler
- Veri merkezleri

Her segmentin bütçesi, performans beklentisi, marka sadakati ve kalite beklentisi farklı olmalıdır.

Örneğin ofis kullanıcıları için güç tüketimi ve fiyat önemliyken profesyonel tasarımcılar için renk doğruluğu ve işlem gücü daha önemli olmalıdır.

---

# 35. Satış ve mağaza yönetimi

Oyuncu dünya çapında fiziksel ve dijital mağazalar açabilmelidir.

Satış kanalları:

- Kendi fiziksel mağazaları
- Kendi e-ticaret sitesi
- Yetkili satıcılar
- Distribütörler
- Çevrimiçi pazaryerleri
- Toptan satış
- Kurumsal anlaşmalar
- Kamu ihaleleri
- OEM anlaşmaları

Mağaza özellikleri:

- Ülke
- Şehir
- Mağaza büyüklüğü
- Kira
- Çalışan sayısı
- Müşteri kapasitesi
- Satış potansiyeli
- Mağaza popülerliği
- Stok kapasitesi
- Dekorasyon
- Ürün sergileme
- Mağaza seviyesi

Mağazalar görsel olarak özelleştirilebilmelidir.

Dünya haritası üzerinden mağazalar, fabrikalar, depolar ve ofisler görüntülenebilmelidir.

---

# 36. Pazarlama sistemi

- Televizyon reklamları
- İnternet reklamları
- Sosyal medya reklamları
- Teknoloji haber siteleri
- Video platformları
- Influencer anlaşmaları
- E-spor sponsorluğu
- Etkinlik sponsorluğu
- Fuarlar
- Açık hava reklamları
- Arama motoru reklamları
- E-posta kampanyaları
- Ürün inceleme örnekleri
- Ön sipariş kampanyaları
- Sezonluk indirimler
- Marka iş birlikleri

Her pazarlama kampanyası için hedef kitle, bütçe, süre, bölge, etkileşim ve tahmini satış etkisi bulunmalıdır.

Pazarlama yalnızca doğrudan satış puanı artıran bir düğme olmamalıdır. Hedef kitle uyumu, kampanya doygunluğu, marka itibarı ve rakiplerin kampanyaları hesaplanmalıdır.

---

# 37. Ürün lansmanı ve teknoloji etkinlikleri

Oyuncu kendi teknoloji etkinliklerini düzenleyebilmelidir.

- Ürün tanıtım sunumu
- Sahne tasarımı
- Etkinlik logosu
- Sunum sırası
- Tanıtılacak ürünler
- Etkinlik bütçesi
- Basın katılımı
- Canlı yayın
- Ön sipariş tarihi
- Satış tarihi
- Gazeteci soruları
- Sunucu karakteri
- Tanıtım videosu
- Etkinlik sonrası medya tepkileri

Oyuncu bir etkinlikte birden fazla ürün tanıtabilmelidir.

Etkinliklerde yapılan abartılı veya ürünün karşılayamadığı vaatler müşteri memnuniyetini ve şirket itibarını olumsuz etkileyebilmelidir.

---

# 38. Sosyal medya sistemi

TechGram isimli özgün bir oyun içi sosyal medya platformu oluştur.

- Şirket profili
- Profil görseli
- Kapak görseli
- Takipçi sayısı
- Gönderi paylaşma
- Yeni ürün duyurusu
- Fotoğraf paylaşımı
- Ürün tanıtımı
- Yorumlar
- Beğeniler
- Paylaşımlar
- Rakip şirket gönderileri
- Kullanıcı tepkileri
- Müşteri şikâyetleri
- Trend konular
- Viral gönderiler
- Yorumlara cevap verme
- Reklamlı gönderiler

Müşterilerin yorumları ürünün gerçek özellikleri, fiyatı, performansı ve yaşanan sorunlara göre oluşturulmalıdır.

Oyuncu gönderilere resmi, samimi veya savunmacı bir kurumsal iletişim tarzıyla cevap verebilmelidir.

---

# 39. Ürün incelemeleri ve müşteri değerlendirmeleri

Her ürün için detaylı inceleme sistemi oluştur.

Değerlendirme kategorileri:

- Tasarım
- Performans
- Fiyat
- Kalite
- Enerji verimliliği
- Sıcaklık
- Gürültü
- Dayanıklılık
- Yazılım
- Kullanım deneyimi
- Garanti
- Fiyat-performans

Teknoloji inceleme siteleri, bağımsız yorumcular ve müşteriler farklı değerlendirme profillerine sahip olmalıdır.

İnceleme analiz ekranında:

- Ortalama puan
- Puan dağılımı
- Olumlu yorumlar
- Olumsuz yorumlar
- En çok şikâyet edilen özellik
- En çok beğenilen özellik
- Rakip ürün karşılaştırması
- Bölgesel memnuniyet
- Müşteri segmenti analizi
- Memnuniyet geçmişi

Yer almalıdır.

---

# 40. Rakip şirket yapay zekâsı

Dünya içerisinde oyuncudan bağımsız çalışan rakip teknoloji şirketleri oluştur.

Rakipler gerçek oyuncular gibi faaliyet gösterebilmelidir.

- Yeni ürün geliştirme
- Araştırma
- Fabrika kurma
- Üretim
- Fiyat değiştirme
- Pazarlama
- Çalışan işe alma
- Yeni ülkelere açılma
- Yazılım geliştirme
- Teknoloji lisanslama
- Patent alma
- Şirket satın alma
- Hisse yatırımı
- İflas
- Şirket birleşmesi
- Yeni markalar oluşturma

Rakip şirketlere farklı stratejiler ver.

- Premium odaklı
- Düşük fiyat odaklı
- Performans odaklı
- Enerji verimliliği odaklı
- Kurumsal pazar odaklı
- Araştırma odaklı
- Oyuncu donanımı odaklı
- Agresif büyüme odaklı

Varsayılan oyunda özgün kurgusal şirket isimleri kullan.

Kullanıcıların kendi şirket veri paketlerini oluşturup içe aktarabilmesini sağla.

Rakipler oyuncunun fiyatlarını, ürünlerini ve pazar stratejilerini dikkate alarak dinamik kararlar vermelidir.

---

# 41. Dünya ekonomisi ve pazar simülasyonu

Gerçekçi ve dinamik dünya ekonomisi oluştur.

- Enflasyon
- Faiz oranları
- Döviz kurları
- Ekonomik büyüme
- İşsizlik
- Hammadde fiyatları
- Enerji fiyatları
- Nakliye fiyatları
- Ülkelerin satın alma gücü
- Vergiler
- Gümrük tarifeleri
- Ticaret anlaşmaları
- Teknolojik gelişmeler
- Küresel krizler
- Ekonomik durgunluk
- Teknoloji talebi

Pazar talebi zaman içerisinde değişmelidir.

Örneğin yapay zekâ yatırımları GPU ve sunucu talebini artırabilir. Ekonomik durgunluk düşük fiyatlı bilgisayarlara olan talebi yükseltebilir.

Her ülkenin kendine ait:

- Nüfusu
- Ekonomik seviyesi
- Ortalama geliri
- Teknoloji kullanım oranı
- Vergi oranı
- Elektrik maliyeti
- İş gücü maliyeti
- Pazar büyüklüğü
- İthalat ve ihracat koşulları

bulunmalıdır.

---

# 42. Finans ve muhasebe sistemi

Profesyonel bir şirket finans ekranı oluştur.

- Nakit para
- Şirket varlıkları
- Gelir
- Gider
- Brüt kâr
- Net kâr
- Faaliyet kârı
- Borç
- Öz sermaye
- Yatırımlar
- Amortisman
- Vergi
- Stok değeri
- Marka değeri
- Şirket değerlemesi
- Nakit akışı
- Araştırma giderleri
- Personel giderleri
- Üretim giderleri
- Pazarlama giderleri
- Garanti giderleri
- Lisans gelirleri
- Temettü gelirleri

Finansal raporlar:

- Günlük
- Haftalık
- Aylık
- Üç aylık
- Yıllık
- Tüm zamanlar

Gelir tablosu, bilanço ve nakit akışı raporları tutarlı hesaplanmalıdır.

Gelir ve giderler grafiklerle gösterilmelidir.

---

# 43. Bankacılık sistemi

- Farklı bankalar
- Ticari kredi
- Yatırım kredisi
- İşletme kredisi
- Fabrika kredisi
- Faiz oranları
- Kredi notu
- Kredi limiti
- Vade
- Teminat
- Aylık ödeme
- Erken kapatma
- Borç yapılandırma
- Gecikme faizi
- Banka itibarı

Oyuncunun finansal geçmişi kredi koşullarını etkilemelidir.

---

# 44. Borsa ve yatırım sistemi

- Şirket hisseleri
- Hisse alımı
- Hisse satışı
- Günlük hisse fiyatı
- Şirket piyasa değeri
- Temettü
- Hisse senedi portföyü
- Şirket finansal raporları
- Halka arz
- Yeni hisse ihracı
- Hisse geri alımı
- Yatırımcı beklentileri
- Hissedar toplantıları
- Yönetim kurulu
- Şirket kontrol oranı

Hisse fiyatları şirket performansına, pazar beklentilerine, krizlere, yeni ürünlere ve yatırımcı güvenine göre değişmelidir.

---

# 45. Şirket satın alma ve holding sistemi

Oyuncu başka şirketlere yatırım yapabilmeli veya onları tamamen satın alabilmelidir.

- Azınlık hissesi satın alma
- Çoğunluk hissesi satın alma
- Satın alma teklifi
- Pazarlık
- Şirket değerlemesi
- Durum tespiti
- Satın alma finansmanı
- Şirket borçları
- Marka devralma
- Patent devralma
- Çalışan devralma
- Fabrika devralma
- Ürün portföyü devralma
- Şirket birleşmesi
- Alt şirket
- Holding
- Bağımsız marka yönetimi

Oyuncu aynı holding altında birden fazla marka yönetebilmelidir.

Her markanın farklı ürün stratejileri, fiyat politikaları ve müşteri kitleleri olabilmelidir.

---

# 46. Kurumsal anlaşmalar ve ihaleler

- Devlet ihaleleri
- Üniversite bilgisayar anlaşmaları
- Okul bilgisayar anlaşmaları
- Veri merkezi donanım siparişleri
- Kurumsal bilgisayar anlaşmaları
- OEM işlemci anlaşmaları
- OEM ekran kartı anlaşmaları
- İşletim sistemi lisans anlaşmaları
- Yazılım lisans anlaşmaları
- Uzun vadeli üretim sözleşmeleri
- Toplu donanım siparişleri

Anlaşmaların teslimat tarihi, ürün kalitesi, fiyat, miktar ve cezai koşulları olmalıdır.

---

# 47. Haberler ve dünya olayları

TechNews isimli oyun içi haber platformu oluştur.

Haber kategorileri:

- Teknoloji
- Donanım
- Yazılım
- Ekonomi
- Borsa
- Rakip şirketler
- Araştırmalar
- Yeni ürünler
- Dünya olayları
- Şirket başarıları

Dinamik olaylar:

- İşlemci kıtlığı
- Ekran kartı kıtlığı
- Hammadde fiyat artışı
- Yeni üretim teknolojisi
- Fabrika yangını
- Üretim hatası
- Siber saldırı
- Veri ihlali
- Rakip şirket iflası
- Patent davası
- Ekonomik kriz
- Döviz krizi
- Yeni vergi düzenlemesi
- İhracat kısıtlaması
- Teknoloji sektöründe talep artışı
- Yeni yatırım fırsatları

Olaylar rastgele olmakla birlikte ekonomik ve teknolojik koşullara bağlı olarak oluşmalıdır.

---

# 48. Ödüller ve dünya sıralamaları

Ödül kategorileri:

- Yılın teknoloji şirketi
- Yılın işlemcisi
- Yılın ekran kartı
- Yılın anakartı
- Yılın bilgisayarı
- Yılın dizüstü bilgisayarı
- Yılın monitörü
- Yılın yazılımı
- En iyi fiyat-performans ürünü
- En yenilikçi şirket
- En çevreci şirket
- En güvenilir marka
- En iyi müşteri hizmeti

Dünya sıralamaları:

- En değerli şirketler
- En yüksek gelirli şirketler
- En kârlı şirketler
- En büyük işlemci üreticileri
- En büyük ekran kartı üreticileri
- En büyük RAM üreticileri
- En büyük bilgisayar üreticileri
- En büyük anakart üreticileri
- En popüler işletim sistemleri
- En popüler yazılımlar
- En büyük yarı iletken üreticileri
- En büyük mağaza zincirleri
- En zengin kurucular
- En çok patent sahibi şirketler

---

# 49. Ürün yaşam döngüsü

Her ürün aşağıdaki yaşam döngüsüne sahip olmalıdır:

- Konsept
- Araştırma
- Tasarım
- Prototip
- Test
- Üretim
- Ön sipariş
- Lansman
- Aktif satış
- Olgunluk
- Satışların azalması
- Üretimin durdurulması
- Destek süreci
- Kullanım ömrü sonu

Oyuncu eski ürünleri üretimden kaldırabilmeli, indirimli satabilmeli veya yeni nesil ürünlerle değiştirebilmelidir.

İkinci el pazarı ve eski donanımların değer kaybı yeni ürün talebini etkileyebilmelidir.

---

# 50. Oyun zamanı ve simülasyon

- Duraklatma
- Normal hız
- 2x hız
- 5x hız
- 10x hız
- 25x hız
- 50x hız

Oyuncu oyun duraklatılmışken şirketini yönetebilmelidir.

Oyun içi zaman gün, hafta, ay ve yıl olarak ilerlemelidir.

Ekonomik işlemler, ürün satışları, araştırmalar, üretim, personel işlemleri ve rakip kararları uygun zaman aralıklarında hesaplanmalıdır.

Simülasyon performansı için günlük, haftalık ve aylık işlem döngüleri kullanılmalıdır.

Oyun hızlı ilerlerken satış veya finans hesaplamaları atlanmamalıdır.

---

# 51. UI/UX tasarımının genel konsepti

Kullanıcı arayüzü Devices Tycoon oyunundaki modern şirket yönetimi paneli, cihaz tasarlama ekranları, kategori tabanlı gezinme, veri kartları ve oyun içi editörlerden ilham almalıdır.

Ancak Devices Tycoon'un ekran görüntülerini, özgün grafiklerini, simgelerini veya arayüz varlıklarını birebir kopyalama.

Arayüz özgün, premium görünümlü, profesyonel, sade ve büyük miktardaki veriyi kolay yönetilebilir hâle getiren bir tasarıma sahip olmalıdır.

Arayüz klasik bir web sitesi veya sıradan yönetim paneli gibi görünmemelidir.

Bu bir masaüstü simülasyon oyunu olduğundan kendine ait oyun kimliği, özel animasyonları, ürün görselleri, izometrik bina çizimleri, detaylı cihaz editörleri ve oyun içi işletim sistemi deneyimi bulunmalıdır.

Tasarım prensipleri:

- Modern 2D oyun arayüzü
- Koyu lacivert ve füme ağırlıklı tema
- Yumuşak yüzey geçişleri
- Kompakt veri kartları
- İnce kenarlıklar
- Tutarlı köşe yuvarlaklıkları
- Yüksek okunabilirlik
- Dengeli boşluklar
- Minimalist ikonlar
- Profesyonel grafikler
- İzometrik bina görselleri
- Teknik donanım illüstrasyonları
- Akıcı mikro animasyonlar
- Gereksiz efektlerden kaçınma

Arayüz hem 1920x1080 hem de 1366x768 çözünürlüklerinde düzgün çalışmalıdır.

4K ve ultrawide monitör desteği bulunmalıdır.

---

# 52. Tasarım sistemi ve renk paleti

## Koyu tema

- Ana arka plan: #0D1117
- Sidebar: #111720
- Ana yüzey: #161D27
- İkincil yüzey: #1C2532
- Hover yüzeyi: #263244
- Kenarlık: #2A3545
- Birincil vurgu: #4F8CFF
- İkincil vurgu: #7868E6
- Ana metin: #F1F5F9
- İkincil metin: #94A3B8
- Başarı: #22C55E
- Hata: #EF4444
- Uyarı: #F59E0B
- Bilgi: #38BDF8

## Açık tema

- Arka plan: #F3F5F9
- Ana yüzey: #FFFFFF
- İkincil yüzey: #E9EDF5
- Kenarlık: #D8DFE8
- Ana metin: #172033
- İkincil metin: #64748B
- Birincil vurgu: #3578E5

Tema seçenekleri:

- Koyu
- Açık
- AMOLED
- Sistem teması
- Özel vurgu rengi

Tipografi:

- Inter
- Manrope
- JetBrains Mono, teknik değerler için

Tasarım ölçüleri:

- 4 piksel tabanlı boşluk sistemi
- 8-12 piksel kart köşe yuvarlaklığı
- 6-10 piksel buton köşe yuvarlaklığı
- 20-24 piksel standart ikonlar
- 12-14 piksel yardımcı metin
- 14-16 piksel standart metin
- 20-28 piksel sayfa başlıkları
- 28-36 piksel büyük istatistikler

Aşırı gradient, neon, glassmorphism ve gereksiz büyük kartlar kullanılmamalıdır.

---

# 53. Ana menü tasarımı

Oyun açıldığında profesyonel bir ana menü göster.

Arka planda yavaş hareket eden izometrik teknoloji şehri, bilgisayar bileşenleri veya teknoloji kampüsü animasyonu bulunabilir.

Sol tarafta:

- Oyunun logosu
- Devam Et
- Yeni Oyun
- Oyun Yükle
- Senaryolar
- Modlar
- Ayarlar
- Başarımlar
- Geliştirici Bilgileri
- Çıkış

Sağ tarafta büyük bir teknoloji şirketi kampüsü, işlemci, anakart, ekran kartı ve bilgisayar bileşenlerinden oluşan özgün bir 2D veya hafif 3D kompozisyon bulunmalıdır.

Alt bölümde oyun sürümü ve kayıt bilgileri gösterilmelidir.

Menüler yumuşak animasyonlarla açılmalıdır.

---

# 54. Ana oyun ekranı

Ana oyun arayüzünü dört temel bölüme ayır:

1. Sol navigasyon paneli
2. Üst durum çubuğu
3. Ana içerik alanı
4. Alt bildirim ve olay çubuğu

## Sol navigasyon paneli

Yaklaşık 220-250 piksel genişliğinde daraltılabilir sidebar oluştur.

Üst kısmında şirket logosu, şirket adı, şirket seviyesi ve kuruluş yılı gösterilsin.

Navigasyon kategorileri:

**Genel**

- Genel Bakış
- Haberler
- Bildirimler
- Görevler

**Ürünler**

- Yeni Ürün
- Ürün Portföyü
- Aktif Projeler
- Ürün Karşılaştırma
- Yazılımlar

**Şirket**

- Çalışanlar
- Departmanlar
- Ofisler
- Araştırmalar
- Patentler

**Operasyonlar**

- Fabrikalar
- Üretim Hatları
- Tedarikçiler
- Depolar
- Lojistik
- Teknik Servis

**Ticaret**

- Satışlar
- Mağazalar
- Pazarlama
- Lansmanlar
- TechGram
- Anlaşmalar

**Finans**

- Finansal Raporlar
- Bankalar
- Borsa
- Yatırımlar
- Şirket Satın Alma

**Dünya**

- Dünya Haritası
- Rakipler
- Pazar Analizi
- Sıralamalar
- Ödüller

En altta ayarlar, yardım ve ana menüye dönme seçenekleri bulunmalıdır.

Alt menüler açılıp kapanabilmelidir.

## Üst durum çubuğu

Yaklaşık 60-72 piksel yüksekliğinde olmalıdır.

Gösterilecek bilgiler:

- Kullanılabilir nakit
- Şirket değeri
- Aylık net kâr veya zarar
- Araştırma puanı
- Marka itibarı
- Hayran sayısı
- Aktif proje sayısı
- Oyun tarihi
- Oyun hız kontrolleri
- Bildirim simgesi
- Profil menüsü

Parasal değerler düzgün biçimlendirilmelidir.

Örneğin:

- $25.4M
- $1.28B
- +$420K

Üzerine gelindiğinde tam değer ve detay gösterilmelidir.

## Alt olay çubuğu

- Son şirket olayları
- Aktif araştırmalar
- Üretim uyarıları
- Kritik finansal uyarılar
- Kaydetme durumu
- Son otomatik kayıt zamanı

---

# 55. Dashboard tasarımı

Ana gösterge paneli oyuncunun bütün şirket durumunu tek ekranda anlayabileceği şekilde tasarlanmalıdır.

Üst bölümde KPI kartları:

- Toplam şirket değeri
- Nakit
- Aylık gelir
- Aylık net kâr
- Pazar payı
- Marka itibarı

Her kartta bir önceki döneme göre değişim yüzdesi ve küçük trend grafiği bulunmalıdır.

Orta bölüm:

- Gelir ve gider grafiği
- Ürün kategorilerine göre satış
- Dünya pazar payı
- Rakip şirket karşılaştırması
- Aktif ürün geliştirme projeleri
- Araştırma ilerleme durumu

Alt bölüm:

- En çok satan ürünler
- En yeni müşteri incelemeleri
- Üretim hattı durumu
- Stok uyarıları
- Son şirket haberleri
- Yaklaşan etkinlikler
- Çalışan memnuniyeti

Dashboard widget'ları taşınabilir, boyutlandırılabilir ve isteğe bağlı olarak gizlenebilir olmalıdır.

---

# 56. Ürün kategorisi seçme ekranı

Yeni ürün düğmesine basıldığında tam ekran veya geniş bir oyun içi pencere açılmalıdır.

Kategori kartları yalnızca metin veya basit ikon içermemelidir.

Her kartta ilgili cihazın özgün, kaliteli ve teknik detayları bulunan 2D illüstrasyonu gösterilmelidir.

Örneğin:

- İşlemci kartında metal yüzeyli işlemci
- Ekran kartı kartında üç fanlı GPU
- Anakart kartında PCB ve soket
- RAM kartında bellek modülleri
- PSU kartında güç kaynağı
- Monitör kartında geniş ekran
- Klavye kartında mekanik klavye
- Fare kartında oyuncu faresi

Kategori ekranı filtrelenebilmelidir.

- Bilgisayarlar
- Dahili bileşenler
- Çevre birimleri
- Kurumsal donanım
- Yazılım

Kilitli ürün kategorileri kilit simgesi, gerekli araştırma ve tahmini açılma koşullarıyla gösterilmelidir.

---

# 57. Ürün editörü UI tasarımı

Ürün editörü oyunun en önemli arayüzü olmalıdır.

Devices Tycoon'daki görsel cihaz editörü mantığını bilgisayar donanımlarına uyarlayan, özgün üç panelli bir tasarım oluştur.

## Sol panel

Genişlik yaklaşık 250-280 piksel.

Ürün geliştirme adımları:

- Genel
- Tasarım
- Mimari
- Performans
- Bellek
- Bağlantılar
- Güç
- Soğutma
- Yazılım
- Testler
- Ambalaj
- Üretim
- Fiyatlandırma

Adımlar ürün kategorisine göre değişmelidir.

Tamamlanan bölümlerde onay simgesi, eksik bölümlerde uyarı ve mevcut bölümde vurgu rengi kullanılmalıdır.

## Orta panel

Ürünün büyük ve kaliteli görsel önizlemesi yer almalıdır.

Önizleme alanında:

- Ön görünüm
- Arka görünüm
- Yan görünüm
- Üst görünüm
- İzometrik görünüm
- Yakınlaştırma
- Uzaklaştırma
- Döndürme
- Arka plan değiştirme

bulunmalıdır.

Ürünün rengi, fan sayısı, kasa boyutu, RGB aydınlatması, bağlantıları ve fiziksel özellikleri değiştirildiğinde önizleme gerçek zamanlı güncellenmelidir.

Tam 3D modelleme zorunlu değildir. Katmanlı 2D grafikler, parametrik SVG ve izometrik görseller ile bu deneyim oluşturulabilir.

Orta panelin altında ölçüler, ağırlık ve teknik çizim görünümü bulunmalıdır.

## Sağ panel

Genişlik yaklaşık 320-380 piksel.

Seçilen kategorinin düzenlenebilir teknik seçenekleri burada gösterilmelidir.

- Slider
- Dropdown
- Radio Button
- Toggle Switch
- Renk seçici
- Sayısal değer alanı
- Seçilebilir teknoloji kartları
- Karşılaştırma tabloları

Araştırılmamış seçenekler kilitli gösterilmeli ve neden kilitli olduğu açıklanmalıdır.

Her seçeneğin performans, maliyet, enerji tüketimi ve diğer özellikler üzerindeki etkisi gösterilmelidir.

## Alt panel

Canlı ürün istatistikleri:

- Üretim maliyeti
- Geliştirme maliyeti
- Performans
- Dayanıklılık
- Güç tüketimi
- Termal puan
- Tahmini fiyat
- Tahmini kâr
- Geliştirme süresi

Sağ alt köşede önceki adım, sonraki adım ve ürünü geliştirmeye başla düğmeleri bulunmalıdır.

Editör içerisinde otomatik taslak kaydı olmalıdır.

---

# 58. Ürün portföyü ekranı

Geliştirilen tüm ürünler modern kart ve tablo görünümleriyle listelenmelidir.

Ürün kartında:

- Ürün görseli
- Marka
- Model
- Ürün kategorisi
- Çıkış tarihi
- Satış fiyatı
- Toplam satış
- Toplam kâr
- Ortalama inceleme puanı
- Stok durumu
- Ürün durumu

Gösterilmelidir.

Ürüne tıklandığında profesyonel bir ürün detay sayfası açılmalıdır.

Ürün detay sekmeleri:

- Genel Bakış
- Teknik Özellikler
- Satış İstatistikleri
- Benchmark
- Müşteri İncelemeleri
- Üretim
- Stoklar
- Garanti
- Yazılım Güncellemeleri
- Rakip Karşılaştırma
- Ürün Geçmişi

Oyuncu ürünün ambalajını, renk varyantlarını, lansman tarihini ve teknik bilgilerini inceleyebilmelidir.

---

# 59. Ürün karşılaştırma arayüzü

En az dört ürün aynı anda yan yana karşılaştırılabilmelidir.

Karşılaştırma ekranında:

- Ürün görselleri
- Fiyat
- Teknik özellikler
- Performans
- Güç tüketimi
- Sıcaklık
- Enerji verimliliği
- İnceleme puanı
- Satış miktarı
- Pazar payı
- Fiyat-performans

Yer almalıdır.

Üstün değerler yeşil, düşük değerler nötr veya uygun uyarı rengiyle gösterilmelidir.

Büyük sayısal veriler için yatay performans grafikleri kullanılmalıdır.

Oyuncunun kendi ürünleri ile rakip ürünleri karşılaştırılabilmelidir.

---

# 60. Araştırma ekranı UI

Araştırma ağacı büyük, kaydırılabilir ve yakınlaştırılabilir bir çalışma alanı şeklinde olmalıdır.

Sol tarafta teknoloji kategorileri, üst tarafta arama ve filtreleme, orta alanda teknoloji ağacı bulunmalıdır.

Her araştırma düğümünde:

- Teknoloji simgesi
- Teknoloji adı
- Gereken araştırma puanı
- Araştırma süresi
- Araştırma durumu
- Teknoloji nesli

Gösterilmelidir.

Bir teknolojiye tıklandığında sağ panelde detaylar, ön koşullar, açılacak özellikler ve araştırma düğmesi gösterilmelidir.

Alt tarafta paralel araştırma projeleri ve ilerleme çubukları bulunmalıdır.

---

# 61. Ofis ve fabrika arayüzü

Ofisler ve fabrikalar özgün izometrik 2D çizimlerle görselleştirilmelidir.

Oyuncu şirket büyüdükçe görsel olarak da gelişimi fark etmelidir.

Ofis ekranında:

- Çalışanlar
- Masalar
- Toplantı odaları
- Araştırma alanları
- Dinlenme alanları
- Yönetim odaları

Fabrika ekranında:

- Üretim bantları
- Robotlar
- Montaj makineleri
- Kalite kontrol istasyonları
- Depolama alanları
- Çalışanlar
- Paketleme istasyonları

Gösterilmelidir.

Üretim bantları aktifken hafif animasyonlar çalışmalıdır.

Binalar yalnızca dekoratif olmamalıdır. Seviye, kapasite, verimlilik ve gider değerleri oyun ekonomisine bağlı olmalıdır.

---

# 62. Dünya haritası arayüzü

Yakınlaştırılabilir ve kaydırılabilir interaktif dünya haritası oluştur.

Harita üzerinde:

- Ofisler
- Fabrikalar
- Depolar
- Mağazalar
- Rakip merkezleri
- Tedarikçiler
- Lojistik rotaları

Gösterilmelidir.

Harita katmanları:

- Pazar payı
- Satış miktarı
- Ülke ekonomisi
- Teknoloji talebi
- Vergi oranları
- Üretim maliyetleri
- İş gücü maliyetleri
- Rakip yoğunluğu
- Lojistik maliyetleri

Ülkeye tıklandığında sağ tarafta detaylı ülke bilgi paneli açılmalıdır.

---

# 63. Finans ekranı UI

Profesyonel borsa ve şirket analiz platformlarından esinlenen finans arayüzü oluştur.

- Çizgi grafik
- Alan grafiği
- Sütun grafik
- Mum grafik
- Halka grafik
- Isı haritası
- Gelir dağılımı
- Nakit akışı grafiği
- Hisse senedi geçmişi
- Kategori bazlı kârlılık
- Şirket değerleme geçmişi

Grafikler yakınlaştırılabilmeli, tarih aralığı değiştirilebilmeli ve üzerine gelindiğinde detaylı değer gösterebilmelidir.

Finans raporları CSV ve JSON olarak dışa aktarılabilmelidir.

---

# 64. TechGram arayüzü

Oyun içerisindeki sosyal medya platformu modern bir sosyal ağ tasarımına sahip olmalıdır.

Sol tarafta navigasyon, ortada gönderi akışı, sağ tarafta trend konular ve popüler şirketler bulunmalıdır.

Gönderilerde:

- Şirket logosu
- Şirket adı
- Doğrulanmış hesap göstergesi
- Gönderi tarihi
- Metin
- Ürün görseli
- Beğeni
- Yorum
- Paylaşım

Gösterilmelidir.

Gönderiler ve kullanıcı tepkileri simülasyon verileriyle bağlantılı olmalıdır.

---

# 65. Bildirim, modal ve etkileşim sistemi

- Sağ üst bildirim merkezi
- Toast bildirimleri
- Kritik olay pencereleri
- Onay pencereleri
- Detaylı hata mesajları
- Görev tamamlanma animasyonları
- Yeni teknoloji animasyonu
- Ürün lansmanı animasyonu
- Şirket büyüme animasyonu
- Başarım bildirimleri

Basit işlemlerde kullanıcı sürekli onay pencereleriyle rahatsız edilmemelidir.

Şirket satın alma, büyük yatırım, fabrika satma ve kayıt silme gibi önemli işlemlerde onay istenmelidir.

Oyun içi bildirimler önem seviyesine göre filtrelenebilmelidir.

---

# 66. Genel UI bileşenleri

Yeniden kullanılabilir bir tasarım bileşen kütüphanesi oluştur.

- Button
- IconButton
- Input
- NumberInput
- Select
- MultiSelect
- Slider
- RangeSlider
- Checkbox
- Radio
- Switch
- Tooltip
- Popover
- DropdownMenu
- ContextMenu
- Modal
- Drawer
- Dialog
- Tabs
- Accordion
- Badge
- ProgressBar
- CircularProgress
- DataTable
- VirtualTable
- Pagination
- SearchBar
- CommandPalette
- ProductCard
- EmployeeCard
- CompanyCard
- ResearchNode
- StatCard
- ChartCard
- NotificationCard
- EmptyState
- Skeleton
- ErrorState

Tüm bileşenler aynı tasarım sistemiyle uyumlu olmalıdır.

Her butonun gerçek bir işlevi olmalıdır. Çalışmayan dekoratif butonlar bırakılmamalıdır.

---

# 67. Oyun grafikleri ve görsel varlıklar

Oyunda özgün, tutarlı ve profesyonel görsel varlıklar kullanılmalıdır.

Görsel kategorileri:

- İşlemci illüstrasyonları
- Ekran kartı illüstrasyonları
- Anakart illüstrasyonları
- RAM modülleri
- PSU modelleri
- SSD ve HDD modelleri
- Bilgisayar kasaları
- Monitörler
- Dizüstü bilgisayarlar
- Klavye ve fareler
- Soğutma sistemleri
- Ofis binaları
- Fabrikalar
- Mağazalar
- Laboratuvarlar
- Çalışan avatarları
- Şirket logoları
- Ambalajlar
- Teknoloji etkinlikleri

Ürünler katmanlı grafik sistemine sahip olmalıdır.

Örneğin ekran kartında PCB, soğutucu, fanlar, arka plaka, RGB, logo ve bağlantılar ayrı katmanlar olarak işlenmelidir.

Böylece binlerce farklı ürün kombinasyonu aynı görsel altyapıyla oluşturulabilmelidir.

Gerçek markalara ait logolar, telifli ürün görselleri ve Devices Tycoon oyunundan çıkarılmış grafikler kullanılmamalıdır.

---

# 68. Ses ve animasyon

- Hafif arka plan müzikleri
- Menü geçiş sesleri
- Buton sesleri
- Bildirim sesleri
- Başarım sesleri
- Araştırma tamamlanma sesi
- Lansman sesi
- Fabrika ortam sesleri
- Ofis ortam sesleri

Müzik ve efektler ayrı ayarlanabilmelidir.

Animasyonlar yaklaşık 120-250 milisaniye aralığında akıcı geçişlere sahip olmalıdır.

Azaltılmış hareket modu bulunmalıdır.

---

# 69. Kayıt sistemi

- Manuel kayıt
- Otomatik kayıt
- Birden fazla kayıt dosyası
- Kayıt dosyasına isim verme
- Kayıt kopyalama
- Kayıt dışa aktarma
- Kayıt içe aktarma
- Kayıt yedekleme
- Bozuk kayıt kurtarma
- Kayıt sürümü kontrolü
- Veri tabanı migrasyonları
- Geriye dönük uyumluluk

Otomatik kayıt aralıkları:

- 1 dakika
- 5 dakika
- 10 dakika
- Her oyun içi ay
- Her oyun içi yıl

Büyük kayıt işlemleri kullanıcı arayüzünü dondurmamalıdır.

Kayıtlar atomik işlemlerle güvenli şekilde yazılmalı ve başarısız kayıtta önceki sağlam kayıt korunmalıdır.

---

# 70. Mod desteği

Oyuna kapsamlı ve veri odaklı mod desteği ekle.

Modlarla değiştirilebilecek içerikler:

- Şirketler
- Ürün kategorileri
- Teknolojiler
- Araştırmalar
- Teknoloji çıkış tarihleri
- Ürün özellikleri
- Ülkeler
- Ekonomik parametreler
- Dünya olayları
- Şirket logoları
- Ürün görselleri
- Ofisler
- Fabrikalar
- Senaryolar
- Çeviriler
- Temalar

Mod yönetim ekranı:

- Mod yükleme
- Mod kaldırma
- Mod etkinleştirme
- Mod devre dışı bırakma
- Yükleme sırası
- Mod uyumluluğu
- Çakışma tespiti
- Mod sürümü
- Mod açıklaması

Modlar JSON ve güvenli veri paketleri üzerinden çalışmalıdır.

Varsayılan olarak güvenilmeyen modların doğrudan işletim sistemi kodu çalıştırmasına izin verilmemelidir.

---

# 71. Eğitim ve erişilebilirlik

Yeni oyuncular için etkileşimli eğitim sistemi oluştur.

- İlk şirketi kurma
- İlk çalışanı işe alma
- İlk teknolojiyi araştırma
- İlk ürünü tasarlama
- İlk ürünü üretme
- İlk ürünü satma
- İlk finans raporunu inceleme
- İlk mağazayı açma

Eğitim isteğe bağlı olarak kapatılabilmelidir.

Oyun içi ansiklopedi oluştur.

Bilgisayar teknolojilerinin ne işe yaradığını açıklayan tooltip ve bilgi pencereleri bulunmalıdır.

Erişilebilirlik özellikleri:

- Arayüz ölçeklendirme
- Büyük yazı modu
- Yüksek kontrast
- Renk körlüğü seçenekleri
- Klavye navigasyonu
- Ekran okuyucu uyumluluğu
- Azaltılmış hareket
- Sesli ve görsel uyarı seçenekleri
- Özelleştirilebilir klavye kısayolları

---

# 72. Dil desteği

Oyun baştan itibaren çoklu dil desteğine uygun geliştirilmelidir.

İlk desteklenecek diller:

- Türkçe
- İngilizce
- Almanca
- Fransızca
- İspanyolca
- İtalyanca
- Portekizce
- Rusça
- Çince
- Japonca
- Korece

Tüm arayüz metinleri çeviri dosyalarından gelmelidir.

Kod içerisinde doğrudan arayüz metni kullanılmamalıdır.

Tarih, para birimi, sayı biçimleri ve ölçü birimleri seçilen dile göre düzenlenmelidir.

Türkçe ve İngilizce çeviriler eksiksiz hazırlanmalıdır.

---

# 73. Ayarlar

## Grafik

- Çözünürlük
- Tam ekran
- Pencereli mod
- Kenarlıksız pencere
- FPS sınırı
- VSync
- UI ölçeği
- Animasyon kalitesi
- Grafik kalitesi
- Donanım hızlandırma

## Ses

- Ana ses
- Müzik
- Efektler
- Bildirimler
- Ortam sesleri

## Oynanış

- Zorluk
- Otomatik kayıt
- Bildirim sıklığı
- Eğitim
- Otomatik duraklatma
- Ekonomik gerçekçilik
- Teknolojik gerçekçilik
- Oyun hız seçenekleri

## Görünüm

- Tema
- Vurgu rengi
- Font boyutu
- Kompakt görünüm
- Grafik yoğunluğu
- Sidebar boyutu

---

# 74. Ekonomik hesaplama ve dengeleme

Oyun içerisinde rastgele belirlenmiş ve birbirinden bağımsız sayılar kullanılmamalıdır.

Tüm temel sistemler birbirleriyle bağlantılı olmalıdır.

Ürün talebi aşağıdaki faktörlere göre hesaplanmalıdır:

- Pazar büyüklüğü
- Müşteri segmenti
- Satış fiyatı
- Rakip fiyatları
- Ürün performansı
- Marka itibarı
- Reklam etkisi
- Müşteri yorumları
- Ürün kalitesi
- Ürün yaşı
- Teknoloji seviyesi
- Stok
- Satış kanalları
- Ülke ekonomisi

Üretim maliyeti:

- Hammadde maliyeti
- Bileşen maliyeti
- İşçilik
- Enerji
- Üretim verimi
- Fabrika giderleri
- Lisans maliyetleri
- Paketleme
- Lojistik
- Kalite kontrol

Ürünlerin maliyet, performans, enerji tüketimi ve dayanıklılık arasında ödünleşimleri olmalıdır.

Oyuncu yalnızca tüm slider değerlerini maksimuma getirerek en başarılı ürünü üretememelidir.

Gerçekçi pazar segmentleri, maliyet baskısı, üretim zorlukları, enerji sınırları, termal sorunlar ve rakip fiyatlandırması stratejik kararlar gerektirmelidir.

Ekonomi sisteminin uzun süreli simülasyonlarda bozulmasını önlemek için sayısal sınırlar, tutarlılık kontrolleri ve dengeleme testleri oluştur.

---

# 75. Proje veri tabanı ve mimarisi

Aşağıdaki temel veri modellerini ve bunların ilişkilerini oluştur:

- GameSave
- World
- Country
- Company
- Founder
- Brand
- Employee
- Department
- Office
- Factory
- ProductionLine
- Product
- ProductVariant
- ProductSeries
- ProductSpecification
- Component
- ComponentCompatibility
- DevelopmentProject
- Technology
- ResearchProject
- ResearchLab
- Patent
- License
- Supplier
- SupplyContract
- Material
- Warehouse
- Inventory
- ProductionOrder
- Shipment
- Store
- SalesRecord
- CustomerSegment
- Market
- MarketShare
- ProductReview
- Benchmark
- MarketingCampaign
- LaunchEvent
- SocialPost
- SocialComment
- Bank
- Loan
- Stock
- StockTransaction
- Investment
- Acquisition
- FinancialTransaction
- FinancialReport
- Software
- SoftwareVersion
- SoftwareLicense
- ServiceRequest
- WarrantyClaim
- NewsArticle
- WorldEvent
- Achievement
- Scenario
- Notification
- Mod
- GameSettings

Veriler düzgün şekilde ilişkilendirilmeli ve büyük oyun kayıtlarında indeksler kullanılmalıdır.

Örnek modüler proje yapısı:

    src/
      main/
      preload/
      renderer/
      components/
      layouts/
      pages/
      features/
        company/
        products/
        cpu/
        gpu/
        motherboard/
        memory/
        storage/
        peripherals/
        computers/
        software/
        research/
        employees/
        manufacturing/
        logistics/
        marketing/
        finance/
        stock-market/
        competitors/
        world/
      game-engine/
        simulation/
        economy/
        market/
        compatibility/
        benchmarks/
        production/
        research/
        competitor-ai/
        events/
        time/
      database/
      repositories/
      services/
      workers/
      assets/
      localization/
      themes/
      types/
      utils/
      tests/

---

# 76. Performans optimizasyonu

Oyun uzun süreli kayıtları desteklemelidir.

Hedef stres testi:

- 200 rakip şirket
- 100.000 ürün kaydı
- 50.000 çalışan kaydı
- 1.000 fabrika
- 10.000 mağaza
- Milyonlarca toplulaştırılmış satış işlemi
- 100 oyun yılı

Bunlar garanti edilmiş performans değerleri değil, test edilmesi ve optimize edilmesi gereken hedeflerdir.

- Sanallaştırılmış tablolar
- Lazy Loading
- Memoization
- Arka plan işlemcileri
- Toplu veri tabanı işlemleri
- Veri önbellekleme
- Grafik veri örnekleme
- Geçmiş verilerin toplulaştırılması
- Gereksiz render işlemlerinin önlenmesi
- Dinamik modül yükleme
- Büyük görsellerin optimize edilmesi

Her müşteri için ayrı ayrı satış kaydı oluşturmak yerine gerekli durumlarda toplulaştırılmış pazar verileri kullanılmalıdır.

---

# 77. Test ve kalite güvence

Aşağıdaki sistemler için otomatik testler oluştur:

- Ekonomik hesaplamalar
- Ürün maliyet hesaplamaları
- Satış hesaplamaları
- Kâr ve zarar
- Finansal rapor tutarlılığı
- Vergi hesaplamaları
- Kredi ve faiz hesaplamaları
- İşlemci benchmark hesaplamaları
- Ekran kartı performans hesaplamaları
- Donanım uyumluluğu
- Üretim kapasitesi
- Stok yönetimi
- Araştırma ön koşulları
- Rakip şirket kararları
- Oyun zamanının ilerlemesi
- Kayıt ve yükleme
- Veri tabanı migrasyonları
- Mod uyumluluğu

Uçtan uca test senaryoları:

1. Yeni oyun oluştur.
2. Şirket kur.
3. Çalışan işe al.
4. Araştırma yap.
5. İşlemci tasarla.
6. İşlemciyi geliştir.
7. Üretim siparişi oluştur.
8. Ürünü satışa çıkar.
9. Satışların gerçekleştiğini doğrula.
10. Şirket gelirini kontrol et.
11. Oyun kaydet.
12. Kaydı tekrar yükle.
13. Verilerin değişmeden korunduğunu doğrula.

Negatif stok, geçersiz ürün değerleri, NaN sonuçları, sonsuz para üretme hataları ve veri kaybı gibi problemleri engelle.

---

# 78. Başarımlar

En az 150 farklı başarım oluştur.

Örnekler:

- İlk şirketini kur.
- İlk ürününü geliştir.
- İlk işlemcini üret.
- İlk ekran kartını üret.
- İlk anakartını üret.
- İlk bilgisayarını sat.
- İlk 1.000 ürünü sat.
- İlk 1 milyon doları kazan.
- İlk 1 milyar dolarlık şirket değerine ulaş.
- 10 ülkede satış yap.
- 100 mağaza aç.
- İlk fabrikanı kur.
- İlk yarı iletken fabrikasını aç.
- Dünyanın en hızlı işlemcisini geliştir.
- En iyi ekran kartını geliştir.
- Bir rakip şirketi satın al.
- Şirketini halka arz et.
- İşletim sisteminde 1 milyon kullanıcıya ulaş.
- Ekonomik krizden sağ çık.
- 100 yıl boyunca şirketi ayakta tut.
- Bütün donanım kategorilerinde ürün üret.

---

# 79. Geliştirme aşamaları

Projeyi kontrolsüz şekilde bütün özellikleri aynı anda oluşturmaya çalışma.

Her aşamayı tamamladıktan sonra test et ve çalışan bir oyun sürümü oluştur.

## Aşama 1: Temel altyapı

- Electron kurulumu
- React ve TypeScript altyapısı
- SQLite
- Tasarım sistemi
- Ana menü
- Şirket oluşturma
- Kayıt sistemi
- Temel oyun zamanı
- Ana dashboard

## Aşama 2: Temel oyun döngüsü

- Personel
- Ofis
- Araştırma
- Ürün geliştirme
- CPU editörü
- Üretim
- Satış
- Finans
- Basit rakip şirketler

## Aşama 3: Donanım editörleri

- GPU
- Anakart
- RAM
- SSD
- HDD
- PSU
- Soğutma
- Kasa

## Aşama 4: Bilgisayar sistemleri

- Hazır bilgisayar oluşturma
- Donanım uyumluluğu
- Benchmark
- Dizüstü bilgisayar
- Sunucu
- İş istasyonu

## Aşama 5: Çevre birimleri

- Monitör
- Klavye
- Fare
- Kulaklık
- Mikrofon
- Diğer çevre birimleri

## Aşama 6: Şirket operasyonları

- Fabrikalar
- Tedarik zinciri
- Depolar
- Lojistik
- Kalite kontrol
- Teknik servis
- Garanti

## Aşama 7: Dünya ekonomisi

- Ülkeler
- Dünya haritası
- Dinamik pazar
- Rakip yapay zekâsı
- Banka
- Borsa
- Yatırımlar
- Şirket satın alma

## Aşama 8: Yazılım ve ekosistem

- İşletim sistemi
- Görsel işletim sistemi editörü
- Yazılım geliştirme
- Sürücüler
- Lisanslama
- Patentler

## Aşama 9: İçerik ve sosyal sistemler

- TechGram
- TechNews
- Pazarlama
- Lansmanlar
- Ödüller
- Sıralamalar
- Müşteri değerlendirmeleri

## Aşama 10: Son düzenlemeler

- Mod desteği
- Dil desteği
- Eğitim
- Başarımlar
- Grafik ve ses
- Performans optimizasyonu
- Hata düzeltmeleri
- Paketleme
- Dokümantasyon

---

# 80. Kesin geliştirme kuralları

- Sahte verilerle çalışan yalnızca görsel bir prototip oluşturma.
- Bütün oyun mekanikleri gerçekten işlevsel olmalıdır.
- Butonlar boş işlevlere bağlanmamalıdır.
- Placeholder sayfalar nihai sürümde bırakılmamalıdır.
- Aynı bileşen farklı yerlerde tekrar tekrar yazılmamalıdır.
- Kod modüler, okunabilir ve sürdürülebilir olmalıdır.
- Oyun ekonomisi kullanıcı arayüzünden bağımsız çalışmalıdır.
- Ürün performansı gerçek parametrelerden hesaplanmalıdır.
- Uyumluluk sistemi yalnızca görsel olmamalıdır.
- Rakip şirketler oyuncudan bağımsız faaliyet göstermelidir.
- Oyun kayıtları gerçek veri tabanında saklanmalıdır.
- Kullanıcı arayüzündeki her istatistik gerçek simülasyon verisinden gelmelidir.
- Geçici mock veriler yalnızca geliştirme ve test amacıyla kullanılmalıdır.
- Kullanıcı arayüzü klasik bir CRUD yönetim paneline dönüşmemelidir.
- Her ürün kategorisi kendine özgü görsel editöre sahip olmalıdır.
- Tasarım sistemi proje boyunca tutarlı olmalıdır.
- Gereksiz bağımlılıklar kullanılmamalıdır.
- Bir aşamayı tamamlamadan sonraki aşamaya geçilmemelidir.
- Tamamlanmamış özellikler tamamlanmış gibi gösterilmemelidir.
- Gerçekleştirilemeyen özellikler açıkça dokümante edilmelidir.
- Mevcut çalışan özellikler yeni geliştirmeler sırasında bozulmamalıdır.
- Kaynak kodunda güvenlik açıkları ve sabit şifreler bulunmamalıdır.
- Telifli oyun varlıkları ve izinsiz marka grafikleri kullanılmamalıdır.

---

# 81. Geliştirme dokümantasyonu

Projenin kök dizininde aşağıdaki dokümanları oluştur:

- README.md
- GAME_DESIGN.md
- ARCHITECTURE.md
- ECONOMY_SYSTEM.md
- PRODUCT_EDITORS.md
- DATABASE_SCHEMA.md
- UI_UX_GUIDELINES.md
- ROADMAP.md
- FEATURES.md
- TESTING.md
- CONTRIBUTING.md
- CHANGELOG.md
- SECURITY.md
- MODDING.md
- LICENSE

FEATURES.md dosyasında bütün özellikleri aşağıdaki durumlarla takip et:

- Planlandı
- Geliştiriliyor
- Test ediliyor
- Tamamlandı

Her geliştirme aşamasından sonra ilgili dokümanları güncelle.

---

# 82. Nihai hedef

Ortaya çıkan oyun basit bir bilgisayar toplama oyunu veya standart şirket simülasyonu olmamalıdır.

Oyuncuya bilgisayar teknolojileri sektörünün tamamını deneyimletebilen, uzun yıllar oynanabilecek, tekrar oynanabilirliği yüksek, gerçekçi ekonomik ilişkileri bulunan ve görsel olarak profesyonel bir teknoloji imparatorluğu simülasyonu oluştur.

Oyuncu yalnızca işlemci veya ekran kartı tasarlayarak başlayabilmeli; zaman içerisinde kendi fabrikalarına, bilgisayar markasına, işletim sistemine, yazılım ekosistemine, mağazalarına, patentlerine ve uluslararası şirketlerine sahip olabilmelidir.

Devices Tycoon'un cihaz editörleri ve şirket yönetimi deneyimini bilgisayar donanımı sektörüne özgü daha derin ve kapsamlı mekaniklerle birleştir.

İlk olarak proje mimarisini, veri modellerini, oyun ekonomisinin temel algoritmalarını, tasarım sistemini ve geliştirme yol haritasını hazırla. Ardından aşama 1'den başlayarak projeyi gerçekten geliştirmeye başla.

Yalnızca açıklama, kod örneği veya proje planı üretip durma. Çalışan proje dosyalarını oluştur, gerekli bağımlılıkları kur, testleri gerçekleştir ve tamamlanan işlevleri doğrula. Her geliştirme aşamasının sonunda çalışan bir sürüm bırak ve sonraki aşamaya geç.

