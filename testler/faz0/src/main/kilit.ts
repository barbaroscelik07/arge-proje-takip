import { randomBytes } from 'node:crypto'
import { open, readFile, rename, stat, unlink } from 'node:fs/promises'

// F0-10: Kilit dosyası. Dosya "wx" kipiyle (yalnızca yoksa oluştur) açılır; dosya zaten varsa
// işletim sistemi oluşturmayı reddeder ve kilit alınamaz. Kişi ya da bilgisayar kimliği yazılmaz.
// F0-11: Takılı kalan kilit, alınma zamanından bu yana süre aşımı geçince düşer.
export interface Kilit {
  yol: string
  belirtec: string
}

// Kilit en fazla birkaç saniye tutulur (TASARIM, kayıt akışı); süre aşımı bunun çok üstünde tutuldu.
export const KILIT_SURE_ASIMI_MS = 30_000

function hataKodu(e: unknown): string | undefined {
  return (e as NodeJS.ErrnoException).code
}

// F0-12: Windows'ta silinmekte olan bir kilit dosyası kısa bir an EPERM/EBUSY verebilir (doğrulanmadı); bu durum
// "kilit başkasında" sayılır ve kilit alınamaz (çağıran yeniden dener).
const MESGUL_KODLARI = new Set(['EEXIST', 'EPERM', 'EBUSY'])

async function olusturmayiDene(yol: string): Promise<Kilit | null> {
  const belirtec = randomBytes(8).toString('hex')
  let dosya
  try {
    dosya = await open(yol, 'wx')
  } catch (e) {
    if (MESGUL_KODLARI.has(hataKodu(e) ?? '')) return null
    throw e
  }
  try {
    await dosya.writeFile(JSON.stringify({ alinma: new Date().toISOString(), belirtec }) + '\n', 'utf8')
  } finally {
    await dosya.close()
  }
  return { yol, belirtec }
}

// Kilidin alınma zamanı: dosyadaki "alinma" alanı; okunamıyorsa dosyanın değişme zamanı.
async function alinmaZamani(yol: string, icerik: string): Promise<number> {
  try {
    const zaman = Date.parse((JSON.parse(icerik) as { alinma?: string }).alinma ?? '')
    if (!Number.isNaN(zaman)) return zaman
  } catch {
    // İçerik yarım ya da bozuksa dosya zamanına bakılır.
  }
  return (await stat(yol)).mtimeMs
}

// Süresi geçmiş kilidi düşürür. "gecmedi": kilit başkasında ve süresi geçmemiş; "yok": kilit bu arada kalkmış;
// "dusuruldu": süresi geçen kilit bu çağrıda düşürüldü (F0-45: sayılır).
// Kilit önce benzersiz bir ada taşınır ve içeriği okunan eski kilitle karşılaştırılır; böylece
// bu arada başka bir programın yeni aldığı kilit silinmez.
async function suresiGectiyseDusur(yol: string, sureAsimiMs: number, simdi: number): Promise<'gecmedi' | 'yok' | 'dusuruldu'> {
  let icerik: string
  try {
    icerik = await readFile(yol, 'utf8')
    if (simdi - (await alinmaZamani(yol, icerik)) <= sureAsimiMs) return 'gecmedi'
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return 'yok'
    if (MESGUL_KODLARI.has(hataKodu(e) ?? '')) return 'gecmedi'
    throw e
  }

  const kenara = `${yol}.dusen_${randomBytes(6).toString('hex')}`
  try {
    await rename(yol, kenara)
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return 'yok'
    throw e
  }
  if ((await readFile(kenara, 'utf8')) === icerik) {
    await unlink(kenara)
    return 'dusuruldu'
  }
  // Taşınan dosya eski kilit değil; başka bir program bu arada kilidi almış. Yerine geri konur.
  await rename(kenara, yol)
  return 'gecmedi'
}

// Kilidi almayı dener. Kilit başkasındaysa ve süresi geçmemişse null döner; başka bir hata olursa hatayı fırlatır.
// F0-45: Süresi geçen kilit düşürülürse "dusurulunce" çağrılır (eşzamanlı yazma testi sayar).
export async function kilitAl(yol: string, sureAsimiMs: number = KILIT_SURE_ASIMI_MS, dusurulunce?: () => void): Promise<Kilit | null> {
  const kilit = await olusturmayiDene(yol)
  if (kilit !== null) return kilit
  const durum = await suresiGectiyseDusur(yol, sureAsimiMs, Date.now())
  if (durum === 'gecmedi') return null
  if (durum === 'dusuruldu') dusurulunce?.()
  return olusturmayiDene(yol)
}

// Kilidi bırakır. Dosya bu kilide ait değilse (belirteç farklıysa) silinmez ve hata fırlatılır.
export async function kilitBirak(kilit: Kilit): Promise<void> {
  const icerik = JSON.parse(await readFile(kilit.yol, 'utf8')) as { belirtec?: string }
  if (icerik.belirtec !== kilit.belirtec) {
    throw new Error('Kilit dosyası bu kilide ait değil; silinmedi.')
  }
  await unlink(kilit.yol)
}
