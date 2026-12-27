import { commonService } from '@/shared/services/modules'
import { aSemana } from '@/shared/services/semana-calendario'
import type { useStore } from '@/shared/stores'

/**
 * Semana que ve la gerencia elegida. Es la del calendario, salvo en festivos: si ya cerró y cobra la
 * siguiente (tabla cobranza_anticipada), FAX responde esa y `cobranzaAnticipada` queda encendida.
 */
export async function cargarSemanaVisible($store: ReturnType<typeof useStore>): Promise<void> {
  const { data } = await commonService.getCurrentDate($store.gerenciaSelected)
  $store.currentDate = aSemana(data)
  $store.cobranzaAnticipada = data.anticipada === true
}
