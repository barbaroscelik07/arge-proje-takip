# Devir notu

**Son güncelleme:** 14.12.2026 · Mimar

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
- F0-04 birleşti (PR #4, squash, 14.12.2026). `build.yml` zip'e ek olarak portable EXE de üretiyor; PR'da Actions çıktısı. Release'e konması (F0-21) ve Windows'ta açılması (F0-25) doğrulanmadı.
- F0-03 birleşti (PR #3, squash, 14.12.2026). `build.yml` klasörü derleyip zip yapıyor (içinde exe ve `surum.json`); PR'da Actions çıktısı. Release kısmı doğrulanmadı (F0-21).
- F0-02 birleşti (PR #2, squash, 14.12.2026). Her PR'da `testler/faz0/` testleri Windows'ta (Actions) çalışıyor; ilk çalışma yeşil, 3/3.

## Sıradaki adım

1. F0-04 `[x]`: Denetleme ONAY (DEN-5, RET yok), PR #4 birleşti.
2. Barbaros "KODLA" dedi (14.12.2026 01:40). F0-05 `[~]`, KOR-12 ile KP'ye verildi. Dal: `adim/f0-05-surum-imza`.

- Birleşen dallar silinmez (ajanların dal silme yetkisi yok); 14.12.2026 kararı.

### Devir notları (KP)

- (F0-01) Komutlar `testler/faz0/` içinde: `npm ci`, `npm test`, `npm run build`, `npm start`. Yazım denetimini kapatan kod `session-created` ile her yeni oturumda uygulanır. İmza yazısı F0-05'in işi. Sürüm `package.json` içinde 0.0.1. `npm audit` 9 uyarı, incelenmedi.
- (F0-02) `test.yml` yalnızca `testler/faz0/` testlerini çalıştırır; yeni test klasörü eklenince `test.yml`'e ayrı iş olarak eklenmeli. Araçlar: actions/checkout@v4, actions/setup-node@v4, Node 22, windows-latest.
- (F0-03) Paketleme aracı electron-builder 25 (`testler/faz0/electron-builder.yml`, `npm run paketle`), actions/upload-artifact@v4. Zip adı `arge-faz0-test-<sürüm>.zip`. F0-04 portable EXE'yi aynı iş akışına ekler: PR'da çıktıya, sürüm akışında `gh release create` komutuna ikinci dosya olarak.
- (F0-04) Portable EXE adı `arge-faz0-test-<sürüm>-portable.exe`. electron-builder portable hedefi için NSIS aracını derlemede indiriyor (geliştirme aracı, programa girmiyor). F0-21'de Release'te iki dosya beklenir.
- Taslak PR hazır yapma: ajan oturumu `POST /repos/<repo>/pulls/<n>/ccr/ready_for_review` kullanmalı (GraphQL kapalı, REST `draft:false` işe yaramıyor).
- Doğrulanmadı: Programın Windows'ta pencereyle açılması ve Windows'ta dış bağlantı olmaması (Actions yalnızca testleri çalıştırıyor; F0-24'te görülecek).

## Açık noktalar

- (Baş tasarımcı, 14.12.2026) Koordinatör rolü kaldırıldı (KARARLAR.md). Mimar, talimat dosyalarını ve yol haritasını buna göre güncelleyecek (mesaj BT-005). F0-05 sürüyor: KP, PR'ı açınca mesajını Denetleme'ye yazar; Denetleme onaylarsa birleştirir ve F0-06'yı sorumlu ajana verir.

- (Mimar) Actions iş akışının etiket ve Release oluşturma yetkisi repo ayarına bağlı; bu repoda doğrulanmadı. İlk kez F0-21'de görülecek. Yetki yoksa çözüm Barbaros'un GitHub'da bir ayarı değiştirmesini gerektirebilir; bu durumda konu Baş tasarımcıya götürülür, çünkü "Barbaros GitHub'da işlem yapmaz" kuralına dokunur.

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Barbaros'un arayüz örneğindeki ek menü ekranları (Görevler, Raporlar, Kaynaklar, Patent, DMF/CEP, Analiz ve Stabilite) konusunda henüz karar verilmedi.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
