import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { AsagiOkIkonu, TutamacIkonu, YukariOkIkonu } from './ikonlar'
import { IslemMenusu, KUCUK_DUGME, type EkIslem, type SatirIslemi, type SutunIslemi } from './IslemMenusu'
import { kaydirmaAlani } from './kaydirma'
import type { RaporTuru } from './raporlar'
import { SatirOzeti } from './SatirOzeti'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface TabloSirasi {
  sutun: string
  yon: 'artan' | 'azalan'
}

// Hücre düzenleme kutusuna verilenler; F2-10'daki giriş bileşenlerinin özellikleriyle aynı adları taşır.
export interface HucreGirisi {
  ad: string
  ilkMetin?: string
  onBitir: (deger: unknown) => void
  onVazgec: () => void
}

export interface TabloSutunu<S> {
  kimlik: string
  baslik: string
  genislik?: number | string
  // Hücrede görünen içerik. "secili": satır seçili (etiket ve çubuk zeminleri için).
  // "etkin": klavyeyle üzerinde durulan satır; yalnızca o satırdaki düğmeler Tab sırasına girsin diye (F4-22).
  hucre: (satir: S, secili: boolean, etkin?: boolean) => ReactNode
  // Düzenleme kutusu, ör. (s, g) => <MetinGirisi {...g} deger={s.ad} />. Verilmezse sütun salt okunurdur.
  duzenle?: (satir: S, giris: HucreGirisi) => ReactNode
  siralanir?: boolean
  // Satırın adı olan sütun (ekran okuyucu satırı bu hücreyle tanır).
  satirBasligi?: boolean
  // Başlığın sağındaki "⋯" menüsü (F3-26): yalnızca kullanıcının eklediği sütunda verilir.
  menu?: SutunMenusu
}

// Yeniden adlandır, Sola taşı, Sağa taşı, Sil. Yalnızca bildirilir; "sil" için program önce OnayPenceresi ile sorar.
export interface SutunMenusu {
  onSec: (islem: SutunIslemi) => void
  // Yapılamayanlar soluk görünür: kullanıcının ilk sütununda 'solaTasi', son sütununda 'sagaTasi', tablodaki tek
  // sütunda 'sil'.
  kapali?: readonly SutunIslemi[]
  // Listeli türlerde "Seçenekleri düzenle" ya da "Birimleri düzenle".
  ekIslem?: EkIslem
}

const SUTUN_ISLEMLERI: readonly SutunIslemi[] = ['yenidenAdlandir', 'solaTasi', 'sagaTasi', 'sil']

export interface HucreSecimi {
  satirlar: string[]
  sutunlar: string[]
}

// Satırın sağındaki "⋯" menüsü (F2-11h).
export interface SatirMenusu {
  // Görünecek seçenekler, sırasıyla; tablolardaki dördü için SATIR_ISLEMLERI. Satırdan satıra değişiyorsa işlev verilir
  // (F2-11l), ör. "Bağlantıyı değiştir" yalnızca bağlantı olan dokümanda.
  islemler: readonly SatirIslemi[] | ((satir: string) => readonly SatirIslemi[])
  // Seçim yalnızca bildirilir. "sil" de silmez: program önce OnayPenceresi ile sorar.
  onSec: (satir: string, islem: SatirIslemi) => void
  // O satırda yapılamayan işlemler; soluk görünür. İlk satırda "Yukarı taşı", son satırda "Aşağı taşı" zaten soluktur.
  kapali?: (satir: string) => readonly SatirIslemi[]
  // "raporAl" işlemi varsa: o satır için seçilen rapor (F4-11a).
  onRapor?: (satir: string, rapor: RaporTuru) => void
}

