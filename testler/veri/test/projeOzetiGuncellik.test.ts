import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projeOlustur } from './yardimci/proje'

// F1-19a: Özetin güncel kalması. projeyiOku, özet işlevinin kullandığı modülde sarılır: bir güncellemenin proje
// okumasından sonra (yazmadan önce) başka bir programın işi çalıştırılabilir ("geciken güncelleme"), ve aynı anda kaç
// proje okumasının sürdüğü ölçülür.
const araya = vi.hoisted(() => ({ sonra: null as null | (() => Promise<void>), bekleme: 0, aktif: 0, enCok: 0 }))
vi.mock('../../../ortak/veri/src/projeOkuma', async (gercek) => {
  const m = await gercek<typeof import('../../../ortak/veri/src/projeOkuma')>()
  return {
    ...m,
    projeyiOku: async (klasor: string, kimlik: string) => {
      araya.aktif++
      araya.enCok = Math.max(araya.enCok, araya.aktif)
      try {
        const sonuc = await m.projeyiOku(klasor, kimlik)
        if (araya.bekleme > 0) await new Promise((r) => setTimeout(r, araya.bekleme))
        const sonra = araya.sonra
        araya.sonra = null
        if (sonra) await sonra()
        return sonuc
      } finally {
        araya.aktif--
      }
    }
  }
})

const v = await import('../../../ortak/veri/src/index')
const { bolumuOku, cakismalariBul, guncelOzetiOku, kayitYaz, klasorYapisiniKur, ozetiGuncelle, ozetiOku, OzetKuyrugu, sonKayitAdlari, VERI_SEMA_SURUMU } = v

const uretici: import('../../../ortak/veri/src/index').OzetUretici = (p) => ({
  ad: (p.bolumler.get('genel')?.esas?.kayit.veri as { ad?: string } | undefined)?.ad ?? null,
  tedarik: (p.bolumler.get('tedarik')?.esas?.kayit.veri as { t?: string } | undefined)?.t ?? null
})

