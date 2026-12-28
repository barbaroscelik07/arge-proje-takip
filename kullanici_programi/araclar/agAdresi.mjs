// F2-44: Derlenen programda ağ adresi (\\sunucu\klasör) ya da WebDAV adresi var mı (BT-021: şirketin ağ yolu sürüme konmaz).
// Kaynak kodda ve JSON'da ters eğik çizgiler çift yazıldığı için iki yazılış da aranır.
// Program WebDAV klasörünü bu iki sözcükten tanır (F3-31a, dokumanlar.ts); yalın halleri değil, bir yolun ya da sunucu adının parçası olanlar aranır.
const AG_ADRESI = /\\{4}[\p{L}\d][\p{L}\d.@-]*\\{2}[\p{L}\d]|(?<!\\)\\{2}[\p{L}\d][\p{L}\d.@-]*\\(?=[\p{L}\d])|(?<=[\\/])DavWWWRoot|(?<=[\p{L}\d])@SSL/giu

export const agAdresleri = (metin) => [...metin.matchAll(AG_ADRESI)].map((m) => m[0])
