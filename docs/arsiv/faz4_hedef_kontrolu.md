# Faz 4 — Hedef kontrolü

Mimar, 30.12.2026 14:29. Baş tasarımcıya MIM-160 ile gönderildi. Kaynak: `docs/arsiv/faz4_yol_haritasi.md`, Denetleme raporları (PR #111 – #155), `docs/KARARLAR.md`.

1. **Faz işini yaptı mı?** Evet. Üç rapor alınıyor (Milestone şablonla birebir, Excel'de çalışan Proje Raporu, Durum PDF'i). Barbaros üçünü şirkette aldı, sorun bildirmedi (0.3.0, 30.12.2026). Gerçek Excel'de iki kusur çıktı: başlıkların düğmenin altında kalması ve listede olmayan durumun sessizce kabul edilmesi; ikisi düzeltildi, 0.4.0'da.
   14 gerçek projenin notları yerlerine, 5 projenin Milestone tarihleri görevlerine taşındı.
2. **Tasarımda olmayan bir şey eklendi mi?** Hayır. Proje listesindeki tür ve filtre, yeni kutular ve klasörün hatırlanması Barbaros'un istekleriydi, önce tasarlandı.
3. **Değişmez kararlardan biri zorlandı mı?** Hayır. Rapor bozuk ağda eski bilgiyle yazılabiliyordu (PR #150 ilk denetimi); düzeltildi, 0.4.0'da ekranda da söylenecek.
   Zamanlama bulgusu (F4-29, PR #146): Yazılırken başkası aynı alanı silerse, henüz kaydedilmemiş yarım yazı kayboluyor. Çok nadir; kaydedilmiş bilgi etkilenmiyor. Faz 7 notlarına yazıldı.
4. **Süre sapması:** Plan 14 adımdı, faz 56 adımla bitti (1 adım iptal). 24.12.2026 19:02 – 30.12.2026 14:26. 21 paketin 16'sı ilk denetimde geçti, 5'i bir kez geri döndü. Başlıca neden, gerçek projelerle denemeden gelen istekler ve Proje Raporu'nun Excel'de çalışır hale getirilmesi.
5. **Sonraki faz hedefe hizmet ediyor mu?** Evet. Faz 5'in kalanı (ikinci yedek yeri, haftalık Excel kopyası, geri aktarma) program çalışmasa da işin sürmesini sağlar. Risk: İki kişinin gerçek ağda aynı anda çalışması hâlâ denenmedi; 0.3.0 ile şimdi denenmesi önerildi.
