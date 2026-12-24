import { useId, useState, type InputHTMLAttributes } from 'react'
import { GIRIS_STILI, GirisHatasi, OnayPenceresi, RENKLER, tarihOku, tarihYaz, YAZI_BOYUTU } from '@arge/arayuz'
import type { KartGorunumu, KartIslemi, KartMensei, UreticiSecimi } from '../../kopru'
import { ETIKET_STILI, PENCERE_KUTUSU } from './AdPenceresi'
import { adliSecenekler } from './siparisSutunlari'

// F2-37: Etkin Madde sekmesinin pencereleri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 10; "Bilgiler
// tabloları, Etkin Madde ve Tedarik ayrıntıları" 6).
type Ureticiler = KartGorunumu['etkinMadde']['ureticiler']
type KartUreticisi = Ureticiler[number]
type MenseiBelgesi = Extract<KartIslemi, { tur: 'menseiBelgesi' }>
const SUTUN = { display: 'flex', flexDirection: 'column', gap: 4 } as const

// Üretici, DMF / CEP tablosundaki bir üreticiyle aynı yazılırsa ya da listeden seçilirse bağ kurulur.
export function MenseiEklePenceresi({ ureticiler, kapali, onOnay, onVazgec }: { ureticiler: Ureticiler; kapali: boolean; onOnay: (uretici: UreticiSecimi, ulke: string | null) => void; onVazgec: () => void }) {
  const [uretici, setUretici] = useState('')
  const [ulke, setUlke] = useState('')
  const kimlik = useId()
  const secenekler = adliSecenekler(ureticiler.filter((u) => u.ad !== '').map((u) => ({ ...u, ek: u.belgeNo })))
  const ad = uretici.trim()
  const satir = secenekler.get(ad)
  return (
    <OnayPenceresi baslik="Menşei ekle" onayAdi="Ekle" onayKapali={kapali || ad === ''} onOnay={() => onOnay(satir === undefined ? { ad } : { satir }, ulke.trim() || null)} onVazgec={onVazgec}>
      <div style={{ ...SUTUN, gap: 12 }}>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-uretici`} style={ETIKET_STILI}>
            Üretici
          </label>
          <input id={`${kimlik}-uretici`} list={`${kimlik}-liste`} data-odaklan type="text" aria-required value={uretici} onChange={(e) => setUretici(e.target.value)} style={GIRIS_STILI} />
          <datalist id={`${kimlik}-liste`}>
            {[...secenekler.keys()].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{satir === undefined ? 'DMF / CEP tablosundan seçilirse kart o üreticiye bağlanır.' : 'DMF / CEP tablosundaki üreticiye bağlanacak.'}</span>
        </div>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-ulke`} style={ETIKET_STILI}>
            Ülke
          </label>
          <input id={`${kimlik}-ulke`} type="text" value={ulke} onChange={(e) => setUlke(e.target.value)} style={GIRIS_STILI} />
        </div>
      </div>
    </OnayPenceresi>
  )
}

// F2-59: "DMF / CEP bilgisi" (TASARIM.md "İki yerden düzenlenen bilgiler" 2). Bilgi DMF / CEP tablosundadır; burada seçilen
// satırın bilgileri görünür ve yalnızca değiştirilenler kaydedilir.
const YENI = 'yeni'
const BAG_YOK = 'yok'
type Belgesi = Pick<KartUreticisi, 'dmf' | 'cep' | 'degerlendirme'> & { tarih: string } // tarih: kutudaki yazı
const BOS_BELGE: Belgesi = { dmf: { durum: null, belge_no: '', versiyon: '' }, cep: { durum: null, belge_no: '', versiyon: '' }, tarih: '', degerlendirme: '' }
// Yalnızca büyük/küçük harf ve baştaki/sondaki boşluk farkı önemsizdir. "I", Türkçe adda "ı"nın, yabancı adda "i"nin
// büyüğüdür: iki okunuştan birinde aynı olan adlar eşleşir. "ı" ile "i" hiçbirinde eşit değildir.
const ayniAdMi = (a: string, b: string): boolean => ['tr-TR', 'en-US'].some((dil) => a.trim().toLocaleLowerCase(dil) === b.trim().toLocaleLowerCase(dil))
const bosluksuz = (m: string): string | null => m.trim() || null

