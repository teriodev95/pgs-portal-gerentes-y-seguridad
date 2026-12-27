import { afterAll, beforeEach, describe, expect, mock, setSystemTime, test } from 'bun:test'

// Filas reales de `calendario`. 2026 tiene 53 semanas ISO, pero 52 en Xpress.
const CALENDARIO = [
  { semana: 51, anio: 2026, desde: '2026-12-16', hasta: '2026-12-22' },
  { semana: 52, anio: 2026, desde: '2026-12-23', hasta: '2026-12-29' },
  { semana: 1, anio: 2027, desde: '2026-12-30', hasta: '2027-01-05' },
  { semana: 2, anio: 2027, desde: '2027-01-06', hasta: '2027-01-12' },
  { semana: 3, anio: 2027, desde: '2027-01-13', hasta: '2027-01-19' }
]
const semanaDe = (fecha: string) => CALENDARIO.find((s) => s.desde <= fecha && fecha <= s.hasta)

let faxCaido = false
let errores: string[] = []
let pedidas: string[] = []
const VACIA = { week: 0, year: 0, desde: '', hasta: '' }
const $store = {
  currentDate: { ...VACIA },
  gerenciaSelected: 'GERDC100',
  agencySelected: undefined,
  agencies: [],
  user: { tipo: 'Gerente' }
}

mock.module('@/shared/services/modules', () => ({
  commonService: {
    getSemanaDeFecha: async (fecha: string) => {
      const data = semanaDe(fecha)
      if (faxCaido || !data) throw new Error('Network Error')
      return { data }
    }
  }
}))
mock.module('@/shared/stores', () => ({ useStore: () => $store }))
mock.module('@/shared/composables/useNotification', () => ({
  useNotification: () => ({
    showError: (m: string) => errores.push(m),
    showSuccess: () => {},
    showWarning: () => {}
  })
}))
mock.module('@/features/solim/services/solim.service', () => ({
  solimService: {
    getLoanApplications: async ({ year, week }: { year: number; week: number }) => {
      pedidas.push(`S${week}-${year}`)
      return { data: { success: true, data: [] } }
    }
  }
}))

const { aSemana } = await import('@/shared/services/semana-calendario')
const { useWeekDaySelector } = await import('../composables/useWeekDaySelector')
const { useSolimData } = await import('@/features/solim/composables/useSolimData')

function hoyEs(fecha: string, semanaVisible = fecha) {
  setSystemTime(new Date(`${fecha}T09:00:00`))
  $store.currentDate = aSemana(semanaDe(semanaVisible)!)
}
const visible = () => `S${$store.currentDate.week}-${$store.currentDate.year}`
const habilitados = () => {
  const { days, isDaySelectable } = useWeekDaySelector()
  return days.filter(isDaySelectable).map((d) => d.shortLabel).join(' ')
}

beforeEach(() => {
  faxCaido = false
  errores = []
  pedidas = []
})
afterAll(() => setSystemTime())

describe('Reporte Diario en el cambio de año', () => {
  test.each([
    ['2026-12-24', 'Ju'],
    ['2026-12-29', 'Ju Vi Sa Do Lu Ma'],
    ['2026-12-30', 'Ju'], // festivo: el miércoles 30 se envía el de jueves
    ['2026-12-31', 'Ju'],
    ['2027-01-01', 'Ju Vi'],
    ['2027-01-05', 'Ju Vi Sa Do Lu Ma'],
    ['2027-01-06', ''],
    ['2027-01-07', 'Ju']
  ])('%s habilita «%s»', (hoy, dias) => {
    hoyEs(hoy)
    expect(habilitados()).toBe(dias)
  })

  test('la fecha del día elegido es la de la semana de Xpress', () => {
    hoyEs('2026-12-31')
    const selector = useWeekDaySelector()
    selector.selectDay(selector.days[1])
    expect(selector.selectedDate.value).toEqual(new Date(2026, 11, 31))
    expect(selector.selectedDaySpanish.value).toBe('JUEVES')
  })

  test('de la S1-2027 regresa a la S52-2026 y vuelve, sin pasar de la semana en curso', async () => {
    hoyEs('2026-12-31')
    const selector = useWeekDaySelector()
    expect(useWeekDaySelector().canGoNext.value).toBe(false)
    await selector.prevWeek()
    expect(visible()).toBe('S52-2026')
    expect(habilitados()).toBe('Ju Vi Sa Do Lu Ma')
    await useWeekDaySelector().nextWeek()
    expect(visible()).toBe('S1-2027')
    await useWeekDaySelector().nextWeek()
    expect(visible()).toBe('S1-2027')
  })

  test('sin semana cargada no habilita nada; si FAX falla avisa y no cambia de semana', async () => {
    hoyEs('2026-12-31')
    faxCaido = true
    await useWeekDaySelector().prevWeek()
    expect(visible()).toBe('S1-2027')
    expect(errores).toHaveLength(1)

    $store.currentDate = { ...VACIA }
    expect(habilitados()).toBe('')
    expect(useWeekDaySelector().canGoPrev.value).toBe(false)
  })
})

describe('Solicitudes en el cambio de año', () => {
  test('de la S52-2026 la siguiente es la S1-2027, no la 53, y ahí se detiene', async () => {
    hoyEs('2026-12-26')
    const solim = useSolimData()
    await solim.goToNextWeek()
    expect(pedidas).toEqual(['S1-2027'])
    expect(solim.canGoNextWeek.value).toBe(false)
    await solim.goToNextWeek()
    expect(pedidas).toEqual(['S1-2027'])
  })

  test('de la S1-2027 se puede regresar a la S52-2026', async () => {
    hoyEs('2026-12-30')
    const solim = useSolimData()
    await solim.goToPrevWeek()
    await solim.goToPrevWeek()
    expect(pedidas).toEqual(['S52-2026', 'S51-2026'])
  })
})
