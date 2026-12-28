import { UyariSeridi } from '@arge/arayuz'
import type { HucreSonucu } from '../../kopru'
import { alanYazisi, DUZENLENEN_SUTUNLAR, type ProjeDegisikligi } from './tabloAlanlari'

// F2-29, F2-30: Yazılmayan değerler, tablonun üstündeki uyarı şeridinde (proje, sütun, değer).
export interface YazilmayanHucre {
  proje: string
  sutun: string
  deger: string
  sebep?: string
}

export const SEBEPLER: Record<string, string> = {
  DEGISTI: 'bu arada başkası değiştirdi',
  OKUNAMADI: 'proje okunamadı',
  ALAN_YOK: 'projede bu alan yok',
  KAPANIS: 'program kapanıyor',
  AKTARILIYOR: "proje Excel'den aktarılıyor",
  BAKIM: 'bakım çalışması var'
}

export function yazilmayanlar(proje: string, d: ProjeDegisikligi, sonuc: HucreSonucu): YazilmayanHucre[] {
  return sonuc.yazilmayan.map(({ alan, hata }) => ({ proje, sutun: DUZENLENEN_SUTUNLAR[alan], deger: alanYazisi(alan, d.hucreler.find((h) => h.alan === alan)?.yeni ?? null), sebep: SEBEPLER[hata] }))
}

export function YazilmayanHucreler({ liste, onKapat }: { liste: YazilmayanHucre[]; onKapat: () => void }) {
  if (liste.length === 0) return null
  return (
    <UyariSeridi tur="uyari" eylem={{ ad: 'Kapat', onSec: onKapat }}>
      Yazılmayan değerler:
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, maxHeight: 160, overflowY: 'auto' }}>
        {liste.map((y, i) => (
          <li key={i}>
            {y.proje} · {y.sutun} · {y.deger === '' ? '(boş)' : y.deger}
            {y.sebep !== undefined && ` (${y.sebep})`}
          </li>
        ))}
      </ul>
    </UyariSeridi>
  )
}
