import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuDurum, etkinMaddeOku, lotlariOku, formulasyonOku, miktarOku,
  gorevleriOku, gorevDurumu, sorumlulariAyir, yuzdeOku, type HamGorev
} from '../../../ortak/raporlar/src/index.js'
import { durumYaz, geciciKlasor } from './yardimci/uydur.js'
import type { KisiListesi } from '../../../ortak/veri/src/index.js'

const liste: KisiListesi = { kisiler: [{ ad: 'Kişi A', yazilislar: ['Kisi A'], rol: 'Formülasyon sorumlusu' }] }
const bos = (over: Partial<HamGorev> = {}): HamGorev => ({
  no: 1, ad: null, sorumlu: null, planlananBaslangic: null, planlananSure: 5, planlananBitis: null,
  gerceklesenBaslangic: null, gerceklesenBitis: null, gerceklesenSure: null, sapma: null, yuzde: 0, durum: null, aciklama: null, ...over
})

describe('F3-08 durum alanları', () => {
  it('etken, BCS, lot ve formülasyon alanları örnek dosyadan okunur', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'durum.xlsx')
      await durumYaz(yol)
      const [p] = okuDurum(await xlsxOku(yol))
      const e = etkinMaddeOku(p!)
      expect(e.api).toBe('Örnek Etken A')
      expect(e.bcs).toBe('Sınıf II')
      expect(e.hedefPsd).toBeNull() // "[PSD hedef değeri]" yer tutucu
      const l = lotlariOku(p!)
      expect(l.lotlar[0]).toMatchObject({ uretici: 'Üretici A', lot: 'LOT-UYDURMA-1', miktar: { deger: 2, birim: 'kg' }, skt: '2028-01-31', d10: 5, d50: 20, d90: 60 })
      expect(formulasyonOku(p!).uretimYontemi).toBe('Yöntem metni')
      expect(formulasyonOku(p!).uretimFormati).toBeNull()
    } finally {
      await k.temizle()
    }
  })

  it('miktar: sayı+birim ayrılır; birimsiz metin null', () => {
    expect(miktarOku('2 kg')).toEqual({ deger: 2, birim: 'kg' })
    expect(miktarOku('500 mL')).toEqual({ deger: 500, birim: 'mL' })
    expect(miktarOku('12')).toBeNull()
  })
})

describe('F3-09 görevler', () => {
  it('durum kuralları: %100 Tamamlandı, kısmi Devam ediyor, sıfırda başlangıç varsa Devam ediyor, aksi Başlamadı', () => {
    expect(gorevDurumu(100, null, '2026-02-01')).toBe('Tamamlandı')
    expect(gorevDurumu(40, null, null)).toBe('Devam ediyor')
    expect(gorevDurumu(0, '2026-01-01', null)).toBe('Devam ediyor')
    expect(gorevDurumu(0, null, null)).toBe('Başlamadı')
  })

  it('yüzde kesir olarak okunur (0,5 → %50)', () => {
    expect(yuzdeOku(0.5)).toBe(50)
    expect(yuzdeOku(1)).toBe(100)
  })

  it('sorumlu ad listesinde varsa rolü alır; yoksa Analist', () => {
    expect(sorumlulariAyir('Kişi A, Bilinmeyen', liste)).toEqual([
      { ad: 'Kişi A', rol: 'Formülasyon sorumlusu' },
      { ad: 'Bilinmeyen', rol: 'Analist' }
    ])
  })

  it('bitiş dolu ama %100 değilse Devam ediyor + soru; %100 ve bitiş yoksa Tarih girilmedi; eksik görev uyarılır', () => {
    const sablon = [{ no: 1, ad: 'Görev 1', grup: 1 }, { no: 2, ad: 'Görev 2', grup: 1 }]
    const s = gorevleriOku([
      bos({ no: 1, ad: 'Görev 1', gerceklesenBitis: new Date(2026, 1, 1) as unknown as HamGorev['gerceklesenBitis'], yuzde: 0.5 as unknown as HamGorev['yuzde'] }),
      bos({ no: 2, ad: 'Görev 2', yuzde: 1 as unknown as HamGorev['yuzde'] })
    ], sablon, liste, 'Süreç Takibi')
    expect(s.gorevler[0]!.durum).toBe('Devam ediyor')
    expect(s.sorular).toHaveLength(1)
    expect(s.gorevler[1]!.durum).toBe('Tamamlandı')
    expect(s.gorevler[1]!.aciklama).toContain('Tarih girilmedi')
    expect(s.uyarilar).toEqual([])
  })
})
