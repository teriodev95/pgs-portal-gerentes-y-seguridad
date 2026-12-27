<script setup lang="ts">
/** Un valor con su ícono delante, como el nivel del cliente; el ícono nunca va sin la palabra. */
defineProps<{ etiqueta: string | number; icono?: string }>()
</script>

<template>
  <span v-if="icono" class="inline-flex items-center gap-1.5 whitespace-nowrap align-middle">
    <img :src="icono" alt="" width="18" height="18" class="size-[18px] shrink-0" />{{ etiqueta }}
  </span>
  <template v-else>{{ etiqueta }}</template>
</template>
