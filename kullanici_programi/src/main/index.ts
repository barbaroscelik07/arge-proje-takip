import { dirname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { OLAY_KANALLARI } from '../kopru'
import { baglantiAyariniHazirla, YEREL_KOK } from './baglantiAyari'
import { kapanistaKaydet, kopruyuKur } from './kurulum'
import { OZET_YENILEME_ARALIGI_MS } from './ozetOkuyucu'
import { pencereAyarlari } from './pencereAyarlari'
import { yazimDenetiminiKapat } from './yazimDenetimi'

// F2-02: Kullanıcı programının ana süreci. Tek pencere açar.
app.on('session-created', yazimDenetiminiKapat)

// F2-04: Program klasörü: paketlenmiş programda EXE'nin klasörü, geliştirmede kullanici_programi/ klasörü.
const programKlasoru = (): string => (app.isPackaged ? dirname(process.execPath) : app.getAppPath())

// F2-04: Bağlantı ayarı dosyası yoksa ortak klasörün yolu bir kez sorulur (klasör seçme penceresi).
async function yoluSor(): Promise<string | null> {
  const secim = await dialog.showOpenDialog({ title: 'Ortak ağ klasörünü seçin', properties: ['openDirectory'] })
  return secim.canceled || secim.filePaths.length === 0 ? null : secim.filePaths[0]
}

function pencereAc(): void {
  const pencere = new BrowserWindow(pencereAyarlari(join(__dirname, '../preload/index.js')))
  pencere.once('ready-to-show', () => pencere.show())
  if (process.env.ELECTRON_RENDERER_URL) void pencere.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void pencere.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  // F2-21: Veri işlevleri ana süreçte çalışır. F2-22: Köprü hemen kurulur ve pencere hemen açılır; bağlantı ayarının
  // hazırlanması (ağ klasörünün denetimi) beklenmez. Yerel özet listesi hemen gelir; ozetler\ klasörü düzenli
  // yenilenir; açılış denetimi arkada ve sırayla.
  const baglanti = baglantiAyariniHazirla(programKlasoru(), yoluSor)
  // F2-23: Uyarıların kaynağı olan durumlar izlenir (açılışta ve düzenli); değişince arayüze bildirilir.
  const bildir = (kanal: string) => () => BrowserWindow.getAllWindows().forEach((w) => w.webContents.send(kanal))
  const kurulum = kopruyuKur(ipcMain, baglanti, YEREL_KOK, { ozetlerDegisti: bildir(OLAY_KANALLARI.ozetlerDegisti), durumDegisti: bildir(OLAY_KANALLARI.durumDegisti) })
  pencereAc()
  void kurulum.then(({ okuyucu, izleyici }) => {
    okuyucu?.baslat()
    void izleyici.denetle()
    setInterval(() => void izleyici.denetle(), OZET_YENILEME_ARALIGI_MS)
  })
  // F2-24: Kapanırken bekleyen değişiklikler kaybolmaz (bekleyen\ klasörüne yazılır); sonra program kapanır.
  let kapanisBitti = false
  app.on('before-quit', (olay) => {
    if (kapanisBitti) return
    olay.preventDefault()
    void kapanistaKaydet(kurulum, YEREL_KOK).finally(() => {
      kapanisBitti = true
      app.quit()
    })
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => app.quit())
