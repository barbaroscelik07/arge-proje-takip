import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, truncateSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, win32 } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import { agIslemleriniIzle, bakimDurumu, bolumuOku, kisiListesiniOku, KLASORLER, klasorYapisiniKur, PROJE_BOLUMLERI, siradakiProjeNumarasi, yeniProjeOlustur, type AgIslemiKaydi } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'
import { webdav } from './yardimci/webdav'

// F2-48: Yeni proje, şirket ağının (WebDAV) taklidinde. Kural tablosu: docs/YOL_HARITASI.md, F2-48. Taklit edilen hata
// kodları olasılıktır; şirket ağının bu kodları verdiği doğrulanmadı.
describe('yeni proje: WebDAV taklidi (F2-48)', () => {
  let tmp: string
  let kok: string
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-webdav-'))
    kok = join(tmp, 'Örnek Bölüm Ş', 'Alt Klasör İ') // boşluk, Türkçe harf ve alt düzeyler (MIM-81)
    mkdirSync(kok, { recursive: true })
  })
  afterEach(() => {
    webdav.kapat()
    rmSync(tmp, { recursive: true, force: true })
  })
  const projeler = (): string[] => readdirSync(join(kok, 'projeler')).sort()
  const tamMi = async (kimlik: string): Promise<void> => {
    webdav.kapat()
    for (const b of PROJE_BOLUMLERI) expect([b, (await bolumuOku(join(kok, 'projeler', kimlik), b)).kayitlar.size]).toEqual([b, 1])
    expect(existsSync(join(kok, 'projeler', kimlik, 'dokumanlar'))).toBe(true)
  }

  it('Ortak klasörde programın hiçbir klasörü yok: klasör yapısı kuruluyor, ilk proje P-0001; var olan başka klasöre dokunulmuyor', async () => {
    mkdirSync(join(kok, 'faz0_test'))
    webdav.kur(kok)
    expect((await projeOlustur(kok)).kimlik).toBe('P-0001')
    expect(readdirSync(kok).sort()).toEqual([...KLASORLER, 'faz0_test'].sort())
    await tamMi('P-0001')
  })

  it('Boş ortak klasörde iki bilgisayar aynı anda: iki ayrı ve eksiksiz proje', async () => {
    webdav.kur(kok, { yazmaMs: 3, okumaMs: 1 })
    const s = await Promise.all([projeOlustur(kok), projeOlustur(kok)])
    expect(s.map((x) => x.kimlik).sort()).toEqual(['P-0001', 'P-0002'])
    await tamMi('P-0001')
    await tamMi('P-0002')
  })

  it('Yalnızca bazı klasörler eksikse onlar açılıyor; numara var olanlardan bulunuyor', async () => {
    mkdirSync(join(kok, 'projeler', 'P-0004'), { recursive: true })
    webdav.kur(kok)
    expect((await projeOlustur(kok)).kimlik).toBe('P-0005')
    expect(readdirSync(kok).sort()).toEqual([...KLASORLER].sort())
  })

  it.each(['EIO', 'EINVAL', 'UNKNOWN'])('Olmayan klasör için ağ %s veriyor: üst klasörün listesinde yoksa "yok" sayılıyor ve proje oluşuyor', async (yokKodu) => {
    webdav.kur(kok, { yokKodu })
    expect(await bakimDurumu(kok)).toEqual({ durum: 'kapalı' })
    expect((await kisiListesiniOku(kok)).kaynak).toBe('varsayılan')
    expect((await projeOlustur(kok, { bakimKoku: kok })).kimlik).toBe('P-0001')
    expect((await projeOlustur(kok, { bakimKoku: kok })).kimlik).toBe('P-0002') // sablonlar klasörü hâlâ yok
  })

  it('Var olan klasör okunamıyorsa (üst klasörün listesinde var) numara verilmiyor, hiçbir şey yazılmıyor', async () => {
    await klasorYapisiniKur(kok)
    for (const klasor of ['projeler', 'cop_kutusu', 'ozetler', 'sistem']) {
      webdav.kur(kok, { hata: (i, yol) => (i === 'readdir' && yol === klasor ? 'EIO' : null) })
      const kaynak = klasor === 'sistem' ? 'son_proje_no' : klasor
      expect(await siradakiProjeNumarasi(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak, hata: 'EIO' }] })
      expect((await yeniProjeOlustur(kok)).durum).toBe('okunamadı')
      expect(webdav.islemler.filter((x) => x.islem === 'mkdir' || x.islem === 'writeFile')).toEqual([])
    }
    webdav.kur(kok, { hata: (i, yol) => (i === 'readdir' && yol === 'sistem' ? 'EIO' : null) })
    expect(await bakimDurumu(kok)).toEqual({ durum: 'bilinmiyor', hata: 'EIO' })
  })

  it('Üst klasör de okunamıyorsa olmayan klasör "yok" sayılmıyor', async () => {
    webdav.kur(kok, { yokKodu: 'EIO', hata: (i, yol) => (i === 'readdir' && yol === '' ? 'EIO' : null) })
    expect((await yeniProjeOlustur(kok)).durum).toBe('okunamadı')
  })

  it('Var olan klasörler bir an "yok" görünürse numara 1 den başlamıyor', async () => {
    await klasorYapisiniKur(kok)
    mkdirSync(join(kok, 'projeler', 'P-0007'))
    let kez = 0
    webdav.kur(kok, { hata: (i, yol) => (i === 'readdir' && yol === 'projeler' && kez++ === 0 ? 'ENOENT' : null) })
    expect((await projeOlustur(kok)).kimlik).toBe('P-0008')
    webdav.kur(kok, { hata: (i, yol) => (i === 'readdir' && yol === 'projeler' ? 'ENOENT' : null) })
    expect(await yeniProjeOlustur(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'projeler', hata: 'LISTE_TUTARSIZ' }] })
  })

  it('Yeni klasör ve dosyalar listede geç görünüyor: proje oluşuyor; hemen ardından ikinci proje sonraki numarayı alıyor', async () => {
    webdav.kur(kok, { gecListe: true })
    expect((await projeOlustur(kok)).kimlik).toBe('P-0001')
    expect((await projeOlustur(kok)).kimlik).toBe('P-0002')
    await tamMi('P-0001')
    await tamMi('P-0002')
  })

  it.each(['EIO', 'EPERM', 'UNKNOWN'])('Proje klasörü zaten var, ağ %s veriyor: var olan klasör kullanılmıyor, sonraki numara alınıyor', async (varKodu) => {
    await klasorYapisiniKur(kok)
    webdav.kur(kok, { varKodu, gecListe: true })
    mkdirSync(join(kok, 'projeler', 'P-0001')) // başka bilgisayar, numara okunduktan sonra
    let ilk = true
    webdav.ayar.hata = (i, yol) => {
      if (i === 'mkdir' && yol === 'projeler/P-0001' && ilk) ilk = false
      return null
    }
    webdav.gizliler.add(join(kok, 'projeler', 'P-0001')) // listede henüz görünmüyor
    expect((await projeOlustur(kok)).kimlik).toBe('P-0002')
    expect(ilk).toBe(false)
    expect(readdirSync(join(kok, 'projeler', 'P-0001'))).toEqual([])
  })

  it('Klasör açılamıyor ve var da değilse hata dönüyor, numara denemesi sürmüyor', async () => {
    await klasorYapisiniKur(kok)
    webdav.kur(kok, { hata: (i, yol) => (i === 'mkdir' && yol.startsWith('projeler/') ? 'EPERM' : null) })
    await expect(yeniProjeOlustur(kok)).rejects.toMatchObject({ code: 'EPERM' })
    expect(webdav.islemler.filter((x) => x.islem === 'mkdir')).toHaveLength(1)
    expect(projeler()).toEqual([])
  })

  it('Yavaş yazma: proje oluşuyor; bölümler birlikte yazıldığı için süre en fazla beş yazma kadar', async () => {
    webdav.kur(kok, { yazmaMs: 150, okumaMs: 5 })
    const t = Date.now()
    await projeOlustur(kok) // klasör yapısı, proje klasörü, dokuz bölüm, genel
    expect(Date.now() - t).toBeLessThan(5 * 150 + 500) // sırayla yazılsa 18 yazma
    await tamMi('P-0001')
  })

  it.each(PROJE_BOLUMLERI)('Oluşturma yarıda kaldı (%s yazılamadı): hata dönüyor, genel kaydı yok; sonraki deneme yeni numara alıyor, hiçbir dosya silinmiyor', async (bolum) => {
    let bozuk = true
    webdav.kur(kok, { hata: (i, yol) => (bozuk && i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
    await expect(yeniProjeOlustur(kok)).rejects.toMatchObject({ code: 'EIO' })
    const kalan = readdirSync(join(kok, 'projeler', 'P-0001')).sort()
    expect(kalan.some((a) => a.startsWith('genel_'))).toBe(false)
    expect(kalan).toHaveLength(PROJE_BOLUMLERI.length - (bolum === 'genel' ? 1 : 2) + 1) // öteki yazmalar bitmiş, dokumanlar\ açık
    bozuk = false
    expect((await projeOlustur(kok)).kimlik).toBe('P-0002')
    expect(readdirSync(join(kok, 'projeler', 'P-0001')).sort()).toEqual(kalan)
    await tamMi('P-0002')
  })

  it.each(PROJE_BOLUMLERI)('BT-042: ağ dosyayı yazdığı halde hata bildirdi (%s): bölüm okunarak denetleniyor, proje oluşturulmuş sayılıyor', async (bolum) => {
    webdav.kur(kok, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
    const s = await projeOlustur(kok)
    expect(s.kimlik).toBe('P-0001')
    expect(readdirSync(s.klasor)).toContain(s.kayitlar[bolum])
    expect(webdav.islemler.filter((x) => x.islem === 'readFile').map((x) => x.yol)).toEqual([`projeler/P-0001/${s.kayitlar[bolum]}`])
    await tamMi('P-0001')
  })

  it('BT-042: hata veren yazmanın dosyası yarım kalmışsa bölüm yazılmış sayılmıyor', async () => {
    webdav.kur(kok, {
      sonHata: (i, yol) => {
        if (i !== 'writeFile' || !yol.includes('/patent_r1_')) return null
        truncateSync(join(kok, yol), 20)
        return 'EIO'
      }
    })
    await expect(yeniProjeOlustur(kok)).rejects.toMatchObject({ code: 'EIO' })
    expect(readdirSync(join(kok, 'projeler', 'P-0001')).some((a) => a.startsWith('genel_'))).toBe(false)
  })

  it('Ağ yok: hata dönüyor, hiçbir şey oluşmuyor', async () => {
    for (const kod of ['ENOENT', 'ETIMEDOUT', 'EIO']) {
      webdav.kur(kok, { hata: () => kod })
      const s = await yeniProjeOlustur(kok, { bakimKoku: kok }).catch((e: { code: string }) => e.code)
      expect(s).toBe(kod)
      expect(readdirSync(kok)).toEqual([])
    }
  })

  it('Ağ işlemi kaydı: süre ve hata kodu tutuluyor; yol, dosya adı ve proje numarası yok', async () => {
    webdav.kur(kok)
    const k: AgIslemiKaydi[] = []
    await agIslemleriniIzle(k, () => yeniProjeOlustur(kok, { urunAdi: 'Gizli Ürün' }))
    expect(k).toHaveLength(webdav.islemler.length)
    const adlar = k.map((x) => x.islem)
    for (const ad of ['liste · projeler', 'klasör açma · projeler', 'klasör açma · proje klasörü', 'yazma · genel kaydı']) expect(adlar).toContain(ad)
    expect(k.find((x) => x.islem === 'liste · projeler')).toMatchObject({ hata: 'ENOENT', sure: expect.any(Number) })
    expect(JSON.stringify(k)).not.toMatch(/P-\d|\.dat|Gizli|Alt Klasör|arge-webdav|[\\/]/)
  })

  it('Ağ yolunun başı (iki ters eğik çizgi, sunucu ve DavWWWRoot) klasör adı eklenince korunuyor', () => {
    const yol = '\\\\ornek@SSL\\DavWWWRoot\\Örnek Bölüm\\Alt Klasör'
    expect(win32.join(yol, 'projeler', 'P-0001')).toBe(`${yol}\\projeler\\P-0001`)
    expect(win32.dirname(win32.join(yol, 'projeler'))).toBe(yol)
  })
})
