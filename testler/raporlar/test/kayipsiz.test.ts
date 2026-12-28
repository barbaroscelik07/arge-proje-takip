import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { xlsxOku, okuTimeline, okuDurum, onizlemeHazirla, aktarimProjesiKur, bosAktarimProjesi, Sayfa } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { timelineYaz, durumYaz, geciciKlasor } from './yardimci/uydur.js'
import { doluHucreler, isaretle, isaretVarMi, type DoluHucre } from './yardimci/isaret.js'

// Formun kendi yazıları: bölüm başlıkları, etiketler, sütun adları. Bunlar bilgi değildir.
const FORM_YAZILARI = new Set([
  'GENEL PROJE BİLGİLERİ', 'Ürün Adı', 'Proje Kodu', 'Etkin Madde', 'Doz / Farmasötik Form', 'Proje Sorumlusu', 'Proje Başlangıç Tarihi',
  'HAMMADDE PATENT BİLGİLERİ', 'BİTMİŞ ÜRÜN PATENT BİLGİLERİ', 'Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu',
  'HAMMADDE KAYNAK ARAŞTIRMASI', 'Hammadde Adı', 'API Kaynak', 'Durum / Açıklama', 'DMF BİLGİLERİ', 'Kaynağı', 'Versiyon No', 'Geliş Tarihi',
  'REFERANS ÜRÜN BİLGİLERİ', 'Referans Ürün Adı', 'Son Kullanım Tarihi', 'Sipariş Tarihi', 'Açıklama', 'Malzeme / Madde Adı', 'Miktar', 'Batch:', 'SKT.:',
  'API HAMMADDE / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ', 'ÜRÜN / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ',
  'Etken Adı', 'Etken Formu (Tuz / Hidrat / Polimorf)', 'Referans Ürünler', 'Referans Ürünlerin Durumu', 'Üretim Yöntemi', 'GRLS Menşeileri', 'BCS', 'Format Bilgileri',
  'Etken Sipariş Durumu', 'PSD Hedefi', 'Patent Bilgileri', 'Proje Durumu'
])

// Bilgi olmayan hücreler: form yazıları, sütun adları satırları, sıra numaraları ve programın kendi hesapladığı formüller.
function bilgiMi(h: DoluHucre, sayfalar: Sayfa[], tur: 'timeline' | 'durum'): boolean {
  if (typeof h.deger === 'string' && FORM_YAZILARI.has(h.deger)) return false
  if (tur === 'durum') return !(h.satir === 9 || (h.sutun === 1 && typeof h.deger === 'number'))
  const surec = sayfalar[h.sayfa]!.ad === 'Süreç Takibi'
  if (!surec) return true
  if (h.satir <= 4) return h.satir === 2 && h.sutun === 5 // Hedef Bitiş Tarihi
  return h.sutun !== 1 || typeof h.deger !== 'number' ? !(h.formul && ![4, 5, 6].includes(h.sutun)) : false
}

async function dosyalar(fazlalik: boolean) {
  const k = await geciciKlasor()
  try {
    const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
    await timelineYaz(t, { fazlalik, urunAdiVar: true })
    await durumYaz(d, { fazlalik })
    return { timeline: await xlsxOku(t), durum: await xlsxOku(d) }
  } finally {
    await k.temizle()
  }
}

const dosyadaki = (timeline: Sayfa[], durum: Sayfa[]) =>
  aktarimProjesiKur({ ad: 'Onaylanan ad', timeline: okuTimeline(timeline), durum: okuDurum(durum)[0]!, sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] } })
const kur = (timeline: Sayfa[], durum: Sayfa[]) => onizlemeHazirla(dosyadaki(timeline, durum)).proje

