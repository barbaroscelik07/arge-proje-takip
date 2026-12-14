import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-15: Durum dosyası testi. Public barbaroscelik07/arge-durum reposundaki durum.txt okunur
// (içinde yalnızca OK ya da OFF yazar; TASARIM). Programın internete bağlandığı tek istisna budur
// (KARARLAR: haftalık durum kontrolü). İnternet yoksa "erişilemedi" yazılır; hata fırlatılmaz,
// program çalışmaya devam eder. OFF görülünce kapanma bu adımda yok (Faz 7).
export const DURUM_DOSYASI_TEST_ADI = 'Durum dosyası'
export const DURUM_ADRESI = 'https://raw.githubusercontent.com/barbaroscelik07/arge-durum/main/durum.txt'
export const DURUM_ZAMAN_ASIMI_MS = 10_000

export type DurumOkumaSonucu =
  | { durum: 'OK' | 'OFF' }
  | { durum: 'erişilemedi'; neden: string }
  | { durum: 'tanınmadı'; icerik: string }

export async function durumOku(adres: string = DURUM_ADRESI, zamanAsimiMs: number = DURUM_ZAMAN_ASIMI_MS): Promise<DurumOkumaSonucu> {
  let yanit: Response
  try {
    yanit = await fetch(adres, { signal: AbortSignal.timeout(zamanAsimiMs), cache: 'no-store' })
  } catch (e) {
    const neden = e instanceof Error && e.name === 'TimeoutError' ? `${zamanAsimiMs} ms içinde yanıt gelmedi` : e instanceof Error ? e.message : String(e)
    return { durum: 'erişilemedi', neden }
  }
  if (!yanit.ok) {
    return { durum: 'erişilemedi', neden: `HTTP ${yanit.status}` }
  }
  let icerik: string
  try {
    icerik = (await yanit.text()).trim()
  } catch (e) {
    return { durum: 'erişilemedi', neden: e instanceof Error ? e.message : String(e) }
  }
  if (icerik === 'OK' || icerik === 'OFF') return { durum: icerik }
  return { durum: 'tanınmadı', icerik: icerik.slice(0, 40) }
}

// Geçti: içerik OK ya da OFF okundu. Erişilemezse ya da içerik tanınmazsa test kalır,
// ama hata fırlatılmaz ve sıradaki testler çalışmaya devam eder.
export async function durumDosyasiTesti(adres: string = DURUM_ADRESI, zamanAsimiMs: number = DURUM_ZAMAN_ASIMI_MS): Promise<TestSonucu> {
  const baslangic = performance.now()
  const okunan = await durumOku(adres, zamanAsimiMs)
  const sureMs = performance.now() - baslangic

  if (okunan.durum === 'erişilemedi') {
    return { ad: DURUM_DOSYASI_TEST_ADI, gecti: false, sureMs, bilgi: 'erişilemedi', hata: okunan.neden }
  }
  if (okunan.durum !== 'tanınmadı') {
    return { ad: DURUM_DOSYASI_TEST_ADI, gecti: true, sureMs, bilgi: `içerik: ${okunan.durum}` }
  }
  return { ad: DURUM_DOSYASI_TEST_ADI, gecti: false, sureMs, bilgi: 'içerik tanınmadı', hata: `Beklenen OK ya da OFF; okunan: "${okunan.icerik}"` }
}
