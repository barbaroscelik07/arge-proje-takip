// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, gecmisiOku, kaydiBeklet, kayitMetni, VERI_SEMA_SURUMU, type Kayit } from '@arge/veri'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { bekleyenZincirleri } from '../../../kullanici_programi/src/main/bekleyenZinciri'
import { acilisListesi } from '../../../kullanici_programi/src/main/canliOzet'
import { kapanistaKaydet, kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import type { VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { agda, alan, alanaYaz, ekraniAc, geciciKlasor, kartiAc, listedeYaz, listeYazisi, olunca, P, program, programiAc, programiKaldir, programKur, yazildi } from './yardimci/program'

// F3-44: Ağ yokken yapılan değişiklik, program kapatılıp ağ yokken yeniden açılınca da ekrandadır (KP-157, DEN-189).
let o: VeriOrtami
const agYok = (): void => webdav.kur(o.agYolu, { hata: () => 'ENETUNREACH' })
const agGeldi = (): void => webdav.kapat()
// Program kapanır; açılınca belleği boştur.
async function kapatAc(): Promise<void> {
  cleanup()
  await kapanistaKaydet(Promise.resolve(program.kurulum), o.yerelKok, 5000)
  await programiAc(o)
}
const bekleyenSayisi = async (): Promise<number> => (await bekleyenleriListele(join(o.yerelKok, 'bekleyen'))).bekleyenler.length
const kart = async (kimlik = P): Promise<ProjeKartiVerisi> => (await program.arge.projeKarti(kimlik)) as ProjeKartiVerisi
const deger = async (ad: string, bolum = 'genel'): Promise<unknown> => bilgiAlaniDegeri((await kart()).dosyalar.genel.veri, bolum, ad)
const degistir = async (ad: string, yeni: string): Promise<void> => {
  expect(await program.arge.bilgiDegistir({ kimlik: P, dosyalar: (await kart()).dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: ad, deger: yeni } })).toMatchObject({ durum: 'alındı' })
  await program.kurulum.otomatik!.hemenKaydet(P, 'genel')
}
const satir = async (): Promise<Record<string, unknown>> => (await program.arge.ozetler())[0].ozet as Record<string, unknown>
const genelKayitlari = (): string[] => readdirSync(join(o.agYolu, 'projeler', P)).filter((a) => a.startsWith('genel_'))
const gonder = async (): Promise<void> => {
  await program.kurulum.izleyici.denetle()
  await program.kurulum.okuyucu!.yenile()
}

describe('hangi bekleyen kayıt gösterilir (F3-44)', () => {
  let kok = ''
  beforeEach(() => void (kok = mkdtempSync(join(tmpdir(), 'arge-zincir-'))))
  afterEach(() => rmSync(kok, { recursive: true, force: true }))
  const HEDEF = `projeler/${P}`
  const ad = (n: number, ek: string): string => `genel_r${n}_${ek.padStart(8, '0')}.dat`
  const veri = (form: string): unknown => ({ bilgiBolumleri: { genel: { ad: 'Genel', sablondan: true, alanSirasi: ['farmasotik_form'], alanlar: { farmasotik_form: { ad: 'Form', tur: 'metin', sablondan: true, deger: form } }, tabloSirasi: [], tablolar: {} } } })
  const kayit = (n: number, dayanak: string[], form: string, bolum = 'genel', v: unknown = veri(form)): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: '2026-12-28T09:00:00.000Z', veri: v, degisenAlanlar: ['bilgiBolumleri.genel.alanlar.farmasotik_form.deger'] })
  const yerele = (klasor: string, dosya: string, k: Kayit): void => {
    mkdirSync(join(kok, 'yerel_kopya', klasor), { recursive: true })
    writeFileSync(join(kok, 'yerel_kopya', klasor, dosya), kayitMetni(k))
  }
  const beklet = (dosya: string, k: Kayit) => kaydiBeklet(HEDEF, k, join(kok, 'bekleyen'), 'DENEME', { ad: dosya })
  const adlar = async (): Promise<string[]> => (await bekleyenZincirleri(kok)).flatMap((z) => z.kayitlar.map((x) => x.ad))

  it('Bilgisayardaki son halin devamı olanlar gösteriliyor; çakışma dalı ve dayanağı bilinmeyen kayıt gösterilmiyor', async () => {
    yerele(HEDEF, ad(1, 'a'), kayit(1, [], 'A'))
    yerele(HEDEF, ad(2, 'b'), kayit(2, [ad(1, 'a')], 'B'))
    await beklet(ad(3, 'c'), kayit(3, [ad(2, 'b')], 'C'))
    await beklet(ad(2, 'd'), kayit(2, [ad(1, 'a')], 'Dal'))
    await beklet(ad(9, 'e'), kayit(9, [ad(8, 'c8')], 'Kopuk'))
    await beklet(ad(4, 'f'), kayit(4, [ad(3, 'c')], 'F'))
    expect(await adlar()).toEqual([ad(3, 'c'), ad(4, 'f')])
  })

  it('Dayanağı ağa başka adla geçmiş kayıt da devamdır', async () => {
    yerele(HEDEF, ad(1, 'a'), kayit(1, [], 'A'))
    yerele(HEDEF, ad(2, 'b2'), kayit(2, [ad(1, 'a')], 'B'))
    await beklet(ad(3, 'c'), kayit(3, [ad(2, 'b')], 'C'))
    expect(await adlar()).toEqual([])
    writeFileSync(join(kok, 'bekleyen', 'eslesme_1.dat'), JSON.stringify({ hedef: HEDEF, bekleyenAd: ad(2, 'b'), agAdi: ad(2, 'b2') }))
    expect(await adlar()).toEqual([ad(3, 'c')])
  })

  it('İlk listede özet bekleyen kayıttan yeniyse özetteki değer kalıyor', async () => {
    yerele(HEDEF, ad(1, 'b'), kayit(1, [], 'B'))
    await beklet(ad(2, 'c'), kayit(2, [ad(1, 'b')], 'C'))
    const ozet = (kaynak: string): unknown => ({ ozet: { urun_adi: 'Ürün', farmasotik_form: 'Özetteki' }, kaynaklar: { genel: kaynak } })
    yerele('ozetler', `${P}_r1_0000000a.dat`, kayit(1, [], '', P, ozet(ad(1, 'b'))))
    const form = async (): Promise<unknown> => ((await acilisListesi(kok))[0].ozet as { farmasotik_form: string }).farmasotik_form
    expect(await form()).toBe('C')
    yerele('ozetler', `${P}_r2_0000000b.dat`, kayit(2, [`${P}_r1_0000000a.dat`], '', P, ozet(ad(4, 'c4'))))
    expect(await form()).toBe('Özetteki')
  })
})

