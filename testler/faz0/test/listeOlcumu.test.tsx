import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listeDosyaAdi, listeOlcumu, listeyiAl } from '../src/main/listeOlcumu'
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
    const satirlar = await listeOlcumu(testKlasoru)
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
    expect(satirlar.every((s) => !s.gecti && s.hata === '100 dosya bekleniyordu, 99 bulundu.')).toBe(true)
    expect(satirlar[0].bilgi).toBe('99 dosya (değişme tarihleriyle); hazırlık: 99 yeni yazıldı, 1 yeniden kullanıldı')
  })

  it('liste klasörü açılamazsa 3 satır da hatayla kalır; hata fırlatılmaz', async () => {
    writeFileSync(klasor, 'klasör değil')
    const satirlar = await listeOlcumu(testKlasoru)
    expect(satirlar).toHaveLength(3)
    expect(satirlar.every((s) => !s.gecti && s.hata?.startsWith('liste klasörü hazırlanamadı: E'))).toBe(true)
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
