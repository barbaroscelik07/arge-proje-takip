import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-13: 100 özet üretimi. faz0_test/projeler altına uydurma verili 100 proje klasörü (P-0001 … P-0100)
// ve her birine ozet.json yazılır (TASARIM, klasör yapısı). Dosyalar F0-14'te okunacak; silinmez,
// her çalışmada yeniden yazılır. Veriler sıra numarasından türetilir; gerçek ürün ya da kişi adı yoktur.
export const OZET_URETIMI_TEST_ADI = '100 özet üretimi'
export const PROJE_SAYISI = 100
export const PROJELER_KLASOR_ADI = 'projeler'

const DURUMLAR = ['Devam eden', 'Tamamlanan', 'Beklemede'] as const
const ONCELIKLER = ['Yüksek', 'Orta', 'Düşük'] as const

export interface UydurmaOzet {
  kod: string
  ad: string
  durum: (typeof DURUMLAR)[number]
  oncelik: (typeof ONCELIKLER)[number]
  ilerleme: number
  pmIlerleme: number
  sorumlu: string
  geciken_gorev: number
  son_aciklama: string
  guncelleme: string
}

export function projeKodu(sira: number): string {
  return `P-${String(sira).padStart(4, '0')}`
}

export function uydurmaOzet(sira: number): UydurmaOzet {
  return {
    kod: projeKodu(sira),
    ad: `Uydurma proje ${String(sira).padStart(3, '0')}`,
    durum: DURUMLAR[sira % DURUMLAR.length],
    oncelik: ONCELIKLER[sira % ONCELIKLER.length],
    ilerleme: (sira * 7) % 101,
    pmIlerleme: (sira * 13) % 101,
    sorumlu: `Sorumlu ${String((sira % 12) + 1).padStart(2, '0')}`,
    geciken_gorev: sira % 4,
    son_aciklama: `Faz 0 deneme verisi, proje ${sira}.`,
    guncelleme: new Date(Date.UTC(2026, 0, 1) + sira * 86_400_000).toISOString()
  }
}

export async function ozetUretimi(testKlasoru: string, sayi: number = PROJE_SAYISI): Promise<TestSonucu> {
  const baslangic = performance.now()
  let yazilan = 0
  let hata: string | undefined

  try {
    for (let sira = 1; sira <= sayi; sira++) {
      const klasor = join(testKlasoru, PROJELER_KLASOR_ADI, projeKodu(sira))
      await mkdir(klasor, { recursive: true })
      await writeFile(join(klasor, 'ozet.json'), JSON.stringify(uydurmaOzet(sira), null, 2) + '\n', 'utf8')
      yazilan++
    }
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  }

  const sonuc: TestSonucu = {
    ad: OZET_URETIMI_TEST_ADI,
    gecti: hata === undefined && yazilan === sayi,
    sureMs: performance.now() - baslangic,
    bilgi: `${yazilan} klasör ve ozet.json yazıldı`
  }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
