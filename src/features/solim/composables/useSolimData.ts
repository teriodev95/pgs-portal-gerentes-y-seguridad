import { computed, onBeforeMount, ref } from 'vue'
import { solimService } from '../services/solim.service'
import { useNotification } from '@/shared/composables/useNotification'
import type {
  ApprovalType,
  ApprovalDialogForm,
  RevisionApproval,
  Solicitud,
  SolimRole,
  Suplencia,
  TablaCargosOption,
  UpdateCheckPayload
} from '../types'
import { useStore } from '@/shared/stores'
import { commonService } from '@/shared/services/modules'
import { MSG_SEMANA_NO_DISPONIBLE } from '@/shared/services/semana-validacion'
import {
  aSemana,
  getSemanaAnterior,
  getSemanaSiguiente,
  type ISemana
} from '@/shared/services/semana-calendario'
import type { IAgencyBasicInfo } from '@/interfaces'
import { APPROVAL_LABELS, getPendingReviews, suplenciaFor, suplenciaNote } from '../constants/approvals'
import { FIRMA_EN_CORRECCION } from '../constants/solicitudCopy'

/** Elysia responde 409 a una firma cuando la solicitud está en corrección (único 409 de ese endpoint). */
const isConflictoPorCorreccion = (error: unknown): boolean =>
  (error as { response?: { status?: number } })?.response?.status === 409

const ROLE_MAP: Record<string, SolimRole> = {
  gerente: 'gerente',
  regional: 'regional',
  seguridad: 'seguridad'
}

