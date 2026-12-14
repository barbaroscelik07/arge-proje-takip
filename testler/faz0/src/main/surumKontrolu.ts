import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-16: Sürüm kontrolü. Ağ klasöründeki faz0_test\surum\ klasörüne açılmış zip'in surum.json
// dosyası okunur ve çalışan sürümle karşılaştırılır (TASARIM, program güncelleme 3–4).
// Yeni sürümün kopyalanması F0-17'de, yeni sürüme geçiş F0-18'de.
export const SURUM_KONTROLU_TEST_ADI = 'Sürüm kontrolü'
export const SURUM_KLASOR_ADI = 'surum'

export type SurumDurumu = 'eski' | 'aynı' | 'yeni'

// "x.y.z" biçimindeki sürümü sayılara ayırır; biçim uymazsa hata verir.
function parcala(surum: string): number[] {
  if (!/^\d+\.\d+\.\d+$/.test(surum)) throw new Error(`Sürüm biçimi tanınmadı: "${surum}"`)
  return surum.split('.').map(Number)
}

// Ağdaki sürüm çalışan sürüme göre eski mi, aynı mı, yeni mi?
export function surumKarsilastir(agdaki: string, calisan: string): SurumDurumu {
  const a = parcala(agdaki)
  const c = parcala(calisan)
  for (let i = 0; i < 3; i++) {
    if (a[i] > c[i]) return 'yeni'
    if (a[i] < c[i]) return 'eski'
  }
  return 'aynı'
}

export interface SurumKontroluSonucu {
  durum: SurumDurumu
  agdaki: string
  calisan: string
}

export async function surumKontroluYap(testKlasoru: string, calisanSurum: string): Promise<SurumKontroluSonucu> {
  const icerik = JSON.parse(await readFile(join(testKlasoru, SURUM_KLASOR_ADI, 'surum.json'), 'utf8')) as { surum?: unknown }
  if (typeof icerik.surum !== 'string') throw new Error('surum.json içinde "surum" alanı yok.')
  return { durum: surumKarsilastir(icerik.surum, calisanSurum), agdaki: icerik.surum, calisan: calisanSurum }
}

const DURUM_METNI: Record<SurumDurumu, string> = {
  eski: 'ağdaki sürüm eski',
  aynı: 'sürüm aynı',
  yeni: 'yeni sürüm var'
}

export async function surumKontrolu(testKlasoru: string, calisanSurum: string): Promise<TestSonucu> {
  const baslangic = performance.now()
  try {
    const s = await surumKontroluYap(testKlasoru, calisanSurum)
    return {
      ad: SURUM_KONTROLU_TEST_ADI,
      gecti: true,
      sureMs: performance.now() - baslangic,
      bilgi: `çalışan: ${s.calisan}, ağdaki: ${s.agdaki}, ${DURUM_METNI[s.durum]}`
    }
  } catch (e) {
    const yok = (e as NodeJS.ErrnoException).code === 'ENOENT'
    return {
      ad: SURUM_KONTROLU_TEST_ADI,
      gecti: false,
      sureMs: performance.now() - baslangic,
      bilgi: yok ? 'ağda sürüm yok' : 'okunamadı',
      hata: yok ? 'faz0_test\\surum\\surum.json bulunamadı.' : e instanceof Error ? e.message : String(e)
    }
  }
}
