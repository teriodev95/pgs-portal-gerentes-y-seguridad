<script setup lang="ts">
// Campo de firma con PIN. El valor solo vive en memoria mientras se captura y se manda
// al servidor, que es quien lo valida: aquí no se compara ni se guarda.
// Es texto enmascarado y no `type="password"` para que el navegador no ofrezca guardarlo.
defineProps<{
  id: string
  label: string
  modelValue: string
  /** A quién pertenece la firma; se lee debajo de la etiqueta. */
  hint?: string
  error?: string
  disabled?: boolean
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const alEscribir = (event: Event) => {
  const input = event.target as HTMLInputElement
  input.value = input.value.replace(/\D/g, '')
  emit('update:modelValue', input.value)
}
</script>

<template>
  <div class="space-y-1">
    <label :for="id" class="block text-sm font-medium text-slate-900">{{ label }}</label>
    <p v-if="hint" class="text-xs text-slate-500">{{ hint }}</p>
    <input
      :id="id"
      :value="modelValue"
      :disabled="disabled"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : undefined"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      maxlength="5"
      placeholder="• • • • •"
      class="pin-field block w-full rounded-lg border bg-gray-50 p-3 text-center text-lg tracking-[0.5em] text-slate-900 focus:border-blue-600 focus:ring-blue-600 disabled:bg-gray-100"
      :class="error ? 'border-slate-900' : 'border-gray-300'"
      @input="alEscribir"
    />
    <p v-if="error" :id="`${id}-error`" class="text-xs font-semibold text-slate-900" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.pin-field {
  -webkit-text-security: disc;
}
</style>
