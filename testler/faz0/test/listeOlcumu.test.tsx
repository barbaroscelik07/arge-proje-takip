import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listeDegisiklikOlcumu, listeDosyaAdi, listeDosyaIcerigi, listeOlcumu, listeyiAl } from '../src/main/listeOlcumu'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import { TestEkrani } from '../src/renderer/src/Uygulama'

describe('liste ölçümü (F0-46; yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  let klasor: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    klasor = join(testKlasoru, 'liste')
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('Bitti: 100 .dat dosyası yazılır; 3 satır, 100 dosya ve süreler görünür', async () => {
    const satirlar = (await listeOlcumu(testKlasoru)).slice(0, 3)
    expect(satirlar.map((s) => s.ad)).toEqual(['Liste ölçümü · 1/3', 'Liste ölçümü · 2/3', 'Liste ölçümü · 3/3'])
    expect(satirlar.every((s) => s.gecti && s.hata === undefined)).toBe(true)
    expect(readdirSync(klasor)).toHaveLength(100)
    expect(readdirSync(klasor)[0]).toBe('liste_001.dat')
    const metin = sonucMetni(satirlar).split('\n')
    expect(metin[0]).toMatch(/^Liste ölçümü · 1\/3 \| Geçti \| \d+ ms \| 100 dosya \(değişme tarihleriyle\); hazırlık: 100 yeni yazıldı, 0 yeniden kullanıldı$/)
    expect(metin[1]).toMatch(/^Liste ölçümü · 2\/3 \| Geçti \| \d+ ms \| 100 dosya \(değişme tarihleriyle\)$/)
    expect(metin[2]).toMatch(/^Liste ölçümü · 3\/3 \| Geçti \| \d+ ms \| 100 dosya \(değişme tarihleriyle\)$/)
  })

  it('dosyalar varsa yeniden kullanılır, üzerine yazılmaz; eksik olan yazılır', async () => {
    await listeOlcumu(testKlasoru)
    const eski = new Date('2026-01-01T00:00:00Z')
    utimesSync(join(klasor, listeDosyaAdi(7)), eski, eski)
    rmSync(join(klasor, listeDosyaAdi(50)))
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar[0].bilgi).toBe('100 dosya (değişme tarihleriyle); hazırlık: 1 yeni yazıldı, 99 yeniden kullanıldı')
    expect(statSync(join(klasor, listeDosyaAdi(7))).mtimeMs).toBe(eski.getTime()) // dokunulmadı
  })

  it('liste değişme tarihlerini verir; .dat olmayan dosyalar ve klasörler sayılmaz', async () => {
    await listeOlcumu(testKlasoru)
    const eski = new Date('2026-02-03T04:05:06Z')
    utimesSync(join(klasor, listeDosyaAdi(3)), eski, eski)
    writeFileSync(join(klasor, 'not.txt'), 'x')
    mkdirSync(join(klasor, 'alt.dat'))
    const liste = await listeyiAl(klasor)
    expect(liste).toHaveLength(100)
    expect(liste[2]).toEqual({ ad: 'liste_003.dat', degismeMs: eski.getTime() })
    expect(liste.every((o) => o.degismeMs === statSync(join(klasor, o.ad)).mtimeMs)).toBe(true)
  })

  it('100 dosya bulunamazsa satırlar kalır; bulunan sayı ve hazırlık özeti görünür', async () => {
    // liste_009.dat adında bir klasör var: hazırlık onu var sayar ama liste onu dosya saymaz.
    mkdirSync(join(klasor, listeDosyaAdi(9)), { recursive: true })
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar.slice(0, 3).every((s) => !s.gecti && s.hata === '100 dosya bekleniyordu, 99 bulundu.')).toBe(true)
    expect(satirlar[0].bilgi).toBe('99 dosya (değişme tarihleriyle); hazırlık: 99 yeni yazıldı, 1 yeniden kullanıldı')
  })

  it('liste klasörü açılamazsa 4 satır da hatayla kalır; hata fırlatılmaz', async () => {
    writeFileSync(klasor, 'klasör değil')
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar).toHaveLength(4)
    expect(satirlar[3].ad).toBe('Liste ölçümü · değişikliğin görünmesi')
    expect(satirlar.every((s) => !s.gecti && s.hata?.startsWith('liste klasörü hazırlanamadı: E'))).toBe(true)
  })

  it('F0-47 · Bitti: dosyanın üzerine yazılır; değişiklik listede algılanır ve ayrı satıra yazılır', async () => {
    const eski = new Date('2026-01-01T00:00:00Z')
    mkdirSync(klasor, { recursive: true })
    writeFileSync(join(klasor, listeDosyaAdi(1)), listeDosyaIcerigi(1))
    utimesSync(join(klasor, listeDosyaAdi(1)), eski, eski)
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar).toHaveLength(4)
    expect(satirlar[3]).toMatchObject({ ad: 'Liste ölçümü · değişikliğin görünmesi', gecti: true })
    expect(sonucMetni([satirlar[3]])).toMatch(
      /^Liste ölçümü · değişikliğin görünmesi \| Geçti \| \d+ ms \| liste_001\.dat değişikliği \d+ ms sonra listede göründü \(1 liste alındı\)$/
    )
    expect(statSync(join(klasor, listeDosyaAdi(1))).mtimeMs).toBeGreaterThan(eski.getTime())
    expect(JSON.parse(readFileSync(join(klasor, listeDosyaAdi(1)), 'utf8'))).toMatchObject({ no: 1, degisiklik: expect.any(String) })
    expect(readdirSync(klasor)).toHaveLength(100)
  })

  it('F0-47: değişiklik listede geç görünürse süre ve alınan liste sayısı yazılır', async () => {
    await listeOlcumu(testKlasoru)
    let kez = 0
    const gecGorunen = async (k: string): Promise<{ ad: string; degismeMs: number }[]> => {
      const liste = await listeyiAl(k)
      // İlk iki liste eski tarihi gösterir (ağdaki gecikme gibi).
      return kez++ < 2 ? liste.map((o) => (o.ad === 'liste_001.dat' ? { ...o, degismeMs: 1 } : o)) : liste
    }
    utimesSync(join(klasor, listeDosyaAdi(1)), new Date(1), new Date(1))
    const satir = await listeDegisiklikOlcumu(klasor, { aralikMs: 50, listeAl: gecGorunen })
    expect(satir.gecti).toBe(true)
    expect(satir.bilgi).toMatch(/^liste_001\.dat değişikliği (\d+) ms sonra listede göründü \(3 liste alındı\)$/)
    expect(Number(/(\d+) ms sonra/.exec(satir.bilgi ?? '')?.[1])).toBeGreaterThanOrEqual(90)
  })

  it('F0-47: süre içinde görünmezse satır kalır', async () => {
    await listeOlcumu(testKlasoru)
    const hepEski = async (k: string): Promise<{ ad: string; degismeMs: number }[]> =>
      (await listeyiAl(k)).map((o) => (o.ad === 'liste_001.dat' ? { ...o, degismeMs: 1 } : o))
    utimesSync(join(klasor, listeDosyaAdi(1)), new Date(1), new Date(1))
    const satir = await listeDegisiklikOlcumu(klasor, { beklemeMs: 300, aralikMs: 50, listeAl: hepEski })
    expect(satir).toMatchObject({ gecti: false, hata: '0,3 sn içinde listede görünmedi.' })
    expect(satir.bilgi).toMatch(/^liste_001\.dat; \d+ liste alındı$/)
  })

  it('F0-47: dosyanın üzerine yazılamazsa satır kalır', async () => {
    mkdirSync(join(klasor, listeDosyaAdi(1)), { recursive: true }) // dosyanın yerinde klasör
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar[3]).toMatchObject({ gecti: false })
    expect(satirlar[3].hata).toMatch(/^liste_001\.dat üzerine yazılamadı: E[A-Z]+/)
  })

  it('test ekranında "Liste ölçümü" düğmesi var; çalışırken kapalı', () => {
    const kapali = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} listeCalisiyor={true} />)
    expect(kapali).toMatch(/<button[^>]*id="faz0-liste-olcumu"[^>]*disabled=""[^>]*>Liste ölçümü<\/button>/)
    expect(kapali).toContain('Liste ölçümü çalışıyor…')
    const acik = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} />)
    expect(acik).toMatch(/<button[^>]*id="faz0-liste-olcumu"[^>]*>Liste ölçümü<\/button>/)
    expect(acik).not.toContain('Liste ölçümü çalışıyor')
  })
})
