# Devir notu

**Son güncelleme:** 13.12.2026 · Koordinatör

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
- Henüz hiç kod birleştirilmedi.

## Sıradaki adım

1. F0-01 `[~]`: KP, PR #1'i açtı (KP-1, 13.12.2026 23:36). Koordinatör PR'ı KOR-2 ile Denetleme ajanına verdi.
2. Barbaros KOR-2'yi yeni bir Denetleme ajanı oturumuna yapıştırır; rapor Koordinatör'e gelir.
3. Rapor "ONAY" ise ve C1 istisnası onaylanırsa Koordinatör PR #1'i birleştirir, F0-02'yi KP'ye verir.

## Açık noktalar

- (Koordinatör) PR #1 (F0-01) için Actions testi yok; `test.yml` F0-02'de ekleniyor. Birleştirme kuralı (Actions geçti) ve DENETIM C1 bu PR'da uygulanamıyor. F0-01'in C1 olmadan birleştirilmesi Barbaros'un onayını bekliyor.

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Barbaros'un arayüz örneğindeki ek menü ekranları (Görevler, Raporlar, Kaynaklar, Patent, DMF/CEP, Analiz ve Stabilite) konusunda henüz karar verilmedi.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
