import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 1. ret (D6/D8): Bakım kaydının okunamadığı durumları taklit etmek için node:fs/promises sarılır. Yol, verilen parçayla
// bitiyor ya da onu içeriyorsa ilgili çağrı verilen hata koduyla reddedilir.
const ariza = vi.hoisted(() => ({
  listeleme: null as null | { yol: string; kod: string }, // readdir(yol) reddedilir
  okuma: null as null | { icerir: string; kod: string }, // readFile: yol bunu içeriyorsa reddedilir
  yazma: null as null | { icerir: string; kod: string } // writeFile: yol bunu içeriyorsa reddedilir
}))
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  const hata = (kod: string): never => {
    throw Object.assign(new Error(`arıza (test): ${kod}`), { code: kod })
  }
  return {
    ...m,
    readdir: (async (yol: unknown, ...geri: unknown[]) => {
      if (ariza.listeleme !== null && yol === ariza.listeleme.yol) hata(ariza.listeleme.kod)
      return (m.readdir as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.readdir,
    readFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (ariza.okuma !== null && typeof yol === 'string' && yol.includes(ariza.okuma.icerir)) hata(ariza.okuma.kod)
      return (m.readFile as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.readFile,
    writeFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (ariza.yazma !== null && typeof yol === 'string' && yol.includes(ariza.yazma.icerir)) hata(ariza.yazma.kod)
      return (m.writeFile as (...a: unknown[]) => Promise<void>)(yol, ...geri)
    }) as typeof m.writeFile
  }
})

import {
  BAKIM_BOLUMU,
  bakimDurumu,
  bekleyenleriListele,
  bekleyenleriGonder,
  bolumuOku,
  cakismalariBul,
  eskiKayitlariTemizle,
  gecmisBolumunuBirlestir,
  gecmiseYaz,
  guncelOzetiOku,
  kayitYaz,
  kayitYazVeyaBeklet,
  klasorYapisiniKur,
  otomatikBirlestir,
  ozetiGuncelle,
  ozetiOku,
  secimleBirlestir,
  semaDonustur,
  VERI_SEMA_SURUMU,
  yeniProjeOlustur,
  type Kayit,
  type OzetUretici
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown, sema = VERI_SEMA_SURUMU): Kayit => ({
  sema,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: []
})

const bakimAcikMi = async (kok: string): Promise<boolean> => (await bakimDurumu(kok)).durum === 'açık'

const uretici: OzetUretici = (p) => ({ ad: (p.bolumler.get('genel')?.esas?.kayit.veri as { ad?: string } | undefined)?.ad ?? null })

// Klasör ağacının anlık görüntüsü: her dosyanın göreli yolu ve içeriği, her klasörün yolu.
function goruntu(kok: string): string[] {
  const satirlar: string[] = []
  const gez = (klasor: string, gorece: string): void => {
    for (const ad of readdirSync(klasor).sort()) {
      const yol = join(klasor, ad)
      const g = `${gorece}/${ad}`
      if (statSync(yol).isDirectory()) {
        satirlar.push(`${g}/`)
        gez(yol, g)
      } else satirlar.push(`${g} = ${readFileSync(yol, 'utf8')}`)
    }
  }
  gez(kok, '')
  return satirlar
}

