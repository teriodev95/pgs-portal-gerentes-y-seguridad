import { commonService } from '@/shared/services/modules'

/** Semana de Xpress (miércoles a martes) como está en la tabla `calendario`; fechas `YYYY-MM-DD`. */
export interface ISemana {
  year: number
  week: number
  desde: string
  hasta: string
}

interface IPeriodo {
  semana: number
  anio: number
  desde: string
  hasta: string
}

export const aSemana = ({ semana, anio, desde, hasta }: IPeriodo): ISemana => ({
  week: semana,
  year: anio,
  desde,
  hasta
})

/** `2026-12-30` más `dias`, a la medianoche local. */
export function sumarDias(fecha: string, dias: number): Date {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia + dias)
}

/** Fecha local como `YYYY-MM-DD`. */
export function aFecha(date: Date): string {
  const mes = String(date.getMonth() + 1).padStart(2, '0')
  const dia = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mes}-${dia}`
}

async function getSemanaDe(date: Date): Promise<ISemana> {
  const { data } = await commonService.getSemanaDeFecha(aFecha(date))
  return aSemana(data)
}

// La semana vecina se pide por fecha: sumar o restar 1 al número falla en el cambio de año.
export const getSemanaAnterior = (semana: ISemana) => getSemanaDe(sumarDias(semana.desde, -1))
export const getSemanaSiguiente = (semana: ISemana) => getSemanaDe(sumarDias(semana.hasta, 1))
