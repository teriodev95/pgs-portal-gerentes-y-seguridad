<script lang="ts" setup>
import { computed } from 'vue'
import InfoIcon from './icons/InfoIcon.vue'
import ValorConIcono from './ValorConIcono.vue'

interface Props {
  label: string
  value: string | number
  icono?: string
  valueClass?: string
  variant?: 'default' | 'yellow' | 'green' | 'highlight'
  size?: 'sm' | 'md'
  notice?: string
  orientation?: 'horizontal' | 'vertical'
  rightAligned?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  size: 'md',
  orientation: 'horizontal',
  rightAligned: false
})

const VARIANT_CLASSES = {
  yellow: 'text-yellow-400',
  green: 'text-green-600',
  highlight: 'text-yellow-500 text-2xl',
  default: 'text-blue-800'
} as const

/**
 * Computed property that returns the base property class based on size
 */
const getBasePropertyClass = computed(() => {
  return props.size === 'sm' ? 'property-value-thin' : 'property-value'
})

/**
 * Computed property that returns the complete CSS class combining base and variant styles
 */
const getValueClass = computed(() => {
  if (props.valueClass) return `${props.valueClass} capitalize`

  const baseClass = getBasePropertyClass.value
  const variantClass = VARIANT_CLASSES[props.variant]
  const alignmentClass = props.rightAligned ? 'text-right' : ''

  return `${baseClass} ${variantClass} ${alignmentClass} capitalize`.trim()
})

/**
 * Computed property that returns the container flex direction class
 */
const getContainerClass = computed(() => {
  return props.orientation === 'vertical'
    ? 'flex flex-col gap-0.5'
    : 'flex justify-between gap-2'
})
</script>

<template>
  <div :class="getContainerClass">
    <div v-if="props.label">
      <p class="font-light text-gray-400 capitalize">
        {{ props.label }}
      </p>
      <p v-if="props.notice" class="font-sm-700 text-gray-400 text-sm mt-1 flex items-center gap-2 capitalize">
        <InfoIcon class="h-4 w-4" /> {{ props.notice }}
      </p>
    </div>
    <p :class="getValueClass">
      <ValorConIcono :etiqueta="props.value" :icono="props.icono" />
    </p>
  </div>
</template>