describe('özetin güncel kalması (F1-19a)', () => {
  let kok: string
  let ozetler: string
  let projeKlasoru: string
  let genelSon: string
  let tedarikSon: string
  let genelN: number

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-ozet-guncel-'))
    await klasorYapisiniKur(kok)
    ozetler = join(kok, 'ozetler')
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'X' } } })
    projeKlasoru = p.klasor
    genelSon = p.kayitlar.genel
    tedarikSon = p.kayitlar.tedarik
    genelN = 1
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici) // özet: X
  })

  afterEach(() => {
    Object.assign(araya, { sonra: null, bekleme: 0, aktif: 0, enCok: 0 })
    rmSync(kok, { recursive: true, force: true })
  })

  // Projenin genel bölümünü değiştirir (her değişiklik bir öncekine dayanır).
  const genelYap = async (ad: string): Promise<void> => {
    genelN++
    genelSon = await kayitYaz(projeKlasoru, { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: genelN, dayanak: [genelSon], tarih: '2026-12-21T09:00:00.000Z', veri: { ad }, degisenAlanlar: ['ad'] })
  }
  const tedarikYap = async (t: string): Promise<void> => {
    tedarikSon = await kayitYaz(projeKlasoru, { sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n: 2, dayanak: [tedarikSon], tarih: '2026-12-21T09:00:00.000Z', veri: { t }, degisenAlanlar: ['t'] })
  }
  const programA = new OzetKuyrugu()
  const programB = new OzetKuyrugu()

  it('Bitti: X → Y → X değişikliği ve geciken ilk güncelleme taklit edilince özet sonunda X oluyor', async () => {
    await genelYap('Y') // program A projeyi Y yapar
    araya.sonra = async () => {
      // A'nın güncellemesi Y'yi okuduktan sonra gecikir; bu sırada program B projeyi yeniden X yapar ve özeti günceller
      await genelYap('X')
      const b = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programB })
      expect(b.durum).toBe('yazıldı') // veri yine X, ama kaynak değiştiği için yazılıyor (F1-19 kuralıyla "aynı" olurdu)
    }
    const a = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programA })
    expect(a).toMatchObject({ durum: 'yazıldı', ozet: { ad: 'Y' } }) // geciken güncelleme eski Y'yi yazdı

    const okunan = await guncelOzetiOku(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(okunan.yenidenUretildi).toBe(true)
    expect(okunan).toMatchObject({ ozet: { ad: 'X', tedarik: null }, cakismaVar: false })
    expect(okunan.kaynaklar).toEqual(sonKayitAdlari(readdirSync(projeKlasoru)))
    expect(okunan.kaynaklar?.genel).toBe(genelSon)
    expect(cakismalariBul(await bolumuOku(ozetler, 'P-0001')).dalUclari).toEqual([])
    // Sonraki okuma yeniden üretmiyor
    expect((await guncelOzetiOku(ozetler, projeKlasoru, 'P-0001', uretici)).yenidenUretildi).toBe(false)
  })

  it('Çakışma olmadan eski kalan özet (kaynağı en son kayıt değil) okunurken yeniden üretiliyor', async () => {
    await genelYap('Y')
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici) // özet: Y
    await genelYap('X') // özet güncellenmeden proje yeniden X oldu
    const ham = await ozetiOku(ozetler, 'P-0001')
    expect(ham).toMatchObject({ ozet: { ad: 'Y' }, cakismaVar: false }) // ham okuma eski özeti gösteriyor
    const okunan = await guncelOzetiOku(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(okunan).toMatchObject({ ozet: { ad: 'X' }, cakismaVar: false, yenidenUretildi: true })
  })

  it('Özet güncelse okuma yeniden üretmiyor ve yazmıyor', async () => {
    const once = readdirSync(ozetler).length
    const okunan = await guncelOzetiOku(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(okunan).toMatchObject({ ozet: { ad: 'X' }, yenidenUretildi: false })
    expect(okunan.guncelleme).toBeUndefined()
    expect(readdirSync(ozetler).length).toBe(once)
  })

  it('Özet yoksa okuma özeti üretip yazıyor', async () => {
    const p2 = await projeOlustur(kok, { veriler: { genel: { ad: 'İki' } } })
    expect((await ozetiOku(ozetler, 'P-0002')).ozet).toBeNull()
    expect(await guncelOzetiOku(ozetler, p2.klasor, 'P-0002', uretici)).toMatchObject({ ozet: { ad: 'İki' }, yenidenUretildi: true })
  })

  it('Bitti: iki yazar senaryosunda özet, en son proje verisine göre üretilmiş halde kalıyor', async () => {
    araya.bekleme = 20 // iki programın güncellemeleri üst üste binsin
    await Promise.all([
      (async () => {
        await genelYap('A')
        await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programA })
      })(),
      (async () => {
        await tedarikYap('B')
        await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programB })
      })()
    ])
    const okunan = await guncelOzetiOku(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(okunan).toMatchObject({ ozet: { ad: 'A', tedarik: 'B' }, cakismaVar: false })
    expect(okunan.kaynaklar).toEqual(sonKayitAdlari(readdirSync(projeKlasoru)))
    expect(cakismalariBul(await bolumuOku(ozetler, 'P-0001')).dalUclari).toEqual([])
  })

  it('Aynı programda aynı projenin iki güncellemesi aynı anda çalışmıyor; ikincisi "aynı" dönüyor', async () => {
    await genelYap('Z')
    araya.bekleme = 30
    const [a, b] = await Promise.all([ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici), ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)])
    expect(araya.enCok).toBe(1)
    expect([a.durum, b.durum]).toEqual(['yazıldı', 'aynı'])
    expect((await ozetiOku(ozetler, 'P-0001')).cakismaVar).toBe(false)
  })

  it('Karşılaştırma: iki ayrı programda (ayrı kuyruk) güncellemeler aynı anda çalışabiliyor', async () => {
    await genelYap('Z')
    araya.bekleme = 30
    await Promise.all([
      ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programA }),
      ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: programB })
    ])
    expect(araya.enCok).toBe(2)
  })

  it('Kuyruk: bir güncelleme hata verse de sıradaki çalışıyor', async () => {
    const k = new OzetKuyrugu()
    const sira: string[] = []
    const hatali = k.sirayla('a', async () => {
      sira.push('1')
      throw new Error('deneme')
    })
    const ikinci = k.sirayla('a', async () => {
      sira.push('2')
      return 2
    })
    await expect(hatali).rejects.toThrow('deneme')
    expect(await ikinci).toBe(2)
    expect(sira).toEqual(['1', '2'])
    expect(k.bekleyenVarMi('a')).toBe(false)
  })
})
