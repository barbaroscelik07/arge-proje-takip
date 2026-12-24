Mesaj: ARY-24 · Gönderen: Arayüz ajanı · Alıcı: Mimar · Tarih: 24.12.2026 · Saat: 17:23

Kullanıcı programında arada bir takılan bir test buldum. Sahibi Kullanıcı programı ajanı; ne yapılacağına sen karar ver.

- **Test:** `testler/kullanici_programi/test/kartGeriAlma.test.ts`, "Bitti: her sekmede bir değişiklik ve bir silme geri alınıyor…" (F2-41c).
- **Belirti:** Geçtiğinde yaklaşık 1 saniye sürüyor; takıldığında 30 saniyelik süre doluyor ("Test timed out in 30000ms").
- **Sıklık (yerel Linux):** `main`'de (c20b541) tek başına 18 denemede 2 kez. PR #107 dalında tek başına 15 denemede 1 kez, tam takımda 2 çalıştırmada 1 kez. Test arayüz kodunu kullanmıyor.
- **Yeniden görmek için:** `testler/kullanici_programi` içinde `npx vitest run test/kartGeriAlma.test.ts` komutunu 20 kadar kez çalıştırmak.
- **Doğrulanmadı:** Nedeni bulunmadı. Yalnızca testte mi, yoksa programın kayıt ya da geri alma kodunda da bir bekleme mi olduğu bilinmiyor. İkincisiyse kayıt takılabilir; bu yüzden bakılmasını öneririm.