describe('bakım modu (F1-22; yerel geçici klasör)', () => {
  let tmp: string
  let kok: string
  let bekleyen: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-bakim-'))
    kok = join(tmp, 'ag')
    bekleyen = join(tmp, 'yerel', 'bekleyen')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    ariza.listeleme = null
    ariza.okuma = null
    ariza.yazma = null
    rmSync(tmp, { recursive: true, force: true })
  })

  const sistem = (): string => join(kok, 'sistem')
  let bakimSon: string | null = null
  const bakimYaz = async (acik: boolean): Promise<void> => {
    const s = await bolumuOku(sistem(), BAKIM_BOLUMU)
    const n = Math.max(0, ...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
    bakimSon = await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, n, s.esas === null ? [] : [s.esas.ad], { acik }))
  }

  it('Bitti: bakım açıkken hiçbir dosya yazılmıyor; yazma işlevleri "bakım modu" döndürüyor, okuma çalışıyor', async () => {
    // Hazırlık (bakım kapalıyken): proje, özet, çakışan dallar, eski kayıtlar, eski şemalı bölüm, bekleyen kayıt
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'X', sorumlu: 'A' } } })
    const ozetler = join(kok, 'ozetler')
    await ozetiGuncelle(ozetler, p.klasor, 'P-0001', uretici)
    const esas = await kayitYaz(p.klasor, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Y', sorumlu: 'A' }))
    const dal = await kayitYaz(p.klasor, kayit('genel', 2, [p.kayitlar.genel], { ad: 'X', sorumlu: 'B' }))
    await kayitYaz(p.klasor, kayit('gecmis_2026', 1, [], { girisler: [] }))
    let onceki = p.kayitlar.tedarik
    for (let n = 2; n <= 14; n++) onceki = await kayitYaz(p.klasor, kayit('tedarik', n, [onceki], { n }))
    const agKopuk = join(tmp, 'baska-kok') // bekleyen kayıt: var olmayan bir köke yazılamadı
    await kayitYazVeyaBeklet(agKopuk, 'projeler/P-0001', kayit('genel', 3, [esas], { ad: 'Z', sorumlu: 'A' }), bekleyen)
    expect(readdirSync(bekleyen).length).toBe(1)

    await bakimYaz(true)
    expect(await bakimAcikMi(kok)).toBe(true)
    const once = { ag: goruntu(kok), yerel: goruntu(join(tmp, 'yerel')) }
    const b = { bakimKoku: kok }
    const bakim = { durum: 'bakım modu' }
    const s = await bolumuOku(p.klasor, 'genel')
    const [esasAd, dalAd] = s.esas?.ad === esas ? [esas, dal] : [dal, esas]

    expect(await kayitYazVeyaBeklet(kok, 'projeler/P-0001', kayit('genel', 3, [esasAd], { ad: 'W', sorumlu: 'A' }), bekleyen, b)).toEqual(bakim)
    expect(await bekleyenleriGonder(kok, bekleyen, b)).toMatchObject({ bakimModu: true, gonderilenler: [], bekleyenler: [{ neden: 'bakım modu' }] })
    expect(await yeniProjeOlustur(kok, b)).toEqual(bakim)
    expect(await klasorYapisiniKur(join(tmp, 'yeni-kok-yok'), b)).toMatchObject({ olusturulanlar: [], sorunlar: [] }) // bakımı kendi kökünden okur: kapalı
    rmSync(join(kok, 'yedekler'), { recursive: true }) // eksik bir klasör: bakım açıkken oluşturulmamalı
    const onceYedeksiz = goruntu(kok)
    expect(await klasorYapisiniKur(kok, b)).toMatchObject({ bakimModu: true, olusturulanlar: [] })
    expect(goruntu(kok)).toEqual(onceYedeksiz)
    mkdirSync(join(kok, 'yedekler'))
    expect(await ozetiGuncelle(ozetler, p.klasor, 'P-0001', uretici, b)).toEqual(bakim)
    expect(await gecmiseYaz(p.klasor, [{ kayit: 'x', alan: 'ad', once: 'X', sonra: 'Y', tarih: '2026-12-21T09:00:00.000Z' }] as never, b)).toEqual({ yazilanlar: [], guncellemeGerekiyor: [], bakimModu: true })
    expect((await gecmisBolumunuBirlestir(p.klasor, 'gecmis_2026', b)).kayitlar.size).toBe(1)
    expect(await otomatikBirlestir(p.klasor, s, esasAd, dalAd, b)).toEqual(bakim)
    expect(await secimleBirlestir(p.klasor, s, esasAd, dalAd, { ad: 'esas', sorumlu: 'dal' }, b)).toEqual(bakim)
    const patent = await bolumuOku(p.klasor, 'patent')
    expect(await semaDonustur(p.klasor, patent, [{ kaynak: VERI_SEMA_SURUMU, donustur: (v) => v }], { ...b, programSemasi: VERI_SEMA_SURUMU + 1 })).toEqual(bakim) // dönüşüm adayı: uydurma yeni program şeması
    const tedarik = await bolumuOku(p.klasor, 'tedarik')
    expect(await eskiKayitlariTemizle(p.klasor, tedarik, b)).toMatchObject({ silinenler: [], atlandi: 'Bakım modu' })

    expect(goruntu(kok)).toEqual(once.ag) // ağda hiçbir dosya yazılmadı, silinmedi
    expect(goruntu(join(tmp, 'yerel'))).toEqual(once.yerel) // bekleyen\ klasörüne de yazılmadı

    // Okuma çalışıyor
    expect((await bolumuOku(p.klasor, 'genel')).kayitlar.size).toBe(3)
    expect(cakismalariBul(await bolumuOku(p.klasor, 'genel')).dalUclari.length).toBe(1)
    expect((await ozetiOku(ozetler, 'P-0001')).ozet).toEqual({ ad: 'X' })

    // Bakım kapanınca yazma yeniden çalışıyor
    await bakimYaz(false)
    expect(await bakimAcikMi(kok)).toBe(false)
    expect((await kayitYazVeyaBeklet(kok, 'projeler/P-0001', kayit('genel', 3, [esasAd], { ad: 'W', sorumlu: 'A' }), bekleyen, b)).durum).toBe('yazıldı')
    expect((await yeniProjeOlustur(kok, b)).durum).toBe('oluşturuldu')
  })

  it('Bitti: bakım modunda özet okuması hata vermiyor; eldeki özet "güncel değil" işaretiyle dönüyor, yeni özet yazılmıyor', async () => {
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'X' } } })
    const ozetler = join(kok, 'ozetler')
    await ozetiGuncelle(ozetler, p.klasor, 'P-0001', uretici)
    await kayitYaz(p.klasor, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Y' })) // özet eskidi
    await bakimYaz(true)
    const once = goruntu(ozetler)
    const s = await guncelOzetiOku(ozetler, p.klasor, 'P-0001', uretici, { bakimKoku: kok })
    expect(s).toMatchObject({ ozet: { ad: 'X' }, guncel: false, yenidenUretildi: false, guncelleme: { durum: 'bakım modu' } })
    expect(goruntu(ozetler)).toEqual(once)
    // Özet zaten güncelse bakım modunda da "güncel" dönüyor (yazmaya gerek yok)
    await bakimYaz(false)
    await guncelOzetiOku(ozetler, p.klasor, 'P-0001', uretici, { bakimKoku: kok })
    await bakimYaz(true)
    expect(await guncelOzetiOku(ozetler, p.klasor, 'P-0001', uretici, { bakimKoku: kok })).toMatchObject({ ozet: { ad: 'Y' }, guncel: true })
  })

  it('bakimKoku verilmezse (Kontrol Paneli) bakım açıkken de yazılıyor', async () => {
    await bakimYaz(true)
    expect((await yeniProjeOlustur(kok)).durum).toBe('oluşturuldu')
  })

  describe('bakım kaydı okunamıyor: durum bilinmiyor (1. ret, D6/D8)', () => {
    let p: Awaited<ReturnType<typeof projeOlustur>>
    const hedef = 'projeler/P-0001'
    const agDosyalari = (): string[] => readdirSync(p.klasor).sort()

    beforeEach(async () => {
      p = await projeOlustur(kok, { veriler: { genel: { ad: 'X' } } })
      await ozetiGuncelle(join(kok, 'ozetler'), p.klasor, 'P-0001', uretici)
    })

    for (const kod of ['EIO', 'EACCES', 'EPERM', 'ETIMEDOUT']) {
      it(`(a) bakım açık, sistem\\ listelenemiyor (${kod}), proje klasörü çalışıyor: ağa hiçbir şey yazılmıyor`, async () => {
        await bakimYaz(true)
        // bekleyen bir kayıt hazırla (gönderim denemesi için)
        ariza.yazma = { icerir: 'P-0001', kod: 'EIO' }
        await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Y' }), bekleyen)
        ariza.yazma = null
        ariza.listeleme = { yol: sistem(), kod }
        expect(await bakimDurumu(kok)).toEqual({ durum: 'bilinmiyor', hata: kod })
        const once = { ag: goruntu(kok), bekleyen: (await bekleyenleriListele(bekleyen)).bekleyenler.length }
        const b = { bakimKoku: kok }

        const s = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Z' }), bekleyen, b)
        expect(s).toMatchObject({ durum: 'bekliyor', hata: kod }) // ağa değil bekleyen\ klasörüne
        expect((await bekleyenleriListele(bekleyen)).bekleyenler.length).toBe(once.bekleyen + 1)
        const g = await bekleyenleriGonder(kok, bekleyen, b)
        expect(g).toMatchObject({ gonderilenler: [], bakimBilinmiyor: kod })
        expect(g.bekleyenler.length).toBe(once.bekleyen + 1)
        expect(g.bekleyenler.every((x) => x.neden === `bakım durumu bilinmiyor: ${kod}`)).toBe(true)
        await expect(yeniProjeOlustur(kok, b)).rejects.toMatchObject({ code: kod })
        await expect(ozetiGuncelle(join(kok, 'ozetler'), p.klasor, 'P-0001', uretici, b)).rejects.toMatchObject({ code: kod })
        await kayitYaz(p.klasor, kayit('genel', 2, [p.kayitlar.genel], { ad: 'eskitir' })) // (bakımsız) özet eskisin
        const sonrakiAg = goruntu(kok)
        expect(await guncelOzetiOku(join(kok, 'ozetler'), p.klasor, 'P-0001', uretici, b)).toMatchObject({ guncel: false, hata: kod })
        expect(goruntu(kok)).toEqual(sonrakiAg) // özet yazılmadı
        expect(sonrakiAg.filter((x) => !x.includes('eskitir'))).toEqual(once.ag) // öncesinde de ağa yazılan tek dosya testin kendi kaydı
      })
    }

    it('(b) bakım kapalı, bakım kaydı listede var ama okunamıyor, ağa da yazılamıyor: kayıt bekliyor, gönderim yok', async () => {
      await bakimYaz(false)
      ariza.okuma = { icerir: `${BAKIM_BOLUMU}_r`, kod: 'EIO' }
      ariza.yazma = { icerir: 'P-0001', kod: 'EIO' }
      expect(await bakimDurumu(kok)).toEqual({ durum: 'bilinmiyor', hata: 'EIO' })
      const once = agDosyalari()
      const b = { bakimKoku: kok }
      const s = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Y' }), bekleyen, b)
      expect(s).toMatchObject({ durum: 'bekliyor', hata: 'EIO' }) // "bakım modu" değil; kayıt kaybolmuyor
      expect((await bekleyenleriListele(bekleyen)).bekleyenler.map((x) => x.kayit.veri)).toEqual([{ ad: 'Y' }])
      expect(await bekleyenleriGonder(kok, bekleyen, b)).toMatchObject({ gonderilenler: [], bakimBilinmiyor: 'EIO' })
      expect(agDosyalari()).toEqual(once)
      // Ağ yazması çalışsa da bakım kaydı okunamadıkça ağa yazılmıyor
      ariza.yazma = null
      expect(await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [p.kayitlar.genel], { ad: 'Y2' }), bekleyen, b)).toMatchObject({ durum: 'bekliyor', hata: 'EIO' })
      expect(agDosyalari()).toEqual(once)
      // Bakım kaydı yeniden okunabilince bekleyenler gidiyor
      ariza.okuma = null
      const g = await bekleyenleriGonder(kok, bekleyen, b)
      expect(g.gonderilenler.length).toBe(2)
      expect(g.bakimBilinmiyor).toBeUndefined()
    })

    it('Okunamayan kayıtlardan biri açık diyorsa açık; bozuk içerik yine açık sayılıyor', async () => {
      await bakimYaz(false)
      const r1 = bakimSon!
      const okunamayan = await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 2, [r1], { acik: false }))
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 2, [r1], { acik: true }))
      ariza.okuma = { icerir: okunamayan, kod: 'EIO' }
      expect(await bakimDurumu(kok)).toEqual({ durum: 'açık' })
    })
  })

  describe('bakım kaydının okunması', () => {
    it('sistem\\ klasörü ya da bakım kaydı yoksa kapalı', async () => {
      expect(await bakimAcikMi(kok)).toBe(false)
      expect(await bakimAcikMi(join(tmp, 'yok'))).toBe(false)
    })

    it('en yeni kayıt geçerli: açık / kapalı', async () => {
      await bakimYaz(true)
      expect(await bakimAcikMi(kok)).toBe(true)
      await bakimYaz(false)
      expect(await bakimAcikMi(kok)).toBe(false)
    })

    it('aynı sıra numaralı iki kayıttan biri açıksa açık', async () => {
      await bakimYaz(false)
      const r1 = bakimSon!
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 2, [r1], { acik: false }))
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 2, [r1], { acik: true }))
      expect(await bakimAcikMi(kok)).toBe(true)
    })

    it('en yeni kayıt okunamıyorsa (bozuk ya da geçersiz değer) açık sayılıyor; daha yeni geçerli kayıt yazılınca düzeliyor', async () => {
      await bakimYaz(false)
      writeFileSync(join(sistem(), `${BAKIM_BOLUMU}_r2_deadbeef.dat`), '{bozuk')
      expect(await bakimAcikMi(kok)).toBe(true)
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 3, [bakimSon!], { acik: false }))
      expect(await bakimAcikMi(kok)).toBe(false)
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 4, [bakimSon!], { acik: 'evet' }))
      expect(await bakimAcikMi(kok)).toBe(true)
    })

    it('daha eski bir kayıt bozuksa en yeni kayda göre karar veriliyor', async () => {
      writeFileSync(join(sistem(), `${BAKIM_BOLUMU}_r1_deadbeef.dat`), '{bozuk')
      await kayitYaz(sistem(), kayit(BAKIM_BOLUMU, 2, [`${BAKIM_BOLUMU}_r1_deadbeef.dat`], { acik: false }))
      expect(await bakimAcikMi(kok)).toBe(false)
    })
  })
})
