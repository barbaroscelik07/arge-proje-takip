import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { surumKarsilastir } from './surumKontrolu'

// F0-18: Sürüme geçiş (TASARIM, program güncelleme 4). İki yol:
// 1) Yeni sürüm kopyalandıktan sonra program yeni sürüm klasöründeki programı başlatır ve kendisi kapanır.
// 2) Eski sürüm sonradan açılırsa, pencere açılmadan önce yeni sürümün klasörünü bulur ve onu başlatır.
// Sürüm klasörleri C:\ARGE_Takip\v<sürüm>\ (F0-17). ".kopyalaniyor_" ile biten yarım kopyalar ve
// içinde program dosyası olmayan klasörler atlanır.
export const SURUME_GECIS_TEST_ADI = 'Sürüme geçiş'
export const GECIS_BEKLEMESI_MS = 3_000

export interface YeniSurum {
  surum: string
  klasor: string
  exe: string
}

export interface GecisIslemleri {
  baslat: (exe: string, klasor: string) => void
  kapat: () => void
}

async function dosyaVar(yol: string): Promise<boolean> {
  try {
    return (await stat(yol)).isFile()
  } catch {
    return false
  }
}

// Kurulum kökünde, çalışan sürümden yeni ve tamamlanmış sürüm klasörlerinin en yenisini bulur.
export async function enYeniSurumKlasoru(kurulumKoku: string, calisanSurum: string, exeAdi: string): Promise<YeniSurum | null> {
  let girdiler
  try {
    girdiler = await readdir(kurulumKoku, { withFileTypes: true })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw e
  }
  let enYeni: YeniSurum | null = null
  for (const girdi of girdiler) {
    const eslesme = /^v(\d+\.\d+\.\d+)$/.exec(girdi.name)
    if (!girdi.isDirectory() || !eslesme) continue
    const surum = eslesme[1]
    if (surumKarsilastir(surum, calisanSurum) !== 'yeni') continue
    if (enYeni !== null && surumKarsilastir(surum, enYeni.surum) !== 'yeni') continue
    const klasor = join(kurulumKoku, girdi.name)
    const exe = join(klasor, exeAdi)
    if (!(await dosyaVar(exe))) continue
    enYeni = { surum, klasor, exe }
  }
  return enYeni
}

// Yol 2: açılışta yeni sürüm varsa onu başlatır ve bu programı kapatır. Geçildiyse true döner.
export async function acilistaYeniSurumeGec(
  kurulumKoku: string,
  calisanSurum: string,
  exeAdi: string,
  islemler: GecisIslemleri
): Promise<boolean> {
  const yeni = await enYeniSurumKlasoru(kurulumKoku, calisanSurum, exeAdi)
  if (yeni === null) return false
  islemler.baslat(yeni.exe, yeni.klasor)
  islemler.kapat()
  return true
}

// Yol 1: test sırasında (kopyalamadan sonra) yeni sürüm varsa sonucu yazar; bekleme süresi sonra
// yeni sürümü başlatıp bu programı kapatır, böylece sonuç listede kısa bir süre görünür.
export async function surumeGecisTesti(
  kurulumKoku: string,
  calisanSurum: string,
  exeAdi: string,
  islemler: GecisIslemleri,
  beklemeMs: number = GECIS_BEKLEMESI_MS
): Promise<TestSonucu> {
  const baslangic = performance.now()
  try {
    const yeni = await enYeniSurumKlasoru(kurulumKoku, calisanSurum, exeAdi)
    if (yeni === null) {
      return { ad: SURUME_GECIS_TEST_ADI, gecti: true, sureMs: performance.now() - baslangic, bilgi: 'geçilecek yeni sürüm yok' }
    }
    setTimeout(() => {
      islemler.baslat(yeni.exe, yeni.klasor)
      islemler.kapat()
    }, beklemeMs)
    return {
      ad: SURUME_GECIS_TEST_ADI,
      gecti: true,
      sureMs: performance.now() - baslangic,
      bilgi: `v${yeni.surum} başlatılıyor; bu program ${Math.round(beklemeMs / 1000)} saniye içinde kapanacak`
    }
  } catch (e) {
    return { ad: SURUME_GECIS_TEST_ADI, gecti: false, sureMs: performance.now() - baslangic, hata: e instanceof Error ? e.message : String(e) }
  }
}