describe('F3-12 hiçbir bilgi sessizce kaybolmaz', () => {
  // Üç yol: yeni proje; aynı bilgilerle dolu var olan projeye ekleme (değişen her değer programdakiyle çelişir ve
  // programdaki seçili kalır); boş var olan projeye ekleme.
  for (const [yol, fazlalik] of [['yeni', false], ['yeni', true], ['dolu', true], ['bos', true]] as const) {
    it(`uydurma dosyalardaki her dolu hücre modelde ya da notlarda bulunur (${yol} proje, ${fazlalik ? 'yeri olmayan bilgilerle' : 'olağan dosya'})`, async () => {
      const d = await dosyalar(fazlalik)
      const mevcut = yol === 'yeni' ? null : yol === 'bos' ? bosAktarimProjesi('program') : { ...kur(d.timeline, d.durum), notlar: [] }
      const kayip: string[] = []
      let sayi = 0
      for (const tur of ['timeline', 'durum'] as const) {
        for (const h of doluHucreler(d[tur])) {
          if (!bilgiMi(h, d[tur], tur)) continue
          sayi++
          const { sayfalar, izler } = isaretle(d[tur], h)
          const p = onizlemeHazirla(tur === 'timeline' ? dosyadaki(sayfalar, d.durum) : dosyadaki(d.timeline, sayfalar), {}, mevcut).proje
          if (!isaretVarMi(p, izler)) kayip.push(`${tur} ${d[tur][h.sayfa]!.ad} ${h.satir}:${h.sutun} ${String(h.deger)}`)
        }
      }
      expect(kayip).toEqual([])
      expect(sayi).toBeGreaterThan(fazlalik ? 180 : 130)
    })
  }

  it('yeri olmayan bilgi başlığıyla notlara yazılır; olağan dosyada form yazıları not olmaz', async () => {
    const f = await dosyalar(true)
    const notlar = kur(f.timeline, f.durum).notlar.map((n) => `${n.baslik} = ${n.metin}`)
    for (const n of [
      'GENEL PROJE BİLGİLERİ · Raf Ömrü = 24 ay · Sağdaki not', 'HAMMADDE KAYNAK ARAŞTIRMASI · 6. sütun = Kaynak ürün: Kaynak ek sütunu', 'EK BÖLÜM · Ek etiket = 42',
      'Görev 2 · DMF incelemesi ve Etkin madde siparişi · Sapma (gün) = 12', 'Durum dosyası · Sayfanın altındaki not'.replace(' · ', ' = '), 'Lot tablosu · Saflık = Örnek Etken A: %99,8',
      'Ek sayfa · 2. satır = Ek sayfadaki bilgi'
    ]) expect(notlar).toContain(n)

    const o = await dosyalar(false)
    expect(kur(o.timeline, o.durum).notlar.map((n) => n.baslik).sort()).toEqual([
      'DMF · Üretici A · 7. sütun', 'DMF · Üretici belirtilmemiş · Durum / Açıklama', 'Durum dosyasının başlığı', 'Etken Sipariş Durumu', 'Patent Bilgileri', 'Tedarik · WS standart B · Açıklama', 'Etkin madde · Üretici A · Lot LOT-UYDURMA-1 · SKT', 'Ürün Adı'
    ].sort())
  })

  it('F4-04b: "Süre Referansı" sayfası nerede olursa olsun not üretmez; öteki sayfaların notları değişmez', async () => {
    const f = await dosyalar(true)
    const notlar = (timeline: Sayfa[]) => kur(timeline, f.durum).notlar.map((n) => `${n.baslik} = ${n.metin}`)
    const referans = (ad: string) => new Sayfa(ad, 2, 2, [[], [null, 'Uydurma adım', 'Önerilen süre'], [null, 'Uydurma adım A', 12]], [[], [], []], new Set())
    const once = notlar(f.timeline)
    expect(once.length).toBeGreaterThan(0)
    expect(notlar([...f.timeline, referans('Süre Referansı')])).toEqual(once)
    expect(notlar([referans('SÜRE  REFERANSI '), ...f.timeline])).toEqual(once)
    expect(notlar([...f.timeline, referans('Başka sayfa')]).length).toBeGreaterThan(once.length)
  })
})
