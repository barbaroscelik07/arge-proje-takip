import { join, relative, resolve, sep } from 'node:path'

// F2-48: Şirket ağındaki WebDAV klasörünün taklidi (yalnızca test). Gerçek dosya işlemleri geçici bir klasörde yapılır;
// "kok" altındaki işlemlerin süresi, hata kodları ve klasör listelerinin gecikmesi ayarlanır. Kök dışındaki yollar (yerel
// disk) etkilenmez. Taklit, Faz 0 ölçümlerine ve henüz doğrulanmamış olasılıklara dayanır; gerçek ağın kendisi değildir.
// Kullanım: vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
type Fs = typeof import('node:fs/promises')
type Islem = 'readdir' | 'readFile' | 'stat' | 'mkdir' | 'writeFile' | 'unlink' | 'open'
const YAZMALAR: readonly Islem[] = ['mkdir', 'writeFile', 'unlink']

interface Ayarlar {
  kok: string // '' ise taklit kapalı
  yazmaMs: number
  okumaMs: number
  yokKodu: string // olmayan dosya ya da klasör (Windows'ta ENOENT)
  varKodu: string // zaten var olan klasör (Windows'ta EEXIST)
  gecListe: boolean | number // yeni oluşan ad, gorunsun() çağrılana kadar (sayı verilirse bu kadar ms) üst klasörün listesinde yok
  hata: (islem: Islem, yol: string) => string | null // bu işlem bu kodla başarısız olur (dosya sistemine dokunulmaz)
  sonHata: (islem: Islem, yol: string) => string | null // işlem yapılır, ağ yine de bu hatayı bildirir
}
const VARSAYILAN: Ayarlar = { kok: '', yazmaMs: 0, okumaMs: 0, yokKodu: 'ENOENT', varKodu: 'EEXIST', gecListe: false, hata: () => null, sonHata: () => null }

export const webdav = {
  ayar: { ...VARSAYILAN },
  islemler: [] as { islem: Islem; yol: string; kod: string | null }[], // yol: köke göre, / ile
  gizliler: new Set<string>(),
  hayaletler: new Map<string, string[]>(), // klasör → silinmiş ama listede hâlâ görünen dosyalar (F5-33)
  kur(kok: string, ayar: Partial<Ayarlar> = {}): void {
    this.ayar = { ...VARSAYILAN, ...ayar, kok: resolve(kok) }
    this.islemler = []
    this.gizliler.clear()
    this.hayaletler.clear()
  },
  kapat(): void {
    this.ayar = { ...VARSAYILAN }
  },
  gorunsun(): void {
    this.gizliler.clear()
  }
}

const hataUret = (kod: string): Error => Object.assign(new Error(`${kod}: taklit WebDAV hatası`), { code: kod })

export function webdavTaklidi(asil: Fs): Fs {
  const sar =
    (islem: Islem) =>
    async (yol: string, ...kalan: unknown[]): Promise<unknown> => {
      const { ayar } = webdav
      const f = asil[islem] as (...a: unknown[]) => Promise<unknown>
      const tam = resolve(String(yol))
      if (ayar.kok === '' || (tam !== ayar.kok && !tam.startsWith(ayar.kok + sep))) return f(yol, ...kalan)
      const kayit = { islem, yol: relative(ayar.kok, tam).split(sep).join('/'), kod: null as string | null }
      webdav.islemler.push(kayit)
      const sure = YAZMALAR.includes(islem) ? ayar.yazmaMs : ayar.okumaMs
      if (sure > 0) await new Promise((r) => setTimeout(r, sure))
      try {
        const verilen = ayar.hata(islem, kayit.yol)
        if (verilen !== null) throw hataUret(verilen)
        const s = await f(yol, ...kalan)
        if (((YAZMALAR.includes(islem) && islem !== 'unlink') || (islem === 'open' && kalan[0] === 'wx')) && ayar.gecListe !== false) {
          webdav.gizliler.add(tam)
          if (typeof ayar.gecListe === 'number') setTimeout(() => webdav.gizliler.delete(tam), ayar.gecListe)
        }
        const sonra = ayar.sonHata(islem, kayit.yol)
        if (sonra !== null) throw hataUret(sonra)
        if (islem !== 'readdir') return s
        const liste = (s as (string | { name: string })[]).filter((x) => !webdav.gizliler.has(join(tam, typeof x === 'string' ? x : x.name)))
        const turlu = (kalan[0] as { withFileTypes?: boolean } | undefined)?.withFileTypes === true
        const varolan = new Set(liste.map((x) => (typeof x === 'string' ? x : x.name)))
        return [...liste, ...(webdav.hayaletler.get(tam) ?? []).filter((ad) => !varolan.has(ad)).map((ad) => (turlu ? { name: ad, isDirectory: () => false, isFile: () => true } : ad))]
      } catch (e) {
        let kod = (e as NodeJS.ErrnoException).code ?? 'EIO'
        if (kod === 'ENOENT') kod = ayar.yokKodu
        if (kod === 'EEXIST' && islem === 'mkdir') kod = ayar.varKodu
        kayit.kod = kod
        throw hataUret(kod)
      }
    }
  const taklit = { ...asil, readdir: sar('readdir'), readFile: sar('readFile'), stat: sar('stat'), mkdir: sar('mkdir'), writeFile: sar('writeFile'), unlink: sar('unlink'), open: sar('open') } as unknown as Fs
  return { ...taklit, default: taklit } as unknown as Fs
}