export interface TabloOzellikleri<S> {
  ad: string
  sutunlar: readonly TabloSutunu<S>[]
  // Satırlar gösterilecek sırayla verilir: sıralamayı, kaydı ve seçili satırları program tutar.
  satirlar: readonly S[]
  satirKimligi: (satir: S) => string
  onDuzenle?: (satir: string, sutun: string, deger: unknown) => void
  siralama?: TabloSirasi | null
  onSirala?: (siralama: TabloSirasi) => void
  seciliSatirlar?: readonly string[]
  onSatirSec?: (satirlar: string[]) => void
  onHucreSec?: (secim: HucreSecimi) => void
  // İsteğe bağlı iki davranış (BT-021, BT-035): verilmezse menüsü ve tutamacı hiç görünmez.
  satirMenusu?: SatirMenusu
  onTasi?: (satir: string, yeniSira: number) => void
  // Yeni eklenen satır: satır tabloya gelince düzenlenebilen ilk hücresi bir kez düzenlemeye açılır (F2-11h).
  duzenlenecekSatir?: string
  // Gösterilecek satır (F2-11r), ör. geri almanın değiştirdiği satır: satır tablodaysa bir kez ekrana kaydırılır ve
  // seçilir; düzenleme açılmaz. Aynı satırı yeniden göstermek için arada undefined verilir.
  gosterilecekSatir?: string
  // İsteğe bağlı satır altı ayrıntısı (F2-11c, Görevler tablosu): verilirse satırın salt okunur bir hücresine tıklanınca altında bu içerik açılır.
  ayrinti?: (satir: S) => ReactNode
  // Satırın hemen altında açılan özet (F4-21, Projeler listesi). Açılması ve kapanması "ayrinti" gibidir; ikisi birlikte
  // verilmez. Satırı listeden kalkınca (filtre, arama, çöp kutusu) kapanır.
  ozet?: TabloOzeti<S>
  // Ötekilerle aynı görünen ama burada düzenlenmeyen satırlar (F6-02), ör. genel Tedarik'te etkin madde siparişi. Böyle bir
  // satırın düzenlenebilen sütunundaki hücresine tıklanınca (ya da orada Enter, F2, yazma) onDene çağrılır.
  saltOkunurSatir?: { mu: (satir: S) => boolean; onDene: (satir: string) => void }
  // Zemini açık camgöbeği olan satır (F6-06), ör. dozları görünen ana proje. Seçili satırın zemini önce gelir.
  vurguluSatir?: (satir: S) => boolean
  // Proje kartındaki daha alçak satırlar.
  sik?: boolean
  // Çok sütunlu genel listeler (F6-02, Görevler ve Tedarik): hücre aralıkları dar, iki satırlı başlıklar alta hizalı.
  yogun?: boolean
  enAzGenislik?: number
}

export interface TabloOzeti<S> {
  ad: (satir: S) => string // ör. ürün adı
  acAdi: string // ör. "Proje kartını aç"
  // Özetteki düğmeye basınca ya da satırın adına (satirBasligi sütunu) çift tıklayınca.
  onAc: (satir: string) => void
  icerik: (satir: S) => ReactNode
}

interface Yer {
  satir: string
  sutun: string
}

const DAR_HUCRE = 40

// İki sıra arasındaki (ikisi de dahil) öğeler; yön önemli değildir.
function arasi<T>(dizi: readonly T[], a: number, b: number): T[] {
  return dizi.slice(Math.min(a, b), Math.max(a, b) + 1)
}

// Olay, hücrenin kendisinden değil içindeki bir düğme, bağlantı ya da giriş kutusundan mı geliyor?
function hucreOgesinde(olay: { target: EventTarget }): boolean {
  return (olay.target as Element).closest('button, a, input, select, textarea, label') !== null
}

