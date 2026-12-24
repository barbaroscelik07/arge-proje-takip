import { join } from 'node:path'
import { kayitYaz, KISI_LISTESI_BOLUMU, VERI_SEMA_SURUMU, type KisiListesi } from '@arge/veri'

// Uydurma kişi listesi (F2-55: testlerde gerçek çalışan adı bulunmaz).
export const KISILER: KisiListesi = {
  kisiler: [
    { ad: 'Işıl Deneme', yazilislar: [], rol: 'Formülasyon sorumlusu' },
    { ad: 'Ege Deneme', yazilislar: [], rol: 'Formülasyon sorumlusu' },
    { ad: 'İnci Örnek', yazilislar: [], rol: 'Analitik sorumlusu' },
    { ad: 'Kaya Analist', yazilislar: [], rol: 'Analist' }
  ]
}
export const kisiListesiYaz = (agYolu: string): Promise<string> =>
  kayitYaz(join(agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: KISI_LISTESI_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-24T09:00:00.000Z', veri: KISILER, degisenAlanlar: [] })
