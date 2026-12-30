// @vitest-environment jsdom
import { act, screen } from '@testing-library/react'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, kayitYaz, klasorKimlikleri, sonDokumanYedegi, VERI_SEMA_SURUMU, yedekAl, yedekleriListele, yedekYeriniKaydet, yedekYeriniOku } from '@arge/veri'
import { agKlasoru } from '../../../kullanici_programi/src/main/ikinciYedek'
import { webdav } from '../../veri/test/yardimci/webdav'

import { dugmeyeBas, ekraniAc, geciciKlasor, olunca, program, programiKaldir, programKur, secilecekDosya, yedekYeri } from './yardimci/program'

// F5-37, F5-38: Kişisel Ayarlar › Yedek (TASARIM.md "İkinci yedek yeri" 1, 7, 8, 11), çalışan programın tamamıyla. Veriler uydurmadır. Dosya
// düzeyi: testler/veri/test/ikinciYedek.test.ts.
const yer = (ad = 'Yedek A'): string => join(geciciKlasor(), ad)
const bolum = (): string | undefined => screen.queryByRole('region', { name: 'Yedek' })?.textContent ?? undefined
const altindakiler = (yol: string): string[] => (existsSync(yol) ? readdirSync(yol, { recursive: true }).map(String).sort() : [])
const kayitli = async (): Promise<string | undefined> => (await yedekYeriniOku(program.o.agYolu))?.yol
const kopyalar = async (yol = yer()): Promise<unknown[]> => {
  const kimlik = readdirSync(join(yol, 'ARGE_Takip_Yedek'))[0]
  return (await yedekleriListele(join(yol, 'ARGE_Takip_Yedek', kimlik), 'gunluk')).map((y) => y.gecerli)
}
const ayarlar = async (): Promise<void> => {
  act(() => [...document.querySelectorAll<HTMLElement>('nav button')].find((b) => b.textContent === 'Kişisel Ayarlar')!.click())
  await olunca(() => expect(bolum()).toBeDefined())
}
const BOS = 'YedekİkinciyedekyeriSeçilmediKlasörseçSeçilmezsedokümanlaryedeklenmez,günlükyedekyalnızcaortakklasördedurur.Bütünbilgisayarlariçingeçerlidir.Songünlükyedek:Henüzalınmadı'
const bosluksuz = (): string => bolum()!.replace(/\s/g, '')
async function sec(yol: string | null): Promise<void> {
  yedekYeri.secilen = yol
  await dugmeyeBas(/^(Klasör seç)$/)
}

beforeEach(async () => {
  await programKur(['Deneme Ürün'])
  for (const ad of ['Yedek A', 'Yedek B']) mkdirSync(yer(ad))
  await ekraniAc()
})
afterEach(programiKaldir)

