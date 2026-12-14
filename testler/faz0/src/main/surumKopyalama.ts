import { createHash, randomBytes } from 'node:crypto'
import { cp, mkdir, readFile, readdir, rename, rm, stat } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { SURUM_KLASOR_ADI, surumKontroluYap } from './surumKontrolu'

// F0-17: Yeni sürüm kopyalama. Ağdaki sürüm çalışan sürümden yeniyse faz0_test\surum\ klasörü
// C:\ARGE_Takip\ altında sürüm numaralı ayrı bir klasöre (v<sürüm>, F0-24'teki gibi) kopyalanır
// (TASARIM, program güncelleme 4). Kopya önce geçici bir ada yapılır, bitince asıl ada çevrilir;
// böylece yarım kalmış bir kopya bitmiş sürüm sanılmaz. Yeni sürüme geçiş F0-18'de.
export const SURUM_KOPYALAMA_TEST_ADI = 'Yeni sürüm kopyalama'
export const KURULUM_KOKU_WINDOWS = 'C:\\ARGE_Takip'

export function surumKlasoruAdi(surum: string): string {
  return `v${surum}`
}

// Klasördeki bütün dosyaları (alt klasörlerle) göreli yollarıyla listeler.
async function dosyalariListele(kok: string, klasor: string = kok): Promise<string[]> {
  const sonuc: string[] = []
  for (const girdi of await readdir(klasor, { withFileTypes: true })) {
    const yol = join(klasor, girdi.name)
    if (girdi.isDirectory()) sonuc.push(...(await dosyalariListele(kok, yol)))
    else sonuc.push(relative(kok, yol))
  }
  return sonuc.sort()
}

async function ozet(yol: string): Promise<string> {
  return createHash('sha256').update(await readFile(yol)).digest('hex')
}

// İki klasör aynı dosyaları (ad, boyut ve içerik olarak) içeriyor mu?
export async function klasorlerAyni(a: string, b: string): Promise<{ ayni: boolean; dosyaSayisi: number; fark?: string }> {
  const aDosyalari = await dosyalariListele(a)
  const bDosyalari = await dosyalariListele(b)
  const eksik = aDosyalari.find((d) => !bDosyalari.includes(d))
  if (eksik) return { ayni: false, dosyaSayisi: aDosyalari.length, fark: `Kopyada eksik dosya: ${eksik}` }
  const fazla = bDosyalari.find((d) => !aDosyalari.includes(d))
  if (fazla) return { ayni: false, dosyaSayisi: aDosyalari.length, fark: `Kopyada fazla dosya: ${fazla}` }
  for (const d of aDosyalari) {
    if ((await stat(join(a, d))).size !== (await stat(join(b, d))).size || (await ozet(join(a, d))) !== (await ozet(join(b, d)))) {
      return { ayni: false, dosyaSayisi: aDosyalari.length, fark: `İçeriği farklı dosya: ${d}` }
    }
  }
  return { ayni: true, dosyaSayisi: aDosyalari.length }
}

export async function yeniSurumuKopyala(testKlasoru: string, calisanSurum: string, kurulumKoku: string): Promise<TestSonucu> {
  const baslangic = performance.now()
  const sonuc = (gecti: boolean, bilgi: string, hata?: string): TestSonucu => {
    const s: TestSonucu = { ad: SURUM_KOPYALAMA_TEST_ADI, gecti, sureMs: performance.now() - baslangic, bilgi }
    if (hata !== undefined) s.hata = hata
    return s
  }

  let kontrol
  try {
    kontrol = await surumKontroluYap(testKlasoru, calisanSurum)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return sonuc(false, 'ağda sürüm yok', 'faz0_test\\surum\\surum.json bulunamadı.')
    return sonuc(false, 'okunamadı', e instanceof Error ? e.message : String(e))
  }
  if (kontrol.durum !== 'yeni') {
    return sonuc(true, `yeni sürüm yok (çalışan: ${kontrol.calisan}, ağdaki: ${kontrol.agdaki}); kopyalanmadı`)
  }

  const kaynak = join(testKlasoru, SURUM_KLASOR_ADI)
  const ad = surumKlasoruAdi(kontrol.agdaki)
  const hedef = join(kurulumKoku, ad)
  let zatenVardi = false
  try {
    try {
      await stat(hedef)
      zatenVardi = true
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
    }
    if (!zatenVardi) {
      await mkdir(kurulumKoku, { recursive: true })
      const gecici = join(kurulumKoku, `${ad}.kopyalaniyor_${randomBytes(6).toString('hex')}`)
      try {
        await cp(kaynak, gecici, { recursive: true, errorOnExist: true, force: false })
        await rename(gecici, hedef)
      } catch (e) {
        await rm(gecici, { recursive: true, force: true })
        throw e
      }
    }
    const karsilastirma = await klasorlerAyni(kaynak, hedef)
    if (!karsilastirma.ayni) return sonuc(false, `${ad} klasörü kaynakla aynı değil`, karsilastirma.fark)
    const ne = zatenVardi ? 'zaten vardı' : `${karsilastirma.dosyaSayisi} dosya kopyalandı`
    return sonuc(true, `${ad}: ${ne}, kaynakla aynı`)
  } catch (e) {
    return sonuc(false, 'kopyalanamadı', e instanceof Error ? e.message : String(e))
  }
}
