<script setup lang="ts">
import DetailItem from './DetailItem.vue'

interface DetailData {
  label: string
  value: string
  icono?: string
}

interface Props {
  title: string
  items: DetailData[]
  titleClass?: string
}

withDefaults(defineProps<Props>(), {
  titleClass: 'mb-4 text-lg font-semibold text-slate-800'
})
</script>

<template>
  <div>
    <h3 :class="titleClass">{{ title }}</h3>
    <div class="space-y-3 text-sm">
      <DetailItem 
        v-for="(item, index) in items"
        :key="`${index}-${item.label}`"
        :label="item.label" 
        :value="item.value" 
        :icono="item.icono"
      />
    </div>
  </div>
</template>
