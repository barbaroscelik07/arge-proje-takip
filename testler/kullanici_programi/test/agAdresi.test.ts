import { describe, expect, it } from 'vitest'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { agAdresleri } from '../../../kullanici_programi/araclar/agAdresi.mjs'

// F2-44: Sürüm zip'inde ağ adresi aranması; adresler uydurmadır.
describe('derlenen programda ağ adresi (F2-44)', () => {
  it('Ağ adresini kaynak koddaki, JSON\'daki ve düz yazılışıyla buluyor', () => {
    const yol = '\\\\ornek-sunucu\\Ortak\\proje'
    for (const metin of [yol, JSON.stringify({ agYolu: yol }), `const y=${JSON.stringify(yol)};`, '\\\\ornek@SSL\\x', 'https://ornek/DavWWWRoot', '//ornek@ssl/x', 'ornek@SSL@5006', 'ornek\\DavWWWRoot']) expect([metin, agAdresleri(metin).length > 0]).toEqual([metin, true])
  })

  it('Yerel yollar, kaçış dizileri ve internet adresleri ağ adresi sayılmıyor', () => {
    for (const metin of ['C:\\ARGE_Takip\\bekleyen', JSON.stringify('C:\\ARGE_Takip\\bekleyen'), '/^\\d+\\s$/', '"\\\\d+\\\\w"', 'http://www.w3.org/2000/svg', '/^\\\\\\\\[^\\\\/?.]/', 'ilk === "davwwwroot"', '/^([^@]+)(@ssl)?(?:@(\\d+))?$/i']) expect([metin, agAdresleri(metin)]).toEqual([metin, []])
  })
})