function degisenler(ilk: Belgesi, son: Belgesi): MenseiBelgesi['degisen'] {
  const belge = (tur: 'dmf' | 'cep'): MenseiBelgesi['degisen'] => {
    const farkli = (['durum', 'belge_no', 'versiyon'] as const).filter((k) => (son[tur][k] ?? '').trim() !== (ilk[tur][k] ?? ''))
    return farkli.length === 0 ? {} : { [tur]: Object.fromEntries(farkli.map((k) => [k, bosluksuz(son[tur][k] ?? '')])) }
  }
  const tarih = tarihOku(son.tarih)
  return {
    ...belge('dmf'),
    ...belge('cep'),
    ...('deger' in tarih && son.tarih.trim() !== ilk.tarih ? { gelis_tarihi: tarih.deger } : {}),
    ...(son.degerlendirme.trim() === ilk.degerlendirme ? {} : { degerlendirme: bosluksuz(son.degerlendirme) })
  }
}

export interface BelgePenceresiOzellikleri {
  mensei: KartMensei
  ureticiler: Ureticiler
  degerlendirmeler: readonly string[]
  kapali: boolean
  onOnay: (kayit: MenseiBelgesi['kayit'], degisen: MenseiBelgesi['degisen']) => void
  onVazgec: () => void
}

