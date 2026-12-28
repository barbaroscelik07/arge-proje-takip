import { createContext } from 'react'
import type { KartGorunumu, KartIslemi } from '../../kopru'

// F2-41c: Geri alınan işlemin kartta gösterilecek yeri: sekmesi ve değişen satır ya da kart (TASARIM.md "Görevler,
// sürükleme, doküman ekleme ve geri alma ayrıntıları" 14). Eklemenin geri alınması gibi, değişen yer artık yoksa onu
// taşıyan yer gösterilir.
export interface GosterilecekYer {
  sekme: 'bilgiler' | 'etkin_madde' | 'gorevler' | 'tedarik' | 'dokumanlar'
  bolum?: string // Bilgiler'de solda vurgulanacak bölüm
  satir?: string // tablo satırı: ortak tablo ekrana getirir ve seçer
  ogeler: string[] // satır yoksa ekrana getirilecek öğeler (YER_OZELLIGI), en dardan genişe
}

// Tablolara giden satır; verilmezse gösterilecek satır yoktur.
export const GosterilecekSatir = createContext<string | undefined>(undefined)

// F3-20c: Bitişi başlangıçtan önceye düşürdüğü için alınmayan son görev değişikliği; yazısı alanın altında gösterilir.
export type AlinmayanGorevAlani = Pick<Extract<KartIslemi, { tur: 'gorevAlani' }>, 'gorev' | 'alan'>
export const AlinmayanGorev = createContext<AlinmayanGorevAlani | undefined>(undefined)

// Ekranda aranacak öğenin işareti: <div {...{ [YER_OZELLIGI]: kimlik }}>
export const YER_OZELLIGI = 'data-yer'
export const alanYeri = (bolum: string, alan: string): string => `${bolum}/${alan}`

export function gosterilecekYer(islem: KartIslemi, g: KartGorunumu): GosterilecekYer {
  const satirli = (yer: GosterilecekYer, satirlar: readonly { kimlik: string }[] | undefined, satir: string): GosterilecekYer => (satirlar?.some((s) => s.kimlik === satir) ? { ...yer, satir } : yer)
  const tedarik = (satir: string): GosterilecekYer => satirli({ sekme: 'tedarik', ogeler: [] }, g.tedarik.satirlar, satir)
  const dokuman = (satir: string): GosterilecekYer => satirli({ sekme: 'dokumanlar', ogeler: [] }, g.dokumanlar, satir)
  const gorev = (satir: string): GosterilecekYer => satirli({ sekme: 'gorevler', ogeler: [] }, g.gorevler.gruplar.flatMap((x) => x.gorevler), satir)
  const bilgi = (bolum: string, alan?: string): GosterilecekYer => ({ sekme: 'bilgiler', bolum, ogeler: [...(alan === undefined ? [] : [alanYeri(bolum, alan)]), bolum] })
  switch (islem.tur) {
    case 'satirEkle':
    case 'satirDeger':
    case 'satirCogalt':
    case 'satirSil':
    case 'satirTasi':
    case 'satirYapistir': {
      const { yer } = islem
      const kimlik = islem.tur === 'satirYapistir' ? islem.hucreler[0].satir : islem.satir
      if (yer.tur === 'tedarik') return tedarik(kimlik)
      if (yer.tur === 'bilgi') return satirli(bilgi(yer.bolum, yer.tablo), g.bolumler.find((b) => b.kimlik === yer.bolum)?.tablolar.find((t) => t.kimlik === yer.tablo)?.satirlar, kimlik)
      const mensei = g.etkinMadde.etkinMaddeler.find((x) => x.kimlik === yer.etkinMadde)?.menseiler.find((x) => x.kimlik === yer.mensei)
      return satirli({ sekme: 'etkin_madde', ogeler: [yer.mensei, yer.etkinMadde] }, mensei?.satirlar, kimlik)
    }
    case 'aciklama':
      return bilgi('durum', islem.alan)
    case 'deger':
    case 'alanAdi':
    case 'alanSecenekleri':
    case 'alanTasi':
    case 'alanSil':
      return bilgi(islem.bolum, islem.alan)
    case 'alanEkle':
    case 'bolumAdi':
    case 'bolumTasi':
    case 'bolumSil':
      return bilgi(islem.bolum)
    case 'tabloEkle': // F3-28
      return bilgi(islem.bolum)
    case 'tabloAdi':
    case 'tabloTasi':
    case 'tabloSil':
    case 'sutunEkle':
    case 'sutunAdi':
    case 'sutunSecenekleri':
    case 'sutunTasi':
    case 'sutunSil':
      return bilgi(islem.bolum, islem.tablo)
    case 'bolumEkle':
      return { sekme: 'bilgiler', ogeler: [] }
    case 'etkinMaddeEkle':
      return { sekme: 'etkin_madde', ogeler: [] }
    case 'etkinMaddeAlani':
    case 'etkinMaddeTasi':
    case 'etkinMaddeSil':
    case 'menseiEkle':
      return { sekme: 'etkin_madde', ogeler: [islem.etkinMadde] }
    case 'menseiAlani':
    case 'menseiBelgesi':
    case 'menseiTasi':
    case 'menseiSil':
      return { sekme: 'etkin_madde', ogeler: [islem.mensei, islem.etkinMadde] }
    case 'kategoriEkle':
      return { sekme: 'tedarik', ogeler: [] }
    case 'referansBagla':
    case 'yeniReferansUrun':
    case 'referansUrunDuzenle':
      return tedarik(islem.satir)
    case 'gorevEkle':
      return { sekme: 'gorevler', ogeler: [] }
    case 'gorevAlani':
    case 'gorevCogalt':
    case 'gorevSil':
    case 'gorevTasi':
      return gorev(islem.gorev)
    case 'dokumanEkle':
      if (islem.bag !== undefined) return gosterilecekYer({ ...islem.bag, deger: null }, g) // F3-29
      return { sekme: 'dokumanlar', ogeler: [] }
    case 'dokumanAlani':
    case 'dokumanBaglantisi':
    case 'dokumanKaldir':
      return dokuman(islem.dokuman)
  }
}

export function ortala(oge: HTMLElement): void {
  oge.scrollIntoView({ block: oge.offsetHeight > window.innerHeight ? 'start' : 'center', behavior: 'smooth' })
}

// Öğelerden ekranda olan ilkini ortalar.
export function yeriOrtala({ satir, ogeler }: GosterilecekYer): void {
  if (satir !== undefined) return
  const adaylar = [...document.querySelectorAll<HTMLElement>(`[${YER_OZELLIGI}]`)]
  const oge = ogeler.map((k) => adaylar.find((a) => a.getAttribute(YER_OZELLIGI) === k)).find((a) => a !== undefined)
  if (oge !== undefined) ortala(oge)
}
