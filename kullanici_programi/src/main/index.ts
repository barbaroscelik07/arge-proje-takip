import { dirname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { OLAY_KANALLARI, SAYFA_KANALI, type YaziIstegi } from '../kopru'
import { ayariDegistir, baglantiAyariniHazirla, kayitliAgYolu, YEREL_KOK } from './baglantiAyari'
import { kapanisDenetimi, kapanistaKaydet, kapanistanOnce, kopruyuKur, oturumKapaniyor, sayfaKapisi, type KopruBildirimleri, type Kurulum } from './kurulum'
import { klasoruDegistir } from './klasorDegistirme'
import { KlasorSoruKutusu, type KlasorSecici } from './klasorSecimi'
import { menuyuKaldir } from './menu'
import { OZET_YENILEME_ARALIGI_MS } from './ozetOkuyucu'
import { pencereAyarlari } from './pencereAyarlari'
import { pdfYap } from './raporPdf'
import type { SistemIslevleri } from './veriIsleyicileri'
import { yazimDenetiminiKapat } from './yazimDenetimi'

// F2-02: Kullanıcı programının ana süreci. Tek pencere açar.
app.on('session-created', yazimDenetiminiKapat)
menuyuKaldir()

// F2-04: Program klasörü: paketlenmiş programda EXE'nin klasörü, geliştirmede kullanici_programi/ klasörü.
const programKlasoru = (): string => (app.isPackaged ? dirname(process.execPath) : app.getAppPath())

// F2-04: Bağlantı ayarı dosyası yoksa ortak klasörün yolu bir kez sorulur (klasör seçme penceresi). F2-48: Soru program
// penceresine bağlı açılır; bağlı olmayınca pencerenin arkasında kalıyordu ve veri işlemleri kullanıcı görmeden bekliyordu.
async function yoluSor(pencere: BrowserWindow): Promise<string | null> {
  if (!pencere.isVisible()) await new Promise<void>((r) => pencere.once('show', () => r()))
  const secim = await dialog.showOpenDialog(pencere, { title: 'Ortak ağ klasörünü seçin', properties: ['openDirectory'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

// F4-12: Raporun kaydedileceği klasör.
async function raporKlasoruSec(pencere: BrowserWindow, baslangic: string): Promise<string | null> {
  const secim = await dialog.showOpenDialog(pencere, { title: 'Raporun kaydedileceği klasörü seçin', defaultPath: baslangic, properties: ['openDirectory', 'createDirectory', 'dontAddToRecent'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

// F5-37: İkinci yedek yeri.
async function yedekYeriSor(pencere: BrowserWindow): Promise<string | null> {
  const secim = await dialog.showOpenDialog(pencere, { title: 'İkinci yedek yerini seçin', properties: ['openDirectory', 'createDirectory', 'dontAddToRecent'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

// F2-42: Doküman için dosya seçme penceresi; program penceresine bağlı açılır.
async function dosyaSec(pencere: BrowserWindow): Promise<string | null> {
  const secim = await dialog.showOpenDialog(pencere, { title: 'Dosya seçin', properties: ['openFile', 'dontAddToRecent'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

// F3-19: "Excel'den aktar" ekranının "Dosya seç" ve "Klasör seç" pencereleri.
async function aktarimDosyaSec(pencere: BrowserWindow, tur: 'dosya' | 'klasor'): Promise<string[]> {
  const secim = await dialog.showOpenDialog(
    pencere,
    tur === 'klasor'
      ? { title: 'Klasör seçin', properties: ['openDirectory', 'multiSelections', 'dontAddToRecent'] }
      : { title: 'Dosya seçin', filters: [{ name: 'Excel dosyaları', extensions: ['xlsx', 'xlsm', 'xls'] }], properties: ['openFile', 'multiSelections', 'dontAddToRecent'] }
  )
  return secim.canceled ? [] : secim.filePaths
}

// F2-24 (MIM-54): Kapanma istekleri (pencerenin çarpısı ve programın kapatılması) kapanış kaydından geçer.
let kapanmaIstegi: (olay: { preventDefault: () => void }, oturum?: boolean) => void = () => undefined

// Program penceresi. F4-13: Rapor basılırken ayrıca gizli bir pencere vardır; bildirimler ve sorular yalnızca buraya gider.
let programPenceresi: BrowserWindow | null = null

function pencereAc(): BrowserWindow {
  const pencere = (programPenceresi = new BrowserWindow(pencereAyarlari(join(__dirname, '../preload/index.js'))))
  pencere.on('close', (olay) => kapanmaIstegi(olay)) // pencere kayıt bitene kadar açık kalır ("Kaydediliyor…")
  pencere.on('session-end', () => kapanmaIstegi({ preventDefault: () => undefined }, true)) // F3-51: Windows oturumu kapanıyor
  pencere.once('ready-to-show', () => pencere.show())
  if (process.env.ELECTRON_RENDERER_URL) void pencere.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void pencere.loadFile(join(__dirname, '../renderer/index.html'))
  return pencere
}

// F2-63: Program bir bilgisayarda bir kez çalışır. İkinci kez başlatılınca (ör. pencere gecikince yeniden çift tıklama)
// yeni pencere açılmaz, açık olan öne gelir. Yoksa iki pencere üst üste durur, biri kapatılınca altından öteki çıkar;
// ayrıca iki program birbirinin değişikliğini başkasınınki sanar.
const tekProgram = app.requestSingleInstanceLock()
if (!tekProgram) app.quit()
app.on('second-instance', () => {
  if (programPenceresi?.isDestroyed()) return
  if (programPenceresi?.isMinimized()) programPenceresi.restore()
  programPenceresi?.focus()
})

if (tekProgram) void app.whenReady().then(() => {
  // F2-21: Veri işlevleri ana süreçte çalışır. F2-22: Köprü hemen kurulur ve pencere hemen açılır; bağlantı ayarının
  // hazırlanması (ağ klasörünün denetimi) beklenmez. Yerel özet listesi hemen gelir; ozetler\ klasörü düzenli
  // yenilenir; açılış denetimi arkada ve sırayla.
  const pencere = pencereAc()
  const pencereler = (): BrowserWindow[] => BrowserWindow.getAllWindows().filter((w) => w.id === pencere.id)
  const bildir = (kanal: string) => () => pencereler().forEach((w) => w.webContents.send(kanal))
  const klasorSorusu = new KlasorSoruKutusu(bildir(OLAY_KANALLARI.klasorSorusuDegisti)) // F4-39
  const ayardakiYol = kayitliAgYolu(programKlasoru(), YEREL_KOK) // F4-16: açılıştaki liste ağ denetimini beklemez
  const secici: KlasorSecici = { yoluSor: () => yoluSor(pencere), kutu: klasorSorusu }
  const baglanti = baglantiAyariniHazirla(programKlasoru(), YEREL_KOK, secici)
  // F4-40: Kullanılan yol; bağlantı hazırlanana kadar ayardaki.
  let agYolu: string | null = null
  void ayardakiYol.then((yol) => (agYolu ??= yol))
  void baglanti.then((b) => 'agYolu' in b && (agYolu = b.agYolu))
  let yenidenAc = false
  // F4-16: Başka bir ortak klasöre geçilince ekran baştan yüklenir; eski sayfanın istekleri yanıtsız kalır.
  const kapi = sayfaKapisi()
  ipcMain.on(SAYFA_KANALI, (olay) => void (olay.returnValue = kapi.sayfa()))
  // F3-43: Ekran yanıt veriyorsa yüklemeyi kendisi yapar: açık pencere varsa kapanmasını bekler.
  const klasorDegisti: KopruBildirimleri['klasorDegisti'] = ({ ekranHazir, yazilamiyor }) => {
    kapi.ilerlet()
    pencereler().forEach((w) => (ekranHazir ? w.webContents.send(OLAY_KANALLARI.klasorDegisti, yazilamiyor) : w.webContents.reload()))
  }
  const yaziIstendi = (istek: YaziIstegi): void => pencereler().forEach((w) => w.webContents.send(OLAY_KANALLARI.yaziIstendi, istek)) // F3-42
  const bildirimler: KopruBildirimleri = { ozetlerDegisti: bildir(OLAY_KANALLARI.ozetlerDegisti), durumDegisti: bildir(OLAY_KANALLARI.durumDegisti), klasorDegisti, yaziIstendi, raporDegisti: bildir(OLAY_KANALLARI.raporDegisti) }
  const sistem: SistemIslevleri = {
    dosyaSec: () => dosyaSec(pencere),
    aktarimDosyaSec: (tur) => aktarimDosyaSec(pencere, tur),
    ac: (yol) => shell.openPath(yol),
    tarayicidaAc: (adres) => shell.openExternal(adres),
    rapor: { belgeler: () => app.getPath('documents'), klasorSec: (baslangic) => raporKlasoruSec(pencere, baslangic), pdfYap, kaynakKlasoru: join(__dirname, 'kaynaklar') }, // F4-12
    yedekYeri: { yoluSor: () => yedekYeriSor(pencere) },
    ortakKlasor: {
      yol: async () => (await ayardakiYol, agYolu),
      degistir: (bekleyenSayisi) =>
        klasoruDegistir({
          simdiki: agYolu,
          secici,
          bekleyenSayisi,
          sakla: (karar) => ayariDegistir(programKlasoru(), YEREL_KOK, karar),
          yenidenAc: () => {
            yenidenAc = true
            app.quit()
          }
        })
    }
  }
  const kurulum = kopruyuKur(kapi.ipc(ipcMain), baglanti, YEREL_KOK, bildirimler, sistem, ayardakiYol, klasorSorusu)
  // F2-24: Kapanırken bekleyen değişiklikler kaybolmaz (bekleyen\ klasörüne yazılır); sonra program kapanır. MIM-54:
  // pencere çarpıyla kapatılınca da kayıt bitene kadar açık kalır ve "Kaydediliyor…" gösterir.
  let acik: Kurulum | null = null
  kapanmaIstegi = kapanisDenetimi(
    (oturum) => (oturum ? kapanistaKaydet(kurulum, YEREL_KOK, 0, undefined, 0) : kapanistaKaydet(kurulum, YEREL_KOK)), // F3-51: oturum kapanırken ağ beklenmez, hepsi bu bilgisayara yazılır
    () => {
      if (yenidenAc) app.relaunch() // F4-40: program kapanınca yeni klasörle açılır
      app.quit()
    },
    (oturum) => (acik === null ? null : oturum ? oturumKapaniyor(acik) : kapanistanOnce(acik)) // F3-21, F3-51
  )
  app.on('before-quit', (olay) => kapanmaIstegi(olay))
  void kurulum.then((k) => {
    acik = k
    k.baslat?.()
    void k.izleyici.denetle()
    setInterval(() => void k.izleyici.denetle(), OZET_YENILEME_ARALIGI_MS)
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => app.quit())
