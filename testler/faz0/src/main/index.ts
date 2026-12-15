import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, net } from 'electron'
import {
  AD_DEGISTIRME_KANALI,
  DURUM_DOSYASI_ELECTRON_KANALI,
  DURUM_DOSYASI_KANALI,
  ESZAMANLI_YAZMA_KANALI,
  KILIT_KANALI,
  KILIT_SURE_ASIMI_KANALI,
  KLASOR_SEC_KANALI,
  LISTE_OLCUMU_KANALI,
  MILESTONE_TESTI_KANALI,
  OKUMA_YAZMA_KANALI,
  OZET_OKUMA_KANALI,
  OZET_URETIMI_KANALI,
  SURUM_KONTROLU_KANALI,
  SURUM_KOPYALAMA_KANALI,
  SURUME_GECIS_KANALI,
  TANI_TESTI_KANALI,
  type KlasorSecimSonucu,
  type TestSonucu
} from '../kopru'
import { KILIT_SURE_ASIMI_TEST_ADI, kilitSureAsimiTesti } from './kilitSureAsimiTesti'
import { eszamanliYazmaTesti } from './eszamanliYazmaTesti'
import { listeOlcumu } from './listeOlcumu'
import { DURUM_ADRESI, DURUM_DOSYASI_ELECTRON_TEST_ADI, DURUM_ZAMAN_ASIMI_MS, durumDosyasiTesti } from './durumDosyasi'
import { OZET_OKUMA_TEST_ADI, ozetOkuma } from './ozetOkuma'
import { OZET_URETIMI_TEST_ADI, ozetUretimi } from './ozetUretimi'
import { SURUM_KONTROLU_TEST_ADI, surumKontrolu } from './surumKontrolu'
import { KURULUM_KOKU_WINDOWS, SURUM_KOPYALAMA_TEST_ADI, yeniSurumuKopyala } from './surumKopyalama'
import { acilistaYeniSurumeGec, surumeGecisTesti, type GecisIslemleri } from './surumeGecis'
import { milestoneTesti } from './milestoneTesti'
import { taniTesti } from './taniTesti'
import { KILIT_TEST_ADI, kilitTesti } from './kilitTesti'
import { AD_DEGISTIRME_TEST_ADI, adDegistirmeTesti } from './adDegistirmeTesti'
import { OKUMA_YAZMA_TEST_ADI, okumaYazmaTesti } from './okumaYazmaTesti'
import { pencereAyarlari } from './pencereAyarlari'
import { testKlasorunuHazirla } from './testKlasoru'
import { yazimDenetiminiKapat } from './yazimDenetimi'

// Her oturum oluşur oluşmaz yazım denetimi kapatılır (sözlük indirme bağlantısı olmasın).
app.on('session-created', yazimDenetiminiKapat)

// F0-06: Ağ klasörünün yolu sorulur; seçilen klasörde faz0_test alt klasörü açılır.
// Testler yalnızca burada kaydedilen faz0_test klasöründe çalışır.
let seciliTestKlasoru: string | null = null

ipcMain.handle(KLASOR_SEC_KANALI, async (olay): Promise<KlasorSecimSonucu> => {
  const pencere = BrowserWindow.fromWebContents(olay.sender)
  const secenekler = { title: 'Ağ klasörünü seçin', properties: ['openDirectory' as const] }
  const secim = pencere ? await dialog.showOpenDialog(pencere, secenekler) : await dialog.showOpenDialog(secenekler)
  if (secim.canceled || secim.filePaths.length === 0) {
    return { durum: 'iptal' }
  }
  try {
    seciliTestKlasoru = await testKlasorunuHazirla(secim.filePaths[0])
    return { durum: 'tamam', testKlasoru: seciliTestKlasoru }
  } catch (hata) {
    return { durum: 'hata', mesaj: hata instanceof Error ? hata.message : String(hata) }
  }
})

// F0-08: Okuma/yazma testi.
ipcMain.handle(OKUMA_YAZMA_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: OKUMA_YAZMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return okumaYazmaTesti(seciliTestKlasoru)
})

// F0-09: Ad değiştirme testi.
ipcMain.handle(AD_DEGISTIRME_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: AD_DEGISTIRME_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return adDegistirmeTesti(seciliTestKlasoru)
})

// F0-10: Kilit testi.
ipcMain.handle(KILIT_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: KILIT_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return kilitTesti(seciliTestKlasoru)
})

// F0-11: Kilit süre aşımı testi.
ipcMain.handle(KILIT_SURE_ASIMI_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: KILIT_SURE_ASIMI_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return kilitSureAsimiTesti(seciliTestKlasoru)
})

// F0-12, F0-44: Eşzamanlı yazma testi (30 artış; .dat, kilit ve revizyon numaralı dosya).
ipcMain.handle(ESZAMANLI_YAZMA_KANALI, async (): Promise<TestSonucu> => eszamanliYazmaTesti(seciliTestKlasoru))

// F0-13: 100 özet üretimi.
ipcMain.handle(OZET_URETIMI_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: OZET_URETIMI_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return ozetUretimi(seciliTestKlasoru)
})

// F0-14: 100 özet okuma süresi.
ipcMain.handle(OZET_OKUMA_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: OZET_OKUMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return ozetOkuma(seciliTestKlasoru)
})

