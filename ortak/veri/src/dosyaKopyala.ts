import { open, rm, stat, type FileHandle } from 'node:fs/promises'
import { join } from 'node:path'
import { hataKodu, klasorAcVeyaVar } from './agIslemi'

// F2-42, F5-38: Dosyayı parça parça, yeni bir adla kopyalar (klasör yoksa açılır, üst klasörü açılmaz): "wx" ile yalnızca yoksa oluşturulur, var olan dosyaya dokunulmaz. ad(no):
// ad doluysa sırayla denenecek adlar. Kopyalama yarıda kalırsa ya da kopyanın boyutu kaynakla aynı değilse oluşan dosya silinmeye
// çalışılır ve hata fırlatılır (kendi kodları: DOSYA_DEGIL, DURDU, BOYUT_FARKLI).
const PARCA = 1024 * 1024
const hata = (kod: string): Error => Object.assign(new Error(kod), { code: kod })

export interface DosyaKopyalamaAyari {
  devam?: () => boolean // false dönerse kopyalama durur
  parcaYaz?: (hedef: FileHandle, parca: Uint8Array) => Promise<unknown> // testte değiştirilebilir
}

async function yeniDosya(klasor: string, ad: (no: number) => string): Promise<{ ad: string; dosya: FileHandle }> {
  for (let no = 1; ; no++) {
    try {
      return { ad: ad(no), dosya: await open(join(klasor, ad(no)), 'wx') }
    } catch (e) {
      if (hataKodu(e) !== 'EEXIST') throw e
    }
  }
}

export async function dosyaKopyala(kaynak: string, klasor: string, ad: (no: number) => string, { devam = () => true, parcaYaz = (d, p) => d.writeFile(p) }: DosyaKopyalamaAyari = {}): Promise<{ ad: string; boyut: number }> {
  const kaynakDosya = await open(kaynak, 'r')
  let hedef: { ad: string; dosya: FileHandle } | undefined
  try {
    if (!(await kaynakDosya.stat()).isFile()) throw hata('DOSYA_DEGIL')
    await klasorAcVeyaVar(klasor)
    if (!devam()) throw hata('DURDU')
    hedef = await yeniDosya(klasor, ad)
    const parca = Buffer.allocUnsafe(PARCA)
    let boyut = 0
    for (;;) {
      if (!devam()) throw hata('DURDU')
      const { bytesRead } = await kaynakDosya.read(parca, 0, PARCA, boyut)
      if (bytesRead === 0) break
      await parcaYaz(hedef.dosya, parca.subarray(0, bytesRead))
      boyut += bytesRead
    }
    await hedef.dosya.close() // WebDAV'da dosya kapanırken gönderilir; hata burada da çıkabilir
    if ((await stat(join(klasor, hedef.ad))).size !== boyut || (await kaynakDosya.stat()).size !== boyut) throw hata('BOYUT_FARKLI')
    return { ad: hedef.ad, boyut }
  } catch (e) {
    if (hedef !== undefined) {
      await hedef.dosya.close().catch(() => undefined)
      await rm(join(klasor, hedef.ad), { force: true }).catch(() => undefined)
    }
    throw e
  } finally {
    await kaynakDosya.close().catch(() => undefined)
  }
}
