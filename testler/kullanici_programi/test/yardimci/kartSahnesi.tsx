import { act, fireEvent, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { vi } from 'vitest'
import { kartGorunumu, projeGorevleri, VARSAYILAN_BILGI_BOLUMLERI, VARSAYILAN_MILESTONE_TANIMI as TANIM, VARSAYILAN_SABLON_V1, yeniProjeBilgiVerileri } from '@arge/veri'
import type { BilgiDosyalari, KartGorunumu, KartIslemi } from '../../../../kullanici_programi/src/kopru'
import { CanliDegerler } from '../../../../kullanici_programi/src/main/canliDegerler'
import type { OtomatikKayit } from '../../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir } from '../../../../kullanici_programi/src/main/projeKartiVerisi'

// Proje kartının sekmeleri için sahne (F2-36 – F2-38): kayıt taklittir; işlem ana süreçteki işlevle uygulanır.
export const degisiklik = vi.fn(() => ({ durum: 'alındı' }) as const)
export const sahne = { gun: 1, son: {} as BilgiDosyalari }

export const dosyalar = (ek: Record<string, unknown> = {}): BilgiDosyalari =>
  Object.fromEntries(Object.entries({ ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {}, gorevler: projeGorevleri(VARSAYILAN_SABLON_V1), ...ek }).map(([d, veri]) => [d, { dayanak: `${d}_r1_00000000.dat`, veri }]))

export type Degistir = (islem: KartIslemi) => Promise<string | undefined>
export function Sahne({ ilk, acik = true, children }: { ilk: BilgiDosyalari; acik?: boolean; children: (g: KartGorunumu, degistir?: Degistir) => JSX.Element }) {
  const [d, setD] = useState(ilk)
  sahne.son = d
  const degistir: Degistir = async (islem) => {
    const s = bilgiDegistir({ degisiklik, canli: new CanliDegerler() } as unknown as OtomatikKayit, { kimlik: 'P-0001', dosyalar: sahne.son, islem }, new Date(2026, 11, sahne.gun), TANIM)
    if (s.durum !== 'alındı') throw new Error(s.hata)
    setD((sahne.son = s.dosyalar))
    return s.eklenen
  }
  return children(kartGorunumu(Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri])), TANIM, `2026-12-${String(sahne.gun).padStart(2, '0')}`), acik ? degistir : undefined)
}

export const bekle = (): Promise<void> => act(() => new Promise<void>((r) => setTimeout(r, 5)))
export const satirlar = (ad: string | RegExp): HTMLElement[] => within(screen.getByRole('grid', { name: ad })).queryAllByRole('row').slice(1)
// Satırın hücreleri, sütun sırasıyla (satırın adı olan hücre rowheader'dır).
export const hucreler = (satir: HTMLElement): HTMLElement[] => [...satir.querySelectorAll<HTMLElement>('[role="gridcell"], [role="rowheader"], th[scope="row"]')]
export const yazilar = (satir: HTMLElement): string[] => hucreler(satir).map((h) => h.textContent!)
export const bas = async (oge: HTMLElement): Promise<void> => {
  fireEvent.click(oge)
  await bekle()
}
const kutu = (): HTMLInputElement => (screen.queryByRole('combobox') ?? screen.getByRole('textbox')) as HTMLInputElement
export const yaz = async (deger: string): Promise<void> => {
  fireEvent.change(kutu(), { target: { value: deger } })
  fireEvent.keyDown(kutu(), { key: 'Enter' })
  await bekle()
}
export const menuden = async (kap: HTMLElement, dugme: string | RegExp, islem: string): Promise<void> => {
  fireEvent.click(within(kap).getByRole('button', { name: dugme }))
  await bas(screen.getAllByRole('menuitem').find((m) => m.textContent === islem)!)
}
