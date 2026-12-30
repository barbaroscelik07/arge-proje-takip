import { realpath, rm, stat } from 'node:fs/promises'
import { join, win32 } from 'node:path'
import { agAdresiMi, bakimDenetimi, calistirilabilirMi, dosyaAdiGecerli, dosyaKopyala, internetAdresiGecerli, numaraliAd, projeNumarasi, type DosyaKopyalamaAyari } from '@arge/veri'
import type { DokumanAcSonucu, DokumanDosyasi, DokumanDurumu, DokumanHazirlamaIstegi, DokumanHazirlamaSonucu, SecilenDosya } from '../kopru'
import { kapanisBasladi, yazmaIsi, type SistemIslevleri, type VeriOrtami } from './veriIsleyicileri'

// F2-42: Dokümanların dosya işlemleri (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri"; "Görevler, sürükleme, doküman ekleme
// ve geri alma ayrıntıları" 12, 13). Dosya önce hazırlanır (projeye kopyalanır ya da ağ adresi bulunur); ekran ancak
// "hazır" yanıtından sonra dokumanEkle işlemiyle listeye kaydeder. Liste kaydı öteki değişiklikler gibi otomatik kayıttan
// ve merkezi yazma işlevinden geçer; burada veri kaydı yazılmaz.
// - Kopya yeni bir dosyadır: "wx" ile yalnızca yoksa oluşturulur; ad doluysa numara alır. Var olan dosyaya dokunulmaz.
// - Kopyalama yarıda kalırsa (hata, vazgeçme, programın kapanması) ya da kopyanın boyutu kaynakla aynı değilse oluşan
//   dosya silinmeye çalışılır; silinemese de listeye girmez.
// - Kopyalama yazmaIsi kapısından geçer: kapanış başlayınca durur, kapanış onun bitmesini bekler.
// - F5-38: Kopyalanan doküman, kullanıcıya yanıt dönmeden ikinci yedek yerine kopyalanacaklara yazılır (kopyalandi; ikinciYedek.ts).

const kod = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
const projeKlasoru = (o: VeriOrtami, kimlik: string): string => join(o.agYolu, 'projeler', kimlik)

// Testte değiştirilebilen dosya işlemleri. gercekYol: Windows harfli ağ sürücüsündeki yolu tam ağ adresine çevirir.
export interface DokumanAyari extends Pick<DosyaKopyalamaAyari, 'parcaYaz'> {
  gercekYol?: (yol: string) => Promise<string>
  dosyaMi?: (yol: string) => Promise<boolean>
  boyut?: (yol: string) => Promise<number>
  kopyalandi?: (d: { proje: string; ad: string; kaynak: string }) => Promise<void> // F5-38; hata fırlatmaz
}
const dosyaMi = async (yol: string): Promise<boolean> => (await stat(yol)).isFile()

// Dosyanın tam ağ adresi; bilgisayardaki dosyada ve adresi bulunamayan dosyada nedeni döner.
export async function agAdresiBul(yol: string, ayar: DokumanAyari = {}): Promise<{ yol: string } | { neden: 'YEREL_DOSYA' | 'ADRES_BULUNAMADI' }> {
  if (agAdresiMi(yol)) return { yol }
  if (!/^[A-Za-z]:\\/.test(yol)) return { neden: 'ADRES_BULUNAMADI' }
  try {
    const gercek = await (ayar.gercekYol ?? ((y) => realpath(y)))(yol)
    if (!agAdresiMi(gercek)) return { neden: 'YEREL_DOSYA' }
    return (await (ayar.dosyaMi ?? dosyaMi)(gercek)) ? { yol: gercek } : { neden: 'ADRES_BULUNAMADI' }
  } catch {
    return { neden: 'ADRES_BULUNAMADI' }
  }
}

// F3-31a: Windows, WebDAV klasöründeki 50.000.000 bayttan büyük dosyayı varsayılan ayarla açmaz (TASARIM.md "Dokümanlar ve Geçmiş
// sekmeleri" 9). Böyle dosya tarayıcıya verilir; adresi ağ yolundan hesaplanır.
export const WEBDAV_SINIRI = 50_000_000
const boyutu = async (yol: string, ayar: DokumanAyari): Promise<number> => (ayar.boyut ?? (async (y) => (await stat(y)).size))(yol)

// \\sunucu[@SSL][@port]\DavWWWRoot\klasör\dosya → http(s)://sunucu[:port]/klasör/dosya. Yalnızca WebDAV'da görülen iki işaretten biri
// (DavWWWRoot, sunucu adında @) yoksa olağan ağ klasörüdür.
export function webdavAdresi(yol: string): { adres: string } | 'webdav değil' | 'hesaplanamadı' {
  if (!agAdresiMi(yol)) return 'hesaplanamadı'
  const [sunucu, ilk, ...kalan] = yol.slice(2).split('\\')
  const kok = ilk.toLowerCase() === 'davwwwroot'
  if (!kok && !sunucu.includes('@')) return 'webdav değil'
  const p = /^([^@]+)(@ssl)?(?:@(\d+))?$/i.exec(sunucu)
  const adres = p && `${p[2] ? 'https' : 'http'}://${p[1]}${p[3] ? `:${p[3]}` : ''}/${(kok ? kalan : [ilk, ...kalan]).map(encodeURIComponent).join('/')}`
  return adres !== null && URL.canParse(adres) ? { adres } : 'hesaplanamadı'
}

