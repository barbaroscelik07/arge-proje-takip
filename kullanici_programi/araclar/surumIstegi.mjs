// F0-03, F2-44: docs/SURUM.md dosyasındaki sürüm isteğini okur ve kontrol eder ("Sürüm akışı", YOL_HARITASI.md).

// Satır başındaki "surum:" satırının değerini döndürür; yoksa null.
export function surumSatiriniOku(surumMd) {
  const eslesme = surumMd.match(/^surum:[ \t]*(\S*)[ \t]*$/m)
  return eslesme ? eslesme[1] : null
}

// "yok" ise yayımlanmaz. Sürüm paket ayarlarındaki sürümle aynı değilse hata verir (iş akışı durur).
export function surumIstegiKontrol(surumMd, paketSurum) {
  const surum = surumSatiriniOku(surumMd)
  if (!surum) {
    throw new Error('docs/SURUM.md dosyasında "surum:" satırı bulunamadı.')
  }
  if (surum === 'yok') {
    return { yayimla: false, surum: null }
  }
  if (surum !== paketSurum) {
    throw new Error(`İstenen sürüm (${surum}) paket ayarlarındaki sürümle (${paketSurum}) aynı değil.`)
  }
  return { yayimla: true, surum }
}
