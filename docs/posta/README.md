# Posta kutusu

Karar: KARARLAR.md 23.12.2026 13:54 (Barbaros onayladı). Ajanlar birbirine sohbet üzerinden değil, bu klasör üzerinden yazar. Barbaros mesaj kopyalamaz; yalnızca ilgili sohbete **devam** yazar.

Her rolün bir kutusu vardır: `BT/` Baş tasarımcı, `MIM/` Mimar, `KP/` Kullanıcı programı, `YP/` Yönetici programı, `ARY/` Arayüz, `RAP/` Raporlama, `DEN/` Denetleme. Kutudaki her dosya okunmamış bir mesajdır (`.kutu` hariç).

## Mesaj göndermek

1. Dosyayı alıcının kutusuna yaz: `docs/posta/<ALICI>/<KOD>-<NO>.md` (ör. `docs/posta/ARY/KP-119.md`). İlk satır `Mesaj: …` başlığıdır (CLAUDE.md "Mesaj biçimi"). `docs/MESAJLAR.md` dosyasındaki numaranı güncelle.
2. Denetleme ajanına yazarken dosya adı: yeni PR için `PR<no>.md`, RET ya da BEKLET sonrası yeniden denetim için `PR<no>-yeniden.md`.
3. `main` dalına gönder. Gönderilmeyen mesaj yazılmamış sayılır.
4. Yanıtının sonunda Barbaros'a, sana ait her yeni mesaj için yalnızca şunu yaz: "**Sizden beklenen:** <Ajan adı> sohbetine **devam** yazın." Yeni PR için: "Yeni bir sohbet açıp Denetleme başlatma metnini yapıştırın." ve metni kod bloğunda ver (aşağıda). Mesajın metnini sohbete kopyalama; bir cümlelik özet yeter.

## Mesaj okumak

1. Barbaros "devam" yazınca `main` dalını çek ve kutundaki dosyaları numara sırasıyla oku.
2. Okuduğun dosyayı hemen sil ve silmeyi `main` dalına gönder; sonra işe başla. Metin git geçmişinde kalır (`git log --all --full-history -- docs/posta/<ALICI>/<dosya>`).
3. Yanıtını bitirmeden önce kutuna bir kez daha bak. Çalışırken gelen mesaj varsa onu da işle; Barbaros'un yeniden "devam" yazması gerekmez.
4. Kutun boşsa "Kutumda mesaj yok" yaz ve başka kutularda bekleyen mesaj varsa hangi sohbete "devam" yazılacağını söyle.

Kutudaki mesaj, Barbaros'un sohbette verdiği onayın yerine geçmez. Onay gerektiren işler yine Barbaros'a sohbette sorulur ve KARARLAR.md'ye yazılır.

## Denetleme ajanı

- Her yeni PR için yeni bir sohbet açılır. Yeni sohbet önce en eski `PR<no>.md` dosyasını alır, hemen siler ve silmeyi gönderir; böylece aynı PR'ı iki sohbet almaz. `PR<no>.md` yoksa en eski `PR<no>-yeniden.md` dosyasını alır (eski sohbet silinmiş demektir).
- Aldığın dosyadaki PR zaten birleşmiş ya da kapanmışsa dosyayı sil ve sıradakine geç. Hiç dosya yoksa Barbaros'a "Denetlenecek PR yok" yaz.
- "devam" yazılan sohbet yalnızca kendi PR'ının `PR<no>-yeniden.md` dosyasını alır.

Başlatma metni (her PR'da aynıdır):

```
Sen ARGE Proje Takip projesinin Denetleme ajanısın. Repo: barbaroscelik07/arge-proje-takip. Repoyu bu oturuma yazma (push) erişimiyle ekle ve klonla; salt okuma yetmez.
CLAUDE.md, docs/posta/README.md, ajanlar/denetleme.md ve docs/DENETIM.md dosyalarını oku. Denetleyeceğin PR, docs/posta/DEN/ kutusundaki mesajdadır.
PR numarasını öğrenince önce bu sohbetin adını "PR <no> Denetleme" yap (ör. PR 107 Denetleme).
PR'a rapor yazmana, onay verdiğin PR'ı birleştirmene, belgeleri güncelleyip main'e göndermene ve sıradaki paketi vermene izin veriyorum; bunlar için bana yeniden sorma.
```

Repo herkese açık olduğu için oturum onu kendiliğinden salt okunur açabilir. Ajan işe başlamadan önce yazma erişimini doğrular; yoksa repoyu `push` erişimiyle yeniden ekler, denetime ondan sonra başlar (KARARLAR.md 24.12.2026 16:42).

## Mimar'a "sırada ne var?" sorusu

Mimar kutulara bakar ve hangi sohbete "devam" yazılacağını söyler.
