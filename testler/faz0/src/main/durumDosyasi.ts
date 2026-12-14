import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-15: Durum dosyası testi. Public barbaroscelik07/arge-durum reposundaki durum.txt okunur
// (içinde yalnızca OK ya da OFF yazar; TASARIM). Programın internete bağlandığı tek istisna budur
// (KARARLAR: haftalık durum kontrolü). İnternet yoksa "erişilemedi" yazılır; hata fırlatılmaz,
// program çalışmaya devam eder. OFF görülünce kapanma bu adımda yok (Faz 7).
// F0-39: Aynı okuma Electron'un ağ işleviyle (net.fetch; Windows ara sunucu ayarını kullanır) ayrı bir
// satırda yapılır. Node.js ile okuma satırı ("Durum dosyası") kıyas için kalır. Ağ işlevi dışarıdan
// verilir; Node.js satırı fetch, Electron satırı net.fetch kullanır (main/index.ts).
export const DURUM_DOSYASI_TEST_ADI = 'Durum dosyası'
export const DURUM_DOSYASI_ELECTRON_TEST_ADI = 'Durum dosyası · Electron ağ işlevi'
export const DURUM_ADRESI = 'https://raw.githubusercontent.com/barbaroscelik07/arge-durum/main/durum.txt'
export const DURUM_ZAMAN_ASIMI_MS = 10_000

export type DurumOkumaSonucu =
  | { durum: 'OK' | 'OFF' }
  | { durum: 'erişilemedi'; neden: string }
  | { durum: 'tanınmadı'; icerik: string }

export type AgIslevi = (adres: string, ayar: RequestInit) => Promise<Response>

export async function durumOku(
  adres: string = DURUM_ADRESI,
  zamanAsimiMs: number = DURUM_ZAMAN_ASIMI_MS,
  getir: AgIslevi = fetch
): Promise<DurumOkumaSonucu> {
  let yanit: Response
  let zamanlayici: ReturnType<typeof setTimeout> | undefined
  // Zaman aşımı ayrıca sayılır; ağ işlevi iptal sinyaline uymasa da test beklemede kalmaz.
  const zamanAsimi = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => {
      const e = new Error('zaman aşımı')
      e.name = 'TimeoutError'
      reddet(e)
    }, zamanAsimiMs)
  })
  try {
    yanit = await Promise.race([getir(adres, { signal: AbortSignal.timeout(zamanAsimiMs), cache: 'no-store' }), zamanAsimi])
  } catch (e) {
    const neden = e instanceof Error && e.name === 'TimeoutError' ? `${zamanAsimiMs} ms içinde yanıt gelmedi` : e instanceof Error ? e.message : String(e)
    return { durum: 'erişilemedi', neden }
  } finally {
    clearTimeout(zamanlayici)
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
export async function durumDosyasiTesti(
  adres: string = DURUM_ADRESI,
  zamanAsimiMs: number = DURUM_ZAMAN_ASIMI_MS,
  getir: AgIslevi = fetch,
  ad: string = DURUM_DOSYASI_TEST_ADI
): Promise<TestSonucu> {
  const baslangic = performance.now()
  const okunan = await durumOku(adres, zamanAsimiMs, getir)
  const sureMs = performance.now() - baslangic

  if (okunan.durum === 'erişilemedi') {
    return { ad, gecti: false, sureMs, bilgi: 'erişilemedi', hata: okunan.neden }
  }
  if (okunan.durum !== 'tanınmadı') {
    return { ad, gecti: true, sureMs, bilgi: `içerik: ${okunan.durum}` }
  }
  return { ad, gecti: false, sureMs, bilgi: 'içerik tanınmadı', hata: `Beklenen OK ya da OFF; okunan: "${okunan.icerik}"` }
}
