import { join } from 'node:path'
import { COP_BOLUMU, kayitAdiCoz, ozetAlanlari, ozetleriOku, type OzetKaynaklari } from '@arge/veri'
import type { OzetSatiri } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { sonTanim } from './projeKartiVerisi'
import { bekleyenOzetDegerleri, bekleyenZincirleri } from './bekleyenZinciri'
import { kendiSonKaydi, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F2-61: Projeler listesi. Liste yerel özet kopyasından okunur; bu programda değişen alanların özete henüz yansımamış
// değerleri programın güncel verisinden (otomatik kaydın tuttuğu değişiklik, yoksa yazdığı son kayıt) hesaplanıp üstüne
// konur. Özet o kayıttan (ya da daha yenisinden) üretilmişse özetteki değer kullanılır. Listede yapılıp henüz kayda verilmemiş
// değişiklikler de böyledir: arka arkaya değişen hücre eski değerine dönüp gelmez.
type OkunanSatir = OzetSatiri & { kaynaklar: OzetKaynaklari | null }

// Yerel kopyadaki özetler (ağa ve bağlantı ayarına bakılmaz; yalnızca bilgisayardaki klasör). Yerel kopya henüz yoksa
// boş liste.
export async function yerelOzetler(yerelKok: string): Promise<OkunanSatir[]> {
  try {
    const { ozetler } = await ozetleriOku(join(yerelKopyaKlasoru({ yerelKok }), 'ozetler'))
    return ozetler.map((s) => ({ kimlik: s.kimlik, ozet: s.ozet, cakismaVar: s.cakismaVar, bozukDosyaVar: s.bozukDosyaVar, kaynaklar: s.kaynaklar }))
  } catch {
    return []
  }
}

// Kaynak kayıt, programın son kaydı ya da esas seçiminde ondan önce gelen bir kayıt mı (en yüksek n; eşitse ada göre).
function kapsiyor(kaynak: string | null | undefined, son: string): boolean {
  const [a, b] = [kaynak == null ? null : kayitAdiCoz(kaynak), kayitAdiCoz(son)]
  return a !== null && b !== null && (a.n > b.n || (a.n === b.n && kaynak! <= son))
}

// F3-44: Açılışta, bağlantı hazır olana kadar gösterilen liste: yerel özetler, önceki çalışmada bekletilmiş değişikliklerle.
export async function acilisListesi(yerelKok: string): Promise<OzetSatiri[]> {
  const zincirler = await bekleyenZincirleri(yerelKok).catch(() => [])
  return (await yerelOzetler(yerelKok)).map(({ kaynaklar, ...s }) => {
    const kendi = zincirler.filter((z) => z.kimlik === s.kimlik && !kapsiyor(kaynaklar?.[z.bolum], z.kayitlar.at(-1)!.ad))
    return s.ozet === null ? s : { ...s, ozet: Object.assign({ ...(s.ozet as object) }, ...kendi.map(bekleyenOzetDegerleri)) }
  })
}

export function canliListe(o: VeriOrtami, oto: OtomatikKayit, satirlar: readonly OkunanSatir[]): OzetSatiri[] {
  return satirlar.map(({ kaynaklar, ...s }) => {
    let ozet = s.ozet as Record<string, unknown> | null
    for (const bolum of ['genel', 'etkin_madde', 'gorevler', COP_BOLUMU]) {
      const alanlar = oto.canli.ozeteYansiyacaklar(s.kimlik, bolum)
      if (alanlar === undefined || ozet === null) continue
      const tutulan = oto.tutulan(s.kimlik, bolum)
      const son = kendiSonKaydi(o, s.kimlik, bolum)
      const yansidi = tutulan === undefined && (son === undefined || kapsiyor(kaynaklar?.[bolum], son.ad))
      oto.canli.ozeteYansidi(s.kimlik, bolum, yansidi)
      if (yansidi) continue
      const canli = ozetAlanlari({ [bolum]: tutulan?.veri ?? son!.kayit.veri }, sonTanim(o))
      ozet = { ...ozet, ...Object.fromEntries([...alanlar].filter((a) => a !== 'pm_ilerlemesi' || canli[a] !== null).map((a) => [a, canli[a]])) }
    }
    return { ...s, ozet: ozet && { ...ozet, ...oto.canli.yoldakiDegerler(s.kimlik) } }
  })
}
