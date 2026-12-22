import { dirname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { BAGLANTI_DURUMU_KANALI, type ArayuzBaglantiDurumu } from '../kopru'
import { baglantiAyariniHazirla, YEREL_KOK, type BaglantiDurumu } from './baglantiAyari'
import { pencereAyarlari } from './pencereAyarlari'
import { baglantisizIsleyiciler, kanallariKaydet, veriIsleyicileri } from './veriIsleyicileri'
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

let baglanti: Promise<BaglantiDurumu> | null = null

function pencereAc(): void {
  const pencere = new BrowserWindow(pencereAyarlari(join(__dirname, '../preload/index.js')))
  pencere.once('ready-to-show', () => pencere.show())
  if (process.env.ELECTRON_RENDERER_URL) void pencere.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void pencere.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(async () => {
  baglanti = baglantiAyariniHazirla(programKlasoru(), yoluSor)
  ipcMain.handle(BAGLANTI_DURUMU_KANALI, async (): Promise<ArayuzBaglantiDurumu> => (await baglanti!).durum)
  const b = await baglanti
  // F2-21: Veri işlevleri ana süreçte çalışır. Ağ yolu yoksa (girilmedi ya da ayar okunamadı) işlevler çalışmaz.
  kanallariKaydet(ipcMain, 'agYolu' in b ? veriIsleyicileri({ agYolu: b.agYolu, yerelKok: YEREL_KOK }) : baglantisizIsleyiciler())
  pencereAc()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => app.quit())
