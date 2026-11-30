# Güvenlik

Oyun tamamen çevrimdışıdır; ağ isteği yapmaz, telemetri toplamaz.

## Electron sertleştirmesi

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity` açık
- Renderer'a yalnızca preload'daki `window.pcet.saves.{list, read, write, remove}` açılır
- IPC'de kayıt yuvası adı `^[A-Za-z0-9_-]{1,64}$` ile doğrulanır (yol gezinme yok); yazılan içerik string ve boyut sınırlı
- Pencere içi gezinme ve `window.open` engellenir
- `index.html` içinde sıkı Content-Security-Policy (`script-src 'self'`, harici kaynak yok)

## Kayıt bütünlüğü

- Yazma: geçici dosya → fsync → eski dosya `.bak` → yeniden adlandırma (yarım yazılmış kayıt olmaz)
- Okuma: bozuk kayıt reddedilir, `.bak` denenir, kullanıcı bilgilendirilir
- `deserialize` gelecek sürüm kayıtları reddeder ve sayısal alanları temizler

## Bildirim

Bir güvenlik sorunu bulursan herkese açık issue yerine depo sahibine özel olarak bildir.