export function BelgePenceresi({ mensei, ureticiler: hepsi, degerlendirmeler, kapali, onOnay, onVazgec }: BelgePenceresiOzellikleri) {
  const ureticiler = hepsi.filter((u) => u.ad !== '' || u.kimlik === mensei.bag)
  const belgesi = (secim: string): Belgesi => {
    const u = ureticiler.find((x) => x.kimlik === secim)
    return u === undefined ? BOS_BELGE : { dmf: u.dmf, cep: u.cep, tarih: tarihYaz(u.gelis_tarihi), degerlendirme: u.degerlendirme }
  }
  const [secim, setSecim] = useState((): string => {
    if (mensei.bag !== null) return mensei.bag
    const ayniAdli = ureticiler.filter((u) => ayniAdMi(u.ad, mensei.uretici))
    return ayniAdli.length === 0 ? YENI : ayniAdli.length === 1 ? ayniAdli[0].kimlik : '' // birden çoksa kullanıcı seçer
  })
  const [ilk, setIlk] = useState(() => belgesi(secim))
  const [b, setB] = useState(ilk)
  const [tarihBirakildi, setTarihBirakildi] = useState(false)
  const kimlik = useId()

  const uretici = ureticiler.find((u) => u.kimlik === secim)
  const ortak = uretici === undefined ? 0 : uretici.bagli + (secim === mensei.bag ? 0 : 1)
  const tarih = tarihOku(b.tarih)
  const degisen = degisenler(ilk, b)
  const degisti = Object.keys(degisen).length > 0
  const hazir = secim === BAG_YOK ? mensei.bag !== null : 'deger' in tarih && (secim === YENI ? degisti : uretici !== undefined && (degisti || secim !== mensei.bag))
  const secenekler = adliSecenekler(ureticiler.map((u) => ({ kimlik: u.kimlik, ad: [u.ad || mensei.uretici, u.belgeNo].filter(Boolean).join(' · ') })))

  const sec = (yeni: string): void => {
    setSecim(yeni)
    setIlk(belgesi(yeni))
    setB(belgesi(yeni))
    setTarihBirakildi(false)
  }
  const metinKutusu = (ad: string, etiket: string, deger: string, yaz: (deger: string) => void, ek: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div style={{ ...SUTUN, flex: 1, minWidth: 0 }}>
      <label htmlFor={`${kimlik}-${ad}`} style={ETIKET_STILI}>
        {etiket}
      </label>
      <input id={`${kimlik}-${ad}`} type="text" value={deger} onChange={(e) => yaz(e.target.value)} style={PENCERE_KUTUSU} {...ek} />
    </div>
  )
  const belge = (tur: 'dmf' | 'cep', ad: string) => {
    const d = b[tur]
    const yaz = (yeni: Partial<typeof d>): void => setB({ ...b, [tur]: { ...d, ...yeni } })
    return (
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ ...SUTUN, width: 96, flexShrink: 0 }}>
          <label htmlFor={`${kimlik}-${tur}`} style={ETIKET_STILI}>
            {ad}
          </label>
          <select id={`${kimlik}-${tur}`} value={d.durum ?? ''} onChange={(e) => yaz({ durum: (e.target.value || null) as typeof d.durum })} style={PENCERE_KUTUSU}>
            <option value="">—</option>
            <option value="Var">Var</option>
            <option value="Yok">Yok</option>
          </select>
        </div>
        {/* "Yok" seçilince öteki bilgiler silinmez, yalnızca gösterilmez. */}
        {d.durum === 'Var' && metinKutusu(`${tur}-no`, `${ad} belge no`, d.belge_no, (belge_no) => yaz({ belge_no }))}
        {d.durum === 'Var' && tur === 'dmf' && metinKutusu(`${tur}-versiyon`, `${ad} versiyon`, d.versiyon, (versiyon) => yaz({ versiyon }))}
      </div>
    )
  }
  return (
    <OnayPenceresi
      baslik="DMF / CEP bilgisi"
      onayAdi="Kaydet"
      onayKapali={kapali || !hazir}
      onOnay={() => onOnay(secim === BAG_YOK ? null : secim === YENI ? 'yeni' : { satir: secim }, secim === BAG_YOK ? {} : degisen)}
      onVazgec={onVazgec}
    >
      <div style={{ ...SUTUN, gap: 14 }}>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-uretici`} style={ETIKET_STILI}>
            Üretici
          </label>
          <select id={`${kimlik}-uretici`} data-odaklan value={secim} onChange={(e) => sec(e.target.value)} style={PENCERE_KUTUSU}>
            {secim === '' && <option value="">Seçin…</option>}
            {[...secenekler].map(([yazi, satir]) => (
              <option key={satir} value={satir}>
                {yazi}
              </option>
            ))}
            <option value={YENI}>Yeni kayıt</option>
            <option value={BAG_YOK}>Bağ yok</option>
          </select>
          {ortak > 1 && <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{`Bu bilgi ${ortak} menşei kartında ortaktır.`}</span>}
        </div>
        <fieldset disabled={secim === '' || secim === BAG_YOK} style={{ ...SUTUN, gap: 14, minWidth: 0, margin: 0, padding: 0, border: 'none' }}>
          {belge('dmf', 'DMF')}
          {belge('cep', 'CEP')}
          <div style={SUTUN}>
            {metinKutusu('tarih', 'Geliş tarihi', b.tarih, (yeni) => setB({ ...b, tarih: yeni }), { placeholder: 'GG.AA.YYYY', 'aria-invalid': tarihBirakildi && 'hata' in tarih, onBlur: () => setTarihBirakildi(true) })}
            <GirisHatasi metin={tarihBirakildi && 'hata' in tarih ? tarih.hata : null} />
          </div>
          {metinKutusu('degerlendirme', 'Değerlendirme', b.degerlendirme, (degerlendirme) => setB({ ...b, degerlendirme }), { list: `${kimlik}-degerlendirmeler` })}
          <datalist id={`${kimlik}-degerlendirmeler`}>
            {degerlendirmeler.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </fieldset>
      </div>
    </OnayPenceresi>
  )
}
