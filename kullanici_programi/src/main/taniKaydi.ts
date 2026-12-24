import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { agIslemleriniIzle, type AgIslemiKaydi } from '@arge/veri'
import type { VeriOrtami } from './veriIsleyicileri'

// F2-49: Tanı kaydı. İzlenen iş başarısız olursa (hata ya da "okunamadı") yapılan ağ işlemleri C:\ARGE_Takip\tani\
// klasörüne bir metin dosyası olarak yazılır: işlemin adı, başlama zamanı, süresi ve hata kodu. Yol, dosya adı, proje
// adı ve numarası, kullanıcı ve bilgisayar bilgisi yazılmaz (DENETIM F6). Yalnızca yerel diske yazılır; ağa ve ekrana bir
// şey eklenmez. Dosya yazılamazsa işin sonucu değişmez.
export const TANI_KLASORU = 'tani'

const iki = (n: number): string => String(n).padStart(2, '0')
const damga = (t: Date): string => `${t.getFullYear()}${iki(t.getMonth() + 1)}${iki(t.getDate())}_${iki(t.getHours())}${iki(t.getMinutes())}${iki(t.getSeconds())}`

export function taniMetni(is: string, sonuc: string, sure: number, islemler: readonly AgIslemiKaydi[]): string {
  const satirlar = islemler.map((i, no) => `${no + 1}. ${i.islem} | başlangıç ${i.baslangic} ms | ${i.sure === null ? 'bitmedi' : `süre ${i.sure} ms`} | ${i.hata ?? 'tamam'}`)
  return [`Tanı kaydı: ${is}`, `Sonuç: ${sonuc}`, `Toplam süre: ${sure} ms`, `Ağ işlemi: ${islemler.length}`, '', ...satirlar, ''].join('\r\n')
}

type Okunamadi = { durum: 'okunamadı'; kaynaklar: { kaynak: string; hata: string }[] }

export async function taniIle<T extends { durum: string }>(o: VeriOrtami, is: string, calistir: () => Promise<T>): Promise<T> {
  const islemler: AgIslemiKaydi[] = []
  const basi = performance.now()
  const yaz = async (sonuc: string): Promise<void> => {
    const klasor = join(o.yerelKok, TANI_KLASORU)
    try {
      await mkdir(klasor, { recursive: true })
      await writeFile(join(klasor, `${is}_${damga(o.simdi?.() ?? new Date())}.txt`), taniMetni(is, sonuc, Math.round(performance.now() - basi), islemler), { encoding: 'utf8', flag: 'wx' })
    } catch {
      // yerel diske yazılamadı
    }
  }
  try {
    const s = await agIslemleriniIzle(islemler, calistir)
    if (s.durum === 'okunamadı') await yaz(`okunamadı (${(s as unknown as Okunamadi).kaynaklar.map((k) => `${k.kaynak}: ${k.hata}`).join(', ')})`)
    return s
  } catch (e) {
    const kod = (e as { code?: unknown }).code
    await yaz(typeof kod === 'string' ? kod : 'bilinmeyen hata')
    throw e
  }
}
