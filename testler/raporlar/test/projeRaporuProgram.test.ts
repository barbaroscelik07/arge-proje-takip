import ExcelJS from 'exceljs'
import { describe, it, expect } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { projeGorevleri, VARSAYILAN_MILESTONE_TANIMI, VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { dosyadaki, formulu } from './yardimci/hesapla.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { bosProje, ekliProje, ORNEKLER, uygulanamazliProje } from './yardimci/ornekProjeler.js'

const SIMDI = new Date(2026, 11, 28, 15, 5)
async function rapor(veriler: Record<string, unknown>): Promise<ExcelJS.Workbook> {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: SIMDI, kimlik: KIMLIKLER }, KAYNAKLAR)).buffer as ArrayBuffer)
  return kitap
}

interface Kayit { sayfa: string; satir: string; sutun: number; baslik: string; tur: string; yol: string; hesap: boolean; ilk: any }
interface Bilgi { bicim: unknown; klasorler: string[]; proje: unknown; zaman: unknown; yapi: Record<string, any>; kayitlar: Kayit[] }
// Gizli sayfanın okunuşu (geri aktarmanın yapacağı gibi: yalnızca dosyadan).
function oku(kitap: ExcelJS.Workbook): Bilgi {
  const ws = kitap.getWorksheet('Program')!
  const birlesik = (r: number, c: number): string => { let s = ''; for (; ws.getCell(r, c).value !== null; c++) s += String(ws.getCell(r, c).value); return s }
  const kayitlar: Kayit[] = []
  for (let r = 8; r <= ws.rowCount; r++) {
    const [sayfa, satir, sutun, baslik, tur, yol, hesap] = [1, 2, 3, 4, 5, 6, 7].map((c) => ws.getCell(r, c).value) as any[]
    kayitlar.push({ sayfa, satir, sutun, baslik, tur, yol, hesap: hesap === 'evet', ilk: JSON.parse(birlesik(r, 8)) })
  }
  return { bicim: ws.getCell('B1').value, klasorler: JSON.parse(String(ws.getCell('B2').value)), proje: ws.getCell('B3').value, zaman: ws.getCell('B4').value, yapi: JSON.parse(birlesik(5, 2)), kayitlar }
}
const KIMLIK_SUTUNU: Record<string, number> = { 'Proje Kartı': 51, 'Görevler': 13, 'Tedarik': 12 }
const kimlikler = (ws: ExcelJS.Worksheet): Map<string, number> => {
  const m = new Map<string, number>()
  for (let r = 1; r <= ws.rowCount; r++) {
    const h = ws.getCell(r, KIMLIK_SUTUNU[ws.name]!)
    if (h.value === null || h.isMerged) continue // bant ve özet satırları gizli sütunun üstünden geçer
    const k = h.value
    expect(m.has(String(k)), `${ws.name} ${String(k)} iki kez`).toBe(false)
    m.set(String(k), r)
  }
  return m
}
const yolDegeri = (veriler: any, yol: string): unknown => yol.split('/').reduce((x, k) => x?.[k], veriler)
const dolgu = (h: ExcelJS.Cell): string | undefined => (h.fill as ExcelJS.FillPattern | undefined)?.fgColor?.argb?.slice(2)
const GUN = 86_400_000
const seri = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / GUN + 25_569