// Harfli sürücüdeki yol önce tam ağ yoluna çevrilir; çevrilemezse ''.
const agYolunaCevir = async (yol: string, ayar: DokumanAyari): Promise<string> => (yol.startsWith('\\\\') ? yol : (ayar.gercekYol ?? ((y) => realpath(y)))(yol).catch(() => ''))

// Dosya seçme penceresinden gelen dosya. agda: bağlantı seçeneği kullanılabilir. agYolu: kopyanın konacağı ortak klasör.
export async function secilenDosya(yol: string, agYolu: string, ayar: DokumanAyari = {}): Promise<SecilenDosya> {
  const agdaki = await agAdresiBul(yol, ayar)
  const dosya = { yol, ad: win32.basename(yol), agda: 'yol' in agdaki, eklenemez: calistirilabilirMi(yol) }
  if ((await boyutu(yol, ayar).catch(() => 0)) <= WEBDAV_SINIRI) return dosya
  const webdavda = (y: string): boolean => typeof webdavAdresi(y) === 'object'
  const kopya = webdavda(win32.join(await agYolunaCevir(win32.normalize(agYolu), ayar), dosya.ad))
  return { ...dosya, buyuk: { ...(kopya ? { kopya: true } : {}), ...('yol' in agdaki && webdavda(agdaki.yol) ? { bağlantı: true } : {}) } }
}

// Hazırlanan dosyalar: isteğin başından yanıtı dönene kadar.
interface SurenHazirlik {
  vazgecildi: boolean
}
const surenler = new WeakMap<VeriOrtami, Set<SurenHazirlik>>()

// "Vazgeç": süren hazırlık, hangi adımda olursa olsun durur ve "vazgeçildi" döner.
export function dokumanVazgec(o: VeriOrtami): void {
  for (const s of surenler.get(o) ?? []) s.vazgecildi = true
}

export async function dokumanHazirla(o: VeriOrtami, istek: DokumanHazirlamaIstegi, ayar: DokumanAyari = {}): Promise<DokumanHazirlamaSonucu> {
  const { kimlik, kaynak, saklama } = istek ?? {}
  const ad = typeof kaynak === 'string' ? win32.basename(kaynak) : ''
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null || !dosyaAdiGecerli(ad) || (saklama !== 'kopya' && saklama !== 'bağlantı')) return { durum: 'eklenemez', neden: 'GECERSIZ_ISTEK' }
  if (calistirilabilirMi(ad)) return { durum: 'eklenemez', neden: 'CALISTIRILABILIR' }
  const suren: SurenHazirlik = { vazgecildi: false }
  if (!surenler.has(o)) surenler.set(o, new Set())
  surenler.get(o)!.add(suren)
  const durdu = (): boolean => suren.vazgecildi || kapanisBasladi(o)
  const is = yazmaIsi(o, async (): Promise<DokumanHazirlamaSonucu> => {
    try {
      if ((await bakimDenetimi({ bakimKoku: o.agYolu })) !== null) return { durum: 'bakım modu' }
      await stat(projeKlasoru(o, kimlik))
    } catch (e) {
      return { durum: 'ağ yok', hata: kod(e) }
    }
    if (durdu()) return { durum: 'vazgeçildi' }
    if (saklama === 'kopya') return kopyala(o, kimlik, kaynak, ad, ayar, durdu)
    const adres = await agAdresiBul(kaynak, ayar)
    if (durdu()) return { durum: 'vazgeçildi' }
    return 'neden' in adres ? { durum: 'eklenemez', neden: adres.neden } : { durum: 'hazır', dosya: { ad, saklama, yol: adres.yol } }
  })
  try {
    const s = await is // null: program kapanıyor
    return s === null || (s.durum !== 'hazır' && durdu()) ? { durum: 'vazgeçildi' } : s
  } finally {
    surenler.get(o)!.delete(suren)
  }
}

