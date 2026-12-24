import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bolumuOku, guncelOzetiOku, klasorYapisiniKur, milestoneTanimiKur, ozetleriOku, projeOzetiUreticisi, type ProjeOzeti } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import type { ArayuzYeniProjeSonucu, OzetSatiri } from '../../../kullanici_programi/src/kopru'
import { OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { sonKayitlariUnut, veriIsleyicileri, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-48, F2-49: Programın yeni proje yolu, şirket ağının (WebDAV) taklidinde: 0.1.0'da boş ortak klasörde oluşmuyordu.
describe('programda yeni proje: WebDAV taklidi (F2-48, F2-49)', () => {
  let tmp: string
  let ag: string
  let o: VeriOrtami
  let okuyucu: OzetOkuyucu
  let degisti: ReturnType<typeof vi.fn>
  beforeEach(() => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-yeni-'))
    ag = join(tmp, 'Ortak Klasör Ü')
    mkdirSync(ag)
    o = { agYolu: ag, yerelKok: join(tmp, 'yerel'), simdi: () => new Date(2026, 11, 24, 9, 5, 7) }
    degisti = vi.fn()
    okuyucu = new OzetOkuyucu(o, { degisti })
  })
  afterEach(() => {
    webdav.kapat()
    rmSync(tmp, { recursive: true, force: true })
  })
  const olustur = (ad = 'Deneme Ürün'): Promise<ArayuzYeniProjeSonucu> => veriIsleyicileri(o, okuyucu).yeniProje!(ad) as Promise<ArayuzYeniProjeSonucu>
  const listede = (l: OzetSatiri[]): [string, unknown][] => l.map((s) => [s.kimlik, (s.ozet as ProjeOzeti | null)?.urun_adi])
  const tanilar = (): string[] => {
    try {
      return readdirSync(join(o.yerelKok, 'tani'))
    } catch {
      return []
    }
  }

  it('Bitti: boş ortak klasörde ilk proje oluşuyor, listede hemen görünüyor ve kartı açılıyor; tanı dosyası yazılmıyor', async () => {
    webdav.kur(ag)
    const s = await olustur()
    expect(s).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect(s).not.toHaveProperty('ilkKayitlar')
    expect(listede(await okuyucu.yereldenListe())).toEqual([['P-0001', 'Deneme Ürün']])
    expect(degisti).toHaveBeenCalled()
    expect(await projeKartiniGetir(o, 'P-0001')).toMatchObject({ okunamayanVar: false, ust: { urunAdi: 'Deneme Ürün' } })
    expect(tanilar()).toEqual([])
  })

  it('Ağ işlemi sayısı: kurulu klasörde 20, boş klasörde en fazla 28 (0.1.0: 45; boş klasörde oluşmuyordu)', async () => {
    webdav.kur(ag)
    await olustur()
    expect(webdav.islemler.length).toBeLessThanOrEqual(28) // klasörler kurulurken Milestone tanımının okunması 1–2 liste daha isteyebilir
    webdav.kur(ag)
    await olustur()
    expect(webdav.islemler.length).toBeLessThanOrEqual(20)
    expect(webdav.islemler.filter((x) => x.islem === 'readFile')).toEqual([])
  })

  it('Ağın listesi yeni dosyaları geç gösterirken proje listede kalıyor; listede görününce eşitleme her zamanki gibi', async () => {
    await klasorYapisiniKur(ag)
    webdav.kur(ag, { gecListe: true })
    await olustur('A')
    await olustur('B')
    expect(listede(await okuyucu.yenile())).toEqual([['P-0001', 'A'], ['P-0002', 'B']])
    webdav.gorunsun()
    expect(listede(await okuyucu.yenile())).toEqual([['P-0001', 'A'], ['P-0002', 'B']])
    rmSync(join(ag, 'ozetler'), { recursive: true })
    mkdirSync(join(ag, 'ozetler')) // özetler ağdan kalktı: yerel kopya da kalkar
    expect(await okuyucu.yenile()).toEqual([])
  })

  it('Bellekten yazılan ilk özet, proje dosyalarından üretilecek özetle aynı (güncel sayılıyor, yeniden yazılmıyor)', async () => {
    await klasorYapisiniKur(ag)
    await milestoneTanimiKur(ag)
    await olustur()
    const { milestoneTanimKaydiniOku } = await import('@arge/veri')
    const s = await guncelOzetiOku(join(ag, 'ozetler'), join(ag, 'projeler', 'P-0001'), 'P-0001', projeOzetiUreticisi(await milestoneTanimKaydiniOku(ag)))
    expect(s).toMatchObject({ yenidenUretildi: false, guncel: true })
  })

  it('Yarıda kalan proje öteki bilgisayarda da özet üretmiyor ve listeye girmiyor; sonraki deneme yeni numarayla oluşuyor', async () => {
    let bozuk = true
    webdav.kur(ag, { hata: (i, yol) => (bozuk && i === 'writeFile' && yol.includes('/tedarik_r1_') ? 'EIO' : null) })
    await expect(olustur()).rejects.toMatchObject({ code: 'EIO' })
    const B = new OzetOkuyucu({ ...o, yerelKok: join(tmp, 'B') })
    await B.acilisDenetimi()
    expect(await B.yenile()).toEqual([])
    bozuk = false
    expect(await olustur()).toMatchObject({ kimlik: 'P-0002' })
    expect((await ozetleriOku(join(ag, 'ozetler'))).ozetler.map((x) => x.kimlik)).toEqual(['P-0002'])
  })

  it('BT-042: özet yazılamazsa proje oluşturulmuş sayılıyor: uyarı ve tanı yok, listede görünüyor; özet sonraki yenilemede arkada yazılıyor', async () => {
    let bozuk = true
    webdav.kur(ag, { hata: (i, yol) => (bozuk && i === 'writeFile' && yol.startsWith('ozetler/') ? 'EIO' : null) })
    expect(await olustur()).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect(tanilar()).toEqual([])
    expect(listede(await okuyucu.yereldenListe())).toEqual([['P-0001', 'Deneme Ürün']])
    expect(listede(await okuyucu.yenile())).toEqual([['P-0001', 'Deneme Ürün']]) // hâlâ yazılamıyor: satır yerinde
    expect(readdirSync(join(ag, 'ozetler'))).toEqual([])
    bozuk = false
    expect(listede(await okuyucu.yenile())).toEqual([['P-0001', 'Deneme Ürün']])
    expect(readdirSync(join(ag, 'ozetler'))).toHaveLength(1)
    expect(readdirSync(join(o.yerelKok, 'yerel_kopya', 'ozetler'))).toEqual(readdirSync(join(ag, 'ozetler')))
    webdav.islemler = []
    await okuyucu.yenile() // iş bitti: yenileme yine tek liste
    expect(webdav.islemler.map((x) => x.yol)).toEqual(['ozetler'])
  })

  it('BT-042: özeti yazılamadan program kapanırsa sonraki açılışın denetimi özeti üretiyor', async () => {
    let bozuk = true
    webdav.kur(ag, { hata: (i, yol) => (bozuk && i === 'writeFile' && yol.startsWith('ozetler/') ? 'EIO' : null) })
    await olustur()
    bozuk = false
    const yeni = new OzetOkuyucu(o)
    await yeni.yenile()
    await yeni.acilisDenetimi()
    expect(listede(await yeni.yereldenListe())).toEqual([['P-0001', 'Deneme Ürün']])
  })

  it('BT-042: ağ her yazmada hata bildirdiği halde dosyalar yazılmışsa proje oluşmuş sayılıyor; ikinci proje açılmıyor', async () => {
    await klasorYapisiniKur(ag)
    webdav.kur(ag, { sonHata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    expect(await olustur()).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect(tanilar()).toEqual([])
    expect(listede(await okuyucu.yenile())).toEqual([['P-0001', 'Deneme Ürün']])
    expect(readdirSync(join(ag, 'projeler'))).toEqual(['P-0001'])
    expect(readdirSync(join(ag, 'ozetler'))).toHaveLength(1)
  })

  it('BT-042: yeni kurulumda Milestone varsayılan tanımla geliyor, ortak klasöre tanım yazılmıyor; tanım yazılınca özet yeniden üretiliyor', async () => {
    webdav.kur(ag)
    await olustur()
    expect(((await okuyucu.yereldenListe())[0].ozet as ProjeOzeti).pm_ilerlemesi).toEqual({ tamamlanan: 0, uygulanabilir: 16, yuzde: 0 })
    const k = await projeKartiniGetir(o, 'P-0001')
    expect('milestone' in k && k.milestone).toBeTruthy()
    expect(readdirSync(join(ag, 'sistem'))).toEqual([])
    await okuyucu.projeyiDenetle('P-0001')
    expect(readdirSync(join(ag, 'ozetler'))).toHaveLength(1) // özet güncel
    await milestoneTanimiKur(ag)
    await okuyucu.projeyiDenetle('P-0001')
    expect((await bolumuOku(join(ag, 'ozetler'), 'P-0001')).kayitlar.size).toBe(2)
  })

  it('Bitti: başarısız oluşturma yerel klasöre tanı dosyası bırakıyor; içinde yol, ad ve numara yok', async () => {
    webdav.kur(ag, { okumaMs: 3, hata: (i, yol) => (i === 'mkdir' && yol.startsWith('projeler/') ? 'EIO' : null) })
    await expect(olustur('Gizli Ürün')).rejects.toMatchObject({ code: 'EIO' })
    expect(tanilar()).toEqual(['proje_olusturma_20261224_090507.txt'])
    const metin = readFileSync(join(o.yerelKok, 'tani', tanilar()[0]), 'utf8')
    const satirlar = metin.split('\r\n')
    expect(satirlar.slice(0, 2)).toEqual(['Tanı kaydı: proje_olusturma', 'Sonuç: EIO'])
    expect(satirlar.filter((x) => /^\d+\. /.test(x))).toHaveLength(webdav.islemler.length)
    expect(metin).toMatch(/liste · projeler \| başlangıç \d+ ms \| süre \d+ ms \| ENOENT/)
    expect(metin).toMatch(/klasör açma · proje klasörü \| başlangıç \d+ ms \| süre \d+ ms \| EIO/)
    expect(metin).not.toMatch(/P-\d|\.dat|Gizli|Ortak Klasör|arge-yeni|[\\/]/)
    expect(readdirSync(ag).sort()).not.toContain('tani') // ağa yazılmıyor
  })

  it('Tanı: "okunamadı" sonucunda da yazılıyor; bakım açıkken ve geçersiz istekte yazılmıyor', async () => {
    await klasorYapisiniKur(ag)
    expect(await olustur(' ')).toMatchObject({ durum: 'geçersiz istek' })
    expect(tanilar()).toEqual([])
    webdav.kur(ag, { hata: (i, yol) => (i === 'readdir' && yol === 'cop_kutusu' ? 'EACCES' : null) })
    expect((await olustur()).durum).toBe('okunamadı')
    expect(readFileSync(join(o.yerelKok, 'tani', tanilar()[0]), 'utf8')).toContain('Sonuç: okunamadı (cop_kutusu: EACCES)')
  })
})
