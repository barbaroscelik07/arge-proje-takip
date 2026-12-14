import { randomBytes } from 'node:crypto'
import { open, readFile, unlink } from 'node:fs/promises'

// F0-10: Kilit dosyası. Dosya "wx" kipiyle (yalnızca yoksa oluştur) açılır; dosya zaten varsa
// işletim sistemi oluşturmayı reddeder ve kilit alınamaz. Kişi ya da bilgisayar kimliği yazılmaz.
// Süre aşımı F0-11'de eklenecek.
export interface Kilit {
  yol: string
  belirtec: string
}

// Kilidi almayı dener. Kilit başkasındaysa null döner; başka bir hata olursa hatayı fırlatır.
export async function kilitAl(yol: string): Promise<Kilit | null> {
  const belirtec = randomBytes(8).toString('hex')
  let dosya
  try {
    dosya = await open(yol, 'wx')
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EEXIST') return null
    throw e
  }
  try {
    await dosya.writeFile(JSON.stringify({ alinma: new Date().toISOString(), belirtec }) + '\n', 'utf8')
  } finally {
    await dosya.close()
  }
  return { yol, belirtec }
}

// Kilidi bırakır. Dosya bu kilide ait değilse (belirteç farklıysa) silinmez ve hata fırlatılır.
export async function kilitBirak(kilit: Kilit): Promise<void> {
  const icerik = JSON.parse(await readFile(kilit.yol, 'utf8')) as { belirtec?: string }
  if (icerik.belirtec !== kilit.belirtec) {
    throw new Error('Kilit dosyası bu kilide ait değil; silinmedi.')
  }
  await unlink(kilit.yol)
}
