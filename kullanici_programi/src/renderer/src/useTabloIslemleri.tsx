import { useEffect, useRef, useState, type ReactNode, type MutableRefObject } from 'react'
import { OnayPenceresi } from '@arge/arayuz'
import type { HucreSonucu } from '../../kopru'
import { CakismaSorulari } from './CakismaSorulari'
import { geriAlmaDegisiklikleri, hucreleriCikar, type GeriAlinabilir } from './geriAlma'
import type { ProjeSatiri } from './projelerListesi'
import { sutunAdlari, type ProjeDegisikligi } from './tabloAlanlari'
import { YazilmayanHucreler, yazilmayanlar, type YazilmayanHucre } from './YazilmayanHucreler'

// F2-P11: Projeler tablosundaki işlemler (hücre düzenleme, yapıştırma, toplu değiştirme, geri alma). Bir işlem birden
// çok projeyi değiştirebilir; her proje ayrı kaydedilir. Birden fazla projenin durumu ya da önceliği değişecekse önce
// onay istenir; onaylanmazsa hiçbir şey yazılmaz.
export interface Islem {
  degisiklikler: ProjeDegisikligi[] // yalnızca değeri gerçekten değişen hücreler (hucreDegisikligi)
  yazilmayan?: YazilmayanHucre[] // baştan yazılamayacağı belli olan değerler
  onay?: { baslik: string; metin: string; herZaman?: true } // penceredeki yazılar; herZaman: tek proje değişse de sorulur
  geriAlinan?: GeriAlinabilir // F2-32: bu işlem, geçmişteki bu işlemi geri alıyor
}

export const onayGerekir = (degisiklikler: readonly ProjeDegisikligi[]): boolean =>
  degisiklikler.filter((d) => d.hucreler.some((h) => h.alan === 'durum' || h.alan === 'oncelik')).length > 1

export interface TabloIslemleri {
  baslat: (i: Islem) => void
  uyarilar: ReactNode
  pencereler: ReactNode
}

export function useTabloIslemleri(satirlar: readonly ProjeSatiri[], duzenlemeAcik: boolean, yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>, gecmis: MutableRefObject<GeriAlinabilir[]>): TabloIslemleri {
  const [yazilmayan, setYazilmayan] = useState<YazilmayanHucre[]>([])
  const [cakismali, setCakismali] = useState<string[]>([]) // çakışma sorusu sorulacak projeler, sırayla
  const [onaylanacak, setOnaylanacak] = useState<Islem | null>(null)
  const adi = (kimlik: string): string => satirlar.find((s) => s.kimlik === kimlik)?.ad ?? kimlik

  const uygula = async (i: Islem): Promise<void> => {
    setYazilmayan(i.yazilmayan ?? [])
    // Geçmiş, sonuç beklenmeden değişir: kaydı sürerken basılan Ctrl+Z de doğru işlemi geri alır.
    let kayit = i.degisiklikler
    if (i.geriAlinan) gecmis.current = gecmis.current.filter((g) => g !== i.geriAlinan)
    else if (kayit.length > 0) gecmis.current = [...gecmis.current, kayit]
    const sonuclar = await Promise.all(i.degisiklikler.map(async (d) => ({ d, s: await yaz(d) })))
    if (!i.geriAlinan) {
      const eski = kayit
      for (const { d, s } of sonuclar) kayit = hucreleriCikar(kayit, d.kimlik, [...s.cakisma, ...s.yazilmayan.map((h) => h.alan)])
      gecmis.current = gecmis.current.map((g) => (g === eski ? kayit : g)).filter((g) => g.length > 0)
    }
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

  // Son işlemi geri alır; o işlemin bütün hücreleri zaten eski değerindeyse bir önceki işleme geçer.
  const geriAl = (): void => {
    while (gecmis.current.length > 0) {
      const geriAlinan = gecmis.current.at(-1)!
      const degisiklikler = geriAlmaDegisiklikleri(geriAlinan, satirlar)
      if (degisiklikler.length > 0) {
        const metin = `${degisiklikler.length} projede eski değerine dönecek sütunlar: ${sutunAdlari(degisiklikler)}.`
        return baslat({ degisiklikler, geriAlinan, onay: { baslik: 'Son işlem geri alınsın mı?', metin } })
      }
      gecmis.current = gecmis.current.slice(0, -1)
    }
  }
  const tus = useRef<(olay: KeyboardEvent) => void>(() => undefined)
  tus.current = (olay) => {
    if (!olay.ctrlKey || olay.shiftKey || olay.altKey || olay.key.toLowerCase() !== 'z' || olay.repeat || !duzenlemeAcik) return
    // Giriş kutusunda Ctrl+Z yazılanı geri alır; açık pencere önce kapatılır.
    if ((olay.target instanceof Element && olay.target.closest('input, textarea, select') !== null) || document.querySelector('dialog[open]') !== null) return
    olay.preventDefault()
    geriAl()
  }
  useEffect(() => {
    const dinle = (olay: KeyboardEvent): void => tus.current(olay)
    document.addEventListener('keydown', dinle)
    return () => document.removeEventListener('keydown', dinle)
  }, [])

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
