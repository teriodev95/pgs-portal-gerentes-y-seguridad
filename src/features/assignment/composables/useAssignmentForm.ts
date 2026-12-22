// composables/useAssignmentForm.ts
import { computed, ref } from 'vue';
import { useStore } from '@/shared/stores';
import { commonService } from '@/shared/services/modules';
import { assignmentService } from '../services/assignment.service';
import type { ICreateAssignment, IUserVerificationPin } from '@/features/assignment/types';
import { ASSIGNMENT_ERROR_MESSAGES } from '../constants';
import { useNotification } from '@/shared/composables/useNotification';

type ValidationStatus = 'default' | 'success' | 'error';

export function useAssignmentForm() {
  // Services
  const $store = useStore();
  const { showError } = useNotification();

  // State - Users
  const senderUser = ref<IUserVerificationPin>();
  const recipientUser = ref<IUserVerificationPin>();

  // State - Validation
  const senderStatus = ref<ValidationStatus>('default');
  const recipientStatus = ref<ValidationStatus>('default');
  const senderErrorMessage = ref('');
  const recipientErrorMessage = ref('');
  const isVerifyingSenderPin = ref(false);
  const isVerifyingRecipientPin = ref(false);

  // State - Form
  const amount = ref(0);
  const selectedManagementSender = ref('');
  const selectedManagementRecipient = ref('');
  const inputSenderPin = ref('');
  const inputRecipientPin = ref('');
  const isCreatingAssignment = ref(false);
  const impactOnClosure = ref<boolean | null>(null);

  // Refs para componentes
  const vueSlideUnlockRef = ref();

  // Computed properties
  const hasSenderMultipleManagements = computed<boolean>(
    () => (senderUser.value?.gerenciasACargo?.length ?? 0) > 1
  );

  const hasRecipientMultipleManagements = computed<boolean>(
    () => (recipientUser.value?.gerenciasACargo?.length ?? 0) > 1
  );

  const senderSelectorText = computed(() => {
    if (!senderUser.value) return '';

    const hasMultiple = hasSenderMultipleManagements.value;
    const name = senderUser.value.nombre;

    return `${name} tiene ${hasMultiple ? 'más de' : ''} una gerencia asignada. ${
      hasMultiple ? 'Selecciona la gerencia con la que estás entregando la asignación.' : ''
    }`;
  });

  const recipientSelectorText = computed(() => {
    if (!recipientUser.value) return '';

    const hasMultiple = hasRecipientMultipleManagements.value;
    const name = recipientUser.value.nombre;

    return `${name} tiene ${hasMultiple ? 'más de' : ''} una gerencia asignada. ${
      hasMultiple ? 'Selecciona la gerencia con la que estás entregando la asignación.' : ''
    }`;
  });

  const shouldShowImpactSelector = computed<boolean>(
    () => senderUser.value?.tipo === 'Seguridad' && recipientUser.value?.tipo === 'Gerente'
  );

  /**
   * A qué gerencia va a entrar el dinero, para mostrarlo antes de guardar.
   *
   * La decisión la toma el backend (FAX, resolver_gerencia_recibe): un auditor
   * o un regional que cubre una gerencia sólo carga a ella lo que viene de un
   * agente de esa misma gerencia o de administración. Lo que recoge de otro
   * gerente o de otro auditor lo recoge COMO AUDITOR y no toca ese cierre.
   *
   * Aquí se repite el criterio únicamente para que quien captura vea la
   * consecuencia; la fuente de verdad sigue siendo el backend.
   */
  const ADMINISTRACION = ['Administrativo', 'CallCenter', 'Oficina', 'Sistemas', 'Jefe de Admin'];

  const recibeComoAuditor = computed<boolean>(() => {
    const receptor = recipientUser.value;
    const emisor = senderUser.value;
    if (!receptor || !emisor) return false;
    if (!['Seguridad', 'Regional'].includes(receptor.tipo)) return false;
    if (!receptor.gerenciasACargo?.length) return false;
    if (ADMINISTRACION.includes(emisor.tipo)) return false;
    return !(emisor.tipo === 'Agente' && emisor.gerencia === selectedManagementRecipient.value);
  });

  const isSlideUnlockDisabled = computed(() => {
    const basicValidation = senderStatus.value !== 'success' ||
      recipientStatus.value !== 'success' ||
      amount.value <= 0;

    const senderManagementValidation = hasSenderMultipleManagements.value &&
      !selectedManagementSender.value;

    const recipientManagementValidation = hasRecipientMultipleManagements.value &&
      !selectedManagementRecipient.value;

    const impactSelectorValidation = shouldShowImpactSelector.value &&
      impactOnClosure.value === null;

    return basicValidation || senderManagementValidation || recipientManagementValidation || impactSelectorValidation;
  });

  // PIN Validation Methods
  const validateSenderPin = async () => {
    if (!inputSenderPin.value.trim()) {
      senderStatus.value = 'error';
      senderErrorMessage.value = ASSIGNMENT_ERROR_MESSAGES.PIN_REQUIRED;
      return;
    }

    try {
      isVerifyingSenderPin.value = true;
      const response = await assignmentService.verificationByPin(inputSenderPin.value);

      if (response.status !== 200) {
        senderStatus.value = 'error';
        senderErrorMessage.value = ASSIGNMENT_ERROR_MESSAGES.PIN_INCORRECT;
        return;
      }

      senderUser.value = response.data;
      senderStatus.value = 'success';
      senderErrorMessage.value = '';
    } catch (error) {
      senderStatus.value = 'error';
      senderErrorMessage.value = 'Error al validar PIN';
      showError('Error al validar PIN del remitente');
    } finally {
      isVerifyingSenderPin.value = false;
    }
  };

  const validateRecipientPin = async () => {
    if (!inputRecipientPin.value.trim()) {
      recipientStatus.value = 'error';
      recipientErrorMessage.value = ASSIGNMENT_ERROR_MESSAGES.PIN_REQUIRED;
      return;
    }

    try {
      isVerifyingRecipientPin.value = true;
      const response = await assignmentService.verificationByPin(inputRecipientPin.value);

      if (response.status !== 200) {
        recipientStatus.value = 'error';
        recipientErrorMessage.value = ASSIGNMENT_ERROR_MESSAGES.PIN_INCORRECT;
        return;
      }

      recipientUser.value = response.data;

      // Validar que no sea un agente
      if (recipientUser.value.tipo === 'Agente') {
        recipientStatus.value = 'error';
        recipientErrorMessage.value = ASSIGNMENT_ERROR_MESSAGES.AGENT_CANNOT_RECEIVE;
        return;
      }

      recipientStatus.value = 'success';
      recipientErrorMessage.value = '';
    } catch (error) {
      recipientStatus.value = 'error';
      recipientErrorMessage.value = 'Error al validar PIN';
      showError('Error al validar PIN del destinatario');
    } finally {
      isVerifyingRecipientPin.value = false;
    }
  };

  const resetSenderValidation = () => {
    senderStatus.value = 'default';
    senderErrorMessage.value = '';
    senderUser.value = undefined;
    inputSenderPin.value = '';
  };

  const resetRecipientValidation = () => {
    recipientStatus.value = 'default';
    recipientErrorMessage.value = '';
    recipientUser.value = undefined;
    inputRecipientPin.value = '';
  };

  const resetValues = () => {
    amount.value = 0;
    isCreatingAssignment.value = false;
    selectedManagementRecipient.value = '';
    selectedManagementSender.value = '';
    impactOnClosure.value = null;
    resetSenderValidation();
    resetRecipientValidation();
  };

  // Semana del calendario: con cobranza anticipada, la base pasa a la siguiente solo lo que entrega un agente.
  const createAssignmentData = async (): Promise<ICreateAssignment> => {
    const { data: hoy } = await commonService.getCurrentDate();
    const assignmentId = window.crypto.randomUUID();

    return {
      anio: hoy.anio,
      gerenciaEntrega: senderUser.value?.gerenciasACargo.length ? selectedManagementSender.value : '',
      gerenciaRecibe: recipientUser.value?.gerenciasACargo.length ? selectedManagementRecipient.value : '',
      monto: amount.value,
      quienEntrego: senderUser.value?.usuarioid || 0,
      quienRecibio: recipientUser.value?.usuarioid || 0,
      semana: hoy.semana,
      log: undefined,
      id: assignmentId,
      impactaDetalleCierre: shouldShowImpactSelector.value ? impactOnClosure.value ?? undefined : undefined,
    };
  };

  const handleCompletion = async () => {
    try {
      isCreatingAssignment.value = true;

      const assignment = await createAssignmentData();
      console.log('Asignación a crear:', assignment);

      await assignmentService.createAssignment(assignment);
      vueSlideUnlockRef.value.reset();
      resetValues();
    } catch (error) {
      console.error('Error creating assignment:', error);
      showError('Error al crear la asignación');
    } finally {
      isCreatingAssignment.value = false;
    }
  };

  return {
    // State - Users
    senderUser,
    recipientUser,

    // State - Validation
    senderStatus,
    recipientStatus,
    senderErrorMessage,
    recipientErrorMessage,
    isVerifyingSenderPin,
    isVerifyingRecipientPin,

    // State - Form
    amount,
    selectedManagementSender,
    selectedManagementRecipient,
    inputSenderPin,
    inputRecipientPin,
    isCreatingAssignment,
    impactOnClosure,

    // Refs
    vueSlideUnlockRef,

    // Computed
    hasSenderMultipleManagements,
    hasRecipientMultipleManagements,
    senderSelectorText,
    recipientSelectorText,
    isSlideUnlockDisabled,
    shouldShowImpactSelector,
    recibeComoAuditor,

    // Methods - Validation
    validateSenderPin,
    validateRecipientPin,
    resetSenderValidation,
    resetRecipientValidation,

    // Methods - Form
    resetValues,
    handleCompletion,
  };
}