<script setup lang="ts">
import { PASOS } from '../composables/useArqueo'

// En qué paso va el arqueo y qué sigue. El color acompaña al texto, no lo sustituye.
defineProps<{ paso: number }>()
</script>

<template>
  <nav class="space-y-2" aria-label="Pasos del arqueo">
    <ol class="flex gap-1.5">
      <li
        v-for="(nombre, i) in PASOS"
        :key="nombre"
        class="h-1.5 flex-1 rounded-full"
        :class="i + 1 <= paso ? 'bg-blue-700' : 'bg-slate-300'"
        :aria-current="i + 1 === paso ? 'step' : undefined"
      >
        <span class="sr-only">{{ nombre }}</span>
      </li>
    </ol>
    <p class="flex items-baseline justify-between text-xs text-slate-500">
      <span>
        Paso {{ paso }} de {{ PASOS.length }} ·
        <span class="font-semibold text-slate-900">{{ PASOS[paso - 1] }}</span>
      </span>
      <span v-if="paso < PASOS.length">Sigue: {{ PASOS[paso] }}</span>
      <span v-else>Último paso</span>
    </p>
  </nav>
</template>
