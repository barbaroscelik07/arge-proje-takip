import { useEffect, useRef, useState } from 'react'
import { AramaKutusu, BosHal, Dugme, GecmisTablosu, SecimDugmesi, SekmeSatiri, TabloKarti, UyariSeridi, zamanYaz, type GecmisSatiri as TabloSatiri } from '@arge/arayuz'
import type { ArayuzGecmisi } from '../../kopru'

// F2-43: Geçmiş sekmesi (A4; TASARIM.md "Dokümanlar ve Geçmiş sekmeleri"). Salt okunurdur. Önce içinde bulunulan yıl
// okunur, eski yıllar düğmeyle eklenir; arama ve filtre yalnızca açılmış yıllardadır. Kart yenilenince (surum) açılmış
// yıllar da yeniden okunur. Kişi ve bilgisayar bilgisi kayıtta yoktur (S5).
type Yil = Exclude<ArayuzGecmisi, { hata: string }>
type Satir = Yil['satirlar'][number]
const SEKMELER = ['Hepsi', 'Bilgiler', 'Etkin Madde', 'Görevler', 'Tedarik', 'Dokümanlar'] as const
type SekmeFiltresi = (typeof SEKMELER)[number]

const kucuk = (m: string): string => m.toLocaleLowerCase('tr-TR')
// Görev, kayıtta "21 Hazırlık" biçimindedir; bu sekmede "21 · Hazırlık" görünür (A4).
const satirAdi = (s: Satir): string | null => (s.sekme === 'Görevler' && s.satir !== null ? s.satir.replace(/^(\d+) /, '$1 · ') : s.satir)
const alanAdi = (s: Satir): string => (s.satir ? `${satirAdi(s)} › ${s.alan}` : s.alan) || '—'

// Aramaya ve filtreye uyan satırlar; arama alan adında ve değerlerdedir.
export function gecmisiSuz(satirlar: readonly Satir[], arama: string, sekme: SekmeFiltresi): Satir[] {
  const aranan = kucuk(arama.trim())
  return satirlar.filter((s) => (sekme === 'Hepsi' || s.sekme === sekme) && (aranan === '' || [alanAdi(s), s.onceki, s.yeni].some((m) => kucuk(m).includes(aranan))))
}

const TURLER: Partial<Record<NonNullable<Satir['tur']>, TabloSatiri['tur']>> = { eklendi: 'eklendi', silindi: 'silindi', 'çakışma çözüldü': 'cakismaCozuldu' }

// Satırlar en yeniden eskiye sıralı gelir; aynı günün satırları bir başlık altındadır.
export function gunlereAyir(satirlar: readonly Satir[]): { baslik: string; satirlar: TabloSatiri[] }[] {
  const gunler: { baslik: string; satirlar: TabloSatiri[] }[] = []
  for (const s of satirlar) {
    const [gun, saat] = zamanYaz(s.tarih).split(' ')
    const baslik = `${gun} ${new Date(s.tarih).toLocaleDateString('tr-TR', { weekday: 'long' })}`
    if (gunler.at(-1)?.baslik !== baslik) gunler.push({ baslik, satirlar: [] })
    gunler.at(-1)!.satirlar.push({ kimlik: s.kimlik, saat, yer: [s.sekme, s.bolum].filter(Boolean).join(' › ') || '—', alan: alanAdi(s), tur: s.tur === null ? undefined : TURLER[s.tur], onceki: s.onceki, yeni: s.yeni })
  }
  return gunler
}

export function GecmisSekmesi({ proje, surum }: { proje: string; surum: unknown }) {
  const [yillar, setYillar] = useState<Yil[] | null>(null) // yeniden eskiye; null: henüz okunmadı
  const [okunamadi, setOkunamadi] = useState(false)
  const [arama, setArama] = useState('')
  const [sekme, setSekme] = useState<SekmeFiltresi>('Hepsi')
  const istenen = useRef(1) // açılmış ya da açılması istenen yıl sayısı
  const sonOkuma = useRef(0)

  // İstenen yıllar en yeniden başlayarak okunur. Okunamazsa ekrandaki kalır.
  const oku = async (): Promise<void> => {
    const bu = ++sonOkuma.current
    const sonuc: Yil[] = []
    for (let yil: number | null | undefined; sonuc.length < istenen.current && yil !== null; yil = sonuc.at(-1)!.eskiYil) {
      const s = await window.arge.gecmis(proje, yil).catch(() => ({ hata: 'OKUNAMADI' }))
      if (bu !== sonOkuma.current) return
      if ('hata' in s) return setOkunamadi(true)
      sonuc.push(s)
    }
    setOkunamadi(false)
    setYillar(sonuc)
  }
  useEffect(() => {
    void oku()
  }, [surum])
  useEffect(() => () => void sonOkuma.current++, [])

  const satirlar = (yillar ?? []).flatMap((y) => y.satirlar)
  const suzulen = gecmisiSuz(satirlar, arama, sekme)
  const eskiYil = yillar?.at(-1)?.eskiYil ?? null
  const eskiyiAc = (): void => {
    istenen.current = yillar!.length + 1
    void oku()
  }
  const eskiDugmesi = eskiYil !== null && <Dugme onTikla={eskiyiAc}>{eskiYil} yılını da göster</Dugme>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SekmeSatiri aciklama="En yeni değişiklik üstte · salt okunur · kişi ve bilgisayar bilgisi tutulmaz">
        <AramaKutusu kucuk ad="Geçmişte ara" ipucu="Alan ya da değer ara" metin={arama} onDegis={setArama} />
        <SecimDugmesi<SekmeFiltresi> ad="Sekme" secenekler={SEKMELER.map((s) => ({ kimlik: s, ad: s }))} secili={sekme} onSec={setSekme} />
      </SekmeSatiri>
      {okunamadi && <UyariSeridi tur="uyari">Geçmiş okunamadı.</UyariSeridi>}
      {yillar !== null &&
        (suzulen.length > 0 ? (
          <TabloKarti alt={eskiDugmesi}>
            <GecmisTablosu gunler={gunlereAyir(suzulen)} />
          </TabloKarti>
        ) : (
          <BosHal baslik={satirlar.length > 0 ? 'Aramaya uyan değişiklik yok' : 'Henüz değişiklik yok'}>{eskiDugmesi}</BosHal>
        ))}
    </div>
  )
}