describe('F4-34 gizli sayfa ve kimlikler', () => {
  it('biçim sürümü, ortak klasörün ve projenin kimliği, rapor zamanı; sayfa Excel\'in listesinde de görünmez, kimlik sütunları gizli', async () => {
    const kitap = await rapor(uygulanamazliProje())
    expect(oku(kitap)).toMatchObject({ bicim: 1, klasorler: ['klasor_kimligi_r1_0a1b2c3d.dat'], proje: 'P-0042', zaman: SIMDI.toISOString() })
    expect(kitap.getWorksheet('Program')!.state).toBe('veryHidden')
    for (const [ad, c] of Object.entries(KIMLIK_SUTUNU)) expect(kitap.getWorksheet(ad)!.getColumn(c).hidden, ad).toBe(true)
  })

  it.each(ORNEKLER)('%s: düzenlenebilen her hücrenin ilk değeri var ve hücredekiyle aynı; gri hücre "gri" yazılı', async (_, veri) => {
    const veriler = veri()
    const kitap = await rapor(veriler)
    const { kayitlar } = oku(kitap)
    const anahtar = (k: Pick<Kayit, 'sayfa' | 'satir' | 'sutun'>) => `${k.sayfa}|${k.satir}|${k.sutun}`
    const harita = new Map(kayitlar.map((k) => [anahtar(k), k]))
    expect(harita.size).toBe(kayitlar.length)

    let duzenlenen = 0
    for (const sayfa of Object.keys(KIMLIK_SUTUNU)) {
      const ws = kitap.getWorksheet(sayfa)!
      const satirlar = kimlikler(ws)
      for (const [kimlik, r] of satirlar) {
        if (/^(baslik|bos|grup|bant|eklenen)/.test(kimlik)) continue
        for (let c = 1; c < KIMLIK_SUTUNU[sayfa]!; c++) {
          const h = ws.getCell(r, c)
          if (sayfa === 'Proje Kartı' && !(h.isMerged && h.master === h)) continue
          const beyaz = dolgu(h) === undefined
          if (!beyaz) {
            // Öncülden gelen gri başlangıcın ilk değeri de yazılır: elle tarih yazılırsa alınır (E 13).
            const k = harita.get(`${sayfa}|${kimlik}|${c}`)
            if (k === undefined) { expect([h.address, dolgu(h)]).not.toEqual([h.address, 'F1F4F8']); continue } // etiket
            expect(k.tur === 'gri' || (k.hesap && k.baslik === 'Planlanan başlangıç'), `${sayfa} ${h.address} gri`).toBe(true)
            if (k!.tur === 'gri' && typeof k!.ilk === 'string' && !/^\d{4}-\d\d-\d\d$/.test(k!.ilk)) expect([h.address, dosyadaki(h)]).toEqual([h.address, k!.ilk])
            continue
          }
          duzenlenen++
          if (formulu(h) !== undefined) expect([dosyadaki(h), c]).toEqual(['', 6]) // boş başlangıç: öncül yazılınca hesaplanır
          const k = harita.get(`${sayfa}|${kimlik}|${c}`)
          expect(k, `${sayfa} ${h.address} ilk değeri yok`).toBeDefined()
          const beklenen = k!.ilk === null ? '' : k!.tur === 'tarih' ? seri(k!.ilk) : k!.tur === 'ay' ? seri(`${k!.ilk}-01`) : k!.tur === 'miktar' ? k!.ilk.sayi : k!.tur === 'coklu' ? k!.ilk.join('; ') : k!.tur === 'evet' ? (k!.ilk ? 'Evet' : '') : k!.tur === 'adres' ? k!.ilk.ad || k!.ilk.adres : k!.ilk
          expect([h.address, dosyadaki(h)]).toEqual([h.address, beklenen])
        }
      }
      // Kayıtların satırı da dosyada var.
      for (const k of kayitlar) if (k.sayfa === sayfa) expect(satirlar.has(k.satir), k.satir).toBe(true)
    }
    expect(duzenlenen).toBeGreaterThan(200)
  })

  it('ilk değer, "yer"deki programdaki değerdir', async () => {
    const veriler = ekliProje()
    const { kayitlar } = oku(await rapor(veriler))
    const gorulen = new Set<string>()
    for (const k of kayitlar) {
      if (k.tur === 'gri' || k.satir.startsWith('baslik:') || k.hesap || k.yol.endsWith('/kategori')) continue // kategori adıyla yazılır
      const v = yolDegeri(veriler, k.yol)
      gorulen.add(k.tur)
      if (k.yol.endsWith('/tarih')) expect(String(v ?? '').slice(0, 10)).toBe(k.ilk ?? '')
      else if (k.yol.endsWith('/durum') && k.sayfa === 'Görevler') expect(v ?? 'Başlamadı').toBe(k.ilk)
      else if (k.yol.endsWith('/oncul')) expect(v == null ? null : veriler['gorevler'].gorevler[String(v)].no).toBe(k.ilk) // numarasıyla yazılır
      else if (k.yol.endsWith('/sure')) expect(k.ilk === null || k.ilk === v).toBe(true)
      else if (k.ilk === null && k.yol.endsWith('/belge_no')) expect(yolDegeri(veriler, k.yol.replace(/belge_no$/, 'durum'))).not.toBe('Var') // "Yok" iken saklı kalan
      else expect([k.yol, v ?? (k.tur === 'evet' ? false : null)]).toEqual([k.yol, k.ilk])
    }
    expect([...gorulen].sort()).toEqual(['adres', 'ay', 'coklu', 'evet', 'metin', 'miktar', 'sayi', 'tarih'])
    // Öncülden hesaplanan başlangıç işaretlidir.
    expect(kayitlar.filter((k) => k.satir === 'gorev:5' && k.hesap && k.tur !== 'gri').map((k) => k.baslik)).toEqual(['Planlanan başlangıç'])
  })

  it('Excel\'de eklenen satır için: her tablonun başlığında sütunun hangi bilgi olduğu yazar, boş tabloda da', async () => {
    const { kayitlar } = oku(await rapor(bosProje()))
    const sutunlar = (satir: string) => kayitlar.filter((k) => k.satir === satir).map((k) => [k.baslik, k.yol.split('*/')[1]])
    expect(sutunlar('baslik:patent/patentler')).toEqual([['Patent türü', 'patent_turu'], ['Patent no', 'patent_no'], ['Talep tarihi', 'talep_tarihi'], ['Cevaplanma tarihi', 'cevaplanma_tarihi'], ['İnceleme durumu', 'inceleme_durumu']])
    expect(sutunlar('baslik:referans/referans_urunler').map(([ad]) => ad)).toEqual(['Referans ürün', 'Doz / form', 'Açıklama']) // sipariş durumu Tedarik'te
    expect(sutunlar('baslik:dmf_cep/ureticiler')).toContainEqual(['DMF versiyon', 'dmf/versiyon'])
    expect(sutunlar('baslik:tedarik')).toHaveLength(11)
    expect(sutunlar('baslik:gorevler').map(([ad]) => ad)).toEqual(['Görev', 'Durum', 'Sorumlu', 'Öncül görev no', 'Planlanan başlangıç', 'Süre (gün)', 'Gerçekleşen başlangıç', 'Gerçekleşen bitiş', 'Açıklama'])
  })

  it('alan yapısı: bütün bölümler, alan türleri, seçenekler ve kategoriler; önceki açıklamalar, dokümanlar ve ağ yolu yok', async () => {
    const v = ekliProje()
    v['genel'].bilgiBolumleri.durum.alanlar.analitik_aciklamasi.gecmis = [{ metin: 'Eski uydurma açıklama', tarih: '2026-10-01T09:00:00.000Z' }]
    v['gecmis'] = { kayitlar: ['uydurma geçmiş'] }
    v['tedarik'].kategoriler = { kx: { ad: 'Uydurma kategori' } }
    const kitap = await rapor(v)
    const { yapi } = oku(kitap)
    expect(Object.keys(yapi).sort()).toEqual(['dmf_cep', 'etkin_madde', 'formulasyon', 'genel', 'gorevler', 'grls', 'patent', 'referans', 'tedarik'])
    expect(yapi['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x3).toMatchObject({ tur: 'coklu_secim', secenekler: ['Mikser', 'Fırın', 'Pres'] })
    expect([yapi['tedarik'].kategoriler.kx.ad, Object.values<any>(yapi['gorevler'].gorevler).find((g) => g.no === 33).aciklama]).toEqual(['Uydurma kategori', 'Uydurma açıklama'])
    const butunYazilar: string[] = []
    for (const ws of kitap.worksheets) ws.eachRow((r) => r.eachCell((h) => { butunYazilar.push(typeof h.value === 'object' ? JSON.stringify(h.value) : String(h.value)) }))
    const metin = butunYazilar.join('\n')
    for (const yasak of ['uydurma-sunucu', 'kayit.docx', 'Eski uydurma açıklama', 'uydurma geçmiş']) expect(metin).not.toContain(yasak)
    expect(v['genel'].bilgiBolumleri.durum.alanlar.analitik_aciklamasi.gecmis).toHaveLength(1) // girdi değişmez
  })

  it('hücreye sığmayan uzun değerler bölünür ve eksiksiz okunur', async () => {
    const v = ekliProje()
    const uzun = '😀ğ"\\\n'.repeat(12_000)
    v['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x4.deger = uzun
    v['gorevler'] = projeGorevleri(VARSAYILAN_SABLON_V1)
    const { kayitlar, yapi } = oku(await rapor(v))
    expect(kayitlar.find((k) => k.baslik === 'Üretim notu')!.ilk === uzun).toBe(true)
    expect(yapi['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x4.deger === uzun).toBe(true)
  })

  it('emoji gibi iki kod birimli karakterler nereye denk gelirse gelsin bozulmaz (hücrede ve gizli sayfada)', async () => {
    for (let kayma = 0; kayma < 6; kayma++) {
      const v = ekliProje()
      const not = `${'x'.repeat(kayma)}${'😀𝛼 ş'.repeat(5_000)}`
      Object.assign(v['genel'].bilgiBolumleri.genel.alanlar.urun_adi, { deger: 'Uydurma 𝛼 ürün 😀' })
      v['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x4.deger = not
      const kitap = await rapor(v)
      const { kayitlar, yapi } = oku(kitap)
      expect(kayitlar.find((k) => k.baslik === 'Üretim notu')!.ilk === not).toBe(true)
      expect(yapi['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x4.deger === not).toBe(true)
      const kart = kitap.getWorksheet('Proje Kartı')!
      const hucre: string[] = []
      kart.eachRow((r) => r.eachCell((h) => { if (typeof h.value === 'string') hucre.push(h.value) }))
      expect(hucre).toContain('Uydurma 𝛼 ürün 😀')
      expect(hucre.includes(not)).toBe(true)
      expect(hucre.join('')).not.toMatch(/[\uE000-\uE7FF\uFFFD]/)
    }
  })
})