describe('ikinci yedek yerinin seçilmesi (F5-37)', { timeout: 60_000 }, () => {
  it('Bitti: seçilmemişken hiçbir yere bir şey yazılmıyor; seçilince yer görünüyor, ortak klasördeki günlük yedek hemen kopyalanıyor', async () => {
    await yedekAl(program.o.agYolu, { simdi: new Date() })
    await ayarlar()
    expect(bosluksuz()).toMatch(/^YedekİkinciyedekyeriSeçilmediKlasörseçSeçilmezse.*Songünlükyedek:\d\d\.\d\d\.\d{4}\d\d:\d\d$/)
    await sec(null) // pencerede vazgeçildi
    await olunca(() => expect(bolum()).toContain('Klasör seç'))
    expect([await kayitli(), altindakiler(yer())]).toEqual([undefined, []])
    await sec(yer())
    await olunca(() => expect(bolum()).toContain(yer()))
    expect(bolum()).toContain('Değiştir')
    expect(await kayitli()).toBe(yer())
    await olunca(async () => expect(await kopyalar()).toEqual([true]))
  })

  it.each([
    ['ortak klasörün kendisi', () => program.o.agYolu, 'Ortak klasörün kendisi ya da içi seçilemez.'],
    ['ortak klasörün içi', () => join(program.o.agYolu, 'projeler', 'P-0001'), 'Ortak klasörün kendisi ya da içi seçilemez.'],
    ['bilgisayarın diski', () => ((yedekYeri.kendiDiski = true), yer()), 'Bilgisayarın kendi diski seçilemez, ağdaki bir klasörü seçin.'],
    ['olmayan klasör', () => yer('Yok'), 'Bu klasöre yazılamıyor.'],
    ['yazılamayan klasör', () => (webdav.kur(yer('Yedek B'), { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) }), yer('Yedek B')), 'Bu klasöre yazılamıyor.']
  ])('Bitti: %s seçilemiyor: nedeni yazıyor, seçilen klasöre bir şey yazılmıyor, önceki yer kalıyor', async (_, yol, neden) => {
    await ayarlar()
    expect(bosluksuz()).toBe(BOS)
    const ortakta = altindakiler(program.o.agYolu)
    const secilen = yol()
    await sec(secilen)
    await olunca(() => expect(bolum()).toContain(neden))
    expect(bosluksuz().replace(neden.replace(/\s/g, ''), '')).toBe(BOS)
    webdav.kapat()
    expect([await kayitli(), altindakiler(program.o.agYolu), altindakiler(secilen).filter((ad) => /deneme|gunluk/.test(ad))]).toEqual([undefined, ortakta, []])
  })

  it('Bitti: değiştirmek onay istiyor; eski yerdekilere dokunulmuyor, yenisi denenemezse eski yer geçerli kalıyor', async () => {
    await yedekAl(program.o.agYolu, { simdi: new Date() })
    await ayarlar()
    await sec(yer())
    await olunca(async () => expect(await sonDokumanYedegi(program.o.agYolu, yer())).not.toBeNull())
    const eski = altindakiler(yer())
    yedekYeri.secilen = yer('Yok')
    const degistir = async (): Promise<void> => {
      const dugme = (): HTMLElement | undefined => [...screen.getByRole('region', { name: 'Yedek' }).querySelectorAll('button')].find((b) => b.textContent === 'Değiştir')
      await olunca(() => expect(dugme()).toBeDefined())
      act(() => dugme()!.click())
      await olunca(() => expect(document.querySelector('dialog')?.textContent).toBe('Yedek yeri değiştirilsin mi?Bundan sonraki yedekler yeni yere alınır. Eski yerdeki dosyalara dokunulmaz.VazgeçDeğiştir'))
      await dugmeyeBas('Değiştir')
    }
    await degistir()
    await olunca(() => expect(bolum()).toContain('Bu klasöre yazılamıyor.'))
    expect([await kayitli(), bolum()!.includes(yer())]).toEqual([yer(), true])
    yedekYeri.secilen = yer('Yedek B')
    await degistir()
    await olunca(() => expect(bolum()).toContain(yer('Yedek B')))
    await olunca(async () => expect(await kopyalar(yer('Yedek B'))).toEqual([true]))
    expect(altindakiler(yer())).toEqual(eski)
  })

  it('Yer ortak klasöre kaydedilemezse eski yer kalıyor, uyarı çıkıyor', async () => {
    await ayarlar()
    webdav.kur(program.o.agYolu, { hata: (i, yol) => (i === 'writeFile' && yol.includes('yedek_yeri') ? 'EIO' : null) })
    await sec(yer())
    await olunca(() => expect(document.body.textContent).toContain('Ağ klasörüne ulaşılamıyor.'))
    expect([await kayitli(), bosluksuz()]).toEqual([undefined, BOS])
  })

  it('Program salt okunurken (bakım) yer görünüyor, düğme görünmüyor', async () => {
    await kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: new Date().toISOString(), veri: { acik: true }, degisenAlanlar: [] })
    await act(async () => void (await program.kurulum.izleyici.denetle()))
    await ayarlar()
    expect(bosluksuz()).toBe(BOS.replace('Klasörseç', ''))
  })

  it('Ortak klasör okunamıyorken "Seçilmedi" yazılmıyor; ulaşılınca bölüm geliyor', async () => {
    webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
    await act(async () => void (await program.kurulum.izleyici.denetle()))
    act(() => [...document.querySelectorAll<HTMLElement>('nav button')].find((b) => b.textContent === 'Kişisel Ayarlar')!.click())
    await olunca(() => expect(screen.queryByRole('region', { name: 'Ortak klasör' })).not.toBeNull())
    expect(bolum()).toBeUndefined()
    webdav.kapat()
    await act(async () => void (await program.kurulum.izleyici.denetle()))
    await olunca(() => expect(bosluksuz()).toBe(BOS))
  })
})

