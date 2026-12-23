import { useId, useState } from 'react'
import { GIRIS_STILI, OnayPenceresi } from '@arge/arayuz'
import type { EklenenAlanTuru, KartBilgiBolumu, KartIslemi } from '../../kopru'
import { AdPenceresi, ETIKET_STILI } from './AdPenceresi'

// F2-35: Bilgiler sekmesinin pencereleri: ad sorma ve silme onayı (TASARIM.md "Proje kartında ekleme, silme ve menüler").
export type AcikPencere = { tur: 'bolumEkle' } | { tur: 'bolumAdi' | 'bolumSil' | 'alanEkle'; bolum: string } | { tur: 'alanAdi' | 'alanSil' | 'alanSecenekleri'; bolum: string; alan: string }

// F2-35a: Alan türleri, penceredeki sırayla. liste: o türde sorulan listenin adı.
export const ALAN_TURLERI: readonly { tur: EklenenAlanTuru; ad: string; liste?: 'Birimler' | 'Seçenekler' }[] = [
  { tur: 'metin', ad: 'Kısa metin' },
  { tur: 'uzun_metin', ad: 'Uzun metin' },
  { tur: 'sayi', ad: 'Sayı' },
  { tur: 'sayi_birim', ad: 'Sayı + birim', liste: 'Birimler' },
  { tur: 'tarih', ad: 'Tarih' },
  { tur: 'liste', ad: 'Açılır liste', liste: 'Seçenekler' },
  { tur: 'coklu_secim', ad: 'Çoklu seçim', liste: 'Seçenekler' },
  { tur: 'onay_kutusu', ad: 'Onay kutusu' }
]
const SUTUN = { display: 'flex', flexDirection: 'column', gap: 4 } as const

// F2-35b: Alanın menüsündeki ek seçenek; şablon alanlarında ve listesiz türlerde yoktur.
export function secenekDuzenlemeAdi(a: KartBilgiBolumu['alanlar'][number]): string | undefined {
  const liste = a.sablondan ? undefined : ALAN_TURLERI.find((t) => t.tur === a.tur)?.liste
  return liste && { Birimler: 'Birimleri düzenle', Seçenekler: 'Seçenekleri düzenle' }[liste]
}

const listeyiOku = (metin: string): string[] => metin.split('\n').map((s) => s.trim()).filter((s) => s !== '')

// Seçeneklerin ya da birimlerin yazıldığı kutu.
function ListeKutusu({ ad, metin, onDegis, odaklan }: { ad: string; metin: string; onDegis: (metin: string) => void; odaklan?: true }) {
  const kimlik = useId()
  return (
    <div style={SUTUN}>
      <label htmlFor={kimlik} style={ETIKET_STILI}>
        {ad} (her satıra bir tane, en az bir)
      </label>
      <textarea id={kimlik} data-odaklan={odaklan} rows={4} aria-required value={metin} onChange={(e) => onDegis(e.target.value)} style={{ ...GIRIS_STILI, height: 'auto', padding: '8px 10px', lineHeight: 1.55, resize: 'vertical' }} />
    </div>
  )
}

interface SecenekPenceresiOzellikleri {
  baslik: string
  listeAdi: string
  ilk: readonly string[]
  kapali: boolean
  onOnay: (secenekler: string[]) => void
  onVazgec: () => void
}

function SecenekPenceresi({ baslik, listeAdi, ilk, kapali, onOnay, onVazgec }: SecenekPenceresiOzellikleri) {
  const [metin, setMetin] = useState(ilk.join('\n'))
  const secenekler = listeyiOku(metin)
  return (
    <OnayPenceresi baslik={baslik} onayAdi="Kaydet" onayKapali={kapali || secenekler.length === 0} onOnay={() => onOnay(secenekler)} onVazgec={onVazgec}>
      <ListeKutusu odaklan ad={listeAdi} metin={metin} onDegis={setMetin} />
    </OnayPenceresi>
  )
}

function AlanEklePenceresi({ kapali, onOnay, onVazgec }: { kapali: boolean; onOnay: (a: { ad: string; alanTuru: EklenenAlanTuru; secenekler?: string[] }) => void; onVazgec: () => void }) {
  const [ad, setAd] = useState('')
  const [tur, setTur] = useState<EklenenAlanTuru>('metin')
  const [liste, setListe] = useState('')
  const kimlik = useId()
  const listeAdi = ALAN_TURLERI.find((t) => t.tur === tur)!.liste
  const secenekler = listeyiOku(liste)
  const eksik = ad.trim() === '' || (listeAdi !== undefined && secenekler.length === 0)
  return (
    <OnayPenceresi baslik="Alan ekle" onayAdi="Ekle" onayKapali={kapali || eksik} onOnay={() => onOnay({ ad: ad.trim(), alanTuru: tur, ...(listeAdi === undefined ? {} : { secenekler }) })} onVazgec={onVazgec}>
      <div style={{ ...SUTUN, gap: 12 }}>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-ad`} style={ETIKET_STILI}>
            Alan adı
          </label>
          <input id={`${kimlik}-ad`} data-odaklan type="text" aria-required value={ad} onChange={(e) => setAd(e.target.value)} style={GIRIS_STILI} />
        </div>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-tur`} style={ETIKET_STILI}>
            Alan türü
          </label>
          <select id={`${kimlik}-tur`} value={tur} onChange={(e) => setTur(e.target.value as EklenenAlanTuru)} style={GIRIS_STILI}>
            {ALAN_TURLERI.map((t) => (
              <option key={t.tur} value={t.tur}>
                {t.ad}
              </option>
            ))}
          </select>
        </div>
        {listeAdi !== undefined && <ListeKutusu ad={listeAdi} metin={liste} onDegis={setListe} />}
      </div>
    </OnayPenceresi>
  )
}

