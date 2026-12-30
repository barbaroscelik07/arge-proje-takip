import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect } from 'vitest'
import { ozetleriOku, type BilgiDosyasiVerisi, type ProjeOzeti } from '@arge/veri'
import { KOPRU_KANALLARI, type ArgeKopru, type KopruIslevi, type YaziIstegi } from '../../../../kullanici_programi/src/kopru'
import { kapanistaKaydet, kopruyuKur, sayfaKapisi, type Kurulum } from '../../../../kullanici_programi/src/main/kurulum'
import { ayariDegistir } from '../../../../kullanici_programi/src/main/baglantiAyari'
import { klasoruDegistir } from '../../../../kullanici_programi/src/main/klasorDegistirme'
import { KlasorSoruKutusu } from '../../../../kullanici_programi/src/main/klasorSecimi'
import { RAPOR_KAYNAKLARI } from '../../../../kullanici_programi/src/main/raporKaynaklari'
import { projeOku, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../../kullanici_programi/src/main/yazilanKayitlar'
import { Uygulama } from '../../../../kullanici_programi/src/renderer/src/Uygulama'
import { webdav } from '../../../veri/test/yardimci/webdav'

// F2-61: Çalışan programın tamamı: gerçek ekran, köprünün ana süreçteki karşılıkları ve dosyalar. Yalnızca Electron ve
// ağ taklittir (test dosyası node:fs/promises yerine webdavTaklidi'ni kullanmalıdır). Veriler uydurmadır.
export interface Program {
  o: VeriOrtami
  kurulum: Kurulum
  arge: ArgeKopru
}
export const secilecekDosya = (): string => join(tmp, 'Not.pdf') // "Dosya seç" bunu verir
export const secilecekler: Record<'dosya' | 'klasor', string[]> = { dosya: [], klasor: [] } // F3-19: "Dosya seç" ve "Klasör seç" bunları verir
// F4-12: Rapor. klasor: klasör seçme penceresinin vereceği (null: vazgeçildi); acilanlar: Windows'ta açılan dosya ve klasörler.
export const rapor = { klasor: null as string | null, acilanlar: [] as string[] }
export const belgeler = (): string => join(tmp, 'Belgeler')
function kaynaklar(): string {
  const klasor = join(tmp, 'kaynaklar')
  mkdirSync(klasor, { recursive: true })
  for (const [ad, yer] of Object.entries(RAPOR_KAYNAKLARI)) copyFileSync(join(process.cwd(), '..', '..', yer, ad), join(klasor, ad)) // testler/kullanici_programi klasöründen
  return klasor
}
// F4-40: Ortak klasörü değiştirme. secilen: klasör seçme penceresinin vereceği; yenidenAcilis: program kaç kez yeniden açılmak istedi
// (kapanıp açılmayı test yapar).
export const klasorDegisimi = { secilen: null as string | null, yenidenAcilis: 0 }
// F5-37: İkinci yedek yeri. secilen: klasör seçme penceresinin vereceği (null: vazgeçildi); kendiDiski: seçilen bu bilgisayarın diskinde.
export const yedekYeri = { secilen: null as string | null, kendiDiski: false }
export const programKlasoru = (): string => join(tmp, 'program')
export const tarayicidaAcilanlar: string[] = [] // F3-31
let tmp = ''
export const geciciKlasor = (): string => tmp
export let program: Program

export async function programKur(urunler: readonly string[] = ['Deneme Ürün']): Promise<Program> {
  tmp = mkdtempSync(join(tmpdir(), 'arge-program-'))
  Object.assign(rapor, { klasor: null, acilanlar: [] })
  Object.assign(klasorDegisimi, { secilen: null, yenidenAcilis: 0 })
  Object.assign(yedekYeri, { secilen: null, kendiDiski: false })
  mkdirSync(programKlasoru())
  const o: VeriOrtami = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel') }
  mkdirSync(o.agYolu)
  writeFileSync(secilecekDosya(), 'deneme')
  for (const ad of urunler) await yeniProje({ ...o, yerelKok: join(tmp, 'baska') }, ad)
  return programiAc(o)
}

// Program yeniden açılır: önceki çalışmanın belleği yoktur.
// yazisiz: ana süreç, ekrandan yarım yazıyı isteyemiyor (F3-42). donuk: istiyor, ekran yanıt vermiyor (F3-51).
export async function programiAc(o: VeriOrtami, { yazisiz = false, donuk = false, agYok = false } = {}): Promise<Program> {
  sonKayitlariUnut()
  oturumdaYazilanlariUnut()
  const isleyiciler = new Map<string, (...a: unknown[]) => Promise<unknown>>()
  mkdirSync(belgeler(), { recursive: true })
  const klasorSorusu = new KlasorSoruKutusu(() => dinleyenler.soru.forEach((f) => f()))
  const dinleyenler = { soru: new Set<() => void>(), rapor: new Set<() => void>(), ozetler: new Set<() => void>(), durum: new Set<() => void>(), yazi: new Set<(i: YaziIstegi) => void>(), klasor: new Set<(yazilamiyor: boolean) => void>() }
  const kapi = sayfaKapisi() // main/index.ts'teki gibi: eski sayfanın istekleri yanıtsız kalır
  let sayfa = kapi.sayfa()
  const yukle = (): void => {
    sayfa = kapi.sayfa()
    yoldaki.clear()
    yenidenYukle()
  }
  const kurulum = await kopruyuKur(kapi.ipc({ handle: (kanal, f) => void isleyiciler.set(kanal, f as never) }), Promise.resolve(agYok ? { durum: 'ulaşılamıyor' as const, agYolu: o.agYolu, soruldu: false, hata: 'ENOENT' } : { durum: 'hazır' as const, agYolu: o.agYolu, soruldu: false }), o.yerelKok, {
    ozetlerDegisti: () => dinleyenler.ozetler.forEach((f) => f()),
    durumDegisti: () => dinleyenler.durum.forEach((f) => f()),
    raporDegisti: () => dinleyenler.rapor.forEach((f) => f()),
    klasorDegisti: ({ ekranHazir, yazilamiyor }) => {
      kapi.ilerlet()
      if (ekranHazir) dinleyenler.klasor.forEach((f) => f(yazilamiyor))
      else yukle()
    },
    ...(yazisiz ? {} : { yaziIstendi: (i: YaziIstegi) => donuk || dinleyenler.yazi.forEach((f) => f(i)) })
  }, {
    dosyaSec: async () => secilecekDosya(),
    aktarimDosyaSec: async (tur) => secilecekler[tur],
    ac: async (yol) => (rapor.acilanlar.push(yol), ''),
    tarayicidaAc: async (adres) => void tarayicidaAcilanlar.push(adres),
    // PDF'in kendisi raporPdf.test.ts'te gerçek Electron'la basılır; burada dosyaya belgenin HTML'i yazılır.
    rapor: { belgeler, klasorSec: async () => rapor.klasor, pdfYap: async (r) => Buffer.from(r.html), kaynakKlasoru: kaynaklar() },
    yedekYeri: { yoluSor: async () => yedekYeri.secilen, agKlasoru: async (yol) => (yedekYeri.kendiDiski ? null : yol) },
    ortakKlasor: {
      yol: async () => o.agYolu,
      degistir: (bekleyenSayisi) =>
        klasoruDegistir({
          simdiki: o.agYolu,
          secici: { yoluSor: async () => klasorDegisimi.secilen, kutu: klasorSorusu },
          bekleyenSayisi,
          sakla: (karar) => ayariDegistir(programKlasoru(), o.yerelKok, karar),
          yenidenAc: () => void klasorDegisimi.yenidenAcilis++
        })
    }
  }, undefined, klasorSorusu)
  const dinle = (k: Set<() => void>) => (f: () => void): (() => void) => {
    k.add(f)
    return () => void k.delete(f)
  }
  // Electron gibi: argümanlar ve sonuçlar kopyalanır, yanıt hemen gelmez.
  yoldaki.clear()
  const cagir = (ad: KopruIslevi) => async (...a: unknown[]) => {
    const istek = isleyiciler.get(KOPRU_KANALLARI[ad])!(null, sayfa, ...structuredClone(a))
    yoldaki.set(istek, ad)
    return structuredClone(await istek.finally(() => yoldaki.delete(istek)))
  }
  const arge = {
    ...Object.fromEntries((Object.keys(KOPRU_KANALLARI) as KopruIslevi[]).map((ad) => [ad, cagir(ad)])),
    ozetlerDegisti: dinle(dinleyenler.ozetler),
    durumDegisti: dinle(dinleyenler.durum),
    raporDegisti: dinle(dinleyenler.rapor),
    klasorSorusuDegisti: dinle(dinleyenler.soru),
    yaziIstendi: (f: (i: YaziIstegi) => void) => {
      dinleyenler.yazi.add(f)
      return () => void dinleyenler.yazi.delete(f)
    },
    klasorDegisti: (f: (yazilamiyor: boolean) => void) => {
      dinleyenler.klasor.add(f)
      return () => void dinleyenler.klasor.delete(f)
    },
    yenidenYukle: () => void setTimeout(yukle, 0),
    dosyaYolu: (dosya: File) => (dosya as File & { yol: string }).yol
  } as unknown as ArgeKopru
  ;(window as unknown as { arge: ArgeKopru }).arge = arge
  await kurulum.okuyucu?.yenile()
  await kurulum.izleyici.denetle()
  return (program = { o, kurulum, arge })
}

export async function programiKaldir(): Promise<void> {
  cleanup()
  webdav.kapat()
  await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 10_000)
  await new Promise((r) => setTimeout(r, 200))
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

// Kullanıcının fareyle ya da Tab ile çıkışı: odağı tarayıcı değiştirir ve her olay dinleyicisinden sonra bekleyen mikro görevleri
// çalıştırır; React'in dinleyicisi (onBlur) bunlardan sonra gelir. Koddan çağrılan blur()'da mikro görevler sona kalır.
export async function kullaniciCikti(kutu: HTMLElement): Promise<void> {
  const bosalt = (): void => (process as unknown as { _tickCallback: () => void })._tickCallback()
  await act(
    () =>
      new Promise<void>((r) => {
        setTimeout(() => {
          let denendi = false
          queueMicrotask(() => (denendi = true))
          bosalt()
          if (!denendi) throw new Error('mikro görevler boşaltılamadı')
          document.addEventListener('focusout', bosalt, true)
          kutu.blur()
          document.removeEventListener('focusout', bosalt, true)
          r()
        }, 0)
      })
  )
}
export const bekle = (ms = 0): Promise<void> => act(() => new Promise<void>((r) => setTimeout(r, ms)))
// Koşul sağlanana kadar bekler. Ekran, her adımın sonunda çizilir.
export async function olunca(f: () => unknown, sure = 20_000): Promise<void> {
  for (const son = Date.now() + sure; ; ) {
    try {
      return void (await f())
    } catch (e) {
      if (Date.now() > son) throw e
    }
    await bekle(20)
  }
}
// Yavaş makinede değişiklik, ekrandan çıkmış ama ana süreçte henüz alınmamış olabilir; o da beklenir.
const YAZANLAR: readonly KopruIslevi[] = ['bilgiDegistir', 'hucreleriDegistir', 'kartiGeriAl', 'copKutusu']
const yoldaki = new Map<Promise<unknown>, KopruIslevi>() // yanıtı beklenen istekler
export const yazildi = (): Promise<void> => olunca(() => expect([[...yoldaki.values()].filter((ad) => YAZANLAR.includes(ad)), program.kurulum.otomatik!.bekleyenDegisiklikVar()]).toEqual([[], false]))
// Ekran oturana kadar: ana sürecin yanıtları gelip çizilmiş. Sabit süre beklemek yavaş makinede yetmez.
export async function otursun(): Promise<void> {
  await bekle(50)
  await olunca(() => expect([...yoldaki.values()]).toEqual([]), 5_000)
  await bekle()
}
// Düzenli yenileme (15 sn'de bir)
export const yenile = async (): Promise<void> => void (await act(async () => void (await program.kurulum.okuyucu!.yenile())))

// F4-16: Ortak klasör değişince ekran baştan yüklenir.
function yenidenYukle(): void {
  if (document.querySelector('[role="grid"], main, nav') === null) return
  cleanup()
  render(<Uygulama />)
}

// ─── Projeler ekranı ───
export const ekraniAc = async (): Promise<void> => {
  render(<Uygulama />)
  await olunca(() => expect(document.querySelector('[role="rowheader"]')).not.toBeNull())
}
export const satir = (i = 0): HTMLElement => [...document.querySelectorAll<HTMLElement>('tbody tr')].filter((s) => s.querySelector('[role="rowheader"]'))[i]
export const sutunNo = (ad: string): number => [...satir().closest('table')!.querySelectorAll('thead th')].findIndex((b) => b.textContent!.startsWith(ad))
export const hucre = (ad: string, i = 0): HTMLElement => satir(i).children[sutunNo(ad)] as HTMLElement
export const listeYazisi = (ad: string, i = 0): string => hucre(ad, i).textContent!
// Listeli hücreye değer yazar.
export async function listedeYaz(sutun: string, deger: string, i = 0): Promise<void> {
  fireEvent.doubleClick(hucre(sutun, i))
  const kutu = hucre(sutun, i).querySelector('input')!
  fireEvent.change(kutu, { target: { value: deger } })
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await bekle()
}

// ─── Proje kartı ───
export async function kartiAc(i = 0): Promise<void> {
  const s = satir(i).querySelector('[role="rowheader"]')!
  if (satir(i).getAttribute('aria-expanded') !== 'true') {
    fireEvent.mouseDown(s)
    fireEvent.mouseUp(s)
    fireEvent.click(s)
  }
  await bekle()
  fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ }))
  await olunca(() => expect(document.querySelector('[role="tablist"]')).not.toBeNull())
}
export async function listeyeDon(): Promise<void> {
  fireEvent.click([...document.querySelectorAll<HTMLElement>('nav[aria-label="Konum"] button')][0])
  await bekle()
}
export const baslik = (): HTMLElement => [...document.querySelectorAll('h1')].at(-1)!
export async function sekme(ad: string): Promise<void> {
  fireEvent.click([...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((x) => x.textContent === ad)!)
  await bekle()
}
// Bilgiler'de, Projeler listesinden girilen bilginin değeri (F2-64).
export const listeden = (ad: string): HTMLElement => document.querySelector<HTMLElement>(`[role="tabpanel"] button[aria-label="${ad}"]`)!
// Bilgiler sekmesindeki alanın düğmesi (değeri).
export const alan = (ad: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('button[aria-labelledby]')].find((x) => document.getElementById(x.getAttribute('aria-labelledby')!.split(' ')[0])?.textContent?.replace(/\s*\*$/, '') === ad)!
// Boş uzun metin kutusu "+ Ad" düğmesidir (F4-29, F4-30); basınca yazmaya açılır. n: aynı adlı düğmelerin kaçıncısı.
export function bosKutuyuAc(ad: string, n = 0): HTMLTextAreaElement {
  fireEvent.click([...document.querySelectorAll('button')].filter((b) => b.textContent === `+ ${ad}`)[n])
  return document.activeElement as HTMLTextAreaElement
}
export async function alanaYaz(ad: string, deger: string): Promise<void> {
  fireEvent.click(alan(ad))
  const kutu = document.activeElement as HTMLInputElement
  fireEvent.change(kutu, { target: { value: deger } })
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await bekle()
}
export const tabloSatirlari = (tablo: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`table[aria-label="${tablo}"] tbody tr`)].filter((s) => s.querySelector('[role="gridcell"], [role="rowheader"]'))
export async function dugmeyeBas(ad: string | RegExp): Promise<void> {
  const pencere = [...document.querySelectorAll('dialog')].at(-1)
  const d = [...(pencere ?? document).querySelectorAll('button')].find((b) => (typeof ad === 'string' ? b.textContent === ad : ad.test(b.textContent!)))
  if (d === undefined) throw new Error(`Düğme yok: ${ad}`)
  fireEvent.click(d)
  await bekle()
}

