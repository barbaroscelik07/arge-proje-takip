import { contextBridge, ipcRenderer } from 'electron'
import { KOPRU_KANALLARI as K, type ArgeKopru } from '../kopru'

// F2-02: Arayüze açılan köprü. F2-04: bağlantı durumu. F2-21: veri işlevleri. Preload korumalı alanda (sandbox) çalışır;
// arayüze yalnızca bu işlevler açılır, Node.js ya da ipcRenderer açılmaz. Her işlev ana süreçteki karşılığını çağırır.
const kopru: ArgeKopru = {
  baglantiDurumu: () => ipcRenderer.invoke(K.baglantiDurumu),
  projeOku: (kimlik) => ipcRenderer.invoke(K.projeOku, kimlik),
  kaydet: (istek) => ipcRenderer.invoke(K.kaydet, istek),
  yeniProje: () => ipcRenderer.invoke(K.yeniProje)
}
contextBridge.exposeInMainWorld('arge', kopru)