async function kopyala(o: VeriOrtami, kimlik: string, kaynak: string, ad: string, { parcaYaz, kopyalandi }: DokumanAyari, durdu: () => boolean): Promise<DokumanHazirlamaSonucu> {
  const klasor = join(projeKlasoru(o, kimlik), 'dokumanlar')
  let sonuc: DokumanHazirlamaSonucu
  let yazilan: string | null = null
  try {
    yazilan = (await dosyaKopyala(kaynak, klasor, (no) => numaraliAd(ad, no), { devam: () => !durdu(), parcaYaz })).ad
    await kopyalandi?.({ proje: kimlik, ad: yazilan, kaynak })
    sonuc = { durum: 'hazır', dosya: { ad: yazilan, saklama: 'kopya', yol: yazilan } }
  } catch (e) {
    sonuc = kod(e) === 'DOSYA_DEGIL' ? { durum: 'eklenemez', neden: 'GECERSIZ_ISTEK' } : { durum: 'kopyalanamadı', hata: kod(e) }
  }
  if (!durdu()) return sonuc
  if (yazilan !== null) await rm(join(klasor, yazilan), { force: true }).catch(() => undefined) // son denetimler sırasında basılan "Vazgeç" de geçerlidir
  return { durum: 'vazgeçildi' }
}

// Listedeki dokümanın dosyasının yeri; kayıt geçersizse null (ör. klasör dışına çıkan ad).
function dosyaYolu(o: VeriOrtami, kimlik: string, d: DokumanDosyasi): string | null {
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null) return null
  if (d?.saklama === 'kopya') return dosyaAdiGecerli(d.yol) ? join(projeKlasoru(o, kimlik), 'dokumanlar', d.yol) : null
  return d?.saklama === 'bağlantı' && agAdresiMi(d.yol) ? d.yol : null
}

const varMi = (yol: string): Promise<'var' | 'yok' | 'bilinmiyor'> =>
  stat(yol).then(
    () => 'var',
    (e) => (kod(e) === 'ENOENT' || kod(e) === 'ENOTDIR' ? 'yok' : 'bilinmiyor')
  )

// Dosya yerinde mi. Ağa ulaşılamayınca da "dosya yok" hatası gelebildiği için üst klasör (kopyada projenin klasörü,
// bağlantıda paylaşımın kökü) dosyadan sonra denetlenir; ona da ulaşılamıyorsa sonuç "bilinmiyor"dur.
async function dokumanDurumu(o: VeriOrtami, kimlik: string, d: DokumanDosyasi): Promise<DokumanDurumu> {
  const yol = dosyaYolu(o, kimlik, d)
  if (yol === null) return 'bulunamadı'
  const s = await varMi(yol)
  if (s !== 'yok') return s
  const ust = d.saklama === 'kopya' ? projeKlasoru(o, kimlik) : `${d.yol.split('\\').slice(0, 4).join('\\')}\\`
  return (await varMi(ust)) === 'var' ? 'bulunamadı' : 'bilinmiyor'
}

// Sırayla bakılır: yanıt vermeyen bir ağ öteki dosya işlerini tutmasın.
export async function dokumanDurumlari(o: VeriOrtami, kimlik: string, dokumanlar: readonly (DokumanDosyasi & { kimlik: string })[]): Promise<Record<string, DokumanDurumu>> {
  const sonuc: Record<string, DokumanDurumu> = {}
  for (const d of dokumanlar) sonuc[d.kimlik] = await dokumanDurumu(o, kimlik, d)
  return sonuc
}

// Dosyayı Windows'taki varsayılan programıyla açar. ac: Electron'un shell.openPath'i (hata metni, yoksa ''). F3-31a: WebDAV'daki büyük
// dosya tarayicidaAc'a (shell.openExternal) verilir; adresi hesaplanamıyorsa olağan yolla denenir.
export async function dokumanAc(o: VeriOrtami, kimlik: string, d: DokumanDosyasi, { ac, tarayicidaAc }: Pick<SistemIslevleri, 'ac' | 'tarayicidaAc'>, ayar: DokumanAyari = {}): Promise<DokumanAcSonucu> {
  const yol = dosyaYolu(o, kimlik, d)
  if (yol === null) return { durum: 'bulunamadı' }
  if (calistirilabilirMi(yol)) return { durum: 'açılamaz' }
  const s = await dokumanDurumu(o, kimlik, d)
  if (s !== 'var') return { durum: s === 'bulunamadı' ? 'bulunamadı' : 'ağ yok' }
  const w = (await boyutu(yol, ayar).catch(() => 0)) > WEBDAV_SINIRI ? webdavAdresi(await agYolunaCevir(yol, ayar)) : 'webdav değil'
  if (typeof w === 'object') {
    return tarayicidaAc(w.adres).then(
      () => ({ durum: 'açıldı' }),
      () => ({ durum: 'büyük dosya' })
    )
  }
  return (await ac(yol)) === '' ? { durum: 'açıldı' } : { durum: w === 'webdav değil' ? 'açılamadı' : 'büyük dosya' }
}

// F3-31: İnternet adresini kullanıcının varsayılan tarayıcısında açar. Program adrese bağlanmaz, okumaz, denetlemez; yalnızca
// http:// ve https:// adresleri verilir. ac: Electron'un shell.openExternal'ı.
export async function adresAc(adres: string, ac: (adres: string) => Promise<unknown>): Promise<boolean> {
  if (typeof adres !== 'string' || !internetAdresiGecerli(adres)) return false
  return ac(new URL(adres.trim()).href).then(
    () => true,
    () => false
  )
}