// F0-15: Durum dosyası testi. Ağ klasörüne bağlı değildir; hata fırlatmaz.
ipcMain.handle(DURUM_DOSYASI_KANALI, async (): Promise<TestSonucu> => durumDosyasiTesti())

// F0-39: Aynı okuma Electron'un ağ işleviyle (net.fetch); Windows ara sunucu ayarı kullanılır.
ipcMain.handle(DURUM_DOSYASI_ELECTRON_KANALI, async (): Promise<TestSonucu> =>
  durumDosyasiTesti(DURUM_ADRESI, DURUM_ZAMAN_ASIMI_MS, (adres, ayar) => net.fetch(adres, ayar), DURUM_DOSYASI_ELECTRON_TEST_ADI)
)

// F0-16: Sürüm kontrolü. Çalışan sürüm package.json sürümüdür (app.getVersion).
ipcMain.handle(SURUM_KONTROLU_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: SURUM_KONTROLU_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  return surumKontrolu(seciliTestKlasoru, app.getVersion())
})

// F0-17: Yeni sürüm kopyalama. Program yalnızca Windows içindir; başka sistemde (geliştirme sırasında)
// C:\ARGE_Takip yerine ev klasöründeki ARGE_Takip kullanılır.
const kurulumKoku = process.platform === 'win32' ? KURULUM_KOKU_WINDOWS : join(homedir(), 'ARGE_Takip')
ipcMain.handle(SURUM_KOPYALAMA_KANALI, async (): Promise<TestSonucu> => {
  if (seciliTestKlasoru === null) {
    return { ad: SURUM_KOPYALAMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  // Electron ana süreçte .asar dosyalarını klasör gibi gösterir; program klasöründeki resources\app.asar
  // bu yüzden olduğu gibi kopyalanamaz ("Invalid package"). Kopyalama ve karşılaştırma süresince
  // .asar desteği kapatılır (process.noAsar), sonra eski haline getirilir.
  const oncekiNoAsar = process.noAsar
  process.noAsar = true
  try {
    return await yeniSurumuKopyala(seciliTestKlasoru, app.getVersion(), kurulumKoku)
  } finally {
    process.noAsar = oncekiNoAsar
  }
})

function pencereAc(): void {
  const pencere = new BrowserWindow(pencereAyarlari(join(__dirname, '../preload/index.js')))

  if (process.env['ELECTRON_RENDERER_URL']) {
    pencere.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    pencere.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// F0-18: Sürüme geçiş. Yeni sürüm ayrı bir işlem olarak başlatılır (bu programdan bağımsız kalır),
// sonra bu program kapanır. Program adı electron-builder productName'dir; Linux adı yalnızca geliştirme için.
const exeAdi = process.platform === 'win32' ? 'ARGE Faz 0 Test.exe' : 'arge-faz0-test'
const gecisIslemleri: GecisIslemleri = {
  baslat: (exe, klasor) => spawn(exe, [], { cwd: klasor, detached: true, stdio: 'ignore' }).unref(),
  kapat: () => app.quit()
}

// Yol 1: kopyalamadan sonra test sırasında.
ipcMain.handle(SURUME_GECIS_KANALI, async (): Promise<TestSonucu> => surumeGecisTesti(kurulumKoku, app.getVersion(), exeAdi, gecisIslemleri))

// F0-20: MILESTONE testi. Kullanıcı xlsx dosyasını seçer; çıktı C:\ARGE_Takip\faz0_cikti\ klasörüne yazılır.
ipcMain.handle(MILESTONE_TESTI_KANALI, async (olay): Promise<TestSonucu | null> => {
  const pencere = BrowserWindow.fromWebContents(olay.sender)
  const secenekler = {
    title: 'MILESTONE.xlsx dosyasını seçin',
    properties: ['openFile' as const],
    filters: [{ name: 'Excel dosyası', extensions: ['xlsx'] }]
  }
  const secim = pencere ? await dialog.showOpenDialog(pencere, secenekler) : await dialog.showOpenDialog(secenekler)
  if (secim.canceled || secim.filePaths.length === 0) return null
  return milestoneTesti(secim.filePaths[0], kurulumKoku)
})

// F0-32: Tanı testi. Ağ klasöründe faz0_test\tani\ alt klasörüne yazar; her deneme ayrı satır.
ipcMain.handle(TANI_TESTI_KANALI, async (): Promise<TestSonucu[]> => {
  if (seciliTestKlasoru === null) {
    return [{ ad: 'Tanı', gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }]
  }
  return taniTesti(seciliTestKlasoru)
})

// F0-46: Liste ölçümü. faz0_test\liste\ klasöründe 100 .dat dosyası; liste 3 kez alınır, her ölçüm ayrı satır.
ipcMain.handle(LISTE_OLCUMU_KANALI, async (): Promise<TestSonucu[]> => {
  if (seciliTestKlasoru === null) {
    return [{ ad: 'Liste ölçümü', gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }]
  }
  return listeOlcumu(seciliTestKlasoru)
})

app.whenReady().then(async () => {
  // Yol 2: eski sürüm açıldıysa pencere açılmadan yeni sürüme geçilir. Kontrol hata verirse program normal açılır.
  try {
    if (await acilistaYeniSurumeGec(kurulumKoku, app.getVersion(), exeAdi, gecisIslemleri)) return
  } catch {
    // Yeni sürüm aranamadıysa bu sürümle devam edilir.
  }
  pencereAc()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
