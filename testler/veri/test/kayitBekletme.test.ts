import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ustuneBirlestir, BAKIM_BOLUMU, kayitYazVeyaBeklet, bekleyenleriGonder, bekleyenleriListele, bolumuOku, kaydiBeklet, kayitYaz, VERI_SEMA_SURUMU, yerelKopyayaEkle, type Kayit } from '../../../ortak/veri/src/index'

// F2-24: Kaydı ağa yazmadan bekletme, bekleyen geçmiş kaydında adların çevrilmesi ve yerel kopyaya ekleme.

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: '2026-12-22T09:00:00.000Z', veri, degisenAlanlar: [] })

describe('kaydı bekletme ve geçmiş adları (F2-24)', () => {
  let tmp: string
  let ag: string
  let bekleyen: string
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-bek-'))
    ag = join(tmp, 'ag')
    mkdirSync(join(ag, 'projeler', 'P-0001'), { recursive: true })
    mkdirSync(join(ag, 'sistem'), { recursive: true })
    bekleyen = join(tmp, 'bekleyen')
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('kaydiBeklet ağa yazmayı denemeden bekletiyor; biçimi geçersiz kayıt bekletilmiyor; bakım açıksa hiçbir yere yazılmıyor', async () => {
    const r = await kaydiBeklet('projeler/P-0001', kayit('tedarik', 1, [], { a: 1 }), bekleyen, 'KAPANIS')
    expect(r).toMatchObject({ durum: 'bekliyor', hata: 'KAPANIS' })
    expect(readdirSync(join(ag, 'projeler', 'P-0001'))).toEqual([]) // ağ erişilebilir olsa da yazılmadı
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toHaveLength(1)
    await expect(kaydiBeklet('projeler/P-0001', { ...kayit('tedarik', 1, [], {}), n: 0 }, bekleyen, 'KAPANIS')).rejects.toThrow()
    await expect(kaydiBeklet('../x', kayit('tedarik', 1, [], {}), bekleyen, 'KAPANIS')).rejects.toThrow()
    await kayitYaz(join(ag, 'sistem'), kayit(BAKIM_BOLUMU, 1, [], { acik: true })) // bakım açık
    expect((await kaydiBeklet('projeler/P-0001', kayit('tedarik', 1, [], { b: 1 }), bekleyen, 'KAPANIS', { bakimKoku: ag })).durum).toBe('bakım modu')
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toHaveLength(1)
  })

  it('gönderimde bekleyen geçmiş kaydının girişleri ağa geçen veri kaydının ağdaki adını anıyor', async () => {
    const v = await kaydiBeklet('projeler/P-0001', kayit('tedarik', 1, [], { a: 1 }), bekleyen, 'X')
    const veriAdi = (v as { ad: string }).ad
    const giris = { kimlik: `${veriAdi}|a`, tarih: '2026-12-22T09:00:00.000Z', bolum: 'tedarik', kayit: veriAdi, alan: 'a', yeni: 1 }
    const baska = { kimlik: 'tedarik_r9_aaaaaaaa.dat|b', tarih: '2026-12-22T08:00:00.000Z', bolum: 'tedarik', kayit: 'tedarik_r9_aaaaaaaa.dat', alan: 'b', yeni: 2 }
    await kaydiBeklet('projeler/P-0001', kayit('gecmis_2026', 1, [], { girisler: [baska, giris] }), bekleyen, 'X')
    const klasor = join(ag, 'projeler', 'P-0001')
    writeFileSync(join(klasor, veriAdi), 'bozuk') // bekleyen adı ağda dolu: veri kaydı başka bir adla yazılacak (MIM-52)
    const g = await bekleyenleriGonder(ag, bekleyen)
    expect(g.gonderilenler).toHaveLength(2)
    const agAdi = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    expect(agAdi).not.toBe(veriAdi)
    const girisler = ((await bolumuOku(klasor, 'gecmis_2026')).esas!.kayit.veri as { girisler: { kimlik: string; kayit: string }[] }).girisler
    expect(girisler).toEqual([baska, { ...giris, kimlik: `${agAdi}|a`, kayit: agAdi }]) // eşleşmesi olmayan giriş değişmedi
  })

  it('yerelKopyayaEkle ağdakiyle aynı içerikli dosyayı yalnızca yoksa yazıyor; yazılamazsa false', async () => {
    const klasor = join(ag, 'projeler', 'P-0001')
    const k = kayit('tedarik', 1, [], { a: 1 })
    const ad = await kayitYaz(klasor, k)
    const yerel = join(tmp, 'yerel', 'projeler', 'P-0001')
    expect(await yerelKopyayaEkle(yerel, ad, k)).toBe(true)
    expect(readFileSync(join(yerel, ad), 'utf8')).toBe(readFileSync(join(klasor, ad), 'utf8'))
    expect(await yerelKopyayaEkle(yerel, ad, kayit('tedarik', 1, [], { a: 2 }))).toBe(false) // üzerine yazılmadı
    expect(readFileSync(join(yerel, ad), 'utf8')).toBe(readFileSync(join(klasor, ad), 'utf8'))
    writeFileSync(join(tmp, 'dosya'), 'x')
    expect(await yerelKopyayaEkle(join(tmp, 'dosya', 'alt'), ad, k)).toBe(false)
  })

  it('ustuneBirlestir (DEN-110): eski kayda dayanan değişiklik son kaydın üstüne alan alan uygulanıyor; aynı alanda yeni değer kalıyor', () => {
    expect(ustuneBirlestir({ a: 0, b: 0, c: 0 }, { a: 1, b: 0, c: 0 }, { a: 0, b: 2, c: 0 })).toEqual({ a: 1, b: 2, c: 0 })
    expect(ustuneBirlestir({ a: 0 }, { a: 1 }, { a: 2 })).toEqual({ a: 2 })
    expect(ustuneBirlestir({ a: 0, b: 0 }, { a: 1, b: 0 }, { b: 0 })).toEqual({ b: 0 }) // yeni değişiklik alanı sildi
    expect(ustuneBirlestir({}, { a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 }) // yeni bölüm: ortak taban boş
    // Satır listeleri (F2-16a): iki tarafın eklediği satırlar kalıyor
    const ortak = { satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
    const son = { satirSirasi: ['r1', 'r2'], satirlar: { r1: { x: 1 }, r2: { x: 2 } } }
    const yeni = { satirSirasi: ['r1', 'r3'], satirlar: { r1: { x: 9 }, r3: { x: 3 } } }
    const v = ustuneBirlestir(ortak, son, yeni) as typeof son & { satirlar: Record<string, { x: number }> }
    expect(Object.keys(v.satirlar).sort()).toEqual(['r1', 'r2', 'r3'])
    expect(v.satirlar.r1).toEqual({ x: 9 })
    expect([...v.satirSirasi].sort()).toEqual(['r1', 'r2', 'r3'])
  })

  it('MIM-52: önceden verilen adla bekletilen kaydın birebir aynısı ağda varsa gönderim ikinci kez yazmıyor; ad aynı', async () => {
    const klasor = join(ag, 'projeler', 'P-0001')
    const k = kayit('tedarik', 1, [], { a: 1 })
    const ad = await kayitYaz(klasor, k) // ağa yazıldı (yanıt gelmeden program kapandı)
    const b = await kaydiBeklet('projeler/P-0001', k, bekleyen, 'KAPANIS', { ad }) // kapanışta birebir aynısı bekletildi
    expect(b).toEqual({ durum: 'bekliyor', ad, hata: 'KAPANIS' })
    const g = await bekleyenleriGonder(ag, bekleyen)
    expect(g.gonderilenler).toMatchObject([{ bekleyenAd: ad, agAdi: ad, zatenVardi: true }])
    expect(readdirSync(klasor)).toEqual([ad]) // ikinci dosya yok
    // Ad geçersizse (bölüm ya da n uymuyor) kayıt rastgele bir adla bekletilir
    const b2 = (await kaydiBeklet('projeler/P-0001', kayit('tedarik', 2, [ad], {}), bekleyen, 'KAPANIS', { ad: 'genel_r2_aaaaaaaa.dat' })) as { ad: string }
    expect(b2.ad).toMatch(/^tedarik_r2_[0-9a-f]{8}\.dat$/)
  })

  it('MIM-53: bekleyen birim (veri kaydı ve geçmiş kaydı) tek dosya; birlikte gönderiliyor; yarıda kesilirse sonraki gönderim eksiği tamamlıyor, ikinci kez yazmıyor', async () => {
    const klasor = join(ag, 'projeler', 'P-0001')
    const veri = kayit('tedarik', 1, [], { a: 1 })
    const veriAdi = 'tedarik_r1_aaaaaaaa.dat'
    const gecmis = kayit('gecmis_2026', 1, [], { girisler: [{ kimlik: `${veriAdi}|a`, tarih: '2026-12-22T09:00:00.000Z', bolum: 'tedarik', kayit: veriAdi, alan: 'a', yeni: 1 }] })
    const gecmisAdi = 'gecmis_2026_r1_bbbbbbbb.dat'
    expect(await kaydiBeklet('projeler/P-0001', veri, bekleyen, 'KAPANIS', { ad: veriAdi, ekler: [{ ad: gecmisAdi, kayit: gecmis }] })).toMatchObject({ durum: 'bekliyor', ad: veriAdi })
    expect(readdirSync(bekleyen).filter((d) => d.startsWith('bekleyen_'))).toHaveLength(1) // tek dosya
    const [b] = (await bekleyenleriListele(bekleyen)).bekleyenler
    expect(b).toMatchObject({ ad: veriAdi, ekler: [{ ad: gecmisAdi, kayit: gecmis }] })
    // Ekin adına dayanan kayıt beklemeye alınıyor (ekin adı da bekleyen ad)
    expect((await kayitYazVeyaBeklet(ag, 'projeler/P-0001', kayit('gecmis_2026', 2, [gecmisAdi], { girisler: [] }), bekleyen)).durum).toBe('bekliyor')
    // Gönderim veri kaydını yazdıktan sonra kesildi (geçmiş kaydı ağa ulaşmadı)
    await kayitYaz(klasor, veri, { ekUret: () => 'aaaaaaaa' })
    const g = await bekleyenleriGonder(ag, bekleyen)
    expect(g.gonderilenler.map((x) => [x.bekleyenAd, x.agAdi, x.zatenVardi])).toEqual([
      [veriAdi, veriAdi, true], // ağda vardı: ikinci kez yazılmadı
      [gecmisAdi, gecmisAdi, false],
      [expect.stringMatching(/^gecmis_2026_r2_/), expect.stringMatching(/^gecmis_2026_r2_/), false]
    ])
    expect(readdirSync(klasor).sort()).toEqual([gecmisAdi, g.gonderilenler[2].agAdi, veriAdi].sort())
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
    // Biçimi geçersiz ek: birim bekletilmiyor
    await expect(kaydiBeklet('projeler/P-0001', kayit('tedarik', 2, [veriAdi], {}), bekleyen, 'KAPANIS', { ekler: [{ ad: 'x', kayit: { ...gecmis, n: 0 } }] })).rejects.toThrow()
  })
})
