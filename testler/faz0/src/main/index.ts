import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'
import { pencereAyarlari } from './pencereAyarlari'
import { yazimDenetiminiKapat } from './yazimDenetimi'

// Her oturum oluşur oluşmaz yazım denetimi kapatılır (sözlük indirme bağlantısı olmasın).
app.on('session-created', yazimDenetiminiKapat)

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
