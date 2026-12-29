import { act, fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { kartGorunumu, kartUstBolumu, VARSAYILAN_MILESTONE_TANIMI as TANIM } from '@arge/veri'
import type { ArayuzProjeKarti, ArgeKopru, BilgiDosyalari } from '../../../../kullanici_programi/src/kopru'
import { kartiGeriAl } from '../../../../kullanici_programi/src/main/kartGeriAlma'
import { CanliDegerler } from '../../../../kullanici_programi/src/main/canliDegerler'
import type { OtomatikKayit } from '../../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir } from '../../../../kullanici_programi/src/main/projeKartiVerisi'
import type { VeriOrtami } from '../../../../kullanici_programi/src/main/veriIsleyicileri'
import type { Raporlar } from '../../../../kullanici_programi/src/renderer/src/useRaporlar'
import { ProjeKarti } from '../../../../kullanici_programi/src/renderer/src/ProjeKarti'
import { bekle, dosyalar } from './kartSahnesi'

// Proje kartının tamamı (sekmeler, Ctrl+Z, dokümanlar, geçmiş): kayıt taklittir; işlemler ana süreçteki işlevlerle uygulanır.
export const GUN = new Date(2026, 11, 23, 12)
export const kart = { son: {} as BilgiDosyalari, degisiklik: vi.fn(() => ({ durum: 'alındı' }) as const) }

export function kopruKur(ilk: BilgiDosyalari = dosyalar({ dokumanlar: { dokumanlar: {} } }), ek: Partial<ArgeKopru> = {}): void {
  const oto = { canli: new CanliDegerler(), degisiklik: kart.degisiklik, tutulanVeri: () => undefined, projeIsi: (_kimlik: string, _kilitliyken: unknown, is: () => unknown) => is() } as unknown as OtomatikKayit
  kart.degisiklik.mockClear()
  kart.son = ilk
  const son = <S extends { durum: string }>(s: S): S => {
    if ('dosyalar' in s) kart.son = s.dosyalar as BilgiDosyalari
    return s
  }
  const oku = (): ArayuzProjeKarti => {
    const v = Object.fromEntries(Object.entries(kart.son).map(([d, x]) => [d, x.veri]))
    return { ust: kartUstBolumu(v, TANIM, '2026-12-23'), dosyalar: kart.son, ...kartGorunumu(v, TANIM, '2026-12-23'), okunamayanVar: false, cakismaVar: false }
  }
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
    projeKarti: async () => oku(),
    projeAcildi: async () => undefined,
    cakismalar: vi.fn(async () => []),
    filtreSecenekleri: async () => ({ turler: ['Jenerik'], kisiler: ['Kişi A', 'Kişi B'], roller: { formulasyon_sorumlusu: ['Kişi A', 'Kişi B'], analitik_sorumlusu: ['Kişi A', 'Kişi B'], analist: [] } }),
    bilgiDegistir: async (i) => son(bilgiDegistir(oto, i, GUN, TANIM)),
    kartiGeriAl: async (i) => son(await kartiGeriAl({} as VeriOrtami, oto, i, GUN, TANIM)),
    dokumanDurumlari: async () => ({}),
    ...ek
  }
}

// F4-11: rapor alınmayan testlerde
export const RAPORSUZ: Raporlar = { hazirlaniyor: false, al: () => undefined, sonuc: null, pencere: null }

export async function kartiGoster(duzenlemeAcik = true): Promise<void> {
  render(<ProjeKarti kimlik="P-0001" ad="Ürün A" surum={null} duzenlemeAcik={duzenlemeAcik} onProjeler={() => undefined} onCopeTasi={() => undefined} onGeriYukle={() => undefined} raporlar={RAPORSUZ} />)
  await bekle()
}
export const sekmeAc = async (ad: string): Promise<void> => {
  fireEvent.click(screen.getByRole('tab', { name: ad }))
  await bekle()
}
export const seciliSekme = (): string => screen.getByRole('tab', { selected: true }).textContent!
export const ctrlZ = async (oge: Element = document.body, ek: KeyboardEventInit = {}): Promise<void> => {
  await act(async () => void fireEvent.keyDown(oge, { key: 'z', ctrlKey: true, ...ek }))
  await bekle()
}
