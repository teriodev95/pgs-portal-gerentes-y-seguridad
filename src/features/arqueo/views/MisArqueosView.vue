<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRight } from 'lucide-vue-next'
import { ROUTE_NAME } from '@/router'
import { useStore } from '@/shared/stores'
import { formatFechaMx, formatHoraMx } from '@/shared/utils'
import MainCT from '@/shared/components/ui/MainCT.vue'
import NavbarCT from '@/shared/components/ui/NavbarCT.vue'
import LoadSkeleton from '@/shared/components/LoadSkeleton.vue'
import { arqueoService, mensajeDe } from '../services/arqueo.service'
import type { Arqueo } from '../types/arqueo.types'
import { evaluar, objetivoDe, TONO_ESTADO } from '../utils/arqueo'

// Arqueos del auditor en la semana en curso; cada uno abre su resultado con la imagen.
const router = useRouter()
const $store = useStore()

const arqueos = ref<Arqueo[] | null>(null)
const error = ref<string | null>(null)

async function cargar() {
  error.value = null
  arqueos.value = null
  try {
    arqueos.value = await arqueoService.listar({
      anio: $store.currentDate.year,
      semana: $store.currentDate.week,
      auditor: $store.user?.usuarioId ?? 0
    })
  } catch (e) {
    error.value = mensajeDe(e, 'No se pudieron cargar tus arqueos.')
  }
}

const abrir = (id: number) => router.push({ name: ROUTE_NAME.ARQUEO_DETALLE, params: { id } })

onMounted(cargar)
</script>

<template>
  <MainCT>
    <NavbarCT
      title="Mis arqueos"
      :subtitles="[`Semana ${$store.currentDate.week} · ${$store.currentDate.year}`]"
      show-back-button
      @back="router.push({ name: ROUTE_NAME.ARQUEO })"
    />

    <div class="space-y-3 px-4 pb-6 pt-3">
      <section v-if="error" class="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-center">
        <p class="text-sm text-slate-900">{{ error }}</p>
        <button type="button" class="btn-primary w-full" @click="cargar">Reintentar</button>
      </section>

      <LoadSkeleton v-else-if="!arqueos" :items="4" />

      <section v-else-if="!arqueos.length" class="space-y-3 rounded-lg border bg-white p-6 text-center">
        <p class="text-base font-semibold text-slate-900">Aún no haces arqueos esta semana</p>
        <p class="text-sm text-slate-500">Los que termines aparecerán aquí con su imagen para compartir.</p>
        <button type="button" class="btn-primary w-full" @click="router.push({ name: ROUTE_NAME.ARQUEO })">
          Hacer un arqueo
        </button>
      </section>

      <ul v-else class="divide-y divide-slate-200 rounded-lg border bg-white">
        <li v-for="a in arqueos" :key="a.id">
          <button
            type="button"
            class="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-slate-100"
            @click="abrir(a.id)"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold text-slate-900">{{ objetivoDe(a) }}</span>
              <span class="block truncate text-xs text-slate-500">
                {{ formatFechaMx(a.corte_at) }} · {{ formatHoraMx(a.corte_at) }}
                <template v-if="a.desglose.arqueado?.nombre"> · {{ a.desglose.arqueado.nombre }}</template>
              </span>
            </span>
            <span
              class="flex-none rounded-lg border px-2 py-1 text-xs font-bold"
              :class="TONO_ESTADO[evaluar(a.esperado, a.contado).estado]"
            >
              {{ evaluar(a.esperado, a.contado).texto }}
            </span>
            <ChevronRight class="size-4 flex-none text-slate-400" :stroke-width="2" />
          </button>
        </li>
      </ul>
    </div>
  </MainCT>
</template>
