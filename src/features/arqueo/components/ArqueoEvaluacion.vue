<script setup lang="ts">
import { toCurrency } from '@/shared/utils'
import type { Evaluacion } from '../utils/arqueo'

// Resultado del conteo en texto: «Correcto», «Sobrante $X» o «Faltante $X».
// Sin rellenos ni colores de estado; solo la cifra del faltante va en rojo.
defineProps<{ evaluacion: Evaluacion }>()
</script>

<template>
  <p class="font-bold text-slate-900">
    <template v-if="evaluacion.estado === 'correcto'">Correcto</template>
    <template v-else>
      {{ evaluacion.estado === 'faltante' ? 'Faltante' : 'Sobrante' }}
      <span :class="{ 'text-red-700': evaluacion.estado === 'faltante' }">
        {{ toCurrency(Math.abs(evaluacion.diferencia)) }}
      </span>
    </template>
  </p>
</template>
