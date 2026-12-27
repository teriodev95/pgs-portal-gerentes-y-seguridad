import { ref, computed } from 'vue'
import { useStore } from '@/shared/stores'
import { useNotification } from '@/shared/composables/useNotification'
import { MSG_SEMANA_NO_DISPONIBLE } from '@/shared/services/semana-validacion'
import {
  aFecha,
  getSemanaAnterior,
  getSemanaSiguiente,
  sumarDias,
  type ISemana
} from '@/shared/services/semana-calendario'
import { adelantaReporteDeJueves } from '../helpers/reporte-festivo'

export interface BusinessDay {
  key: string
  label: string
  shortLabel: string
}

// Semana de negocio: Miércoles a Martes
const BUSINESS_DAYS: BusinessDay[] = [
  { key: 'miercoles', label: 'Miércoles', shortLabel: 'Mi' },
  { key: 'jueves', label: 'Jueves', shortLabel: 'Ju' },
  { key: 'viernes', label: 'Viernes', shortLabel: 'Vi' },
  { key: 'sabado', label: 'Sábado', shortLabel: 'Sa' },
  { key: 'domingo', label: 'Domingo', shortLabel: 'Do' },
  { key: 'lunes', label: 'Lunes', shortLabel: 'Lu' },
  { key: 'martes', label: 'Martes', shortLabel: 'Ma' }
]

/** Sin reporte propio: el miércoles abre la semana y lo del sábado y domingo va en el del lunes. */
const SIN_REPORTE = ['miercoles', 'domingo']

// Compartido entre la pantalla y el selector
const selectedDayKey = ref<string | null>(null)

/** La semana elegida es `$store.currentDate`; sus fechas salen de la tabla `calendario`. */
export function useWeekDaySelector() {
  const $store = useStore()
  const { showError } = useNotification()

  const selectedWeek = computed(() => $store.currentDate.week)
  const canGoPrev = computed(() => !!$store.currentDate.desde)
  /** No se permite ir más allá de la semana en curso. */
  const canGoNext = computed(
    () => !!$store.currentDate.hasta && aFecha(new Date()) > $store.currentDate.hasta
  )

  function getDate(day: BusinessDay): Date {
    return sumarDias($store.currentDate.desde, BUSINESS_DAYS.findIndex((d) => d.key === day.key))
  }

  /**
   * Verifica si un día es seleccionable.
   * - Miércoles y domingo no tienen reporte (siempre deshabilitados)
   * - Los demás días se habilitan cuando el día ya llegó (hoy o antes)
   */
  function isDaySelectable(day: BusinessDay): boolean {
    if (SIN_REPORTE.includes(day.key) || !$store.currentDate.desde) return false

    const today = new Date()
    if (day.key === 'jueves' && adelantaReporteDeJueves(today)) today.setDate(today.getDate() + 1)

    return today >= getDate(day)
  }

  async function goTo(getSemana: (semana: ISemana) => Promise<ISemana>): Promise<void> {
    try {
      $store.currentDate = await getSemana($store.currentDate)
      selectedDayKey.value = null
    } catch {
      showError(MSG_SEMANA_NO_DISPONIBLE)
    }
  }

  async function prevWeek(): Promise<void> {
    if (canGoPrev.value) await goTo(getSemanaAnterior)
  }

  async function nextWeek(): Promise<void> {
    if (canGoNext.value) await goTo(getSemanaSiguiente)
  }

  function selectDay(day: BusinessDay): void {
    if (!isDaySelectable(day)) return
    selectedDayKey.value = day.key
  }

  const selectedDay = computed(
    () => BUSINESS_DAYS.find((d) => d.key === selectedDayKey.value) ?? null
  )

  /** Nombre del día en español (mayúsculas) para el API. */
  const selectedDaySpanish = computed(() => selectedDay.value?.label.toUpperCase() ?? '')

  /** Fecha real del día seleccionado dentro de la semana elegida (para el texto al compartir). */
  const selectedDate = computed(() => (selectedDay.value ? getDate(selectedDay.value) : null))

  return {
    days: BUSINESS_DAYS,
    selectedWeek,
    selectedDayKey,
    selectedDaySpanish,
    selectedDate,
    canGoPrev,
    canGoNext,
    isDaySelectable,
    nextWeek,
    prevWeek,
    selectDay
  }
}
