import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { OnayPenceresi, UyariSeridi } from '@arge/arayuz'
import type { SaklananYazi } from '../../kopru'
import { duzenlenenSatir } from './ProjelerTablosu'

// F3-42: Ekran salt okunur olurken kutuda yarım kalan yazı (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1 ve 2).
// Kutudan çıkılmış gibi davranılır: yazı geçerliyse kutu onu olağan yoldan verir (kartta degistir, listede yaz), değilse kutu
// açık kalıp nedenini gösterir ve metni şeride alınır. Verilen ama alınmayan değişikliğin metni de şeritte görünür.
// Bu, ekran salt okunur olmadan hemen önce yapılır:
// - ana süreç isteyince (yaziIstendi): ortak klasör değişmeden ve projeye Excel'den aktarım başlamadan önce,
// - ekran salt okunur olurken (useSaltOkunurGecisi): ör. proje başka bilgisayarda çöpe taşındı,
// - listede düzenlenen proje çöpe taşındığı için satırı kalkarken (Uygulama.tsx),
// - program kapatılırken (F3-51; aynı bölüm 4). İçine bir şey yazılmış açık pencere varsa önce sorulur.
// Kaydedilmeyen metin, "Tamam"a basılana kadar bu bilgisayarda da saklanır; sonraki açılışta projenin adıyla görünür.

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

// Kutunun projesi: kartta kartın adı, listede satırınki.
const projesi = (oge: Element): string | undefined => oge.closest<HTMLElement>('[data-proje]')?.dataset.proje ?? (oge.closest('tbody') === null ? undefined : duzenlenenSatir()?.ad)

// Kutunun adı ve yazısı. hataVar: kutu kapanmadı, geçersiz değerin nedenini gösteriyor.
function kutuyuOku(kutu: HTMLElement): { alan: string; metin: string; proje?: string; hataVar: () => boolean } {
  const { grup, ustu, parcalar } = giris(kutu)
  const yazisi = (p: HTMLInputElement): string => (p.type !== 'checkbox' ? p.value : p.checked ? (p.closest('label')?.textContent ?? '') : '')
  return {
    alan: (grup ?? parcalar[0]).getAttribute('aria-label') ?? '',
    metin: parcalar.map(yazisi).filter((m) => m.trim() !== '').join(' '),
    proje: projesi(kutu),
    hataVar: () => ustu.isConnected && ustu.querySelector('[role="alert"], [aria-invalid="true"]') !== null
  }
}

