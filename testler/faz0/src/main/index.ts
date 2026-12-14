import { join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { KLASOR_SEC_KANALI, type KlasorSecimSonucu } from '../kopru'
import { pencereAyarlari } from './pencereAyarlari'
import { testKlasorunuHazirla } from './testKlasoru'
import { yazimDenetiminiKapat } from './yazimDenetimi'

// Her oturum oluşur oluşmaz yazım denetimi kapatılır (sözlük indirme bağlantısı olmasın).
app.on('session-created', yazimDenetiminiKapat)

// F0-06: Ağ klasörünün yolu sorulur; seçilen klasörde faz0_test alt klasörü açılır.
ipcMain.handle(KLASOR_SEC_KANALI, async (olay): Promise<KlasorSecimSonucu> => {
  const pencere = BrowserWindow.fromWebContents(olay.sender)
  const secenekler = { title: 'Ağ klasörünü seçin', properties: ['openDirectory' as const] }
  const secim = pencere ? await dialog.showOpenDialog(pencere, secenekler) : await dialog.showOpenDialog(secenekler)
  if (secim.canceled || secim.filePaths.length === 0) {
    return { durum: 'iptal' }
  }
  try {
    return { durum: 'tamam', testKlasoru: await testKlasorunuHazirla(secim.filePaths[0]) }
  } catch (hata) {
    return { durum: 'hata', mesaj: hata instanceof Error ? hata.message : String(hata) }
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

app.whenReady().then(() => {
  pencereAc()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) pencereAc()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
