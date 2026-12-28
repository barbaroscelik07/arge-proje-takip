import { useId, useRef, useState } from 'react'
import { DosyaSecimi, OnayPenceresi, RENKLER, SecenekKartlari, UyariSeridi, YAZI_BOYUTU } from '@arge/arayuz'
import type { DokumanHazirlamaSonucu, KartDokumani, KartGorevi, SecilenDosya } from '../../kopru'
import { ETIKET_STILI, PENCERE_KUTUSU } from './AdPenceresi'
import { BUYUK_DOSYA_NOTU, hazirlamaUyarisi, PROJE_GENELI, TUR_EKLENEMEZ } from './dokumanIslemleri'
import type { KartIslemiYap } from './KartTablosu'

// F2-42a: "Doküman ekle" penceresi (A4). Dosya önce hazırlanır (kopyalanır ya da ağ adresi bulunur), sonra listeye
// kaydedilir. Kopyalanırken pencere açık kalır; "Vazgeç" kopyalamayı durdurur ve doküman listeye girmez. Hazırlanamazsa
// uyarı pencerede görünür, girilenler durur.
type Saklama = KartDokumani['saklama']
const SUTUN = { display: 'flex', flexDirection: 'column', gap: 6 } as const

export interface DokumanEklePenceresiOzellikleri {
  proje: string
  gorevler: readonly KartGorevi[] // numara sırasıyla
  gorev: string | null // seçili gelen görev; null: Proje geneli
  yap?: KartIslemiYap // verilmezse (ör. bakım başladı) eklenemez
  onKapat: () => void
}

export function DokumanEklePenceresi({ proje, gorevler, gorev: ilkGorev, yap, onKapat }: DokumanEklePenceresiOzellikleri) {
  const [dosya, setDosya] = useState<SecilenDosya | null>(null)
  const [saklama, setSaklama] = useState<Saklama>('kopya')
  const [gorev, setGorev] = useState(ilkGorev ?? '')
  const [aciklama, setAciklama] = useState('')
  const [hazirlaniyor, setHazirlaniyor] = useState(false)
  const [uyari, setUyari] = useState<string | null>(null)
  const vazgecildi = useRef(false)
  const sonYap = useRef(yap)
  sonYap.current = yap
  const hazir = useRef<{ dosya: SecilenDosya; saklama: Saklama; sonuc: Extract<DokumanHazirlamaSonucu, { durum: 'hazır' }> } | null>(null) // F3-43: hazırlandı, ama ekran salt okunur oldu
  const kimlik = useId()

  const dosyaSec = async (): Promise<void> => {
    const s = await window.arge.dosyaSec()
    if (s === null) return
    setDosya(s)
    setUyari(s.eklenemez ? TUR_EKLENEMEZ : null)
    if (!s.agda) setSaklama('kopya')
  }
  const ekle = async (): Promise<void> => {
    setUyari(null)
    setHazirlaniyor(true)
    const onceki = hazir.current?.dosya === dosya && hazir.current?.saklama === saklama ? hazir.current?.sonuc : undefined
    const s = onceki ?? (await window.arge.dokumanHazirla({ kimlik: proje, kaynak: dosya!.yol, saklama }).catch(() => ({ durum: 'kopyalanamadı', hata: 'BEKLENMEYEN' }) as const))
    if (vazgecildi.current) return
    if (s.durum === 'hazır') {
      if (sonYap.current === undefined) {
        hazir.current = { dosya: dosya!, saklama, sonuc: s }
        return setHazirlaniyor(false)
      }
      onKapat()
      // Pencere açıkken görev başka bilgisayarda silindiyse doküman "Proje geneli" olur.
      void sonYap.current({ tur: 'dokumanEkle', dokuman: { ...s.dosya, gorev: gorevler.some((g) => g.kimlik === gorev) ? gorev : null, aciklama: aciklama.trim() || null } })
      return
    }
    setHazirlaniyor(false)
    if (s.durum !== 'vazgeçildi') setUyari(hazirlamaUyarisi(s))
  }
  const vazgec = (): void => {
    if (hazirlaniyor) {
      vazgecildi.current = true
      void window.arge.dokumanVazgec()
    }
    onKapat()
  }
  return (
    <OnayPenceresi
      baslik="Doküman ekle"
      onayAdi={hazirlaniyor && saklama === 'kopya' ? 'Kopyalanıyor…' : 'Ekle'}
      onayKapali={yap === undefined || dosya === null || dosya.eklenemez || hazirlaniyor}
      onOnay={() => void ekle()}
      onVazgec={vazgec}
    >
      <fieldset disabled={hazirlaniyor} style={{ ...SUTUN, gap: 16, minWidth: 0, margin: 0, padding: 0, border: 'none' }}>
        <DosyaSecimi dosyaAdi={dosya?.ad ?? null} onSec={() => void dosyaSec()} />
        <SecenekKartlari<Saklama>
          ad="Saklama"
          secili={saklama}
          onSec={setSaklama}
          secenekler={[
            { kimlik: 'kopya', ad: 'Projeye kopyala', aciklama: 'Dosyanın bir kopyası proje klasörüne konur. Asıl dosya taşınsa da kopya açılır.' },
            { kimlik: 'bağlantı', ad: 'Ağdaki dosyaya bağlantı', aciklama: 'Dosya yerinde kalır, buradan açılır. Yalnızca ortak ağdaki dosyalar için; bilgisayarınızdaki dosyada kapalıdır.', kapali: dosya?.agda === false }
          ]}
        />
        {dosya?.buyuk?.[saklama] && <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{BUYUK_DOSYA_NOTU}</p>}
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-gorev`} style={ETIKET_STILI}>
            Görev
          </label>
          <select id={`${kimlik}-gorev`} value={gorev} onChange={(e) => setGorev(e.target.value)} style={PENCERE_KUTUSU}>
            <option value="">{PROJE_GENELI}</option>
            {gorevler.map((g) => (
              <option key={g.kimlik} value={g.kimlik}>
                {g.no} · {g.ad}
              </option>
            ))}
          </select>
        </div>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-aciklama`} style={ETIKET_STILI}>
            Açıklama
          </label>
          <input id={`${kimlik}-aciklama`} type="text" placeholder="İsteğe bağlı" value={aciklama} onChange={(e) => setAciklama(e.target.value)} style={PENCERE_KUTUSU} />
        </div>
        {uyari !== null && <UyariSeridi tur="uyari">{uyari}</UyariSeridi>}
      </fieldset>
    </OnayPenceresi>
  )
}