// ─── Çakışma sorusu ───
export const soruPenceresi = (): HTMLElement | null => [...document.querySelectorAll<HTMLElement>('dialog')].find((d) => d.querySelector('h2')?.textContent === 'Hangi değer kalsın?') ?? null

// ─── Ağ ───
export const P = 'P-0001'
// Yavaş ağ: yeni dosya klasör listesinde 2 sn sonra görünür.
export const yavas = (yazmaMs = 600): void => webdav.kur(program.o.agYolu, { yazmaMs, okumaMs: 60, gecListe: 2000 })
export const baskaBilgisayar = (): VeriOrtami => ({ agYolu: program.o.agYolu, yerelKok: join(program.o.yerelKok, '..', `baska_${Math.random()}`) })
export const yazmaSuruyor = (): boolean => program.kurulum.otomatik!.bekleyenDegisiklikVar()
export const soruCikmiyor = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) {
    await bekle(300)
    expect(soruPenceresi()).toBeNull()
  }
}
// Ağdaki son hal: başka bir bilgisayar, listeler güncellenince ne görür.
export async function agda(): Promise<{ genel: BilgiDosyasiVerisi; ozet: ProjeOzeti; dallar: string[] /* geçmiş kendiliğinden birleşir */; dokumanlar: unknown[] }> {
  webdav.kur(program.o.agYolu) // listeler güncel
  const p = await projeOku(baskaBilgisayar(), P)
  return {
    genel: p.bolumler.genel.esas!.veri as BilgiDosyasiVerisi,
    ozet: (await ozetleriOku(join(program.o.agYolu, 'ozetler'))).ozetler[0].ozet as ProjeOzeti,
    dallar: Object.entries(p.bolumler).filter(([ad, b]) => b.cakismaVar && !ad.startsWith('gecmis_')).map(([ad]) => ad),
    dokumanlar: Object.values((p.bolumler.dokumanlar.esas!.veri as { dokumanlar: object }).dokumanlar)
  }
}
