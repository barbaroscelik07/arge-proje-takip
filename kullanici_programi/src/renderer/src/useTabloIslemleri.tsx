import { useState, type ReactNode } from 'react'
import { OnayPenceresi } from '@arge/arayuz'
import type { HucreSonucu } from '../../kopru'
import { CakismaSorulari } from './CakismaSorulari'
import type { ProjeSatiri } from './projelerListesi'
import type { ProjeDegisikligi } from './tabloAlanlari'
import { YazilmayanHucreler, yazilmayanlar, type YazilmayanHucre } from './YazilmayanHucreler'

// F2-P11: Projeler tablosundaki işlemler (hücre düzenleme, yapıştırma, toplu değiştirme, geri alma). Bir işlem birden
// çok projeyi değiştirebilir; her proje ayrı kaydedilir. Birden fazla projenin durumu ya da önceliği değişecekse önce
// onay istenir; onaylanmazsa hiçbir şey yazılmaz.
export interface Islem {
  degisiklikler: ProjeDegisikligi[] // yalnızca değeri gerçekten değişen hücreler (hucreDegisikligi)
  yazilmayan?: YazilmayanHucre[] // baştan yazılamayacağı belli olan değerler
  onay?: { baslik: string; metin: string; herZaman?: true } // penceredeki yazılar; herZaman: tek proje değişse de sorulur
}

export const onayGerekir = (degisiklikler: readonly ProjeDegisikligi[]): boolean =>
  degisiklikler.filter((d) => d.hucreler.some((h) => h.alan === 'durum' || h.alan === 'oncelik')).length > 1

export function useTabloIslemleri(satirlar: readonly ProjeSatiri[], duzenlemeAcik: boolean, yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>): { baslat: (i: Islem) => void; uyarilar: ReactNode; pencereler: ReactNode } {
  const [yazilmayan, setYazilmayan] = useState<YazilmayanHucre[]>([])
  const [cakismali, setCakismali] = useState<string[]>([]) // çakışma sorusu sorulacak projeler, sırayla
  const [onaylanacak, setOnaylanacak] = useState<Islem | null>(null)
  const adi = (kimlik: string): string => satirlar.find((s) => s.kimlik === kimlik)?.ad ?? kimlik

  const uygula = async (i: Islem): Promise<void> => {
    setYazilmayan(i.yazilmayan ?? [])
    const sonuclar = await Promise.all(i.degisiklikler.map(async (d) => ({ d, s: await yaz(d) })))
    const yazilamadi = sonuclar.flatMap(({ d, s }) => yazilmayanlar(adi(d.kimlik), d, s))
    if (yazilamadi.length > 0) setYazilmayan((y) => [...y, ...yazilamadi])
    const sorulacak = sonuclar.filter(({ s }) => s.cakisma.length > 0).map(({ d }) => d.kimlik)
    if (sorulacak.length > 0) setCakismali((c) => [...c, ...sorulacak.filter((k) => !c.includes(k))])
  }

  const baslat = (i: Islem): void => {
    if (i.degisiklikler.length === 0 && (i.yazilmayan ?? []).length === 0) return
    if (onayGerekir(i.degisiklikler) || (i.onay?.herZaman && i.degisiklikler.length > 0)) setOnaylanacak(i)
    else void uygula(i)
  }

  return {
    baslat,
    uyarilar: <YazilmayanHucreler liste={yazilmayan} onKapat={() => setYazilmayan([])} />,
    pencereler: (
      <>
        {onaylanacak !== null && (
          <OnayPenceresi
            baslik={onaylanacak.onay?.baslik ?? 'Değişiklikler yapılsın mı?'}
            onayAdi={`${onaylanacak.degisiklikler.length} projeyi değiştir`}
            onayKapali={!duzenlemeAcik} // pencere açıkken bakım başladıysa
            onOnay={() => {
              setOnaylanacak(null)
              void uygula(onaylanacak)
            }}
            onVazgec={() => setOnaylanacak(null)}
          >
            {onaylanacak.onay?.metin}
          </OnayPenceresi>
        )}
        {cakismali.length > 0 && (
          <CakismaSorulari key={cakismali[0]} kimlik={cakismali[0]} projeAdi={adi(cakismali[0])} onBitti={() => setCakismali((c) => c.filter((k) => k !== cakismali[0]))} />
        )}
      </>
    )
  }
}
