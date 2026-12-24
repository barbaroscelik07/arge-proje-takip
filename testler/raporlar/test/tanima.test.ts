import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import ExcelJS from 'exceljs'
import { xlsxOku, tanimaTuru, kutuylaTanima, bosMu, bosTarihMi } from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, durumYaz, geciciKlasor } from './yardimci/uydur.js'

describe('F3-02 dosya türü tanıma', () => {
  it('Timeline ve durum dosyaları düzeninden tanınır (adlarına bakılmaz)', async () => {
    const k = await geciciKlasor()
    try {
      const t = join(k.yol, 'ad-ne-olursa-olsun-1.xlsx')
      const d = join(k.yol, 'yanlis-ad.xlsx')
      await timelineYaz(t)
      await durumYaz(d)
      expect(tanimaTuru(await xlsxOku(t))).toBe('timeline')
      expect(tanimaTuru(await xlsxOku(d))).toBe('durum')
    } finally {
      await k.temizle()
    }
  })

  it('Tanınmayan dosya ayrı döner', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'bos.xlsx')
      const kitap = new ExcelJS.Workbook()
      kitap.addWorksheet('Sayfa1').getCell('A1').value = 'Rastgele metin'
      await kitap.xlsx.writeFile(yol)
      expect(tanimaTuru(await xlsxOku(yol))).toBe('taninmayan')
    } finally {
      await k.temizle()
    }
  })

  it('Yanlış kutuya bırakılan dosya doğru türle tanınır ve uyarı işaretlenir', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const sonuc = kutuylaTanima(await xlsxOku(yol), 'durum')
      expect(sonuc).toEqual({ tur: 'timeline', kutuUyumsuz: true })
      expect(kutuylaTanima(await xlsxOku(yol), 'timeline').kutuUyumsuz).toBe(false)
    } finally {
      await k.temizle()
    }
  })
})

describe('F3-02 boş sayılan hücreler', () => {
  it('boş, yer tutucu ve hata değerleri boş sayılır; 0 yüzde geçerli değerdir', async () => {
    expect(bosMu(null)).toBe(true)
    expect(bosMu('')).toBe(true)
    expect(bosMu('   ')).toBe(true)
    expect(bosMu('[ÜRÜN ADI]')).toBe(true)
    expect(bosMu(0)).toBe(false)
    expect(bosMu('Tamamlandı')).toBe(false)
  })

  it('0 ya da 00:00 gösteren tarihler boş sayılır', () => {
    expect(bosTarihMi(new Date(1899, 11, 30))).toBe(true)
    expect(bosTarihMi(new Date(2026, 3, 27))).toBe(false)
    expect(bosTarihMi(null)).toBe(true)
  })

  it('#REF! formül sonucu okunurken null olur', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol, { kirikSure: true })
      const surec = (await xlsxOku(yol))[1]!
      expect(surec.deger(5, 5)).toBeNull()
      expect(bosMu(surec.deger(5, 5))).toBe(true)
    } finally {
      await k.temizle()
    }
  })
})
