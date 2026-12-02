import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ROUTE_NAME } from '@/router'
import { useStore } from '@/shared/stores'
import { commonService } from '@/shared/services/modules'
import { useDenominationCalculations } from '@/features/tabulator/composables'
import type { IAgencyBasicInfo } from '@/interfaces'
import { arqueoService, mensajeDe } from '../services/arqueo.service'
import type { ObjetivoArqueo, PreviaArqueo, TipoArqueo } from '../types/arqueo.types'
import { aDenominaciones, evaluar } from '../utils/arqueo'

export const PASOS = ['A quién', 'Conteo', 'Firmas'] as const

/**
 * Flujo del arqueo: a quién → conteo contra el esperado en vivo → firmas.
 * El corte lo toma Elysia al terminar; aquí la diferencia es una vista previa.
 * Los PIN viven solo en memoria hasta el envío y los valida el servidor.
 */
export function useArqueo() {
  const router = useRouter()
  const $store = useStore()

  const paso = ref(1)

  // Paso 1: a quién
  const gerencias = computed(() => $store.gerencias)
  const gerencia = ref($store.gerenciaSelected ?? $store.gerencias[0]?.gerencia ?? '')
  const gerente = computed(() => gerencias.value.find((g) => g.gerencia === gerencia.value)?.gerente ?? '')
  const agencias = ref<IAgencyBasicInfo[]>([])
  const cargandoAgencias = ref(false)
  const errorAgencias = ref<string | null>(null)

  async function cargarAgencias() {
    if (!gerencia.value) return
    cargandoAgencias.value = true
    errorAgencias.value = null
    try {
      agencias.value = (await commonService.getAgenciesCopy(gerencia.value)).data
    } catch {
      agencias.value = []
      errorAgencias.value = 'No se pudieron cargar las agencias de la gerencia.'
    } finally {
      cargandoAgencias.value = false
    }
  }
  watch(gerencia, cargarAgencias, { immediate: true })

  // Paso 2: esperado en vivo y conteo
  const objetivo = ref<ObjetivoArqueo | null>(null)
  const previa = ref<PreviaArqueo | null>(null)
  const previaAt = ref<Date | null>(null)
  const cargandoPrevia = ref(false)
  const errorPrevia = ref<string | null>(null)
  const conteo = useDenominationCalculations()

  async function cargarPrevia() {
    if (!objetivo.value) return
    cargandoPrevia.value = true
    errorPrevia.value = null
    try {
      previa.value = await arqueoService.getPrevia(objetivo.value)
      previaAt.value = new Date()
    } catch (error) {
      errorPrevia.value = mensajeDe(error, 'No se pudo calcular el efectivo esperado.')
    } finally {
      cargandoPrevia.value = false
    }
  }

  function elegir(tipo: TipoArqueo, agencia?: string) {
    objetivo.value = { gerencia: gerencia.value, tipo, ...(agencia && { agencia }) }
    previa.value = null
    conteo.clearAllDenominations()
    paso.value = 2
    cargarPrevia()
  }

  const contado = computed(() => conteo.grandTotal.value)
  const evaluacion = computed(() => (previa.value ? evaluar(previa.value.esperado, contado.value) : null))

  // Paso 3: firmas
  const motivo = ref('')
  const arqueadoPin = ref('')
  const auditorPin = ref('')
  const enviando = ref(false)
  const errorEnvio = ref<string | null>(null)

  const motivoObligatorio = computed(() => evaluacion.value?.estado === 'faltante')
  const puedeTerminar = computed(
    () =>
      Boolean(previa.value) &&
      arqueadoPin.value.length >= 4 &&
      auditorPin.value.length >= 4 &&
      (!motivoObligatorio.value || motivo.value.trim().length > 0)
  )

  /** Al pasar a firmas se vuelve a pedir el esperado: lo que se firma es lo más cercano al corte. */
  async function irAFirmas() {
    await cargarPrevia()
    if (!errorPrevia.value) paso.value = 3
  }

  async function terminar() {
    if (!objetivo.value || !puedeTerminar.value || enviando.value) return
    enviando.value = true
    errorEnvio.value = null
    try {
      const arqueo = await arqueoService.crear({
        ...objetivo.value,
        arqueado_pin: arqueadoPin.value,
        auditor_pin: auditorPin.value,
        denominaciones: aDenominaciones(conteo.denominations.value),
        ...(motivo.value.trim() && { motivo: motivo.value.trim() })
      })
      router.replace({ name: ROUTE_NAME.ARQUEO_DETALLE, params: { id: arqueo.id } })
    } catch (error) {
      errorEnvio.value = mensajeDe(error, 'No se pudo guardar el arqueo. Intenta nuevamente.')
      // Los PIN no se conservan tras un rechazo; el esperado pudo moverse (un faltante pide motivo).
      arqueadoPin.value = ''
      auditorPin.value = ''
      await cargarPrevia()
    } finally {
      enviando.value = false
    }
  }

  /** Atrás dentro del flujo; devuelve false cuando ya no hay paso anterior. */
  function retroceder(): boolean {
    if (paso.value === 1 || enviando.value) return paso.value !== 1
    paso.value -= 1
    return true
  }

  return {
    paso,
    gerencias,
    gerencia,
    gerente,
    agencias,
    cargandoAgencias,
    errorAgencias,
    cargarAgencias,
    objetivo,
    previa,
    previaAt,
    cargandoPrevia,
    errorPrevia,
    cargarPrevia,
    elegir,
    conteo,
    contado,
    evaluacion,
    motivo,
    motivoObligatorio,
    arqueadoPin,
    auditorPin,
    enviando,
    errorEnvio,
    puedeTerminar,
    irAFirmas,
    terminar,
    retroceder
  }
}
