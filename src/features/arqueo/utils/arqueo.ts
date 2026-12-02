import type { Denomination } from '@/features/tabulator/constants/denominations'
import { toCurrency } from '@/shared/utils'
import type { Arqueo, Denominaciones, PartidaDesglose } from '../types/arqueo.types'

export type EstadoArqueo = 'correcto' | 'sobrante' | 'faltante'

export interface Evaluacion {
  estado: EstadoArqueo
  /** contado − esperado, en pesos con centavos exactos. */
  diferencia: number
  /** «Correcto», «Sobrante $X» o «Faltante $X». */
  texto: string
}

/** Misma regla que Elysia: faltante es diferencia < 0. Se compara en centavos para no arrastrar flotantes. */
export function evaluar(esperado: number, contado: number): Evaluacion {
  const centavos = Math.round(contado * 100) - Math.round(esperado * 100)
  const diferencia = centavos / 100
  if (centavos === 0) return { estado: 'correcto', diferencia, texto: 'Correcto' }
  return centavos > 0
    ? { estado: 'sobrante', diferencia, texto: `Sobrante ${toCurrency(diferencia)}` }
    : { estado: 'faltante', diferencia, texto: `Faltante ${toCurrency(-diferencia)}` }
}

/**
 * El tabulador separa billete y moneda de $20; el arqueo los guarda por valor,
 * así que se suman en la misma llave.
 */
export function aDenominaciones(conteo: Pick<Denomination, 'value' | 'quantity'>[]): Denominaciones {
  return conteo.reduce<Denominaciones>((mapa, { value, quantity }) => {
    mapa[String(value)] = (mapa[String(value)] ?? 0) + quantity
    return mapa
  }, {})
}

/** Texto de un renglón del desglose, venga de ventas, asignaciones, gastos u otros. */
export function conceptoDe(partida: PartidaDesglose): string {
  return (
    partida.cliente ??
    partida.concepto ??
    partida.rubro ??
    ([partida.agencia, partida.agente].filter(Boolean).join(' · ') || 'Sin concepto')
  )
}

/** «Gerente GERDC100» o «Agente AGDC102»: a quién se arqueó, en una línea. */
export function objetivoDe(arqueo: Pick<Arqueo, 'tipo' | 'gerencia' | 'agencia'>): string {
  return arqueo.tipo === 'gerente' ? `Gerente ${arqueo.gerencia}` : `Agente ${arqueo.agencia ?? arqueo.gerencia}`
}

/** Colores del estado; siempre acompañan al texto, nunca lo sustituyen. */
export const TONO_ESTADO: Record<EstadoArqueo, string> = {
  correcto: 'bg-green-50 text-green-800 border-green-300',
  sobrante: 'bg-amber-50 text-amber-900 border-amber-300',
  faltante: 'bg-red-50 text-red-800 border-red-300'
}