// Excel benzeri tablo (A4). Klavye: oklar, Home/End; Shift+ok ya da sürükleme ile çoklu hücre seçimi; Enter, F2, çift
// tıklama ya da doğrudan yazmak düzenlemeyi açar; Enter alta, Tab yana geçerek bitirir; Esc vazgeçer. Seçilen
// hücrelerin satırları seçili satırdır; Ctrl+tıklama (ya da Ctrl+Boşluk) tek tek satır ekler ve çıkarır. Ayrıntı
// verilen tabloda salt okunur hücreye tıklamak (ya da orada Enter) satırın ayrıntısını açıp kapatır, Esc kapatır; aynı anda
// tek ayrıntı açıktır (BT-024).
export function Tablo<S>(o: TabloOzellikleri<S>) {
  const { sutunlar, satirlar, satirKimligi, seciliSatirlar = [], satirMenusu, onTasi, ozet } = o
  const acilir = o.ayrinti !== undefined || ozet !== undefined
  const kimlikler = satirlar.map(satirKimligi)
  const sutunKimlikleri = sutunlar.map((s) => s.kimlik)

  const [secim, setSecim] = useState<{ bas: Yer; son: Yer } | null>(null)
  const [duzenlenen, setDuzenlenen] = useState<(Yer & { ilkMetin?: string }) | null>(null)
  const [suruklenen, setSuruklenen] = useState<string | null>(null)
  const [birakma, setBirakma] = useState<{ satir: string; alta: boolean } | null>(null)
  const [acikAyrinti, setAcikAyrinti] = useState<string | null>(null)
  const [boslukYeri, setBoslukYeri] = useState<{ satir: string; yukseklik: number } | null>(null) // kapanan özetin tutulan yeri (F4-21)
  const govde = useRef<HTMLTableSectionElement>(null)
  const odakIste = useRef(false)
  const bitti = useRef(false) // düzenleme kutusu, şu an işlenen tuşla kapandı
  const fareyleSeciyor = useRef(false)

  // Seçim kimliklerle tutulur: arkadan yenilenen ya da yeniden sıralanan tabloda aynı hücrede kalır. Satırı ya da
  // sütunu artık olmayan seçim yok sayılır.
  const sira = (y: Yer) => ({ r: kimlikler.indexOf(y.satir), c: sutunKimlikleri.indexOf(y.sutun) })
  const varMi = (y: Yer) => sira(y).r >= 0 && sira(y).c >= 0
  const gecerli = secim && varMi(secim.bas) && varMi(secim.son) ? secim : null
  const etkin: Yer | null = gecerli?.son ?? (kimlikler.length > 0 && sutunlar.length > 0 ? { satir: kimlikler[0], sutun: sutunKimlikleri[0] } : null)
  const araliklar = (bas: Yer, son: Yer): HucreSecimi => ({
    satirlar: arasi(kimlikler, sira(bas).r, sira(son).r),
    sutunlar: arasi(sutunKimlikleri, sira(bas).c, sira(son).c)
  })
  const secilen = gecerli ? araliklar(gecerli.bas, gecerli.son) : null
  const cokluSecim = secilen !== null && secilen.satirlar.length * secilen.sutunlar.length > 1

  useLayoutEffect(() => {
    if (!odakIste.current) return
    odakIste.current = false
    govde.current?.querySelector<HTMLElement>('[data-etkin="true"]')?.focus()
  })

  const sec = (son: Yer, genislet = false) => {
    const bas = genislet && gecerli ? gecerli.bas : son
    const yeni = araliklar(bas, son)
    odakIste.current = true
    setSecim({ bas, son })
    o.onHucreSec?.(yeni)
    o.onSatirSec?.(yeni.satirlar)
  }

  const satiriEkleCikar = (y: Yer) => {
    odakIste.current = true
    setSecim({ bas: y, son: y })
    o.onHucreSec?.({ satirlar: [y.satir], sutunlar: [y.sutun] })
    // Çıktı her zaman tablodaki sıradadır.
    o.onSatirSec?.(kimlikler.filter((k) => (k === y.satir) !== seciliSatirlar.includes(k)))
  }

  const git = (dr: number, dc: number, genislet = false) => {
    if (!etkin) return
    const { r, c } = sira(etkin)
    const sinirla = (n: number, uzunluk: number) => Math.min(uzunluk - 1, Math.max(0, n))
    sec({ satir: kimlikler[sinirla(r + dr, kimlikler.length)], sutun: sutunKimlikleri[sinirla(c + dc, sutunlar.length)] }, genislet)
  }

  // Ayrıntıyı açar, kapatır ya da başka satıra taşır. Ayrıntıda geçersiz değerli açık bir kutu varsa ayrıntı kapanmaz ve
  // odak o kutuya döner: yazılan kaybolmaz.
  const ayrintiyiDegistir = (yeni: string | null): boolean => {
    const gecersiz = govde.current?.querySelector<HTMLElement>('[data-ayrinti] [aria-invalid="true"]')
    if (gecersiz) {
      odakIste.current = false
      gecersiz.focus()
      return false
    }
    setAcikAyrinti(yeni)
    setBoslukYeri(null)
    return true
  }
  const ayrintiyiAcKapat = (satir: string) => ayrintiyiDegistir(acikAyrinti === satir ? null : satir)

  // F4-21: Özet açılıp kapanırken tıklanan satır farenin altından kaymaz. Önce liste kaydırılır; kaydırmanın yetmediği
  // kadar (ör. sayfa zaten en üstteyken) kapanan özetin yeri boş tutulur ve fare satırdan ayrılınca kapanır.
  const tutulan = useRef<{ satir: string; ust: number; kapanan: string | null } | null>(null)
  const satirOgesi = (satir: string) => govde.current?.querySelectorAll('tr:not([data-ayrinti])')[kimlikler.indexOf(satir)]
  const satiriTut = (satir: string) => {
    const oge = satirOgesi(satir)
    if (ozet && oge) tutulan.current = { satir, ust: oge.getBoundingClientRect().top, kapanan: acikAyrinti }
  }
  useLayoutEffect(() => {
    const t = tutulan.current
    const oge = t && satirOgesi(t.satir)
    if (!t || !oge) return
    const kayma = () => oge.getBoundingClientRect().top - t.ust
    if (Math.abs(kayma()) >= 1) kaydirmaAlani(oge).scrollTop += kayma()
    const kalan = Math.abs(kayma())
    if (kalan >= 1 && t.kapanan !== null && boslukYeri === null) return setBoslukYeri({ satir: t.kapanan, yukseklik: kalan }) // yer açılınca bir kez daha
    tutulan.current = null
  }, [acikAyrinti, boslukYeri])
  const boslugaGerekKalmadi = (olay: MouseEvent) => {
    const gidilen = olay.relatedTarget instanceof Element ? olay.relatedTarget.closest('tr') : null
    if (boslukYeri !== null && !gidilen?.hasAttribute('data-acik')) setBoslukYeri(null)
  }

  const sirasi = kimlikler.join('\n')
  useEffect(() => {
    setBoslukYeri(null)
    if (ozet && acikAyrinti !== null && !kimlikler.includes(acikAyrinti)) setAcikAyrinti(null)
  }, [sirasi])

  // Çift tıklama ilk tıklanan satır içindir: özet açılırken liste kaydıysa ikinci tıklama başka yere denk gelebilir.
  const ilkTiklanan = useRef<Yer | null>(null)
  const ciftTiklandi = () => {
    const y = ilkTiklanan.current
    if (!ozet || !y || !sutunlar.find((s) => s.kimlik === y.sutun)?.satirBasligi) return
    setAcikAyrinti(y.satir) // karttan dönünce özet açık bulunur
    ozet.onAc(y.satir)
  }

  const ayrintidaTus = (olay: KeyboardEvent, satir: string) => {
    // Alan düzenlenirken basılan Esc'yi alan kullanır (defaultPrevented); açık bir pencerenin Esc'si de pencerenindir.
    if (olay.key !== 'Escape' || olay.defaultPrevented || (olay.target as Element).closest('dialog')) return
    olay.preventDefault()
    if (ayrintiyiDegistir(null)) sec({ satir, sutun: etkin?.satir === satir ? etkin.sutun : sutunKimlikleri[0] })
  }

  const duzenlenir = (sutun: string) => o.onDuzenle !== undefined && sutunlar.find((s) => s.kimlik === sutun)?.duzenle !== undefined
  const saltOkunur = (satir: string) => {
    const s = satirlar[kimlikler.indexOf(satir)]
    return s !== undefined && (o.saltOkunurSatir?.mu(s) ?? false)
  }
  const duzenlemeyiAc = (y: Yer, ilkMetin?: string) => {
    if (!duzenlenir(y.sutun)) return
    if (saltOkunur(y.satir)) return o.saltOkunurSatir?.onDene(y.satir)
    bitti.current = false
    setDuzenlenen({ ...y, ilkMetin })
  }

  const acilan = useRef<string | undefined>(undefined)
  const acilacakVar = o.duzenlenecekSatir !== undefined && kimlikler.includes(o.duzenlenecekSatir)
  useLayoutEffect(() => {
    const satir = o.duzenlenecekSatir
    if (satir === undefined) acilan.current = undefined
    if (satir === undefined || !acilacakVar || acilan.current === satir) return
    acilan.current = satir
    const sutun = sutunKimlikleri.find(duzenlenir)
    if (sutun === undefined) return
    sec({ satir, sutun })
    odakIste.current = false // odak hücrede değil, açılan kutuda olacak
    duzenlemeyiAc({ satir, sutun })
  }, [o.duzenlenecekSatir, acilacakVar])

  const gosterilen = useRef<string | undefined>(undefined)
  const gosterilecekVar = o.gosterilecekSatir !== undefined && kimlikler.includes(o.gosterilecekSatir)
  useLayoutEffect(() => {
    const satir = o.gosterilecekSatir
    if (satir === undefined) gosterilen.current = undefined
    if (satir === undefined || !gosterilecekVar || gosterilen.current === satir || sutunlar.length === 0) return
    gosterilen.current = satir
    sec({ satir, sutun: sutunKimlikleri[0] })
    const oge = govde.current?.querySelectorAll('tr:not([data-ayrinti])')[kimlikler.indexOf(satir)]
    const kutu = oge?.getBoundingClientRect()
    // Satır zaten ekrandaysa ekran oynamaz.
    if (kutu && (kutu.top < 0 || kutu.bottom > window.innerHeight)) oge?.scrollIntoView({ block: 'center' })
  }, [o.gosterilecekSatir, gosterilecekVar])

  // Düzenleme klavyeyle ya da listeden seçerek bittiyse odak hücreye döner; başka yere tıklanarak bittiyse dönmez.
  const duzenlemeyiKapat = (y: Yer) => {
    const hucre = govde.current?.querySelector('[data-duzenlenen="true"]')
    if (hucre?.contains(document.activeElement)) {
      odakIste.current = true
      setSecim({ bas: y, son: y })
    }
    setDuzenlenen(null)
    bitti.current = true
  }

  const duzenlemedeTus = (olay: KeyboardEvent) => {
    // Kutu bu tuşla kapandıysa Excel'deki gibi yandaki ya da alttaki hücreye geçilir.
    if (!bitti.current) return
    bitti.current = false
    if (olay.key === 'Enter') git(olay.shiftKey ? -1 : 1, 0)
    else if (olay.key === 'Tab') {
      olay.preventDefault()
      git(0, olay.shiftKey ? -1 : 1)
    }
  }

  const tus = (olay: KeyboardEvent, y: Yer) => {
    if (duzenlenen?.satir === y.satir && duzenlenen.sutun === y.sutun) return duzenlemedeTus(olay)
    // Odak hücredeki bir düğme ya da bağlantıdaysa tuş onundur; yalnızca Esc açık ayrıntıyı kapatır (F2-11e).
    if (hucreOgesinde(olay) && olay.key !== 'Escape') return
    // AltGr, Windows'ta Ctrl+Alt olarak gelir; onunla yazılan harfler (@, €) kısayol sayılmaz.
    const kisayol = (olay.ctrlKey || olay.metaKey || olay.altKey) && !olay.getModifierState('AltGraph')
    const genislet = olay.shiftKey
    const yonler: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      Home: [0, -sutunlar.length],
      End: [0, sutunlar.length]
    }
    if (olay.key === ' ') {
      if (olay.ctrlKey) satiriEkleCikar(y)
    } else if (kisayol) return
    else if (yonler[olay.key]) git(...yonler[olay.key], genislet)
    else if (olay.key === 'Escape' && acikAyrinti !== null) ayrintiyiDegistir(null)
    else if (olay.key === 'Enter' && acilir && !duzenlenir(y.sutun)) ayrintiyiAcKapat(y.satir)
    else if (olay.key === 'Enter' || olay.key === 'F2') duzenlemeyiAc(y)
    else if (olay.key.length === 1) duzenlemeyiAc(y, olay.key)
    else return
    olay.preventDefault()
  }

  const fareBasti = (olay: MouseEvent, y: Yer) => {
    if (olay.button !== 0) return
    olay.preventDefault() // metin seçimi başlamasın; odağı aşağıdaki seçim verir
    const kutu = document.activeElement
    if (kutu instanceof HTMLElement && govde.current?.contains(kutu)) kutu.blur() // açık kutu varsa değerini versin
    fareyleSeciyor.current = !olay.ctrlKey && !olay.metaKey
    if (!fareyleSeciyor.current) satiriEkleCikar(y)
    else sec(y, olay.shiftKey)
  }

  const tiklandi = (olay: MouseEvent, { satir, sutun }: Yer) => {
    // Çift tıklamanın ikincisi, seçim tıklamaları ve hücredeki düğme ya da bağlantılar ayrıntıyı açıp kapatmaz.
    if (olay.detail > 1 || olay.ctrlKey || olay.metaKey || olay.shiftKey || hucreOgesinde(olay)) return
    if (duzenlenir(sutun) && saltOkunur(satir)) return o.saltOkunurSatir?.onDene(satir)
    if (!acilir || duzenlenir(sutun)) return // düzenlenebilen hücreye tıklamak yalnızca seçer (F2-11q)
    ilkTiklanan.current = { satir, sutun }
    satiriTut(satir)
    ayrintiyiAcKapat(satir)
  }

  const birak = () => {
    if (suruklenen !== null && birakma !== null && onTasi) {
      const eski = kimlikler.indexOf(suruklenen)
      const hedef = kimlikler.indexOf(birakma.satir) + (birakma.alta ? 1 : 0)
      tasi(suruklenen, hedef > eski ? hedef - 1 : hedef)
    }
    setSuruklenen(null)
    setBirakma(null)
  }
  const tasi = (satir: string, yeniSira: number) => {
    if (yeniSira >= 0 && yeniSira < kimlikler.length && yeniSira !== kimlikler.indexOf(satir)) onTasi?.(satir, yeniSira)
  }

  // Yoğun tabloda ilk ve son hücre kenardan biraz uzaktır.
  const yogunBosluk = (dikey: number, c: number) => `${dikey}px ${c === sutunlar.length - 1 && !satirMenusu ? 14 : 7}px ${dikey}px ${c === 0 && !onTasi ? 18 : 7}px`

  const baslikStili: CSSProperties = {
    fontSize: YAZI_BOYUTU.kucuk,
    fontWeight: YAZI_KALINLIGI.yariKalin,
    color: RENKLER.yaziIkincil,
    textAlign: 'left',
    padding: o.sik ? '10px 16px' : '12px 16px',
    borderBottom: `1px solid ${RENKLER.cizgi}`,
    background: RENKLER.acikZemin
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table
        role="grid"
        aria-label={o.ad}
        aria-multiselectable="true"
        style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', minWidth: o.enAzGenislik }}
      >
        <thead>
          <tr>
            {onTasi && <th aria-label="Sıra" style={{ ...baslikStili, width: DAR_HUCRE, padding: 0 }} />}
            {sutunlar.map((s, c) => {
              const yon = o.siralama?.sutun === s.kimlik ? o.siralama.yon : null
              const baslik =
                s.siralanir && o.onSirala ? (
                  <button
                    type="button"
                    onClick={() => o.onSirala?.({ sutun: s.kimlik, yon: yon === 'artan' ? 'azalan' : 'artan' })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      font: 'inherit',
                      textAlign: 'left',
                      color: yon === null ? 'inherit' : RENKLER.lacivert,
                      cursor: 'pointer'
                    }}
                  >
                    {s.baslik}
                    {yon !== null && (yon === 'artan' ? <YukariOkIkonu /> : <AsagiOkIkonu />)}
                  </button>
                ) : (
                  s.baslik
                )
              return (
                <th
                  key={s.kimlik}
                  scope="col"
                  aria-label={s.menu && s.baslik} // menü düğmesinin adı başlığa karışmasın
                  aria-sort={yon === null ? undefined : yon === 'artan' ? 'ascending' : 'descending'}
                  style={{ ...baslikStili, width: s.genislik, ...(o.yogun ? { padding: yogunBosluk(9, c), verticalAlign: 'bottom', lineHeight: 1.3 } : {}) }}
                >
                  {s.menu ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '-6px -6px -6px 0' }}>
                      <span style={{ flex: 1, minWidth: 0 }}>{baslik}</span>
                      <IslemMenusu kucuk acikVurgusu silAyrac ad={`${s.baslik} sütunu: işlemler`} islemler={SUTUN_ISLEMLERI} {...s.menu} />
                    </span>
                  ) : (
                    baslik
                  )}
                </th>
              )
            })}
            {satirMenusu && <th aria-label="Satır işlemleri" style={{ ...baslikStili, width: DAR_HUCRE, padding: 0 }} />}
          </tr>
        </thead>
        <tbody
          ref={govde}
          onClickCapture={(olay) => {
            if (olay.detail <= 1) ilkTiklanan.current = null
          }}
          onDoubleClick={ciftTiklandi}
        >
          {satirlar.map((satir, r) => {
            const kimlik = kimlikler[r]
            const ayrintiAcik = acilir && acikAyrinti === kimlik
            const ozetAcik = ayrintiAcik && ozet !== undefined
            const sonSatir = r === satirlar.length - 1
            // Ayrıntısı açık satır, ayrıntısıyla aynı zemindedir; seçili satır zemini kullanılmaz. Özeti açık satır ise seçili
            // satır gibi görünür.
            const secili = ozetAcik || (seciliSatirlar.includes(kimlik) && !ayrintiAcik)
            const sutunSayisi = sutunlar.length + (onTasi ? 1 : 0) + (satirMenusu ? 1 : 0)
            const etkinSatir = etkin?.satir === kimlik
            const hedefMi = birakma?.satir === kimlik
            const satirSaltOkunur = o.saltOkunurSatir?.mu(satir) ?? false
            const hucreStili: CSSProperties = {
              fontSize: o.yogun ? YAZI_BOYUTU.yardimci : YAZI_BOYUTU.tablo,
              fontWeight: YAZI_KALINLIGI.normal,
              color: RENKLER.lacivert,
              textAlign: 'left',
              verticalAlign: 'middle',
              padding: o.sik ? '11px 16px' : '12px 16px',
              background: ayrintiAcik && !ozetAcik ? RENKLER.ayrintiZemini : secili ? RENKLER.seciliZemin : o.vurguluSatir?.(satir) ? RENKLER.ayrintiZemini : RENKLER.beyaz,
              borderBottom: ozetAcik ? `1px solid ${RENKLER.satirCizgisi}` : sonSatir || ayrintiAcik ? 'none' : `1px solid ${RENKLER.satirCizgisi}`,
              // Sürüklenen satırın bırakılacağı yer camgöbeği çizgiyle gösterilir.
              boxShadow: hedefMi ? `inset 0 ${birakma.alta ? -2 : 2}px 0 ${RENKLER.camgobegi}` : undefined
            }
            return (
              <Fragment key={kimlik}>
                <tr
                  aria-selected={seciliSatirlar.includes(kimlik)}
                  aria-expanded={acilir ? ayrintiAcik : undefined}
                  data-acik={ozetAcik || undefined}
                  onMouseLeave={boslukYeri === null ? undefined : boslugaGerekKalmadi}
                  style={{ opacity: suruklenen === kimlik ? 0.5 : undefined }}
                  onDragOver={(olay) => {
                    if (suruklenen === null) return // başka bir tablodan ya da programın dışından gelen sürükleme
                    olay.preventDefault()
                    const kutu = olay.currentTarget.getBoundingClientRect()
                    const alta = olay.clientY > kutu.top + kutu.height / 2
                    if (birakma?.satir !== kimlik || birakma.alta !== alta) setBirakma({ satir: kimlik, alta })
                  }}
                  onDrop={(olay) => {
                    if (suruklenen === null) return
                    olay.preventDefault()
                    birak()
                  }}
                >
                  {onTasi && (
                    <td style={{ ...hucreStili, padding: 0, textAlign: 'center' }}>
                      <button
                        type="button"
                        draggable
                        tabIndex={etkinSatir ? 0 : -1}
                        aria-label="Satırı taşı"
                        title="Sürükleyerek taşıyın (klavyede Alt + yukarı ya da aşağı ok)"
                        onDragStart={(olay) => {
                          olay.dataTransfer.effectAllowed = 'move'
                          olay.dataTransfer.setData('text/plain', '')
                          setSuruklenen(kimlik)
                        }}
                        onDragEnd={() => {
                          setSuruklenen(null)
                          setBirakma(null)
                        }}
                        onKeyDown={(olay) => {
                          if (!olay.altKey || (olay.key !== 'ArrowUp' && olay.key !== 'ArrowDown')) return
                          olay.preventDefault()
                          tasi(kimlik, r + (olay.key === 'ArrowUp' ? -1 : 1))
                        }}
                        style={{ ...KUCUK_DUGME, cursor: 'grab' }}
                      >
                        <TutamacIkonu />
                      </button>
                    </td>
                  )}
                  {sutunlar.map((s, c) => {
                    const y: Yer = { satir: kimlik, sutun: s.kimlik }
                    const etkinMi = etkinSatir && etkin?.sutun === s.kimlik
                    const aralikta = secilen !== null && secilen.satirlar.includes(kimlik) && secilen.sutunlar.includes(s.kimlik)
                    const duzenleniyor = duzenlenen?.satir === kimlik && duzenlenen.sutun === s.kimlik
                    const Hucre = s.satirBasligi ? 'th' : 'td'
                    return (
                      <Hucre
                        key={s.kimlik}
                        scope={s.satirBasligi ? 'row' : undefined}
                        role={s.satirBasligi ? 'rowheader' : 'gridcell'}
                        aria-selected={aralikta}
                        aria-readonly={!duzenlenir(s.kimlik) || satirSaltOkunur}
                        tabIndex={etkinMi ? 0 : -1}
                        data-etkin={etkinMi}
                        data-duzenlenen={duzenleniyor}
                        onMouseDown={duzenleniyor ? undefined : (olay) => fareBasti(olay, y)}
                        onMouseEnter={(olay) => {
                          if (olay.buttons !== 1) fareyleSeciyor.current = false
                          else if (fareyleSeciyor.current && duzenlenen === null) sec(y, true)
                        }}
                        onMouseUp={() => (fareyleSeciyor.current = false)}
                        onFocus={(olay) => {
                          // Tabloya klavyeyle (Tab) ilk kez girilince üzerinde durulan hücre seçilir.
                          if (!gecerli && olay.target === olay.currentTarget) sec(y)
                        }}
                        onClick={duzenleniyor ? undefined : (olay) => tiklandi(olay, y)}
                        onDoubleClick={duzenleniyor || satirSaltOkunur ? undefined : () => duzenlemeyiAc(y)}
                        onKeyDown={(olay) => tus(olay, y)}
                        style={{
                          ...hucreStili,
                          ...(o.yogun ? { padding: yogunBosluk(10, c) } : {}),
                          ...(duzenleniyor ? { padding: '4px 6px' } : { cursor: acilir && !duzenlenir(s.kimlik) ? 'pointer' : 'default', userSelect: 'none' }),
                          ...(aralikta && cokluSecim ? { background: RENKLER.vurguZemini } : {}),
                          outline: 'none',
                          // Seçimin son hücresi çerçevelidir; tabloya hiç dokunulmadıysa çerçeve görünmez.
                          ...(etkinMi && gecerli && !duzenleniyor && !hedefMi ? { boxShadow: `inset 0 0 0 2px ${RENKLER.camgobegi}` } : {})
                        }}
                      >
                        {duzenleniyor && s.duzenle
                          ? s.duzenle(satir, {
                              ad: s.baslik,
                              ilkMetin: duzenlenen.ilkMetin,
                              onBitir: (deger) => {
                                duzenlemeyiKapat(y)
                                o.onDuzenle?.(kimlik, s.kimlik, deger)
                              },
                              onVazgec: () => duzenlemeyiKapat(y)
                            })
                          : s.hucre(satir, secili, etkinSatir)}
                      </Hucre>
                    )
                  })}
                  {satirMenusu && (
                    <td
                      style={{ ...hucreStili, padding: 0, textAlign: 'center' }}
                      onKeyDown={(olay) => {
                        if (olay.key === 'Escape' && acikAyrinti !== null) ayrintiyiDegistir(null)
                      }}
                    >
                      <IslemMenusu
                        kucuk
                        sekmeDisi={!etkinSatir}
                        ad={`${r + 1}. satır: işlemler`}
                        islemler={typeof satirMenusu.islemler === 'function' ? satirMenusu.islemler(kimlik) : satirMenusu.islemler}
                        kapali={[
                          ...(r === 0 ? (['yukariTasi'] as const) : []),
                          ...(sonSatir ? (['asagiTasi'] as const) : []),
                          ...(satirMenusu.kapali?.(kimlik) ?? [])
                        ]}
                        onSec={(islem) => satirMenusu.onSec(kimlik, islem)}
                        onRapor={(rapor) => satirMenusu.onRapor?.(kimlik, rapor)}
                      />
                    </td>
                  )}
                </tr>
                {ozetAcik && (
                  <tr data-ayrinti data-acik onKeyDown={(olay) => ayrintidaTus(olay, kimlik)} onMouseLeave={boslukYeri === null ? undefined : boslugaGerekKalmadi}>
                    <td colSpan={sutunSayisi} style={{ padding: 0, background: RENKLER.ayrintiZemini, borderBottom: sonSatir ? 'none' : `1px solid ${RENKLER.satirCizgisi}` }}>
                      <SatirOzeti
                        ad={ozet.ad(satir)}
                        acAdi={ozet.acAdi}
                        onAc={() => ozet.onAc(kimlik)}
                        onKapat={() => {
                          if (ayrintiyiDegistir(null)) sec({ satir: kimlik, sutun: etkin?.satir === kimlik ? etkin.sutun : sutunKimlikleri[0] })
                        }}
                      >
                        {ozet.icerik(satir)}
                      </SatirOzeti>
                    </td>
                  </tr>
                )}
                {boslukYeri?.satir === kimlik && !ozetAcik && (
                  <tr data-ayrinti data-bosluk aria-hidden="true">
                    <td colSpan={sutunSayisi} style={{ height: boslukYeri.yukseklik, padding: 0, background: RENKLER.acikZemin }} />
                  </tr>
                )}
                {ayrintiAcik && !ozetAcik && (
                  <tr
                    data-ayrinti
                    onKeyDown={(olay) => ayrintidaTus(olay, kimlik)}
                    onDragOver={(olay) => {
                      if (suruklenen === null) return
                      olay.preventDefault()
                      if (birakma?.satir !== kimlik || !birakma.alta) setBirakma({ satir: kimlik, alta: true })
                    }}
                    onDrop={(olay) => {
                      if (suruklenen === null) return
                      olay.preventDefault()
                      birak()
                    }}
                  >
                    <td
                      colSpan={sutunSayisi}
                      style={{
                        padding: '4px 16px 16px',
                        background: RENKLER.ayrintiZemini,
                        borderBottom: sonSatir ? 'none' : `1px solid ${RENKLER.satirCizgisi}`
                      }}
                    >
                      <div
                        role="group"
                        aria-label="Ayrıntı"
                        style={{ padding: '14px 16px', border: `1px solid ${RENKLER.vurguCizgisi}`, borderRadius: 10, background: RENKLER.beyaz }}
                      >
                        {o.ayrinti?.(satir)}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
