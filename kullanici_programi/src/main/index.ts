import { dirname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { OLAY_KANALLARI } from '../kopru'
import { baglantiAyariniHazirla, YEREL_KOK } from './baglantiAyari'
import { kapanisDenetimi, kapanistaKaydet, kopruyuKur, type KapanisSorusu } from './kurulum'
import { menuyuKaldir } from './menu'
import { OZET_YENILEME_ARALIGI_MS } from './ozetOkuyucu'
import { pencereAyarlari } from './pencereAyarlari'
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

// F2-42: Doküman için dosya seçme penceresi; program penceresine bağlı açılır.
async function dosyaSec(): Promise<string | null> {
  const pencere = BrowserWindow.getAllWindows()[0]
  const secim = await dialog.showOpenDialog(pencere, { title: 'Dosya seçin', properties: ['openFile', 'dontAddToRecent'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

// F3-19: "Excel'den aktar" ekranının "Dosya seç" ve "Klasör seç" pencereleri.
async function aktarimDosyaSec(tur: 'dosya' | 'klasor'): Promise<string[]> {
  const pencere = BrowserWindow.getAllWindows()[0]
  const secim = await dialog.showOpenDialog(
    pencere,
    tur === 'klasor'
      ? { title: 'Klasör seçin', properties: ['openDirectory', 'multiSelections', 'dontAddToRecent'] }
      : { title: 'Dosya seçin', filters: [{ name: 'Excel dosyaları', extensions: ['xlsx', 'xlsm', 'xls'] }], properties: ['openFile', 'multiSelections', 'dontAddToRecent'] }
  )
  return secim.canceled ? [] : secim.filePaths
}

// F2-24 (MIM-54): Kapanma istekleri (pencerenin çarpısı ve programın kapatılması) kapanış kaydından geçer.
let kapanmaIstegi: (olay: { preventDefault: () => void }) => void = () => undefined

function pencereAc(): BrowserWindow {
  const pencere = new BrowserWindow(pencereAyarlari(join(__dirname, '../preload/index.js')))
  pencere.on('close', (olay) => kapanmaIstegi(olay)) // pencere kayıt bitene kadar açık kalır ("Kaydediliyor…")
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
  const pencere = BrowserWindow.getAllWindows()[0]
  if (pencere?.isMinimized()) pencere.restore()
  pencere?.focus()
})

if (tekProgram) void app.whenReady().then(() => {
  // F2-21: Veri işlevleri ana süreçte çalışır. F2-22: Köprü hemen kurulur ve pencere hemen açılır; bağlantı ayarının
  // hazırlanması (ağ klasörünün denetimi) beklenmez. Yerel özet listesi hemen gelir; ozetler\ klasörü düzenli
  // yenilenir; açılış denetimi arkada ve sırayla.
  const pencere = pencereAc()
  const baglanti = baglantiAyariniHazirla(programKlasoru(), () => yoluSor(pencere))
  // F2-23: Uyarıların kaynağı olan durumlar izlenir (açılışta ve düzenli); değişince arayüze bildirilir.
  const bildir = (kanal: string) => () => BrowserWindow.getAllWindows().forEach((w) => w.webContents.send(kanal))
  const kurulum = kopruyuKur(ipcMain, baglanti, YEREL_KOK, { ozetlerDegisti: bildir(OLAY_KANALLARI.ozetlerDegisti), durumDegisti: bildir(OLAY_KANALLARI.durumDegisti) }, { dosyaSec, aktarimDosyaSec, ac: (yol) => shell.openPath(yol) })
  // F2-24: Kapanırken bekleyen değişiklikler kaybolmaz (bekleyen\ klasörüne yazılır); sonra program kapanır. MIM-54:
  // pencere çarpıyla kapatılınca da kayıt bitene kadar açık kalır ve "Kaydediliyor…" gösterir.
  let kapanisSorusu: KapanisSorusu | null | undefined
  kapanmaIstegi = kapanisDenetimi(
    () => kapanistaKaydet(kurulum, YEREL_KOK),
    () => app.quit(),
    () => kapanisSorusu?.sor() ?? null // F3-21: Excel'den aktarım sürüyorsa önce sorulur
  )
  app.on('before-quit', (olay) => kapanmaIstegi(olay))
  void kurulum.then(({ okuyucu, izleyici, kapanisSorusu: soru }) => {
    kapanisSorusu = soru
    okuyucu?.baslat()
    void izleyici.denetle()
    setInterval(() => void izleyici.denetle(), OZET_YENILEME_ARALIGI_MS)
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => app.quit())
