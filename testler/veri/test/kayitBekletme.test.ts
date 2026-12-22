import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriGonder, bekleyenleriListele, bolumuOku, kaydiBeklet, kayitYaz, VERI_SEMA_SURUMU, yerelKopyayaEkle, type Kayit } from '../../../ortak/veri/src/index'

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
    const g = await bekleyenleriGonder(ag, bekleyen)
    expect(g.gonderilenler).toHaveLength(2)
    const klasor = join(ag, 'projeler', 'P-0001')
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
})
