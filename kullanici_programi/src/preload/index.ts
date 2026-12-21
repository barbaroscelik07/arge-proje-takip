import { contextBridge, ipcRenderer } from 'electron'
import { BAGLANTI_DURUMU_KANALI, type ArgeKopru } from '../kopru'

// F2-02: Arayüze açılan köprü. F2-04: bağlantı durumu.
const kopru: ArgeKopru = {
  baglantiDurumu: () => ipcRenderer.invoke(BAGLANTI_DURUMU_KANALI)
}
contextBridge.exposeInMainWorld('arge', kopru)
