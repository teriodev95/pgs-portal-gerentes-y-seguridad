// Espejo del contrato de Elysia `/api/arqueos` (SOLIM/notes/seguridad-arqueos/contrato.md).

export type TipoArqueo = 'gerente' | 'agente'

export interface PersonaArqueo {
  id: number
  usuario: string
  nombre: string
  rol?: string
}

/** Renglón de una sección del desglose; cada sección nombra su concepto con un campo distinto. */
export interface PartidaDesglose {
  cliente?: string
  folio?: string
  agencia?: string
  agente?: string
  concepto?: string
  rubro?: string
  monto: number
  /** Solo en «Cobranza de la semana» del agente: cada cliente cobrado y, si no cuadra, «Sin desglose». */
  detalle?: PartidaDesglose[]
}

export interface LadoDesglose {
  ventas?: PartidaDesglose[]
  asignaciones?: PartidaDesglose[]
  otros?: PartidaDesglose[]
  gastos?: PartidaDesglose[]
  total: number
}

/** Foto del flujo: en vivo en la previa, congelada al corte en un arqueo guardado. */
export interface DesgloseArqueo {
  sucursal?: string
  gerencia: string
  anio: number
  semana: number
  arqueado?: PersonaArqueo
  auditor?: PersonaArqueo
  ingresos: LadoDesglose
  egresos: LadoDesglose
  esperado: number
}

export interface PreviaArqueo {
  esperado: number
  desglose: DesgloseArqueo
  arqueado: PersonaArqueo
}

/** A quién se arquea: el gerente de la gerencia o el agente de una agencia. */
export interface ObjetivoArqueo {
  gerencia: string
  tipo: TipoArqueo
  agencia?: string
}

/** `{"1000": n, "500": n, ..., "0.5": n}` */
export type Denominaciones = Record<string, number>

export interface NuevoArqueo extends ObjetivoArqueo {
  arqueado_pin: string
  auditor_pin: string
  denominaciones: Denominaciones
  motivo?: string
}

export interface Arqueo {
  id: number
  tipo: TipoArqueo
  gerencia: string
  agencia: string | null
  arqueado_usuario_id: number
  auditor_usuario_id: number
  anio: number
  semana: number
  /** Hora del servidor al terminar (UTC). */
  corte_at: string
  esperado: number
  contado: number
  /** contado − esperado; negativo = faltante. */
  diferencia: number
  motivo: string | null
  denominaciones: Denominaciones
  desglose: DesgloseArqueo
}
