import { useEffect, useState } from 'react'
import { BilgiPenceresi, Dugme, OnayPenceresi, RENKLER, SecenekKartlari, YAZI_BOYUTU } from '@arge/arayuz'
import type { KlasorSorusu, KlasorYaniti } from '../../kopru'

// F4-39: Ortak klasörün seçilmesiyle ilgili pencereler (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 2 ve 4). Önerilen
// düğme koyudur, odak ondadır. Pencere kapatılırsa hiçbir şey kaydedilmez.
const BASLIKLAR: Record<KlasorSorusu['tur'], string> = {
  bakiliyor: 'Klasöre bakılıyor…',
  yakinda: 'Projeleriniz şu klasörde bulundu:',
  bos: 'Bu klasörde proje bulunamadı.',
  okunamadi: 'Klasör okunamadı.',
  degistir: 'Program bundan sonra bu klasörü kullanacak:'
}
const Yol = ({ yol }: { yol: string }) => <p style={{ margin: 0, overflowWrap: 'anywhere', color: RENKLER.yaziIkincil }}>{yol}</p>

const Bulunan = ({ yol, projeSayisi }: { yol: string; projeSayisi: number }) => (
  <div>
    <p style={{ margin: 0, overflowWrap: 'anywhere' }}>{yol}</p>
    <p style={{ margin: '2px 0 0', color: RENKLER.yaziIkincil }}>{projeSayisi} proje</p>
  </div>
)

export function KlasorSorusuPenceresi() {
  const [soru, setSoru] = useState<KlasorSorusu | null>(null)
  useEffect(() => {
    const oku = (): void => void window.arge.klasorSorusu?.().then(setSoru)
    oku()
    return window.arge.klasorSorusuDegisti?.(oku)
  }, [])
  return soru === null ? null : <Pencere key={soru.no} soru={soru} />
}

function Pencere({ soru }: { soru: KlasorSorusu }) {
  const [secili, setSecili] = useState('') // birden çok klasör bulunduysa seçilen
  const yanitla = (yanit: KlasorYaniti) => (): void => void window.arge.klasorYanitla(soru.no, yanit)
  if (soru.tur === 'degistir') {
    // F4-40
    return (
      <OnayPenceresi baslik={BASLIKLAR.degistir} onayAdi="Değiştir" onOnay={yanitla({ tur: 'degistir' })} onVazgec={yanitla({ tur: 'kapat' })}>
        <Bulunan yol={soru.yol} projeSayisi={soru.projeSayisi} />
        {soru.bekleyen > 0 && <p style={{ margin: '14px 0 0' }}>Eski klasöre yazılamamış {soru.bekleyen} değişiklik bu bilgisayarda saklanır.</p>}
      </OnayPenceresi>
    )
  }
  const adaylar = soru.tur === 'yakinda' ? soru.adaylar : []
  const kullanilacak = adaylar.length === 1 ? adaylar[0].yol : secili
  const baska = (onerilen: boolean) => (
    <Dugme tur={onerilen ? 'ana' : undefined} odaklan={onerilen} onTikla={yanitla({ tur: 'baska' })}>
      Başka klasör seç
    </Dugme>
  )
  return (
    <BilgiPenceresi baslik={BASLIKLAR[soru.tur]} onKapat={yanitla({ tur: 'kapat' })}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 2 }}>
        {soru.tur !== 'yakinda' && <Yol yol={soru.yol} />}
        {adaylar.length === 1 && <Bulunan {...adaylar[0]} />}
        {adaylar.length > 1 && <SecenekKartlari ad="Bulunan klasörler" adGizli secenekler={adaylar.map((a) => ({ kimlik: a.yol, ad: a.yol, aciklama: `${a.projeSayisi} proje` }))} secili={secili} onSec={setSecili} />}
        {soru.tur === 'bos' && <p style={{ margin: 0 }}>Yeni ve boş bir ortak klasör olarak kullanılsın mı?</p>}
        {soru.tur === 'okunamadi' && <p style={{ margin: 0 }}>Yolu ve ağ bağlantısını kontrol edin.</p>}
        {soru.tur !== 'bakiliyor' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {soru.tur === 'yakinda' && (
              <Dugme tur="ana" odaklan={kullanilacak !== ''} kapali={kullanilacak === ''} onTikla={yanitla({ tur: 'kullan', yol: kullanilacak })}>
                Bu klasörü kullan
              </Dugme>
            )}
            {soru.tur === 'okunamadi' && (
              <Dugme tur="ana" odaklan onTikla={yanitla({ tur: 'yeniden' })}>
                Yeniden dene
              </Dugme>
            )}
            {baska(soru.tur === 'bos')}
            {soru.tur === 'bos' && <Dugme onTikla={yanitla({ tur: 'bos' })}>Boş klasör olarak kullan</Dugme>}
            {soru.tur === 'yakinda' && soru.acilista && <Dugme onTikla={yanitla({ tur: 'kal' })}>Bu klasörde kal</Dugme>}
          </div>
        )}
        {soru.tur === 'yakinda' && !soru.acilista && (
          <button
            type="button"
            onClick={yanitla({ tur: 'bos' })}
            style={{ alignSelf: 'flex-start', padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.baglanti, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Seçtiğim boş klasörü kullan
          </button>
        )}
      </div>
    </BilgiPenceresi>
  )
}
