# Devir notu

**Son güncelleme:** 14.12.2026 · Koordinatör

## Durum

- Tasarımın ana kararları tamamlandı. Ayrıntılar `docs/TASARIM.md` ve `docs/KARARLAR.md` dosyalarında.
- Arayüz tasarımları Claude Design sayfasında duruyor: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB. Seçilen tasarım A4. Proje kartının Görevler ve Milestone ekranları çizildi.
- Repo kuruldu. Logo `ortak/arayuz/logo/` klasöründe, diyagramlar ve arayüz örneği `docs/gorseller/` klasöründe.
- `arge-durum` reposunda `durum.txt` dosyası var ve içinde `OK` yazıyor.
- Mimar oturumu tamamlandı:
  - `ajanlar/` klasöründe altı talimat dosyası var: Koordinatör, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme.
  - Denetim listesi `docs/DENETIM.md` dosyasında.
  - Faz 0, 31 adıma bölündü (`docs/YOL_HARITASI.md`): 23 kodlama ve sürüm adımı, 6 şirket denemesi (Barbaros), kapanış ve hedef kontrolü.
  - (BT-002) Talimat dosyalarına `docs/HEDEF.md`, sapma işaretleri, Koordinatör için faz sonu hedef kontrolü ve Denetleme için kapsam dışı reddi eklendi. F0-05 adımına imza yazısı eklendi.
  - Birleşmiş olan `kurulum/dokumanlar` dalı silinemedi: Mimar oturumunun GitHub bağlantısı dal silmeye izin vermedi (git push reddedildi, GitHub API yazma yetkisi yok). Karar (13.12.2026): dal olduğu gibi kalır.
  - (BT-003, BT-004, 14.12.2026) Kısaltılmış mesaj akışı, `[d]` (denetimde) işareti, geliştirme araçları kuralı ve internete bağlanmama kuralı talimat dosyalarına ve denetim listesine (A7, F5) işlendi.
- F0-01 birleşti (PR #1, squash, 14.12.2026). `testler/faz0/` altında Electron + React + TypeScript iskeleti var.

## Sıradaki adım

1. F0-01 `[x]`: Denetleme ONAY (DEN-2), PR #1 birleşti. Mimar KOR-5'i tamamladı (talimat dosyaları güncel).
2. Barbaros "KODLA" dedi (14.12.2026 00:09). F0-02 `[~]`, KOR-7 ile KP'ye verildi. Dal: `adim/f0-02-test-yml`. KP PR'ı açınca doğrudan Denetleme'ye gönderir; ONAY Koordinatör'e gelir.

### F0-01 devir notu (KP)

- Komutlar `testler/faz0/` içinde: `npm ci`, `npm test`, `npm run build`, `npm start`. F0-02'deki `test.yml` bu klasörde `npm ci` ve `npm test` çalıştırmalı.
- Yazım denetimini kapatan kod `session-created` ile her yeni oturumda otomatik uygulanır.
- "Design by Barbaros ÇELİK" yazısı F0-05'in işi. Sürüm `package.json` içinde 0.0.1.
- Doğrulanmadı: Windows'ta açılış ve Windows'ta dış bağlantı olmaması (F0-02 Actions ve F0-24 şirket denemesinde görülecek). `npm audit` 9 uyarı, incelenmedi.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Barbaros'un arayüz örneğindeki ek menü ekranları (Görevler, Raporlar, Kaynaklar, Patent, DMF/CEP, Analiz ve Stabilite) konusunda henüz karar verilmedi.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Koordinatör) Birleşen `adim/f0-01-iskelet` dalı silinemedi (dal silme yetkisi yok; `kurulum/dokumanlar` ile aynı durum). İçeriği main'de; 13.12.2026 kararına göre dal kalır.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
