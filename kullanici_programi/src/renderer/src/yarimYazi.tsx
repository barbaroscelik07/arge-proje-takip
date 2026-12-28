import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { UyariSeridi } from '@arge/arayuz'

// F3-42: Ekran salt okunur olurken kutuda yarım kalan yazı (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1 ve 2).
// Kutudan çıkılmış gibi davranılır: yazı geçerliyse kutu onu olağan yoldan verir (kartta degistir, listede yaz), değilse kutu
// açık kalıp nedenini gösterir ve metni şeride alınır. Verilen ama alınmayan değişikliğin metni de şeritte görünür.
// Bu, ekran salt okunur olmadan hemen önce yapılır:
// - ana süreç isteyince (yaziIstendi): ortak klasör değişmeden ve projeye Excel'den aktarım başlamadan önce,
// - ekran salt okunur olurken (useSaltOkunurGecisi): ör. proje başka bilgisayarda çöpe taşındı,
// - listede düzenlenen proje çöpe taşındığı için satırı kalkarken (Uygulama.tsx).

// ─── Açık kutu ───
const KUTULAR = 'input, textarea, select'
const pencerede = (oge: Element): boolean => oge.closest('dialog') !== null

// Alandaki açık kutular: imlecin olduğu ve geçersiz değerle açık kalmış olanlar. Pencerelerdeki kutular sayılmaz.
export function acikKutular(alan: ParentNode | null): HTMLElement[] {
  const odakta = document.activeElement
  const adaylar = [...(odakta instanceof HTMLElement && odakta.matches(KUTULAR) && alan?.contains(odakta) ? [odakta] : []), ...(alan?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? [])]
  return [...new Set(adaylar)].filter((k) => !pencerede(k))
}

// Kutunun adı ve yazısı. Birden çok parçalı girişte (ör. sayı ve birimi) parçaların yazıları birlikte alınır. hataVar: kutu
// kapanmadı, geçersiz değerin nedenini gösteriyor.
function kutuyuOku(kutu: HTMLElement): { alan: string; metin: string; hataVar: () => boolean } {
  const [ust, ustu] = [kutu.parentElement!, kutu.parentElement!.parentElement!]
  const grup = [ust, ustu].find((x) => x.getAttribute('role') === 'group')
  const parcalar = [...(grup ?? ust).querySelectorAll<HTMLInputElement>(KUTULAR)]
  const yazisi = (p: HTMLInputElement): string => (p.type !== 'checkbox' ? p.value : p.checked ? (p.closest('label')?.textContent ?? '') : '')
  const cevre = grup?.parentElement ?? ustu
  return {
    alan: (grup ?? parcalar[0]).getAttribute('aria-label') ?? '',
    metin: parcalar.map(yazisi).filter((m) => m.trim() !== '').join(' '),
    hataVar: () => cevre.isConnected && cevre.querySelector('[role="alert"], [aria-invalid="true"]') !== null
  }
}

// ─── Yazının alınması ───
let verilenler: Promise<boolean>[] | null = null // yazı alınırken verilen değişiklikler; true: alındı
const gosterilen = new WeakMap<HTMLElement, string>() // şeride alınmış yazı: kutu ekrandan kalkmadan yeniden istenirse ikinci şerit çıkmaz

export const yaziAliniyor = (): boolean => verilenler !== null
export const degisiklikVerildi = (sonuc: Promise<boolean>): void => void verilenler?.push(sonuc)

