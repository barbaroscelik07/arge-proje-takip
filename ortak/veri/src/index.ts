// F1-01: Ortak veri katmanı (KP). Yalnızca Node.js ile çalışır; Electron'a bağlı değildir. Ağ klasörünün ve
// yerel klasörün yolu işlevlere parametre olarak verilir. Kayıt yöntemi: TASARIM.md "Kilitsiz kayıt yöntemi"
// ve "Faz 1 öncesi kararlar". Testleri testler/veri/ klasöründedir.
export { VERI_UZANTISI } from './sabitler'
export * from './kayitDosyasi'
export * from './kayitYazma'
export * from './bolumOkuma'
export * from './cakismaBulma'
export * from './ortakDayanak'
export * from './birlestirme'
export * from './temizlik'
export * from './gecmis'
export * from './semaSurumu'
export * from './semaDonusumu'
export * from './projeOkuma'
export * from './klasorYapisi'
export * from './yeniProje'
export * from './projeOzeti'
export * from './projeNumarasi'
