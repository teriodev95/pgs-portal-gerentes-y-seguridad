import { commonService } from '@/shared/services/modules'
import { useStore } from '@/shared/stores'
import { MSG_SEMANA_NO_DISPONIBLE, validarSemanaActual, type ISemanaActual } from './semana-validacion'

export type { ISemanaActual }

/** Semana en la que se guarda lo que captura la gerencia elegida; se consulta en el momento. */
export async function getSemanaActual(): Promise<ISemanaActual> {
  try {
    const { data } = await commonService.getCurrentDate(useStore().gerenciaSelected)
    return validarSemanaActual(data)
  } catch {
    throw new Error(MSG_SEMANA_NO_DISPONIBLE)
  }
}