// ─── Açılırken görülen hal (F3-50) ───
// Kart yenilenirken açık duran girişler ve pencereler, yenilenmeden önceki halle eşlenir; değişiklik verilirken hangi giriş ya da
// pencereden geldiğine bakılır. Yenilenmeden sonra açılanın kaydı yoktur: ekrandaki hal geçerlidir.
// Odağı şu an yitiren kutu: değerini bu olayda verir. Olayın ilk dinleyicisinde yazılır, React'inkinden sonra gelen son
// dinleyicisinde silinir. Mikro görevle silinmez: kullanıcı çıkınca tarayıcı onu React'in onBlur'undan önce çalıştırır.
let cikilan: HTMLElement | null = null
globalThis.window?.addEventListener('focusout', (e) => (cikilan = e.target as HTMLElement), true)
globalThis.window?.addEventListener('focusout', () => (cikilan = null))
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
  for (const kutu of acikKutular(alan)) {
    const ilk = ilkKutu(kutu)
    const { alan: ad, metin, proje, hataVar } = kutuyuOku(kutu)
    const verilen: Promise<VermeSonucu>[] = (verilenler = [])
    try {
      kutu.blur()
    } finally {
      verilenler = null
    }
    if (verilen.length > 0) {
      sonuclar.push(
        Promise.all(verilen).then((s) => {
          if (s.includes('alınmadı')) seritEkle({ proje, alan: ad, metin })
          else if (s.includes('alındı')) seritEkle({ proje, alan: ad, metin: null })
        })
      )
    }
    await new Promise((r) => setTimeout(r, 0)) // kutu kapansın ya da nedenini göstersin
    if (verilen.length > 0 || metin === '' || gosterilen.get(ilk) === metin || !hataVar()) continue
    gosterilen.set(ilk, metin)
    seritEkle({ proje, alan: ad, metin })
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

// ─── Açık pencereler (F3-51) ───
const GIRISLER = 'input, select, textarea, [role="combobox"], button[aria-describedby]' // son ikisi: seçim düğmesi ve "Dosya seç"
const metinKutusu = (g: Element): boolean => g.matches('textarea, input:not([type="checkbox"], [type="radio"])')
const etiketi = (g: Element): string => (g.getAttribute('aria-label') ?? (g as HTMLInputElement).labels?.[0]?.textContent ?? '').replace(/\s*\*$/, '').trim()
function girisDegeri(g: Element): string {
  if (g.matches('[type="checkbox"], [type="radio"]')) return String((g as HTMLInputElement).checked)
  if (g.matches('input, select, textarea')) return (g as HTMLInputElement).value
  const secilen = g.matches('[role="combobox"]') ? g : document.getElementById(g.getAttribute('aria-describedby')!)
  return secilen?.textContent ?? ''
}
const degerleri = (pencere: Element): Map<Element, string> => new Map([...pencere.querySelectorAll(GIRISLER)].map((g) => [g, girisDegeri(g)]))
const yazilan = new WeakSet<Element>() // kullanıcının yazdığı kutular
const ilkDegerler = new WeakMap<Element, Map<Element, string>>() // pencere → açıldığı andaki değerler
const degisenler = (pencere: Element): Element[] => {
  const ilk = ilkDegerler.get(pencere)
  // Sonradan görünen kutu (ör. seçilen türün seçenekleri) boş açılmış sayılır.
  return ilk === undefined ? [] : [...degerleri(pencere)].filter(([g, d]) => d !== (ilk.get(g) ?? (yazilan.has(g) ? '' : d))).map(([g]) => g)
}
const pencereAdi = (pencere: Element): string => pencere.querySelector('h2')?.textContent ?? ''
const yazilmisPencere = (): Element | undefined => [...document.querySelectorAll('dialog')].reverse().find((p) => degisenler(p).length > 0)
const penceredekiYazilar = (): Omit<Serit, 'no'>[] =>
  [...document.querySelectorAll('dialog')].flatMap((p) => degisenler(p).filter((g) => metinKutusu(g) && girisDegeri(g).trim() !== '').map((g) => ({ proje: projesi(g), alan: etiketi(g), metin: girisDegeri(g) })))

// Oturum kapanırken ekrandan yazı istemeye vakit kalmayabilir: açık yazılar değiştikçe ana sürece bildirilir (yarimYazilar.ts).
const BILDIRME_ARASI_MS = 250
let bildirilen = '[]'
function acikYazilariBildir(): void {
  const kutular = [...new Set(acikKutular(document).filter((k) => !kalici(k)).map(ilkKutu))].filter((k) => yazilan.has(k)).map(kutuyuOku)
  const liste = [...kutular.filter((k) => k.proje !== undefined && k.metin !== ''), ...penceredekiYazilar()].map(({ proje, alan, metin }, i) => ({ no: `acik-${i}`, proje, alan, metin: metin! }))
  const yeni = JSON.stringify(liste)
  if (yeni === bildirilen) return
  bildirilen = yeni
  void window.arge.acikYazilar?.(liste.map((y) => ({ ...y, no: yeniNo() })))
}
function useAcikYaziBildirimi(): void {
  useEffect(() => {
    let z: ReturnType<typeof setTimeout> | undefined
    const degisti = (e: Event): void => {
      const pencere = e.target instanceof Element ? e.target.closest('dialog') : null
      const degerDegisti = e.type === 'input' || e.type === 'change'
      if (pencere !== null && !ilkDegerler.has(pencere) && !degerDegisti) ilkDegerler.set(pencere, degerleri(pencere))
      if (degerDegisti && e.target instanceof HTMLElement && e.target.matches(KUTULAR)) yazilan.add(pencere === null ? ilkKutu(e.target) : e.target)
      clearTimeout(z)
      z = setTimeout(acikYazilariBildir, BILDIRME_ARASI_MS)
    }
    const olaylar = ['focusin', 'focusout', 'pointerdown', 'keydown', 'input', 'change', 'click'] as const
    olaylar.forEach((o) => document.addEventListener(o, degisti, true))
    return () => {
      clearTimeout(z)
      olaylar.forEach((o) => document.removeEventListener(o, degisti, true))
    }
  }, [])
}

// ─── Şeritler ───
interface Serit extends Omit<SaklananYazi, 'metin'> {
  metin: string | null // kaydedilmeyen yazı; null: kaydedildi
  onceki?: true // programın önceki çalışmasından
}
const SAKLAMA = 'yarimYazi' // ortak klasör değişince ekran baştan yüklenir; şeritler kaybolmasın
const yeniNo = (): string => [...crypto.getRandomValues(new Uint32Array(2))].map((n) => n.toString(16)).join('-')

let seritler: readonly Serit[] = oku()
const silinen = new Set<string>()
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
const bilgisayardaSakla = ({ no, proje, alan, metin }: Serit): void => void (metin !== null && window.arge.yaziSakla?.({ no, proje, alan, metin }).catch(() => undefined))
function seritEkle(s: Omit<Serit, 'no'>): void {
  const yeni = { no: yeniNo(), ...s }
  degistir([...seritler, yeni])
  bilgisayardaSakla(yeni)
}
function seritiKapat(s: Serit): void {
  silinen.add(s.no)
  degistir(seritler.filter((x) => x.no !== s.no))
  if (s.metin !== null) void window.arge.yaziSil?.(s.no).catch(() => undefined)
}
async function oncekileriAl(): Promise<void> {
  const saklanan = (await window.arge.saklananYazilar?.().catch(() => [])) ?? []
  const ekranda = new Set(seritler.map((s) => s.no))
  const onceki = saklanan.filter((s) => !ekranda.has(s.no) && !silinen.has(s.no)).map((s): Serit => ({ ...s, onceki: true }))
  if (onceki.length > 0) degistir([...onceki, ...seritler])
  seritler.filter((s) => !saklanan.some((x) => x.no === s.no)).forEach(bilgisayardaSakla) // ekran baştan yüklenirken saklanamamış
}
// Testte: program yeniden açılıyor.
export function seritleriUnut(): void {
  silinen.clear()
  bildirilen = '[]'
  degistir([])
}
const dinle = (f: () => void): (() => void) => {
  dinleyenler.add(f)
  return () => void dinleyenler.delete(f)
}

export function YarimYaziSeritleri() {
  const liste = useSyncExternalStore(dinle, () => seritler, () => seritler)
  useEffect(() => void oncekileriAl(), [])
  return (
    <>
      {liste.map((s) => {
        const tamam = { ad: 'Tamam', onSec: () => seritiKapat(s) }
        const metin = s.metin
        return metin === null ? (
          <UyariSeridi key={s.no} tur="bilgi" eylem={tamam}>
            Yazmakta olduğunuz "{s.alan}" alanı kaydedildi.
          </UyariSeridi>
        ) : (
          <UyariSeridi key={s.no} tur="uyari" eylem={[{ ad: 'Kopyala', onSec: () => void navigator.clipboard.writeText(metin).catch(() => undefined) }, tamam]}>
            <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {s.onceki && s.proje !== undefined && `${s.proje} · `}"{s.alan}" alanına yazdığınız "{metin}" kaydedilmedi.
            </span>
          </UyariSeridi>
        )
      })}
    </>
  )
}

// Ana süreç yazıyı istediğinde: istenen projenin kartındaki ya da (proje null) açık olan her kutu. Program kapatılıyorsa (F3-51)
// dönen değer, içine bir şey yazılmış açık pencere için sorulacak sorudur.
export function useYaziIstegi(acikProje: string | null): ReactNode {
  const proje = useRef(acikProje)
  proje.current = acikProje
  const [soru, setSoru] = useState<{ no: number; pencere: string } | null>(null)
  useAcikYaziBildirimi()
  const alVeBildir = async (no: number): Promise<void> => {
    try {
      await (await yaziyiAl(document)).bitti
    } finally {
      void window.arge.yaziVerildi(no, true)
    }
  }
  useEffect(
    () =>
      window.arge.yaziIstendi?.((istek) => {
        const { no, kapanis } = istek
        const pencere = kapanis === 'sor' ? yazilmisPencere() : undefined
        if (pencere !== undefined) {
          void window.arge.yaziVerildi(no, 'soruluyor')
          return setSoru({ no, pencere: pencereAdi(pencere) })
        }
        if (kapanis === 'oturum') penceredekiYazilar().forEach(seritEkle)
        if (istek.proje === null || istek.proje === proje.current) void alVeBildir(no)
        else void window.arge.yaziVerildi(no, true)
      }),
    []
  )
  if (soru === null) return null
  const geriDon = (): void => {
    setSoru(null)
    void window.arge.yaziVerildi(soru.no, false)
  }
  const kapat = (): void => {
    setSoru(null)
    void window.arge.yaziVerildi(soru.no, 'veriliyor')
    void alVeBildir(soru.no)
  }
  return (
    <OnayPenceresi baslik={`"${soru.pencere}" penceresindeki bilgiler kaydedilmedi.`} onayAdi="Kapat" vazgecAdi="Geri dön" onOnay={kapat} onVazgec={geriDon}>
      Program kapatılsın mı?
    </OnayPenceresi>
  )
}
