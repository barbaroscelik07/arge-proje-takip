import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuTimeline, genelBilgiOku, dozVeForm, patentOku, kaynakOku, dmfCepOku, URETICI_BELIRTILMEMIS, type HamBolum
} from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, geciciKlasor } from './yardimci/uydur.js'

async function timeline() {
  const k = await geciciKlasor()
  const yol = join(k.yol, 'timeline.xlsx')
  await timelineYaz(yol)
  return { t: okuTimeline(await xlsxOku(yol)), temizle: k.temizle }
}

describe('F3-06 genel bilgiler', () => {
  it('etiketler değere eşlenir; doz ve form ayrılır; tarih ISO olur', async () => {
    const { t, temizle } = await timeline()
    try {
      const g = genelBilgiOku(t.bolumler.find((b) => b.baslik === 'GENEL PROJE BİLGİLERİ'))
      expect(g.genel.urunAdi).toBeNull() // örnekte Ürün Adı boş
      expect(g.genel.projeKodu).toBe('P-UYDURMA-01')
      expect(g.genel.doz).toBe('10 mg')
      expect(g.genel.farmasotikForm).toBe('film kaplı tablet')
      expect(g.genel.baslangicTarihi).toBe('2026-01-05')
      expect(g.etkinMaddeApi).toBe('Örnek Etken A')
      expect(g.sorumluHam).toBe('Kişi A; Kişi B')
    } finally {
      await temizle()
    }
  })

  it('doz ayrımı: başta sayı+birim doza, kalanı forma; rakamsız metin forma', () => {
    expect(dozVeForm('10 mg film kaplı tablet')).toEqual({ doz: '10 mg', form: 'film kaplı tablet' })
    expect(dozVeForm('Film kaplı tablet 10 mg')).toEqual({ doz: '10 mg', form: 'Film kaplı tablet' })
    expect(dozVeForm('film tablet 25 mg')).toEqual({ doz: '25 mg', form: 'film tablet' })
    expect(dozVeForm('0,5 mg/ml çözelti')).toEqual({ doz: '0,5 mg/ml', form: 'çözelti' })
    expect(dozVeForm('Tablet')).toEqual({ doz: null, form: 'Tablet' })
  })
})

describe('F3-06 patent, kaynak, DMF / CEP', () => {
  it('patent tabloları tür ve tarihlerle okunur; listedeki inceleme durumu işaretlenir', async () => {
    const { t, temizle } = await timeline()
    try {
      const p = patentOku(t.bolumler)
      expect(p).toHaveLength(2)
      expect(p[0]).toEqual({
        tur: 'Hammadde', ad: 'Patent A', talepTarihi: '2025-09-10', cevapTarihi: '2025-10-01',
        incelemeDurumu: 'İncelendi', incelemeListede: true
      })
      expect(p[1]).toEqual({
        tur: 'Bitmiş ürün', ad: 'Bitmiş patent B', talepTarihi: '2025-09-11', cevapTarihi: null,
        incelemeDurumu: 'Cevap bekleniyor', incelemeListede: true
      })
    } finally {
      await temizle()
    }
  })

  it('kaynak araştırması: API Kaynak → API üreticisi, Ürün Adı → İlgili ürün', async () => {
    const { t, temizle } = await timeline()
    try {
      expect(kaynakOku(t.bolumler)).toEqual([
        { apiUreticisi: 'Üretici A', mensei: 'Ülke Z', ilgiliUrun: 'Kaynak ürün', kaynak: null, durum: 'Görüşülüyor' }
      ])
    } finally {
      await temizle()
    }
  })

  it('DMF: Kaynağı üretici; U.Y → DMF yok; CEP metni tamamı; başlıksız ve kalan açıklama notlara', async () => {
    const { t, temizle } = await timeline()
    try {
      const { kartlar, notlar, uyarilar, sorular } = dmfCepOku(t.bolumler)
      expect(uyarilar).toEqual([])
      const a = kartlar.find((k) => k.uretici === 'Üretici A')!
      expect(a.dmf).toEqual({ var: true, belgeNo: 'DMF-UYDURMA-001' })
      expect(a.cep).toEqual({ var: true, belgeNo: 'CEP 2024-05, Teklif No: 123' })
      expect(a.gelisTarihi).toBe('2026-06-26')
      expect(a.notlar).toContain('Teklif No: T-1')

      const b = kartlar.find((k) => k.uretici === 'Üretici B')!
      expect(b.dmf).toEqual({ var: false, belgeNo: null })

      // Üreticisi boş satır: kart uretici=null (önizlemede sorulur), açıklama notlarda
      const bos = kartlar.find((k) => k.uretici === URETICI_BELIRTILMEMIS)!
      expect(bos.dmf).toEqual({ var: true, belgeNo: 'DMF-UYDURMA-002' })
      expect(bos.notlar).toContain('DMF açıklaması: Başka bir not')
      expect(sorular.map((q) => q.kod)).toHaveLength(1)
      expect(notlar).toEqual([])
    } finally {
      await temizle()
    }
  })

  it('aynı üreticinin ikinci DMF satırı ilk kartta kalır ve uyarılır', () => {
    const bolum: HamBolum = {
      baslik: 'DMF BİLGİLERİ',
      satirlar: [
        [null, 'Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama'],
        ['DMF', 'Üretici X', 'V-1', null, null],
        ['DMF', 'Üretici X', 'V-2', null, 'CEP-9']
      ]
    }
    const s = dmfCepOku([bolum])
    expect(s.kartlar).toHaveLength(1)
    expect(s.kartlar[0]!.dmf).toEqual({ var: true, belgeNo: 'V-1' })
    expect(s.uyarilar.map((u) => u.kod)).toEqual(['dmf-ayni-uretici'])
  })
})
