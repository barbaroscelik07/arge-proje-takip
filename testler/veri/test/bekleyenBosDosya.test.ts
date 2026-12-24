import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bekleyenleriGonder,
  bekleyenleriListele,
  bellektekiBekleyenler,
  BOS_DOSYA_KORUMA_SURESI_MS,
  bolumuOku,
  bosBekleyenDosyalariniSil,
  cakismalariBul,
  kayitYaz,
  kayitYazVeyaBeklet,
  VERI_SEMA_SURUMU,
  type BekleyenAyarlari,
  type Kayit
} from '../../../ortak/veri/src/index'

// F2-23a: Bekleyen kayıtlarda yarım dosya (KARARLAR 22.12.2026 09:51). Dolu disk, dosya oluştuktan sonra içeriği
// yazılamayan bir yazıcıyla taklit edilir (ENOSPC).
const DISK_DOLU: BekleyenAyarlari['yerelYazici'] = async () => Promise.reject(Object.assign(new Error('ENOSPC: no space left on device (test)'), { code: 'ENOSPC' }))
const hedef = 'projeler/P-0001'
const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum: 'genel', n, dayanak, tarih: '2026-12-22T09:00:00.000Z', veri, degisenAlanlar: [] })

describe('bekleyen kayıtlarda yarım dosya (F2-23a; yerel geçici klasörler)', () => {
  let tmp: string
  let kok: string
  let agYok: string // ağ klasörüne ulaşılamıyor (kök yok)
  let bekleyen: string
  let proje: string
  let r1: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-bosdosya-'))
    kok = join(tmp, 'ag')
    agYok = join(tmp, 'ag_yok')
    bekleyen = join(tmp, 'bekleyen')
    proje = join(kok, 'projeler', 'P-0001')
    mkdirSync(proje, { recursive: true })
    r1 = await kayitYaz(proje, kayit(1, [], { adim: 1 }))
  })

  afterEach(async () => {
    await bekleyenleriGonder(kok, bekleyen) // bellekte kalan olmasın (testler birbirini etkilemesin)
    rmSync(tmp, { recursive: true, force: true })
  })

  const dosyalar = (): string[] => (readdirSync(tmp).includes('bekleyen') ? readdirSync(bekleyen).sort() : [])

  it('Bitti: dolu diskte üç başarısız kayıttan sonra bekleyen\\ klasöründe boş dosya kalmıyor; disk düzelince kayıtlar kayıpsız gönderiliyor', async () => {
    const a = await kayitYazVeyaBeklet(agYok, hedef, kayit(2, [r1], { adim: 2 }), bekleyen, { yerelYazici: DISK_DOLU })
    expect(a).toMatchObject({ durum: 'bellekte', hata: 'ENOSPC' })
    const b = await kayitYazVeyaBeklet(agYok, hedef, kayit(3, [(a as { ad: string }).ad], { adim: 3 }), bekleyen, { yerelYazici: DISK_DOLU })
    const c = await kayitYazVeyaBeklet(agYok, hedef, kayit(4, [(b as { ad: string }).ad], { adim: 4 }), bekleyen, { yerelYazici: DISK_DOLU })
    expect([b, c].map((x) => [x.durum, (x as { hata: string }).hata])).toEqual([['bellekte', 'ENOSPC'], ['bellekte', 'ENOSPC']])
    expect(dosyalar()).toEqual([]) // boş ya da yarım dosya yok
    expect(bellektekiBekleyenler(bekleyen).map((x) => x.kayit.veri)).toEqual([{ adim: 2 }, { adim: 3 }, { adim: 4 }])
    // Disk hâlâ doluyken gönderim: bellektekiler yazılamıyor, hiçbir şey gönderilmiyor, dosya kalmıyor
    const g0 = await bekleyenleriGonder(kok, bekleyen, { yerelYazici: DISK_DOLU })
    expect(g0.gonderilenler).toEqual([])
    expect(dosyalar()).toEqual([])
    // Disk düzeldi: üç kayıt sırasıyla ve zinciriyle ağa geçiyor
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.gonderilenler).toHaveLength(3)
    expect(bellektekiBekleyenler(bekleyen)).toEqual([])
    const s = await bolumuOku(proje, 'genel')
    expect(s.esas!.kayit).toMatchObject({ n: 4, veri: { adim: 4 } })
    const zincir: unknown[] = []
    for (let ad: string | undefined = s.esas!.ad; ad !== undefined; ad = s.kayitlar.get(ad)?.kayit.dayanak[0]) zincir.push(s.kayitlar.get(ad)?.kayit.veri)
    expect(zincir).toEqual([{ adim: 4 }, { adim: 3 }, { adim: 2 }, { adim: 1 }])
    expect(dosyalar().filter((d) => d.startsWith('bekleyen_'))).toEqual([])
  })

  it('Bellekte kayıt varken gelen yeni kayıt da sırayı korumak için bellekte bekliyor; disk düzelince eklenme sırasıyla klasöre yazılıyor', async () => {
    const a = await kayitYazVeyaBeklet(agYok, hedef, kayit(2, [r1], { adim: 2 }), bekleyen, { yerelYazici: DISK_DOLU, tarih: new Date('2026-12-22T09:00:00Z') })
    expect(a.durum).toBe('bellekte')
    // Disk düzeldi; ağ hâlâ yok: önce bellekteki, sonra yeni kayıt klasöre yazılıyor
    const b = await kayitYazVeyaBeklet(agYok, hedef, kayit(3, [(a as { ad: string }).ad], { adim: 3 }), bekleyen, { tarih: new Date('2026-12-22T09:05:00Z') })
    expect(b).toMatchObject({ durum: 'bekliyor' })
    const l = await bekleyenleriListele(bekleyen)
    expect(l.bekleyenler.map((x) => [x.kayit.veri, x.eklendi])).toEqual([
      [{ adim: 2 }, '2026-12-22T09:00:00.000Z'],
      [{ adim: 3 }, '2026-12-22T09:05:00.000Z']
    ])
  })

  it('Bitti: önceden kalmış 0 baytlık dosyalar siliniyor; bozuk içerikli dosya silinmiyor ve bozuk olarak bildiriliyor', async () => {
    mkdirSync(bekleyen)
    const eski = new Date(Date.now() - 10 * 60_000)
    for (const d of ['bekleyen_000000000000001_0001_aaaaaaaa.dat', 'eslesme_bbbbbbbb_genel_r2_cccccccc.dat']) {
      writeFileSync(join(bekleyen, d), '')
      utimesSync(join(bekleyen, d), eski, eski)
    }
    writeFileSync(join(bekleyen, 'bekleyen_000000000000002_0002_dddddddd.dat'), '{yarım')
    utimesSync(join(bekleyen, 'bekleyen_000000000000002_0002_dddddddd.dat'), eski, eski)
    writeFileSync(join(bekleyen, 'bekleyen_000000000000003_0003_eeeeeeee.dat'), '') // yeni (koruma süresinde): silinmez
    expect(await bosBekleyenDosyalariniSil(bekleyen)).toEqual(['bekleyen_000000000000001_0001_aaaaaaaa.dat', 'eslesme_bbbbbbbb_genel_r2_cccccccc.dat'])
    expect(dosyalar()).toEqual(['bekleyen_000000000000002_0002_dddddddd.dat', 'bekleyen_000000000000003_0003_eeeeeeee.dat'])
    // Koruma süresi geçince o da siliniyor; bozuk dosya yine kalıyor ve gönderimde bozuk olarak bildiriliyor
    expect(await bosBekleyenDosyalariniSil(bekleyen, new Date(Date.now() + BOS_DOSYA_KORUMA_SURESI_MS + 1000))).toEqual(['bekleyen_000000000000003_0003_eeeeeeee.dat'])
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bozuklar).toEqual(['bekleyen_000000000000002_0002_dddddddd.dat'])
    expect(dosyalar()).toEqual(['bekleyen_000000000000002_0002_dddddddd.dat'])
  })

  it('Gönderimden önce 0 baytlık dosyalar siliniyor', async () => {
    mkdirSync(bekleyen)
    const eski = new Date(Date.now() - 10 * 60_000)
    writeFileSync(join(bekleyen, 'bekleyen_000000000000001_0001_aaaaaaaa.dat'), '')
    utimesSync(join(bekleyen, 'bekleyen_000000000000001_0001_aaaaaaaa.dat'), eski, eski)
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bozuklar).toEqual([])
    expect(dosyalar()).toEqual([])
  })

  it('Denetimde istenen: temizlik o anda yazılmakta olan (henüz 0 bayt görünen) bekleyen kaydı silmiyor', async () => {
    // Yavaş yazıcı: dosya oluştuktan sonra içerik gecikmeli yazılıyor (bu arada dosya 0 bayt görünür)
    const yavas: BekleyenAyarlari['yerelYazici'] = async (f, metin) => {
      await new Promise((r) => setTimeout(r, 20))
      await f.writeFile(metin, 'utf8')
    }
    const gelecek = new Date(Date.now() + 24 * 3600_000) // koruma süresi dışında: yalnızca "yazılıyor" koruması sınanır
    let durdur = false
    const silinenler: string[] = []
    const temizlik = (async () => {
      while (!durdur) {
        silinenler.push(...(await bosBekleyenDosyalariniSil(bekleyen, gelecek)))
        await new Promise((r) => setTimeout(r, 1))
      }
    })()
    const sonuclar = []
    for (let i = 0; i < 10; i++) sonuclar.push(await kayitYazVeyaBeklet(agYok, hedef, kayit(2 + i, [r1], { i }), bekleyen, { yerelYazici: yavas }))
    durdur = true
    await temizlik
    expect(sonuclar.every((x) => x.durum === 'bekliyor')).toBe(true)
    expect(silinenler).toEqual([])
    const l = await bekleyenleriListele(bekleyen)
    expect(l.bozuklar).toEqual([])
    expect(l.bekleyenler.map((x) => x.kayit.veri)).toEqual(Array.from({ length: 10 }, (_, i) => ({ i })))
  })

  it('Eşleşme dosyası yazılamazsa yarım dosya kalmıyor; sonraki gönderim kaydı ağda bulup eşleşmeyi yazıyor', async () => {
    const a = await kayitYazVeyaBeklet(agYok, hedef, kayit(2, [r1], { adim: 2 }), bekleyen)
    expect(a.durum).toBe('bekliyor')
    // Yalnızca eşleşme dosyasının içeriği yazılamıyor (bekleyen kayıt zaten klasörde)
    await expect(bekleyenleriGonder(kok, bekleyen, { yerelYazici: DISK_DOLU })).rejects.toMatchObject({ code: 'ENOSPC' })
    expect(dosyalar().filter((d) => d.startsWith('eslesme_'))).toEqual([])
    expect(dosyalar().filter((d) => d.startsWith('bekleyen_'))).toHaveLength(1)
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.gonderilenler).toMatchObject([{ zatenVardi: true }])
    expect(dosyalar().filter((d) => d.startsWith('eslesme_'))).toHaveLength(1)
    expect(JSON.parse(readFileSync(join(bekleyen, dosyalar().find((d) => d.startsWith('eslesme_'))!), 'utf8'))).toMatchObject({ bekleyenAd: (a as { ad: string }).ad })
  })

  it('RET 1 (D4): aynı anda bekletilen kayıtlar ve boşaltmalarda bellekteki hiçbir kayıt kaybolmuyor ve iki kez yazılmıyor', async () => {
    let dolu = true
    const rastgeleYazici: BekleyenAyarlari['yerelYazici'] = async (f, metin) => {
      await new Promise((r) => setTimeout(r, Math.floor(Math.random() * 4)))
      if (dolu) throw Object.assign(new Error('ENOSPC (test)'), { code: 'ENOSPC' })
      await f.writeFile(metin, 'utf8')
    }
    const saklananlar: number[] = []
    for (let tur = 0; tur < 5; tur++) {
      const isler: Promise<unknown>[] = []
      for (let i = 0; i < 12; i++) {
        const no = tur * 12 + i
        isler.push(
          (async () => {
            await new Promise((r) => setTimeout(r, Math.floor(Math.random() * 6)))
            if (i % 4 === 3) dolu = !dolu // disk arada doluyor ve boşalıyor
            const r = await kayitYazVeyaBeklet(agYok, hedef, kayit(2 + no, [r1], { no }), bekleyen, { yerelYazici: rastgeleYazici })
            if (r.durum === 'bekliyor' || r.durum === 'bellekte') saklananlar.push(no)
          })()
        )
        if (i % 3 === 0) isler.push(bekleyenleriGonder(agYok, bekleyen, { yerelYazici: rastgeleYazici })) // boşaltma (ağ yok)
      }
      await Promise.all(isler)
    }
    expect(saklananlar).toHaveLength(60)
    // Disk ve ağ düzeldi: saklanan her kayıt ağda tam bir kez
    dolu = false
    await bekleyenleriGonder(kok, bekleyen)
    expect(bellektekiBekleyenler(bekleyen)).toEqual([])
    const s = await bolumuOku(proje, 'genel')
    const nolar = [...s.kayitlar.values()].map((o) => (o.kayit.veri as { no?: number }).no).filter((n): n is number => n !== undefined)
    expect(nolar.sort((a, b) => a - b)).toEqual(Array.from({ length: 60 }, (_, i) => i))
    expect(dosyalar().filter((d) => d.startsWith('bekleyen_'))).toEqual([])
  })

  it('RET 1 (D4): denetimdeki sıra: A klasöre yazılırken C belleğe alınıyor, boşaltma başlıyor, A hata alıyor; A kaybolmuyor', async () => {
    const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const no = (metin: string) => (JSON.parse(metin) as { kayit: { veri: { no: string } } }).kayit.veri.no
    const enospc = () => Object.assign(new Error('ENOSPC (test)'), { code: 'ENOSPC' })
    const W: BekleyenAyarlari['yerelYazici'] = async (f, metin) => {
      if (no(metin) === 'A') {
        await bekle(25)
        throw enospc() // A'nın yazması sürüp boşaltma sırasında hata alıyor
      }
      throw enospc() // C hemen hata alıyor
    }
    const W2: BekleyenAyarlari['yerelYazici'] = async (f, metin) => {
      await bekle(40) // disk düzeldi; boşaltma yavaş
      await f.writeFile(metin, 'utf8')
    }
    const a = kayitYazVeyaBeklet(agYok, hedef, kayit(2, [r1], { no: 'A' }), bekleyen, { yerelYazici: W })
    await bekle(5)
    const c = kayitYazVeyaBeklet(agYok, hedef, kayit(3, [r1], { no: 'C' }), bekleyen, { yerelYazici: W })
    await bekle(5)
    const bosaltma = bekleyenleriGonder(agYok, bekleyen, { yerelYazici: W2 })
    const [ra, rc] = await Promise.all([a, c, bosaltma])
    expect([ra.durum, rc.durum]).toEqual(['bellekte', 'bellekte'])
    await bekleyenleriGonder(kok, bekleyen)
    const s = await bolumuOku(proje, 'genel')
    const nolar = [...s.kayitlar.values()].map((o) => (o.kayit.veri as { no?: string }).no).filter(Boolean)
    expect(nolar.sort()).toEqual(['A', 'C']) // ikisi de ağda, birer kez
    expect(bellektekiBekleyenler(bekleyen)).toEqual([])
  })

  it('RET 1 (D4; KARARLAR 21.12.2026 10:38): kayıt bellekten klasöre geçerken ona dayanan kayıt ağda olmayan ada dayanmıyor (klasörde başka bekleyenler varken)', async () => {
    for (let tur = 0; tur < 40; tur++) {
      rmSync(join(kok, 'projeler'), { recursive: true, force: true })
      rmSync(bekleyen, { recursive: true, force: true })
      mkdirSync(proje, { recursive: true })
      mkdirSync(join(kok, 'projeler', 'P-0002'), { recursive: true })
      const ilk = await kayitYaz(proje, kayit(1, [], { adim: 1 }))
      const baska = await kayitYaz(join(kok, 'projeler', 'P-0002'), kayit(1, [], { b: 0 }))
      // Klasörde önceden bekleyen beş başka kayıt (başka proje)
      let onceki = baska
      for (let i = 1; i <= 5; i++) {
        const r = await kayitYazVeyaBeklet(agYok, 'projeler/P-0002', kayit(1 + i, [onceki], { b: i }), bekleyen)
        expect(r.durum).toBe('bekliyor')
        onceki = (r as { ad: string }).ad
      }
      // Bellekte bekleyen kayıt M (disk doluyken)
      const m = await kayitYazVeyaBeklet(agYok, hedef, kayit(2, [ilk], { adim: 2 }), bekleyen, { yerelYazici: DISK_DOLU })
      expect(m.durum).toBe('bellekte')
      // Disk ve ağ düzeldi: gönderim (M'yi klasöre geçirip gönderiyor) ile M'ye dayanan kaydetme aynı anda
      await Promise.all([
        bekleyenleriGonder(kok, bekleyen),
        (async () => {
          for (let j = 0; j < tur % 8; j++) await new Promise((r) => setImmediate(r))
          await kayitYazVeyaBeklet(kok, hedef, kayit(3, [(m as { ad: string }).ad], { adim: 3 }), bekleyen)
        })()
      ])
      await bekleyenleriGonder(kok, bekleyen)
      const s = await bolumuOku(proje, 'genel')
      expect(s.eksikDayanaklar).toEqual([])
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual({ adim: 3 })
    }
  }, 20_000) // 40 tur; yavaş Windows makinesinde 3–5 sn sürer
})
