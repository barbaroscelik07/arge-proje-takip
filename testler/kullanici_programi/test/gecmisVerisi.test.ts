import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, klasorYapisiniKur, type BilgiDosyasiVerisi } from '@arge/veri'
import { gecmisiGetir } from '../../../kullanici_programi/src/main/gecmisVerisi'
import { kaydet, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-43: Geçmişin okunması; gerçek dosya işlemleriyle, geçici klasörde.
describe('geçmişin okunması (F2-43)', () => {
  let tmp: string
  let o: VeriOrtami
  let simdi: string
  const dozYaz = async (doz: string, zaman: string): Promise<void> => {
    simdi = zaman
    const s = await bolumuOku(join(o.agYolu, 'projeler', 'P-0001'), 'genel')
    const veri = structuredClone(s.esas!.kayit.veri) as BilgiDosyasiVerisi
    veri.bilgiBolumleri.genel.alanlar.doz.deger = doz
    expect((await kaydet(o, { kimlik: 'P-0001', bolum: 'genel', dayanak: s.esas!.ad, veri })).durum).toBe('yazıldı')
  }
  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-gecmis-'))
    mkdirSync(join(tmp, 'ag'))
    await klasorYapisiniKur(join(tmp, 'ag'))
    simdi = '2025-06-01T09:00:00.000Z'
    o = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel'), simdi: () => new Date(simdi) }
    await yeniProje(o, 'Ürün X')
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('İçinde bulunulan yıl okunuyor, en yeni üstte; eski yıl ayrıca okunuyor; ağ yokken yerel kopyadan geliyor', async () => {
    await dozYaz('5 mg', '2025-06-02T09:00:00.000Z')
    await dozYaz('10 mg', '2026-03-01T09:00:00.000Z')
    await dozYaz('20 mg', '2026-03-05T09:00:00.000Z')
    const yeni = async (yil?: number) => {
      const g = await gecmisiGetir(o, 'P-0001', yil)
      return 'hata' in g ? g.hata : [g.yil, g.eskiYil, ...g.satirlar.filter((s) => s.alan === 'Doz').map((s) => s.yeni)]
    }
    expect(await yeni()).toEqual([2026, 2025, '20 mg', '10 mg'])
    expect(await yeni(2025)).toEqual([2025, null, '5 mg'])
    renameSync(o.agYolu, join(tmp, 'kopuk'))
    expect(await yeni()).toEqual([2026, 2025, '20 mg', '10 mg'])
    renameSync(join(tmp, 'kopuk'), o.agYolu)
    simdi = '2027-01-02T09:00:00.000Z'
    expect(await yeni()).toEqual([2027, 2026]) // yeni yılda henüz değişiklik yok
  })

  it('Geçersiz proje ve hiç okunamayan proje için hata dönüyor', async () => {
    expect(await gecmisiGetir(o, '..\\x')).toEqual({ hata: 'GECERSIZ_PROJE' })
    expect(await gecmisiGetir(o, 'P-0099')).toEqual({ hata: 'OKUNAMADI' })
  })
})
