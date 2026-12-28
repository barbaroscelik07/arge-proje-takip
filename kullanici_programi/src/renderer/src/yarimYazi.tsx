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

// Girişin öğesi ve parçaları: birden çok kutulu girişte (ör. sayı ve birimi) hepsi tek giriştir.
function giris(kutu: HTMLElement): { grup: HTMLElement | undefined; ustu: HTMLElement; parcalar: HTMLInputElement[] } {
  const ustler: HTMLElement[] = []
  for (let x = kutu.parentElement; x !== null && ustler.length < 4; x = x.parentElement) ustler.push(x)
  const grup = ustler.find((x) => x.getAttribute('role') === 'group')
  // Miktarın "<ad>: birim" kutusu: sayı kutusu, ortak çevrelerindedir.
  const sayisi = /^(.*): birim$/.exec(kutu.getAttribute('aria-label') ?? '')?.[1]
  const ust = grup ?? (sayisi === undefined ? undefined : ustler.find((x) => [...x.querySelectorAll('input')].some((k) => k.getAttribute('aria-label') === sayisi))) ?? ustler[0]
  return { grup, ustu: ust.parentElement!, parcalar: [...ust.querySelectorAll<HTMLInputElement>(KUTULAR)] }
}
// Girişin kendisi yerine ilk kutusu: kutular giriş kapanınca ekrandan kalkar, çevresindeki öğe (ör. tablo hücresi) kalabilir.
const ilkKutu = (kutu: HTMLElement): HTMLElement => giris(kutu).parcalar[0]

// Kutunun adı ve yazısı. hataVar: kutu kapanmadı, geçersiz değerin nedenini gösteriyor.
function kutuyuOku(kutu: HTMLElement): { alan: string; metin: string; hataVar: () => boolean } {
  const { grup, ustu, parcalar } = giris(kutu)
  const yazisi = (p: HTMLInputElement): string => (p.type !== 'checkbox' ? p.value : p.checked ? (p.closest('label')?.textContent ?? '') : '')
  return {
    alan: (grup ?? parcalar[0]).getAttribute('aria-label') ?? '',
    metin: parcalar.map(yazisi).filter((m) => m.trim() !== '').join(' '),
    hataVar: () => ustu.isConnected && ustu.querySelector('[role="alert"], [aria-invalid="true"]') !== null
  }
}

// ─── Açılırken görülen hal (F3-50) ───
// Kart yenilenirken açık duran girişler ve pencereler, yenilenmeden önceki halle eşlenir; değişiklik verilirken hangi giriş ya da
// pencereden geldiğine bakılır. Yenilenmeden sonra açılanın kaydı yoktur: ekrandaki hal geçerlidir.
let cikilan: HTMLElement | null = null // odağı şu an yitiren kutu: değerini bu olayda verir
globalThis.document?.addEventListener(
  'focusout',
  (e) => {
    cikilan = e.target as HTMLElement
    queueMicrotask(() => (cikilan = null))
  },
  true
)
// Ekranda hep duran onay kutusu "açılmaz"; çoklu seçimin kutuları ise giriştir.
const kalici = (k: HTMLElement): boolean => k.matches('[type="checkbox"]') && giris(k).grup === undefined
const acikPencereleri = (alan: ParentNode | null): HTMLElement[] => [...(alan?.querySelectorAll<HTMLElement>('dialog') ?? [])]

export function acikOgeler(alan: ParentNode | null): HTMLElement[] {
  return [...new Set(acikKutular(alan).filter((k) => !kalici(k)).map(ilkKutu)), ...acikPencereleri(alan)]
}
export function verenOge(alan: HTMLElement | null): HTMLElement | null {
  const kutu = cikilan ?? document.activeElement
  if (kutu instanceof HTMLElement && alan?.contains(kutu) && kutu.matches(KUTULAR) && !pencerede(kutu)) return kalici(kutu) ? null : ilkKutu(kutu)
  return acikPencereleri(alan).at(-1) ?? null
}

// ─── Yazının alınması ───
type VermeSonucu = 'alındı' | 'alınmadı' | 'değişmedi'
let verilenler: Promise<VermeSonucu>[] | null = null // yazı alınırken verilen değişiklikler
const gosterilen = new WeakMap<HTMLElement, string>() // şeride alınmış yazı: kutu ekrandan kalkmadan yeniden istenirse ikinci şerit çıkmaz

export const yaziAliniyor = (): boolean => verilenler !== null
export const degisiklikVerildi = (sonuc: Promise<VermeSonucu>): void => void verilenler?.push(sonuc)

// Döndüğünde kutular kapanmış ya da nedenini gösteriyordur; bitti: verilen değişiklikler sonuçlandı, şeritler ekranda.
export async function yaziyiAl(alan: ParentNode | null): Promise<{ bitti: Promise<unknown> }> {
  const sonuclar: Promise<void>[] = []
  const alinan = new Set<HTMLElement>()
  for (const kutu of acikKutular(alan)) {
    const ilk = ilkKutu(kutu)
    if (alinan.has(ilk)) continue // aynı girişin öteki kutusu
    alinan.add(ilk)
    const { alan: ad, metin, hataVar } = kutuyuOku(kutu)
    const verilen: Promise<VermeSonucu>[] = (verilenler = [])
    try {
      kutu.blur()
    } finally {
      verilenler = null
    }
    if (verilen.length > 0) {
      sonuclar.push(
        Promise.all(verilen).then((s) => {
          if (s.includes('alınmadı')) seritEkle({ alan: ad, metin })
          else if (s.includes('alındı')) seritEkle({ alan: ad, metin: null })
        })
      )
    }
    await new Promise((r) => setTimeout(r, 0)) // kutu kapansın ya da nedenini göstersin
    if (verilen.length > 0 || metin === '' || gosterilen.get(ilk) === metin || !hataVar()) continue
    gosterilen.set(ilk, metin)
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
