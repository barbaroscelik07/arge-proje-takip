import { tarihOku, tarihYaz, zamanYaz } from '@arge/arayuz'
import type { FiltreSecenekleri, TabloAlani, TabloDegeri } from '../../kopru'
import { BELIRLENMEDI, type IlerlemeDegeri, type ProjeSatiri } from './projelerListesi'
import { alanDegeri, alanYazisi, DURUM_SECENEKLERI, duzenlenenMi, hucreDegisikligi, ONCELIK_SECENEKLERI, oncelikDegeri, type ProjeDegisikligi } from './tabloAlanlari'
import type { YazilmayanHucre } from './YazilmayanHucreler'

// F2-30: Kopyala/yapıştır. Panodaki metin Excel'in kullandığı biçimdedir: hücreler sekmeyle, satırlar satır sonuyla
// ayrılır; içinde sekme, satır sonu ya da çift tırnak olan hücre çift tırnak içindedir (içteki tırnak iki kez yazılır).

export const panoYaz = (satirlar: readonly (readonly string[])[]): string =>
  satirlar.map((s) => s.map((h) => (/[\t\r\n"]/.test(h) ? `"${h.replaceAll('"', '""')}"` : h)).join('\t')).join('\r\n')

export function panoOku(metin: string): string[][] {
  const satirlar: string[][] = [[]]
  let i = 0
  while (i <= metin.length) {
    let hucre = ''
    if (metin[i] === '"' && tirnakliMi(metin, i)) {
      for (i++; i < metin.length; i++) {
        if (metin[i] !== '"') hucre += metin[i]
        else if (metin[i + 1] === '"') hucre += metin[i++]
        else break
      }
      i++ // kapanan tırnak
    } else {
      while (i < metin.length && !'\t\r\n'.includes(metin[i])) hucre += metin[i++]
    }
    satirlar.at(-1)!.push(hucre)
    if (metin[i] === '\t') i++
    else if (i < metin.length) {
      i += metin.startsWith('\r\n', i) ? 2 : 1
      if (i === metin.length) break // Excel son satırın ardına da satır sonu koyar
      satirlar.push([])
    } else break
  }
  return satirlar
}

// Tırnakla başlayan hücre, kapanan tırnağın hemen ardında bitiyorsa Excel'in tırnağıdır; değilse (ör. "A" Projesi)
// tırnak metnin parçasıdır.
function tirnakliMi(metin: string, bas: number): boolean {
  for (let i = bas + 1; i < metin.length; i++) {
    if (metin[i] !== '"') continue
    if (metin[i + 1] === '"') i++
    else return i + 1 === metin.length || '\t\r\n'.includes(metin[i + 1])
  }
  return false
}

const ilerleme = (i: IlerlemeDegeri | null, yaz: (i: IlerlemeDegeri) => string): string => (typeof i?.yuzde === 'number' ? yaz(i) : '')

// Hücrenin tablodaki yazısı; boş hücre ("—") boş metindir.
export function hucreMetni(s: ProjeSatiri, sutun: string): string {
  if (!s.ozetVar && sutun !== 'proje') return ''
  if (duzenlenenMi(sutun)) return alanYazisi(sutun, alanDegeri(s, sutun))
  if (sutun === 'genel') return ilerleme(s.genel, (i) => `%${i.yuzde}`)
  if (sutun === 'pm') return ilerleme(s.pm, (i) => `${i.tamamlanan}/${i.uygulanabilir}`)
  if (sutun === 'copte') return s.copte === null ? '' : zamanYaz(s.copte)
  return s.ad
}

const kucuk = (m: string): string => m.trim().toLocaleLowerCase('tr-TR')

// Yapıştırılan yazının değeri; bu sütuna yazılamıyorsa undefined. Listedeki değerler listedeki yazılışlarıyla yazılır.
export function degerOku(alan: TabloAlani, yazi: string, secenekler: FiltreSecenekleri): TabloDegeri | undefined {
  const m = yazi.replace(/\s+/g, ' ').trim()
  const listeden = (liste: readonly string[]): string | undefined => liste.find((s) => kucuk(s) === kucuk(m))
  switch (alan) {
    case 'durum':
      return listeden(DURUM_SECENEKLERI)
    case 'oncelik': {
      const o = m === '' ? BELIRLENMEDI : listeden(ONCELIK_SECENEKLERI)
      return o === undefined ? undefined : oncelikDegeri(o)
    }
    case 'hedef_bitis_tarihi': {
      const t = tarihOku(m)
      return 'hata' in t ? undefined : t.deger
    }
    case 'proje_turu':
      return listeden(secenekler.turler) ?? (m || null)
    default:
      return listeden(secenekler.kisiler) ?? (m || null)
  }
}

export interface YapistirmaPlani {
  degisiklikler: ProjeDegisikligi[] // yalnızca değeri gerçekten değişen hücreler
  yazilmayan: YazilmayanHucre[]
}

// Panodaki hücrelerin tabloda nereye yazılacağı: hedefin sol üst hücresinden başlar. Panoda tek değer varsa seçili
// bütün hücrelere yazılır. Salt okunur sütuna, tablonun dışına ve özeti olmayan projeye gelen değerler ile sütuna
// uygun olmayan değerler yazılmaz ve listelenir (hücrede zaten o yazı varsa listelenmez).
export function yapistirmaPlani(
  pano: readonly (readonly string[])[],
  hedef: { satirlar: readonly number[]; sutunlar: readonly number[] },
  satirlar: readonly ProjeSatiri[],
  sutunlar: readonly { kimlik: string; baslik: string }[],
  secenekler: FiltreSecenekleri
): YapistirmaPlani {
  const plan: YapistirmaPlani = { degisiklikler: [], yazilmayan: [] }
  const tekDeger = pano.length === 1 && pano[0].length === 1
  const satirNolari = tekDeger ? hedef.satirlar : pano.map((_, i) => hedef.satirlar[0] + i)
  satirNolari.forEach((r, i) => {
    const s = satirlar[r] as ProjeSatiri | undefined
    const degisiklik: ProjeDegisikligi = { kimlik: s?.kimlik ?? '', hucreler: [] }
    const sutunNolari = tekDeger ? hedef.sutunlar : pano[i].map((_, j) => hedef.sutunlar[0] + j)
    sutunNolari.forEach((c, j) => {
      const deger = tekDeger ? pano[0][0] : pano[i][j]
      const sutun = sutunlar[c] as (typeof sutunlar)[number] | undefined
      const alan = sutun?.kimlik ?? ''
      const yazilmaz = (sebep?: string): void => void plan.yazilmayan.push({ proje: s?.ad ?? '—', sutun: sutun?.baslik ?? '—', deger, sebep })
      if (s === undefined || sutun === undefined) {
        if (deger.trim() !== '') yazilmaz('tablonun dışında')
      } else if (!duzenlenenMi(alan) || !s.ozetVar) {
        if (deger.trim() !== '' && deger.trim() !== hucreMetni(s, alan)) yazilmaz(duzenlenenMi(alan) ? 'proje okunamadı' : 'salt okunur sütun')
      } else {
        const yeni = degerOku(alan, deger, secenekler)
        if (yeni === undefined) yazilmaz('uygun değer değil')
        else {
          const h = hucreDegisikligi(s, alan, yeni)
          if (h !== null) degisiklik.hucreler.push(h)
        }
      }
    })
    if (degisiklik.hucreler.length > 0) plan.degisiklikler.push(degisiklik)
  })
  return plan
}
