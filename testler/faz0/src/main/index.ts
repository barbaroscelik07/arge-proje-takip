import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'

function pencereAc(): void {
  const pencere = new BrowserWindow({
    width: 900,
    height: 600,
    title: 'ARGE Faz 0 Test',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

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
