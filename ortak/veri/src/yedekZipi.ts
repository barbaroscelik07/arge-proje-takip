import { crc32, deflateRaw } from 'node:zlib'
import { promisify } from 'node:util'

// F5-30: Günlük yedeğin zip dosyasını yazar; yalnızca Node.js'in kendi sıkıştırması kullanılır (KP-162, BT-081). Adlar UTF-8'dir,
// klasör ayracı "/"tir. ZIP64 yazılmaz: parça sınırı (gunlukYedek.ts) bunun çok altındadır.
const sikistir = promisify<Buffer, Buffer>(deflateRaw)

export interface ZipGirdisi {
  ad: string // ör. "projeler/P-0001/genel_r3_0a1b2c3d.dat"
  sikismis: Buffer
  crc: number
  boyut: number
}

export const zipGirdisi = async (ad: string, veri: Buffer): Promise<ZipGirdisi> => ({ ad, sikismis: await sikistir(veri), crc: crc32(veri), boyut: veri.length })

const YEREL_BASLIK = 30
const MERKEZ_KAYDI = 46
const SON_KAYIT = 22
export const ZIP_EN_COK_GIRDI = 0xfffe

// Girdinin zip'te kapladığı yer (yerel başlık, veri ve merkezi dizindeki kaydı) ve boş zip'in boyutu.
export const zipGirdisiBoyutu = (g: ZipGirdisi): number => YEREL_BASLIK + MERKEZ_KAYDI + 2 * Buffer.byteLength(g.ad) + g.sikismis.length
export const BOS_ZIP_BOYUTU = SON_KAYIT

export function zipBirlestir(girdiler: readonly ZipGirdisi[], tarih: Date): Buffer {
  const saat = (tarih.getHours() << 11) | (tarih.getMinutes() << 5) | (tarih.getSeconds() >> 1)
  const gun = ((Math.max(tarih.getFullYear(), 1980) - 1980) << 9) | ((tarih.getMonth() + 1) << 5) | tarih.getDate()
  const parcalar: Buffer[] = []
  const merkez: Buffer[] = []
  let konum = 0
  for (const g of girdiler) {
    const ad = Buffer.from(g.ad, 'utf8')
    // İki başlıkta aynı olan alanlar: sürüm, bayrak (UTF-8 ad), yöntem (deflate), saat, tarih, crc, boyutlar, ad ve ek uzunluğu
    const ortak = Buffer.alloc(26)
    ;[20, 0x0800, 8, saat, gun].forEach((x, i) => ortak.writeUInt16LE(x, 2 * i))
    ;[g.crc, g.sikismis.length, g.boyut].forEach((x, i) => ortak.writeUInt32LE(x, 10 + 4 * i))
    ortak.writeUInt16LE(ad.length, 22)
    const m = Buffer.alloc(MERKEZ_KAYDI)
    m.writeUInt32LE(0x02014b50, 0)
    m.writeUInt16LE(20, 4) // yazan sürüm
    ortak.copy(m, 6)
    m.writeUInt32LE(konum, 42)
    merkez.push(m, ad)
    const imza = Buffer.alloc(4)
    imza.writeUInt32LE(0x04034b50, 0)
    parcalar.push(imza, ortak, ad, g.sikismis)
    konum += YEREL_BASLIK + ad.length + g.sikismis.length
  }
  const dizin = Buffer.concat(merkez)
  const son = Buffer.alloc(SON_KAYIT)
  son.writeUInt32LE(0x06054b50, 0)
  son.writeUInt16LE(girdiler.length, 8)
  son.writeUInt16LE(girdiler.length, 10)
  son.writeUInt32LE(dizin.length, 12)
  son.writeUInt32LE(konum, 16)
  return Buffer.concat([...parcalar, dizin, son])
}
