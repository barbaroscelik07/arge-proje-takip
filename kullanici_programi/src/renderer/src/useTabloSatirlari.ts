import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { hicbiriYazilmadi, type HucreSonucu, type OzetSatiri, type ProgramDurumu } from '../../kopru'
import type { GeriAlinabilir } from './geriAlma'
import type { ProjeSatiri } from './projelerListesi'
import { degisiklikVerildi } from './yarimYazi'
import { ozetDegeri, tabloSatirlari, usttekileriSuz, type ProjeDegisikligi, type UsttekiDeger } from './tabloAlanlari'

// F2-29: Projeler tablosunun satırları ve hücrelerin yazılması. yaz: değerleri tabloda hemen gösterir ve ana sürece
// gönderir; yazılmayan (ya da çakışma sorusuna kalan) değer tablodan geri alınır.
export function useTabloSatirlari(ozetler: OzetSatiri[], durum: ProgramDurumu | null): { satirlar: ProjeSatiri[]; yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>; gecmis: MutableRefObject<GeriAlinabilir[]> } {
  const gecmis = useRef<GeriAlinabilir[]>([]) // F2-32: ekran değişse de oturum boyunca durur
  const [ustteki, setUstteki] = useState<UsttekiDeger[]>([])
  const sonOzetler = useRef(ozetler)
  sonOzetler.current = ozetler

  useEffect(() => {
    const yenileme = durum?.sonYenileme ? Date.parse(durum.sonYenileme) : 0
    const bekliyor = (kimlik: string): boolean => durum === null || durum.bakim !== 'kapalı' || durum.bekleyenProjeler.includes(kimlik)
    setUstteki((u) => {
      const kalan = usttekileriSuz(u, ozetler, yenileme, bekliyor)
      return kalan.length === u.length ? u : kalan
    })
  }, [ozetler, durum])

  const yaz = useCallback(async ({ kimlik, hucreler }: ProjeDegisikligi): Promise<HucreSonucu> => {
    const ozet = sonOzetler.current.find((s) => s.kimlik === kimlik)?.ozet ?? null
    const yeni = hucreler.map((h): UsttekiDeger => ({ kimlik, alan: h.alan, taban: ozetDegeri(ozet, h.alan), deger: h.yeni, zaman: Date.now() }))
    const ayniHucre = (u: UsttekiDeger): boolean => u.kimlik === kimlik && hucreler.some((h) => h.alan === u.alan)
    setUstteki((u) => [...u.filter((x) => !ayniHucre(x)), ...yeni])
    const yazma = window.arge.hucreleriDegistir({ kimlik, hucreler }).catch(() => hicbiriYazilmadi(hucreler, 'BEKLENMEYEN'))
    degisiklikVerildi(yazma.then((s) => (s.yazilmayan.length === 0 ? 'alındı' : 'alınmadı'))) // F3-42
    const s = await yazma
    const geriAlinan = yeni.filter((y) => s.cakisma.includes(y.alan) || s.yazilmayan.some((h) => h.alan === y.alan))
    setUstteki((u) => u.filter((x) => !geriAlinan.includes(x))) // yeni dizi: açık özet de yenilenir
    return s
  }, [])

  return { satirlar: useMemo(() => tabloSatirlari(ozetler, ustteki), [ozetler, ustteki]), yaz, gecmis }
}
