import { describe, it, expect } from 'vitest'
import { bosAktarimProjesi, type AktarimProjesi } from '../../../ortak/raporlar/src/aktarim/model.js'

describe('F3-05 aktarım modeli', () => {
  it('boş proje iskeleti bütün alanları taşır ve listeler boştur', () => {
    const p: AktarimProjesi = bosAktarimProjesi('Sayfa1')
    expect(p.kaynakSayfa).toBe('Sayfa1')
    expect(p.genel.urunAdi).toBeNull()
    expect(p.genel.projeSorumlulari).toEqual([])
    expect(p.menseiKartlari).toEqual([])
    expect(p.gorevler).toEqual([])
    expect(p.sorular).toEqual([])
    expect(p.uyarilar).toEqual([])
    expect(p.notlar).toEqual([])
    expect(p.formulasyon.projeDurumu).toBeNull()
  })
})
