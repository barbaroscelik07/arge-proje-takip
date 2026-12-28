import { mkdir, open, realpath, rm, stat, type FileHandle } from 'node:fs/promises'
import { join, win32 } from 'node:path'
import { agAdresiMi, bakimDenetimi, calistirilabilirMi, dosyaAdiGecerli, internetAdresiGecerli, numaraliAd, projeNumarasi } from '@arge/veri'
import type { DokumanAcSonucu, DokumanDosyasi, DokumanDurumu, DokumanHazirlamaIstegi, DokumanHazirlamaSonucu, SecilenDosya } from '../kopru'
import { kapanisBasladi, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F2-42: Dokümanların dosya işlemleri (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri"; "Görevler, sürükleme, doküman ekleme
// ve geri alma ayrıntıları" 12, 13). Dosya önce hazırlanır (projeye kopyalanır ya da ağ adresi bulunur); ekran ancak
// "hazır" yanıtından sonra dokumanEkle işlemiyle listeye kaydeder. Liste kaydı öteki değişiklikler gibi otomatik kayıttan
// ve merkezi yazma işlevinden geçer; burada veri kaydı yazılmaz.
// - Kopya yeni bir dosyadır: "wx" ile yalnızca yoksa oluşturulur; ad doluysa numara alır. Var olan dosyaya dokunulmaz.
// - Kopyalama yarıda kalırsa (hata, vazgeçme, programın kapanması) ya da kopyanın boyutu kaynakla aynı değilse oluşan
//   dosya silinmeye çalışılır; silinemese de listeye girmez.
// - Kopyalama yazmaIsi kapısından geçer: kapanış başlayınca durur, kapanış onun bitmesini bekler.

const PARCA = 1024 * 1024
const kod = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
const projeKlasoru = (o: VeriOrtami, kimlik: string): string => join(o.agYolu, 'projeler', kimlik)

// Testte değiştirilebilen dosya işlemleri. gercekYol: Windows harfli ağ sürücüsündeki yolu tam ağ adresine çevirir.
export interface DokumanAyari {
  gercekYol?: (yol: string) => Promise<string>
  dosyaMi?: (yol: string) => Promise<boolean>
  parcaYaz?: (hedef: FileHandle, parca: Uint8Array) => Promise<unknown>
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

// Dosya seçme penceresinden gelen dosya. agda: bağlantı seçeneği kullanılabilir.
export async function secilenDosya(yol: string, ayar: DokumanAyari = {}): Promise<SecilenDosya> {
  return { yol, ad: win32.basename(yol), agda: 'yol' in (await agAdresiBul(yol, ayar)), eklenemez: calistirilabilirMi(yol) }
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

// Adı boş olan ilk numarayla yeni dosya açar.
async function yeniDosya(klasor: string, ad: string): Promise<{ ad: string; dosya: FileHandle }> {
  for (let no = 1; ; no++) {
    const aday = numaraliAd(ad, no)
    try {
      return { ad: aday, dosya: await open(join(klasor, aday), 'wx') }
    } catch (e) {
      if (kod(e) !== 'EEXIST') throw e
    }
  }
}

async function kopyala(o: VeriOrtami, kimlik: string, kaynak: string, ad: string, ayar: DokumanAyari, durdu: () => boolean): Promise<DokumanHazirlamaSonucu> {
  const klasor = join(projeKlasoru(o, kimlik), 'dokumanlar')
  let kaynakDosya: FileHandle | undefined
  let hedef: { ad: string; dosya: FileHandle } | undefined
  let sonuc: DokumanHazirlamaSonucu
  try {
    kaynakDosya = await open(kaynak, 'r')
    if (!(await kaynakDosya.stat()).isFile()) return { durum: 'eklenemez', neden: 'GECERSIZ_ISTEK' }
    await mkdir(klasor).catch(() => undefined) // klasör projeyle oluşur; elle silinmişse yeniden
    if (durdu()) return { durum: 'vazgeçildi' }
    hedef = await yeniDosya(klasor, ad)
    const parca = Buffer.allocUnsafe(PARCA)
    let boyut = 0
    while (!durdu()) {
      const { bytesRead } = await kaynakDosya.read(parca, 0, PARCA, boyut)
      if (bytesRead === 0) break
      await (ayar.parcaYaz ?? ((d, p) => d.writeFile(p)))(hedef.dosya, parca.subarray(0, bytesRead))
      boyut += bytesRead
    }
    await hedef.dosya.close() // WebDAV'da dosya kapanırken gönderilir; hata burada da çıkabilir
    const yol = join(klasor, hedef.ad)
    if ((await stat(yol)).size !== boyut || (await kaynakDosya.stat()).size !== boyut) sonuc = { durum: 'kopyalanamadı', hata: 'BOYUT_FARKLI' }
    else sonuc = { durum: 'hazır', dosya: { ad: hedef.ad, saklama: 'kopya', yol: hedef.ad } }
  } catch (e) {
    sonuc = { durum: 'kopyalanamadı', hata: kod(e) }
  } finally {
    await kaynakDosya?.close().catch(() => undefined)
  }
  if (durdu()) sonuc = { durum: 'vazgeçildi' } // son denetimler sırasında basılan "Vazgeç" de geçerlidir
  if (sonuc.durum !== 'hazır' && hedef !== undefined) {
    await hedef.dosya.close().catch(() => undefined)
    await rm(join(klasor, hedef.ad), { force: true }).catch(() => undefined)
  }
  return sonuc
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

// Dosyayı Windows'taki varsayılan programıyla açar. ac: Electron'un shell.openPath'i (hata metni, yoksa '').
export async function dokumanAc(o: VeriOrtami, kimlik: string, d: DokumanDosyasi, ac: (yol: string) => Promise<string>): Promise<DokumanAcSonucu> {
  const yol = dosyaYolu(o, kimlik, d)
  if (yol === null) return { durum: 'bulunamadı' }
  if (calistirilabilirMi(yol)) return { durum: 'açılamaz' }
  const s = await dokumanDurumu(o, kimlik, d)
  if (s !== 'var') return { durum: s === 'bulunamadı' ? 'bulunamadı' : 'ağ yok' }
  return (await ac(yol)) === '' ? { durum: 'açıldı' } : { durum: 'açılamadı' }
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
