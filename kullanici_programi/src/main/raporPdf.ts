import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BrowserWindow } from 'electron'
import type { DurumRaporuCiktisi } from '@arge/raporlar'

// F4-13: Durum Raporu'nun belgesi (HTML) gizli bir pencerede açılır, Electron'un printToPDF'iyle PDF olur. Belge veri adresi için
// büyüktür; geçici bir dosyadan açılır, iş bitince silinir. Belgede betik çalışmaz, internete çıkılmaz: yazı tipi ve logo içindedir.
export async function pdfYap({ html, yazdirma }: DurumRaporuCiktisi): Promise<Uint8Array> {
  const klasor = await mkdtemp(join(tmpdir(), 'arge-rapor-'))
  const pencere = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, contextIsolation: true, nodeIntegration: false } })
  try {
    const dosya = join(klasor, 'rapor.html')
    await writeFile(dosya, html)
    await pencere.loadFile(dosya)
    return await pencere.webContents.printToPDF(yazdirma)
  } finally {
    if (!pencere.isDestroyed()) pencere.destroy()
    await rm(klasor, { recursive: true, force: true }).catch(() => undefined)
  }
}
