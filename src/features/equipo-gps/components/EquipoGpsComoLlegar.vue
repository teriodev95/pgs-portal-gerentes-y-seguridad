<script setup lang="ts">
// Hoja «Iniciar navegación» (José Manuel va en persona a donde marca el rastreo): antes de salir a Google Maps
// confirma de quién es el lugar, qué es, cuándo y si está viejo o es impreciso. Sin velo: el mapa se queda donde
// estaba y se puede tocar otro punto. Se cierra con ✕, Esc o deslizándola hacia abajo.
import { onMounted, ref } from 'vue'
import { onKeyStroke } from '@vueuse/core'
import { Info, MapPin, Navigation, X } from 'lucide-vue-next'
import { abrirComoLlegar } from '@/shared/utils'
import type { DestinoMapa } from '../equipo-gps.types'

const props = defineProps<{ destino: DestinoMapa }>()
const emit = defineEmits<{ (e: 'cerrar'): void; (e: 'altura', px: number): void }>()

const hoja = ref<HTMLElement>()
onMounted(() => emit('altura', hoja.value?.offsetHeight ?? 0))
onKeyStroke('Escape', () => emit('cerrar'))

// Deslizar hacia abajo más de 64 px la cierra; menos, regresa a su lugar. Los botones reciben su propio toque.
const bajada = ref(0)
let y0: number | null = null
function iniciar(event: PointerEvent) {
  if ((event.target as HTMLElement).closest('button')) return
  y0 = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function mover(event: PointerEvent) {
  if (y0 !== null) bajada.value = Math.max(0, event.clientY - y0)
}
function soltar() {
  if (bajada.value > 64) emit('cerrar')
  bajada.value = 0
  y0 = null
}
</script>

<template>
  <Teleport to="body">
    <section
      ref="hoja"
      class="fixed inset-x-0 bottom-0 z-[700] rounded-t-2xl bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-[0_-8px_24px_rgba(15,23,42,0.16)]"
      :class="!bajada && 'transition-transform'"
      :style="{ transform: `translateY(${bajada}px)` }"
      role="dialog"
      aria-label="Cómo llegar"
    >
      <div class="touch-none select-none pt-2" @pointerdown="iniciar" @pointermove="mover" @pointerup="soltar" @pointercancel="soltar">
        <div class="mx-auto h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
        <div class="flex items-start gap-3 pt-3">
          <div class="min-w-0 flex-1">
            <h2 class="truncate text-[20px] font-semibold leading-6 text-slate-900">{{ props.destino.nombre }}</h2>
            <p class="mt-1 truncate text-[13px] leading-4 text-slate-500">{{ props.destino.rol }}</p>
          </div>
          <button type="button" class="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 active:bg-slate-100" aria-label="Cerrar" @click="emit('cerrar')">
            <X class="size-5" />
          </button>
        </div>
        <div class="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
          <span v-if="props.destino.vivo" class="mx-1.5 size-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
          <MapPin v-else class="size-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div class="min-w-0">
            <p class="text-[16px] font-semibold leading-5 text-slate-900">{{ props.destino.que }}</p>
            <p class="mt-0.5 text-[13px] tabular-nums leading-4 text-slate-500">{{ props.destino.cuando }}</p>
          </div>
        </div>
        <p v-if="props.destino.aviso" class="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] leading-4 text-slate-700">
          <Info class="size-4 shrink-0 text-slate-500" aria-hidden="true" /> {{ props.destino.aviso }}
        </p>
      </div>
      <button
        type="button"
        class="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-[16px] font-semibold text-white active:bg-blue-700"
        @click="abrirComoLlegar(...props.destino.lugar)"
      >
        <Navigation class="size-5" aria-hidden="true" /> Iniciar navegación
      </button>
      <p class="mt-2 text-center text-[13px] leading-4 text-slate-500">Se abre Google Maps con la ruta</p>
    </section>
  </Teleport>
</template>