const numberFromInput = (value: string): number | null => {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

const stringFromInput = (value: string): string | undefined => {
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

export function useSolimData() {
  const $store = useStore()
  const { showError, showSuccess, showWarning } = useNotification()

  const loanRequests = ref<Solicitud[]>([])
  const selectedLoanRequest = ref<Solicitud | null>(null)
  const tablaCargosOptions = ref<TablaCargosOption[]>([])
  const selectedAgency = ref<string>('all')
  // Gerencia de la lista: la del menú, salvo que el usuario vea otra que suple. No toca el menú global.
  const gerenciaOverride = ref<string>()
  const gerencia = computed(() => gerenciaOverride.value ?? $store.gerenciaSelected)
  const suplencias = ref<Suplencia[]>([])
  const semana = ref<ISemana>({ ...$store.currentDate })
  const selectedWeek = computed(() => semana.value.week)
  const canGoPrevWeek = computed(() => !!semana.value.desde)
  /** Hasta la siguiente a la actual: ahí cuentan las solicitudes capturadas de sábado a martes. */
  const canGoNextWeek = computed(
    () => !!semana.value.hasta && semana.value.hasta <= $store.currentDate.hasta
  )
  const isLoadingLoanRequests = ref(false)
  const isLoadingSelectedLoanRequest = ref(false)
  const isProcessingAction = ref(false)

  const currentApprovalType = computed<ApprovalType>(() => {
    const role = ($store.user?.tipo ?? '').trim().toLowerCase()
    return ROLE_MAP[role] ?? 'gerente'
  })

  const currentRoleLabel = computed(() => APPROVAL_LABELS[currentApprovalType.value])

  const signerName = computed(() =>
    [$store.user?.nombre, $store.user?.apellidoPaterno, $store.user?.apellidoMaterno].filter(Boolean).join(' ').trim()
  )

  const filteredLoanRequests = computed(() => loanRequests.value)

  const hasLoanRequests = computed(() => filteredLoanRequests.value.length > 0)
  const loanRequestsCount = computed(() => filteredLoanRequests.value.length)
  // Las agencias del store son de la gerencia del menú; en otra gerencia solo queda "Todas".
  const availableAgencies = computed<IAgencyBasicInfo[]>(() => {
    if (gerenciaOverride.value) return []
    const seen = new Set<string>()
    return ($store.agencies ?? []).filter((agency) => {
      if (!agency?.agencia || seen.has(agency.agencia)) {
        return false
      }
      seen.add(agency.agencia)
      return true
    })
  })
  const currentApproval = computed<RevisionApproval | null>(() => {
    if (!selectedLoanRequest.value) {
      return null
    }

    const approvals =
      selectedLoanRequest.value.revision_aprobaciones ??
      selectedLoanRequest.value.revision?.aprobaciones ??
      []

    return (
      approvals.find((approval) => approval.tipo === currentApprovalType.value) ??
      null
    )
  })

  const canApproveSelected = computed(() => {
    const request = selectedLoanRequest.value
    if (!request) return false
    const requirements = request.approval_requirements ?? request.revision?.approval_requirements
    return (
      Boolean(currentApproval.value?.requerido) ||
      Boolean(requirements?.[currentApprovalType.value]) ||
      getPendingReviews(request, currentApprovalType.value, suplencias.value).length > 0
    )
  })

  async function fetchLoanRequests(): Promise<void> {
    try {
      isLoadingLoanRequests.value = true
      const response = await solimService.getLoanApplications({
        year: semana.value.year,
        managment: gerencia.value,
        week: semana.value.week,
        agency: selectedAgency.value !== 'all' ? selectedAgency.value : undefined
      })
      
      if (response.data?.success) {
        loanRequests.value = response.data.data ?? []
      }
    } catch (error) {
      showError('Error al cargar las solicitudes de préstamo')
    } finally {
      isLoadingLoanRequests.value = false
    }
  }

  async function fetchTablaCargosOptions(): Promise<void> {
    try {
      const response = await solimService.getTablaCargos()
      if (response.data?.success) {
        tablaCargosOptions.value = response.data.data ?? []
      }
    } catch (error) {
      showError('Error al cargar la tabla de cargos')
    }
  }

  // Sin suplencias la pantalla queda como siempre, así que un error aquí no se avisa.
  async function fetchSuplencias(): Promise<void> {
    try {
      const response = await solimService.getSuplencias()
      suplencias.value = response.data?.success ? response.data.data : []
    } catch {
      suplencias.value = []
    }
  }

  async function fetchLoanRequestDetail(id: string): Promise<void> {
    try {
      isLoadingSelectedLoanRequest.value = true
      const response = await solimService.getLoanApplicationDetail(id)
      if (response.data?.success) {
        selectedLoanRequest.value = response.data.data
      }
    } catch (error) {
      showError('Error al cargar los detalles de la solicitud de préstamo')
    } finally {
      isLoadingSelectedLoanRequest.value = false
    }
  }

  function findRequest(id: string): Solicitud | null {
    return (selectedLoanRequest.value?.id === id
      ? selectedLoanRequest.value
      : loanRequests.value.find((item) => item.id === id)) ?? null
  }

  /** Notas de la firma. Si el check se firma por una suplencia, la constancia va primero y no se puede borrar. */
  function signatureNotes(id: string, tipo: ApprovalType, comentario: string): string | undefined {
    const request = findRequest(id)
    const suplencia = request ? suplenciaFor(request, tipo, suplencias.value) : undefined
    return [suplencia && suplenciaNote(signerName.value, suplencia), comentario.trim()].filter(Boolean).join(' ') || undefined
  }

  function buildDecisionPayload(loanApprovalForm: ApprovalDialogForm) {
    if (loanApprovalForm.decision !== 'aprobado_con_ajuste') {
      return null
    }

    return {
      ...(loanApprovalForm.comentario.trim()
        ? { motivo: loanApprovalForm.comentario.trim() }
        : {}),
      ...(numberFromInput(loanApprovalForm.montoAutorizado) != null
        ? { monto_autorizado: numberFromInput(loanApprovalForm.montoAutorizado) }
        : {}),
      ...(numberFromInput(loanApprovalForm.incrementoAutorizado) != null
        ? { incremento_autorizado: numberFromInput(loanApprovalForm.incrementoAutorizado) }
        : {}),
      ...(stringFromInput(loanApprovalForm.nivelAutorizado)
        ? { nivel_autorizado: stringFromInput(loanApprovalForm.nivelAutorizado) }
        : {}),
      ...(numberFromInput(loanApprovalForm.plazoAutorizado) != null
        ? { plazo_autorizado: numberFromInput(loanApprovalForm.plazoAutorizado) }
        : {}),
      ...(numberFromInput(loanApprovalForm.tablaCargosIdSugerido) != null
        ? { tabla_cargos_id_sugerido: numberFromInput(loanApprovalForm.tablaCargosIdSugerido) }
        : {})
    }
  }

  async function processLoanRequest(loanApprovalForm: ApprovalDialogForm, id: string, approvalType?: ApprovalType): Promise<void> {
    if (loanApprovalForm.decision === 'rechazado' && !loanApprovalForm.comentario.trim()) {
      showError('Agrega un comentario para justificar el rechazo.')
      return
    }

    if (
      loanApprovalForm.decision === 'aprobado_con_ajuste' &&
      !loanApprovalForm.tablaCargosIdSugerido.trim()
    ) {
      showError('Indica la tabla de cargos sugerida para el ajuste.')
      return
    }

    const decisionPayload = buildDecisionPayload(loanApprovalForm)
    const montoAutorizado = numberFromInput(loanApprovalForm.montoAutorizado)
    const incrementoAutorizado = numberFromInput(loanApprovalForm.incrementoAutorizado)
    const plazoAutorizado = numberFromInput(loanApprovalForm.plazoAutorizado)
    const tablaCargosIdSugerido = numberFromInput(loanApprovalForm.tablaCargosIdSugerido)
    const nivelAutorizado = stringFromInput(loanApprovalForm.nivelAutorizado)

    const tipo = approvalType ?? currentApprovalType.value
    const payload: UpdateCheckPayload = {
      decision: loanApprovalForm.decision,
      userId: String($store.user?.usuarioId ?? $store.user?.usuario ?? ''),
      userName: signerName.value,
      notas: signatureNotes(id, tipo, loanApprovalForm.comentario),
      pinValidado: true
    }

    if (tablaCargosIdSugerido != null) {
      payload.tablaCargosIdSugerido = tablaCargosIdSugerido
    }
    if (montoAutorizado != null) {
      payload.montoAutorizado = montoAutorizado
    }
    if (incrementoAutorizado != null) {
      payload.incrementoAutorizado = incrementoAutorizado
    }
    if (nivelAutorizado) {
      payload.nivelAutorizado = nivelAutorizado
    }
    if (plazoAutorizado != null) {
      payload.plazoAutorizado = plazoAutorizado
    }
    if (decisionPayload) {
      payload.decisionPayload = decisionPayload
    }

    try {
      isProcessingAction.value = true
      await solimService.updateLoanApplicationCheck(id, tipo, payload)
      showSuccess(`Revisión de ${APPROVAL_LABELS[tipo].toLowerCase()} guardada.`)
      await fetchLoanRequests()
      await fetchLoanRequestDetail(id)
    } catch (error) {
      if (isConflictoPorCorreccion(error)) return avisarEnCorreccion(id)
      showError('Error al aprobar la solicitud de préstamo')
      throw error
    } finally {
      isProcessingAction.value = false
    }
  }

  async function saveApproval(loanApprovalForm: ApprovalDialogForm, id: string, approvalType?: ApprovalType): Promise<void> {
    return processLoanRequest(loanApprovalForm, id, approvalType)
  }

  /** Oficina la regresó a corrección con la pantalla abierta: se explica y se recarga, que ya no ofrece firmar. */
  async function avisarEnCorreccion(id: string): Promise<void> {
    showWarning(`Está en corrección. ${FIRMA_EN_CORRECCION}.`)
    await fetchLoanRequests()
    await fetchLoanRequestDetail(id)
  }

  async function saveGarantiasCheck(id: string, payload: { decision: 'aprobado' | 'rechazado'; comentario: string }): Promise<void> {
    try {
      isProcessingAction.value = true
      await solimService.updateLoanApplicationCheck(id, 'garantias', {
        decision: payload.decision,
        userId: String($store.user?.usuarioId ?? $store.user?.usuario ?? ''),
        userName: signerName.value,
        notas: signatureNotes(id, 'garantias', payload.comentario),
        pinValidado: true
      })
      showSuccess('Validación de garantías guardada.')
      await fetchLoanRequests()
      await fetchLoanRequestDetail(id)
    } catch (error) {
      if (isConflictoPorCorreccion(error)) return avisarEnCorreccion(id)
      showError('Error al guardar la validación de garantías')
      throw error
    } finally {
      isProcessingAction.value = false
    }
  }

  async function selectLoanRequest(id: string): Promise<void> {
    await fetchLoanRequestDetail(id)
  }

  function clearSelectedLoanRequest(): void {
    selectedLoanRequest.value = null
  }

  // La precarga del tablero se corta cuando el usuario no tiene gerencias propias (p. ej. un seguridad
  // sin asignar que suple a alguien): sin semana ni gerencia, la lista abre en la que suple.
  async function prepareWithoutGerencia(): Promise<void> {
    if (!$store.currentDate.week) {
      const { data } = await commonService.getCurrentDate()
      $store.currentDate = aSemana(data)
      semana.value = aSemana(data)
    }
    gerenciaOverride.value = suplencias.value[0]?.gerencias[0]
  }

  onBeforeMount(async () => {
    if ($store.agencySelected) {
      selectedAgency.value = $store.agencySelected
    }
    const suplenciasLoaded = fetchSuplencias()
    if (!$store.gerenciaSelected) {
      await suplenciasLoaded
      if (suplencias.value.length) await prepareWithoutGerencia()
    }
    await Promise.all([suplenciasLoaded, fetchLoanRequests(), fetchTablaCargosOptions()])
  })

  /** Cambia la lista a otra gerencia (la que suple o la propia) sin tocar el menú global. */
  async function setGerencia(next: string): Promise<void> {
    gerenciaOverride.value = next === $store.gerenciaSelected ? undefined : next
    selectedAgency.value = 'all'
    clearSelectedLoanRequest()
    await fetchLoanRequests()
  }

  async function setSelectedAgency(agency: string): Promise<void> {
    selectedAgency.value = agency
    clearSelectedLoanRequest()
    await fetchLoanRequests()
  }

  async function goToWeek(getSemana: (semana: ISemana) => Promise<ISemana>): Promise<void> {
    try {
      semana.value = await getSemana(semana.value)
    } catch {
      showError(MSG_SEMANA_NO_DISPONIBLE)
      return
    }
    clearSelectedLoanRequest()
    await fetchLoanRequests()
  }

  async function goToPrevWeek(): Promise<void> {
    if (canGoPrevWeek.value) await goToWeek(getSemanaAnterior)
  }

  async function goToNextWeek(): Promise<void> {
    if (canGoNextWeek.value) await goToWeek(getSemanaSiguiente)
  }

  return {
    loanRequests: filteredLoanRequests,
    selectedLoanRequest,
    tablaCargosOptions,
    selectedAgency,
    selectedWeek,
    canGoPrevWeek,
    canGoNextWeek,
    gerencia,
    suplencias,
    isLoadingLoanRequests,
    isLoadingSelectedLoanRequest,
    isProcessingAction,
    hasLoanRequests,
    loanRequestsCount,
    currentApproval,
    currentApprovalType,
    currentRoleLabel,
    canApproveSelected,
    availableAgencies,
    fetchLoanRequests,
    fetchTablaCargosOptions,
    setSelectedAgency,
    goToPrevWeek,
    goToNextWeek,
    setGerencia,
    saveApproval,
    saveGarantiasCheck,
    selectLoanRequest,
    clearSelectedLoanRequest
  }
}
