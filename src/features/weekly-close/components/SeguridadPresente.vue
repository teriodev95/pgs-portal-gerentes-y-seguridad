<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PinField from '@/shared/components/forms/PinField.vue'
import type { AuditorCierre, FirmaSeguridad } from '../types'

// Paso opcional de la firma del cierre: el auditor que está presente elige su nombre y
// teclea su PIN. El PIN no se comprueba aquí; viaja con el cierre y lo valida Elysia.
const props = defineProps<{
  auditores: AuditorCierre[]
  /** Auditor ya elegido, para no perderlo si el servidor rechazó el PIN. */
  elegido?: AuditorCierre | null
  /** Rechazo del servidor (PIN incorrecto) tras intentar el cierre. */
  error?: string | null
}>()

const emit = defineEmits<{
  (e: 'confirmar', firma: FirmaSeguridad): void
  (e: 'omitir'): void
}>()

const auditorId = ref<number | null>(props.elegido?.id ?? (props.auditores.length === 1 ? props.auditores[0].id : null))
const pin = ref('')
// El rechazo deja de mostrarse en cuanto vuelven a teclear.
const errorVisible = ref(props.error ?? null)
watch(pin, () => (errorVisible.value = null))

const auditor = computed(() => props.auditores.find((a) => a.id === auditorId.value))
const listo = computed(() => Boolean(auditor.value) && pin.value.length >= 4)

const confirmar = () => {
  if (!auditor.value || !listo.value) return
  emit('confirmar', { auditor: auditor.value, pin: pin.value })
}
</script>

<template>
  <section class="space-y-5 rounded-lg border bg-white p-4" aria-labelledby="seguridad-presente-titulo">
    <header class="space-y-1">
      <h2 id="seguridad-presente-titulo" class="text-lg font-bold leading-6 text-slate-900">Seguridad presente</h2>
      <p class="text-sm text-slate-600">
        Si eres el auditor que supervisa este cierre, elige tu nombre y firma con tu PIN personal.
        El PIN se valida al realizar el cierre.
      </p>
    </header>

    <fieldset class="space-y-2">
      <legend class="text-sm font-medium text-slate-900">¿Quién supervisa?</legend>
      <label
        v-for="a in auditores"
        :key="a.id"
        class="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors"
        :class="auditorId === a.id ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-white'"
      >
        <input v-model="auditorId" type="radio" name="auditor" :value="a.id" class="h-4 w-4 text-blue-700 focus:ring-blue-600" />
        <span class="min-w-0">
          <span class="block truncate text-sm font-medium text-slate-900">{{ a.nombre }}</span>
          <span class="block text-xs text-slate-500">{{ a.puesto }} · {{ a.usuario }}</span>
        </span>
      </label>
    </fieldset>

    <PinField
      id="pin-seguridad"
      v-model="pin"
      label="PIN del auditor"
      :hint="auditor ? `PIN personal de ${auditor.nombre}` : 'Primero elige tu nombre'"
      :disabled="!auditor"
      :error="errorVisible ?? undefined"
    />

    <div class="space-y-2">
      <button type="button" class="btn-primary w-full disabled:opacity-50" :disabled="!listo" @click="confirmar">
        Firmar como Seguridad
      </button>
      <button type="button" class="btn-primary-outline w-full" @click="emit('omitir')">
        Continuar sin auditor
      </button>
      <p class="text-center text-xs text-slate-500">
        Al firmar vuelves al cierre; la firma se guarda cuando el gerente lo realiza.
      </p>
    </div>
  </section>
</template>