describe('önceki çalışmada bekletilmiş değişiklikler (F3-44)', { timeout: 60_000 }, () => {
  beforeEach(async () => {
    HTMLElement.prototype.scrollIntoView = vi.fn()
    o = (await programKur()).o
    await kart() // proje bu bilgisayarda bir kez açıldı
  })
  afterEach(programiKaldir)

  it('Bitti: kart, liste ve genel sayılar bekleyen değeri gösteriyor; ağ gelince bir kez yazılıyor', async () => {
    const devamEden = (): string => screen.getAllByText('Devam ediyor').map((x) => x.closest('button')?.textContent ?? '').join('|')
    await ekraniAc()
    const once = devamEden()
    agYok()
    await listedeYaz('Durum', 'Devam ediyor')
    await yazildi()
    await kartiAc()
    await alanaYaz('Doz', '5 mg')
    await yazildi()
    await kapatAc()
    await ekraniAc()
    expect([listeYazisi('Durum'), devamEden() !== once]).toEqual(['Devam ediyor', true])
    await kartiAc()
    await olunca(() => expect([alan('Doz').textContent, screen.getAllByText('Devam ediyor').length > 0]).toEqual(['5 mg', true]))
    const [sayi, bekleyen] = [genelKayitlari().length, await bekleyenSayisi()]
    agGeldi()
    await gonder()
    await kapatAc()
    await gonder()
    expect([await bekleyenSayisi(), genelKayitlari().length - sayi, await deger('doz'), (await satir()).durum]).toEqual([0, bekleyen, '5 mg', 'Devam ediyor'])
    const son = await agda()
    expect([bilgiAlaniDegeri(son.genel, 'genel', 'doz'), son.ozet.durum, son.dallar]).toEqual(['5 mg', 'Devam ediyor', []])
    const girisler = await gecmisiOku(join(o.agYolu, 'projeler', P), new Date().getFullYear())
    expect(girisler.filter((g) => g.alan.includes('doz'))).toHaveLength(1)
  })

  it('Bitti (DEN-189): aynı alan ağ yokken iki ayrı açılışta değişince son değer soru çıkmadan yazılıyor (kartta ve listede)', async () => {
    agYok()
    await degistir('doz', '1 mg')
    await program.arge.hucreleriDegistir({ kimlik: P, hucreler: [{ alan: 'oncelik', gorulen: null, yeni: 1 }] })
    await yazildi()
    await kapatAc()
    await degistir('doz', '3 mg')
    expect((await satir()).oncelik).toBe(1)
    expect(await program.arge.hucreleriDegistir({ kimlik: P, hucreler: [{ alan: 'oncelik', gorulen: 1, yeni: 2 }] })).toEqual({ cakisma: [], yazilmayan: [] })
    await yazildi()
    await kapatAc()
    expect([await deger('doz'), await deger('oncelik')]).toEqual(['3 mg', 2])
    agGeldi()
    await gonder()
    expect([await program.arge.cakismalar(P), await deger('doz'), await deger('oncelik'), (await agda()).dallar]).toEqual([[], '3 mg', 2, []])
  })

  it('Bağlantı hazır olmadan gösterilen ilk listede de bekleyen değer var; özet yenilenince özettekine geçiliyor', async () => {
    agYok()
    await degistir('farmasotik_form', 'Tablet')
    await kapatAc()
    // Ağ denetimi bitmedi: yalnızca bilgisayardaki bilgiler
    const ilk = async (): Promise<unknown> => {
      const kanallar = new Map<string, (...a: unknown[]) => Promise<unknown>>()
      void kopruyuKur({ handle: (ad, f) => void kanallar.set(ad, f as never) }, new Promise(() => undefined), o.yerelKok, { ozetlerDegisti: () => undefined }, undefined, Promise.resolve(o.agYolu))
      return ((await kanallar.get('arge:ozetler')!(null)) as { ozet: unknown }[])[0].ozet
    }
    expect(await ilk()).toMatchObject({ farmasotik_form: 'Tablet', urun_adi: 'Deneme Ürün' })
    agGeldi()
    await gonder()
    expect([await bekleyenZincirleri(o.yerelKok), await ilk(), await satir()]).toEqual([[], expect.objectContaining({ farmasotik_form: 'Tablet' }), expect.objectContaining({ farmasotik_form: 'Tablet' })])
  })

  it('Bitti: önceki ortak klasörün bekleyen kaydı yeni klasörde görünmüyor', async () => {
    agYok()
    await degistir('doz', '9 mg')
    cleanup()
    await kapanistaKaydet(Promise.resolve(program.kurulum), o.yerelKok, 5000)
    agGeldi()
    // Aynı numaralı projesi olan başka bir klasör
    const yeniAg = join(geciciKlasor(), 'ag2')
    mkdirSync(yeniAg)
    const ilk = await programiAc({ ...o, agYolu: yeniAg })
    expect(await ilk.arge.yeniProje('Başka Ürün')).toMatchObject({ durum: 'oluşturuldu', kimlik: P })
    await kapanistaKaydet(Promise.resolve(ilk.kurulum), o.yerelKok, 5000)
    await programiAc({ ...o, agYolu: yeniAg })
    expect([await deger('doz'), await bekleyenZincirleri(o.yerelKok), (await satir()).urun_adi]).toEqual([null, [], 'Başka Ürün'])
    // Eski klasöre dönülünce kayıt yerindedir
    await kapanistaKaydet(Promise.resolve(program.kurulum), o.yerelKok, 5000)
    await programiAc(o)
    expect(await deger('doz')).toBe('9 mg')
  })

  it('Bu arada başkası aynı alanı değiştirdiyse ağ gelince soruluyor; iki değer de duruyor', async () => {
    agYok()
    await degistir('doz', '5 mg')
    await kapatAc()
    expect(await deger('doz')).toBe('5 mg')
    agGeldi()
    const baska = join(geciciKlasor(), 'baska2')
    const kanallar = new Map<string, (...a: unknown[]) => Promise<unknown>>()
    const k = await kopruyuKur({ handle: (ad, f) => void kanallar.set(ad, f as never) }, Promise.resolve({ durum: 'hazır', agYolu: o.agYolu, soruldu: false }), baska, { ozetlerDegisti: () => undefined })
    const onun = (await kanallar.get('arge:proje-karti')!(null, P)) as ProjeKartiVerisi
    await kanallar.get('arge:bilgi-degistir')!(null, structuredClone({ kimlik: P, dosyalar: onun.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '7 mg' } }))
    await k.otomatik!.hemenKaydet(P, 'genel')
    await kapanistaKaydet(Promise.resolve(k), baska, 5000)
    await gonder()
    const sorular = await program.arge.cakismalar(P)
    expect(sorular.map((s) => s.alanlar.map((a) => [a.gorunen.esas, a.gorunen.dal].sort()))).toEqual([[['5 mg', '7 mg']]])
  })

  it('Ağ yokken çöpe taşınan proje yeniden açılınca listede çöpte, kartı salt okunur; geri yüklenebiliyor', async () => {
    agYok()
    expect(await program.arge.copKutusu({ kimlikler: [P], copte: true })).toEqual({ yapilan: [P], yazilmayan: [] })
    await kapatAc()
    expect([typeof (await satir()).copte, typeof (await kart()).copte]).toEqual(['string', 'string'])
    expect(await program.arge.copKutusu({ kimlikler: [P], copte: false })).toEqual({ yapilan: [P], yazilmayan: [] })
    agGeldi()
    await gonder()
    expect([(await satir()).copte ?? null, (await kart()).copte, (await bolumuOku(join(o.agYolu, 'projeler', P), 'cop_kutusu')).kayitlar.size]).toEqual([null, null, 2])
  })
})