// Silme onayının yazısı; sayılar veri katmanından gelir.
export function silmeMetni(doluAlan: number, doluSatir: number): string {
  const sayilar = [doluAlan > 0 && `${doluAlan} dolu alan`, doluSatir > 0 && `${doluSatir} dolu satır`].filter((m) => m !== false)
  return sayilar.length === 0 ? 'İçinde girilmiş bilgi yok.' : `${sayilar.join(' ve ')} silinecek. Silinen bilgi geçmişte durur.`
}

export interface BilgiPencereleriOzellikleri {
  pencere: AcikPencere
  bolumler: readonly KartBilgiBolumu[]
  kapali: boolean // pencere açıkken bakım başladıysa onay düğmesi kapanır
  onYap: (islem: KartIslemi) => Promise<unknown>
  onKapat: () => void
}

export function BilgiPencereleri({ pencere: p, bolumler, kapali, onYap, onKapat }: BilgiPencereleriOzellikleri) {
  const yap = (islem: KartIslemi): void => {
    onKapat()
    void onYap(islem)
  }
  if (p.tur === 'bolumEkle') {
    return <AdPenceresi baslik="Bölüm ekle" etiket="Bölüm adı" onayAdi="Ekle" kapali={kapali} onOnay={(ad) => yap({ tur: 'bolumEkle', ad })} onVazgec={onKapat} />
  }
  const b = bolumler.find((x) => x.kimlik === p.bolum)
  if (b === undefined) return null // pencere açıkken başka bilgisayarda silindi
  if (p.tur === 'bolumAdi') {
    return <AdPenceresi baslik="Bölümü yeniden adlandır" etiket="Bölüm adı" onayAdi="Kaydet" ilk={b.ad} kapali={kapali} onOnay={(ad) => yap({ tur: 'bolumAdi', bolum: b.kimlik, ad })} onVazgec={onKapat} />
  }
  if (p.tur === 'alanEkle') return <AlanEklePenceresi kapali={kapali} onOnay={(a) => yap({ tur: 'alanEkle', bolum: b.kimlik, ...a })} onVazgec={onKapat} />
  if (p.tur === 'alanAdi' || p.tur === 'alanSil' || p.tur === 'alanSecenekleri') {
    const a = b.alanlar.find((x) => x.kimlik === p.alan)
    if (a === undefined) return null
    if (p.tur === 'alanSecenekleri') {
      return (
        <SecenekPenceresi
          baslik={secenekDuzenlemeAdi(a) ?? ''}
          listeAdi={ALAN_TURLERI.find((t) => t.tur === a.tur)?.liste ?? ''}
          ilk={a.birimler ?? a.secenekler ?? []}
          kapali={kapali}
          onOnay={(secenekler) => yap({ tur: 'alanSecenekleri', bolum: b.kimlik, alan: a.kimlik, secenekler })}
          onVazgec={onKapat}
        />
      )
    }
    if (p.tur === 'alanAdi') {
      return <AdPenceresi baslik="Alanı yeniden adlandır" etiket="Alan adı" onayAdi="Kaydet" ilk={a.ad} kapali={kapali} onOnay={(ad) => yap({ tur: 'alanAdi', bolum: b.kimlik, alan: a.kimlik, ad })} onVazgec={onKapat} />
    }
    return (
      <OnayPenceresi baslik={`"${a.ad}" alanı silinsin mi?`} onayAdi="Sil" onayKapali={kapali} onOnay={() => yap({ tur: 'alanSil', bolum: b.kimlik, alan: a.kimlik })} onVazgec={onKapat}>
        {silmeMetni(a.dolu ? 1 : 0, 0)}
      </OnayPenceresi>
    )
  }
  return (
    <OnayPenceresi baslik={`"${b.ad}" bölümü silinsin mi?`} onayAdi="Sil" onayKapali={kapali} onOnay={() => yap({ tur: 'bolumSil', bolum: b.kimlik })} onVazgec={onKapat}>
      {silmeMetni(b.doluAlan, b.doluSatir)}
    </OnayPenceresi>
  )
}
