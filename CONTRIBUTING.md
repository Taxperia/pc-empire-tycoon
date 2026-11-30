# Katkı Rehberi

## Kurallar (tasarım belgesi §80 özeti)

1. **Sahte veri yok.** Arayüzdeki her sayı motor durumundan gelir.
2. **Bitmemiş özellik bitmiş gibi gösterilmez.** Planlanan şeyler açıkça "planlandı" olarak işaretlenir ve [FEATURES.md](FEATURES.md) güncellenir.
3. **Telifli içerik yok.** Gerçek marka, ürün adı, logo, görsel, ses kullanılmaz. Şirket ve benchmark adları kurgusaldır.
4. **Bedava performans yok.** Her ürün parametresinin bir bedeli olmalı (maliyet, güç, alan, verim, ısı).
5. **Motor saf kalır.** `src/engine` içinde DOM, Node, React importu yok.
6. **Para korunur.** Bütün nakit hareketleri `finance.ts` fonksiyonlarından geçer.
7. **Kullanıcıya görünen metin** sadece i18n sözlüklerinden.

## Kod stili

- TypeScript `strict` + `noUncheckedIndexedAccess`.
- İçerik → `src/engine/data/` tablolarına; davranış → `systems/`.
- Oyuncu eylemleri yeni bir `Command` türü olarak eklenir ve hata kodu çeviri anahtarı olarak döner.
- Kod yorumları İngilizce, dokümanlar Türkçe.

## İş akışı

1. Dal aç: `feature/<kısa-ad>`
2. `npm run typecheck && npm test`
3. FEATURES / CHANGELOG / ilgili dokümanı güncelle
4. Pull request aç; açıklamada neyi doğruladığını yaz