// Döndüğünde kutular kapanmış ya da nedenini gösteriyordur; bitti: verilen değişiklikler sonuçlandı, şeritler ekranda.
export async function yaziyiAl(alan: ParentNode | null): Promise<{ bitti: Promise<unknown> }> {
  const sonuclar: Promise<void>[] = []
  for (const kutu of acikKutular(alan)) {
    const { alan: ad, metin, hataVar } = kutuyuOku(kutu)
    const verilen: Promise<boolean>[] = (verilenler = [])
    try {
      kutu.blur()
    } finally {
      verilenler = null
    }
    if (verilen.length > 0) sonuclar.push(Promise.all(verilen).then((s) => seritEkle({ alan: ad, metin: s.every(Boolean) ? null : metin })))
    await new Promise((r) => setTimeout(r, 0)) // kutu kapansın ya da nedenini göstersin
    if (verilen.length > 0 || metin === '' || gosterilen.get(kutu) === metin || !hataVar()) continue
    gosterilen.set(kutu, metin)
    seritEkle({ alan: ad, metin })
  }
  return { bitti: Promise.all(sonuclar) }
}

// Ekran salt okunur olurken alandaki yazı alınana kadar düzenleme açık sayılır.
export function useSaltOkunurGecisi(duzenlemeAcik: boolean, alan: RefObject<HTMLElement>): boolean {
  const [acik, setAcik] = useState(duzenlemeAcik)
  const istenen = useRef(duzenlemeAcik)
  istenen.current = duzenlemeAcik
  useLayoutEffect(() => {
    if (duzenlemeAcik || acikKutular(alan.current).length === 0) return setAcik(duzenlemeAcik)
    void yaziyiAl(alan.current).finally(() => setAcik(istenen.current))
  }, [duzenlemeAcik])
  return duzenlemeAcik || acik
}

// ─── Şeritler ───
interface Serit {
  alan: string
  metin: string | null // kaydedilmeyen yazı; null: kaydedildi
}
const SAKLAMA = 'yarimYazi' // ortak klasör değişince ekran baştan yüklenir; şeritler kaybolmasın

let seritler: readonly Serit[] = oku()
const dinleyenler = new Set<() => void>()

function oku(): Serit[] {
  try {
    return JSON.parse(sessionStorage.getItem(SAKLAMA) ?? '[]') as Serit[]
  } catch {
    return []
  }
}
function degistir(yeni: readonly Serit[]): void {
  seritler = yeni
  try {
    sessionStorage.setItem(SAKLAMA, JSON.stringify(yeni))
  } catch {
    // saklanamadı: şerit bu ekranda yine görünür
  }
  dinleyenler.forEach((f) => f())
}
const seritEkle = (s: Serit): void => degistir([...seritler, s])
const dinle = (f: () => void): (() => void) => {
  dinleyenler.add(f)
  return () => void dinleyenler.delete(f)
}

export function YarimYaziSeritleri() {
  const liste = useSyncExternalStore(dinle, () => seritler, () => seritler)
  return (
    <>
      {liste.map((s, i) => {
        const tamam = { ad: 'Tamam', onSec: () => degistir(liste.filter((x) => x !== s)) }
        const metin = s.metin
        return metin === null ? (
          <UyariSeridi key={i} tur="bilgi" eylem={tamam}>
            Yazmakta olduğunuz "{s.alan}" alanı kaydedildi.
          </UyariSeridi>
        ) : (
          <UyariSeridi key={i} tur="uyari" eylem={[{ ad: 'Kopyala', onSec: () => void navigator.clipboard.writeText(metin).catch(() => undefined) }, tamam]}>
            <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              "{s.alan}" alanına yazdığınız "{metin}" kaydedilmedi.
            </span>
          </UyariSeridi>
        )
      })}
    </>
  )
}

// Ana süreç yazıyı istediğinde: istenen projenin kartındaki ya da (proje null) açık olan her kutu.
export function useYaziIstegi(acikProje: string | null): void {
  const proje = useRef(acikProje)
  proje.current = acikProje
  useEffect(
    () =>
      window.arge.yaziIstendi?.((istek) => {
        const al = async (): Promise<unknown> => (istek.proje === null || istek.proje === proje.current ? (await yaziyiAl(document)).bitti : undefined)
        void al().finally(() => window.arge.yaziVerildi(istek.no))
      }),
    []
  )
}