describe('dokümanların yedeği ekranda (F5-38)', { timeout: 60_000 }, () => {
  const dokumanlar = (): string => join(program.o.agYolu, 'projeler', 'P-0001', 'dokumanlar')
  const kopyalari = async (): Promise<string[]> => {
    const k = join(yer(), 'ARGE_Takip_Yedek', (await klasorKimlikleri(program.o.agYolu))[0].replace('.dat', ''), 'dokumanlar', 'P-0001')
    return existsSync(k) ? readdirSync(k).sort() : []
  }

  it('Bitti: yer seçilince dokümanlar yedekleniyor; açık ekranda son doküman yedeği ve alınamayanların adları beliriyor. Eklenen doküman da kopyalanıyor', async () => {
    for (const ad of ['Rapor.docx', 'Kilitli.docx']) writeFileSync(join(dokumanlar(), ad), ad)
    await ayarlar()
    webdav.kur(program.o.agYolu, { hata: (i, yol) => (i === 'open' && yol.endsWith('Kilitli.docx') ? 'EIO' : null) })
    await sec(yer())
    await olunca(() => expect(bolum()).toMatch(/Son doküman yedeği: \d\d\.\d\d\.\d{4} \d\d:\d\d1 dokümanın yedeği alınamadıKilitli\.docx$/))
    expect(await kopyalari()).toEqual(['Rapor.docx'])
    const s = await program.arge.dokumanHazirla({ kimlik: 'P-0001', kaynak: secilecekDosya(), saklama: 'kopya' })
    expect(s.durum).toBe('hazır')
    await olunca(async () => expect(await kopyalari()).toEqual(['Not.pdf', 'Rapor.docx']))
  })

  it('Bitti: 7 günden uzun süredir tamamlanmadıysa uyarı şeridi çıkıyor', async () => {
    await yedekYeriniKaydet(program.o.agYolu, yer('Yok'), new Map(), { simdi: new Date(Date.now() - 9 * 86_400_000), devam: () => true })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    act(() => program.kurulum.baslat!())
    await olunca(() => expect(document.body.textContent).toContain('9 gündür doküman yedeği alınamadı.'))
    vi.restoreAllMocks()
  })
})

describe('seçilen klasörün ağ adresi (F5-37)', () => {
  it('Bitti: harfli sürücünün tam ağ adresi alınıyor; bilgisayarın kendi diski ve kendi paylaşımı ağ klasörü sayılmıyor', async () => {
    const gercek = async (yol: string): Promise<string> => (yol.startsWith('Z:') ? `\\\\ornek\\Yedek\\${yol.slice(3)}` : yol)
    for (const [yol, beklenen] of [
      ['Z:\\Arge', '\\\\ornek\\Yedek\\Arge'],
      ['Z:\\', '\\\\ornek\\Yedek\\'],
      ['\\\\ornek@SSL\\DavWWWRoot\\Yedek', '\\\\ornek@SSL\\DavWWWRoot\\Yedek'],
      ['\\\\ornek\\Yedek', '\\\\ornek\\Yedek'],
      ['C:\\Yedek', null],
      ['\\\\localhost\\c$\\Yedek', null],
      ['\\\\127.0.0.1\\Yedek', null],
      [`\\\\${hostname().toUpperCase()}\\Yedek`, null],
      [`\\\\${hostname()}.ornek.local\\Yedek`, null],
      ['\\\\?\\C:\\Yedek', null],
      ['\\\\ornek', null]
    ] as const) expect([yol, await agKlasoru(yol, gercek)]).toEqual([yol, beklenen])
    await expect(agKlasoru('Y:\\Yedek', async () => Promise.reject(new Error('ENOENT')))).rejects.toThrow()
  })
})
