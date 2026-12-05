import { createApiClientFromPreset } from '@/shared/services/core'
import type { Arqueo, NuevoArqueo, ObjetivoArqueo, PreviaArqueo } from '../types/arqueo.types'

interface ApiEnvelope<T> {
  success: boolean
  data: T
}

/** DECIMAL llega como texto según el driver; los montos del arqueo se usan como número. */
const conMontos = (arqueo: Arqueo): Arqueo => ({
  ...arqueo,
  esperado: Number(arqueo.esperado),
  contado: Number(arqueo.contado),
  diferencia: Number(arqueo.diferencia)
})

/**
 * Arqueos de Seguridad (xpress-elysia, prefijo `/arqueos`). El preset `elysia` manda el
 * Bearer de la sesión: el auditor del arqueo es ese usuario. Los errores los muestra cada
 * pantalla en su lugar, con el mensaje del servidor.
 */
class ArqueoService {
  private apiClient = createApiClientFromPreset('elysia')
  private readonly base = '/arqueos'

  /** Esperado en vivo, su desglose y a quién se arquea. */
  async getPrevia(objetivo: ObjetivoArqueo): Promise<PreviaArqueo> {
    const { data } = await this.apiClient.get<ApiEnvelope<PreviaArqueo>>(`${this.base}/previa`, {
      params: objetivo
    })
    return { ...data.data, esperado: Number(data.data.esperado) }
  }

  /** Termina el arqueo: Elysia valida los dos PIN, recalcula el flujo en ese instante y guarda. */
  async crear(arqueo: NuevoArqueo): Promise<Arqueo> {
    const { data } = await this.apiClient.post<ApiEnvelope<Arqueo>>(this.base, arqueo)
    return conMontos(data.data)
  }

  /** Sin año ni semana, Elysia devuelve el historial: lo más reciente primero, hasta su tope. */
  async listar(filtro: { auditor: number; anio?: number; semana?: number }): Promise<Arqueo[]> {
    const { data } = await this.apiClient.get<ApiEnvelope<Arqueo[]>>(this.base, { params: filtro })
    return data.data.map(conMontos)
  }

  async obtener(id: number): Promise<Arqueo> {
    const { data } = await this.apiClient.get<ApiEnvelope<Arqueo>>(`${this.base}/${id}`)
    return conMontos(data.data)
  }

  /** PNG del arqueo; Elysia lo pide a img-reportes, así que puede tardar más que una consulta. */
  async getImagen(id: number): Promise<Blob> {
    const { data } = await this.apiClient.get<Blob>(`${this.base}/${id}/imagen`, {
      params: { formato: 'png' },
      responseType: 'blob',
      timeout: 60000
    })
    return data
  }
}

export const arqueoService = new ArqueoService()

/** Mensaje del servidor para mostrarlo tal cual; si no hay, el de respaldo. */
export function mensajeDe(error: unknown, respaldo: string): string {
  const data = (error as { response?: { data?: { error?: string; message?: string } } })?.response?.data
  return data?.error || data?.message || respaldo
}
