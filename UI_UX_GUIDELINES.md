# UI/UX Kılavuzu

Hedef: modern bir masaüstü yönetim uygulaması hissi. Sakin yüzeyler, net hiyerarşi, sayılar için eşit genişlikli yazı tipi, gereksiz süs yok.

## Tasarım belirteçleri

Renkler CSS değişkeni olarak `src/renderer/styles/index.css` içinde tanımlıdır ve Tailwind'e `tailwind.config.cjs` ile bağlanır. Bileşenlerde **sabit hex renk kullanma**; sınıfları kullan: `bg`, `sidebar`, `surface`, `surface2`, `hover`, `line`, `accent`, `accent2`, `text`, `muted`, `ok`, `bad`, `warn`, `info`.

| Tema | Not |
|---|---|
| Koyu (varsayılan) | Lacivert-gri zemin, mavi vurgu |
| Açık | Beyaz yüzeyler, aynı vurgu |
| AMOLED | Saf siyah zemin |
| Sistem | İşletim sistemi tercihini izler |

- Yazı: Inter (arayüz), JetBrains Mono (`.num` sınıfı: para, adet, benchmark)
- Köşe: kart 10 px, düğme 8 px
- Boşluk: 4'ün katları; kart içi 16 px, sayfa kenarı 20 px

## Bileşenler (`components/ui.tsx`)

Button (primary / ghost / danger), Card (başlıklı), Stat, Badge, Progress, Field, TextInput, NumberInput, Select, Slider, Toggle, Segmented, Tabs, Modal, Empty, Bar. Yeni ekranlar bunlarla kurulur; tek seferlik stil yazmak yerine bileşene seçenek ekle.

## Yerleşim

- Sol: gruplanmış navigasyon (Genel, Ürünler, Şirket, Finans, Dünya), daraltılabilir
- Üst: nakit, şirket değeri, aylık net, araştırma hızı, itibar, hayran, aktif proje, tarih, hız kontrolleri, kaydet
- Alt: son olay ve kayıt durumu
- Editörler: 3 panel (adımlar / önizleme / seçenekler) + alt istatistik şeridi

## Kurallar

1. **Bütün metinler çeviri sözlüğünden gelir** (`t('anahtar')`). Kodda kullanıcıya görünen sabit metin yok. Yeni anahtar hem `tr.ts` hem `en.ts`'e eklenir.
2. **Boş durumlar** açıklayıcıdır ve bir sonraki adımı söyler ("İlk ürününü tasarlamak için Yeni Ürün ekranını aç").
3. **Yapılmamış özellik bitmiş gibi gösterilmez.** Planlanan kategoriler soluk ve tıklanamaz, "Sonraki aşamalarda" başlığı altında.
4. **Kilitli seçenek** neden kilitli olduğunu söyler ("Gerekli: 130 nm üretim süreci").
5. **Uyarı renkleri anlamlıdır:** kırmızı = geçersiz/zarar, sarı = risk, yeşil = iyi. Renk tek başına bilgi taşımaz; yanında metin veya ikon vardır.
6. **Sayılar** `lib/format.ts` ile biçimlenir (kısaltma, para, yüzde, tarih) ve seçili dilin yerel ayarına uyar.
7. **Hareket:** kısa (150–200 ms) geçişler; "Azaltılmış hareket" ayarı fan animasyonlarını ve geçişleri kapatır.
8. **Klavye:** Boşluk = duraklat/devam, 1–6 = hız.

## Görseller

Ürün görselleri `ProductArt.tsx` içinde parametrik SVG olarak çizilir (fan sayısı, renk, çekirdek sayısı, kasa tipi tasarıma göre değişir). Hiçbir telifli görsel, logo veya font kullanılmaz; fontlar açık lisanslıdır (OFL).
