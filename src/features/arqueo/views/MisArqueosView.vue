<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRight } from 'lucide-vue-next'
import { ROUTE_NAME } from '@/router'
import { useStore } from '@/shared/stores'
import { formatFechaMx, formatHoraMx } from '@/shared/utils'
import MainCT from '@/shared/components/ui/MainCT.vue'
import NavbarCT from '@/shared/components/ui/NavbarCT.vue'
import LoadSkeleton from '@/shared/components/LoadSkeleton.vue'
import { SEMANAS_POR_TANDA, TOPE_LISTA_ARQUEOS } from '../arqueo.constants'
import ArqueoEvaluacion from '../components/ArqueoEvaluacion.vue'
import { arqueoService, mensajeDe } from '../services/arqueo.service'
import type { Arqueo } from '../types/arqueo.types'
import { agruparPorSemana, evaluar, objetivoDe } from '../utils/arqueo'

// Historial de arqueos del auditor, por semana; cada uno abre su resultado con la imagen.
const router = useRouter()
const $store = useStore()

const arqueos = ref<Arqueo[] | null>(null)
const error = ref<string | null>(null)
const semanas = computed(() => agruparPorSemana(arqueos.value ?? []))
// Se pintan las semanas más recientes; el resto ya está cargado y se muestra por tandas.
const semanasALaVista = ref(SEMANAS_POR_TANDA)
const semanasVisibles = computed(() => semanas.value.slice(0, semanasALaVista.value))
const hayAnteriores = computed(() => semanasALaVista.value < semanas.value.length)

async function cargar() {
  error.value = null
  arqueos.value = null
  semanasALaVista.value = SEMANAS_POR_TANDA
  try {
    arqueos.value = await arqueoService.listar({ auditor: $store.user?.usuarioId ?? 0 })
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
      :subtitles="['Historial']"
      show-back-button
      @back="router.push({ name: ROUTE_NAME.ARQUEO })"
    />

    <div class="space-y-3 px-4 pb-6 pt-3">
      <section v-if="error" class="space-y-3 rounded-lg border bg-white p-4 text-center">
        <p class="text-sm text-slate-900">{{ error }}</p>
        <button type="button" class="btn-primary w-full" @click="cargar">Reintentar</button>
      </section>

      <LoadSkeleton v-else-if="!arqueos" :items="4" />

      <section v-else-if="!arqueos.length" class="space-y-3 rounded-lg border bg-white p-6 text-center">
        <p class="text-base font-semibold text-slate-900">Aún no haces arqueos</p>
        <p class="text-sm text-slate-500">Los que termines aparecerán aquí con su imagen para compartir.</p>
        <button type="button" class="btn-primary w-full" @click="router.push({ name: ROUTE_NAME.ARQUEO })">
          Hacer un arqueo
        </button>
      </section>

      <template v-else>
        <section v-for="s in semanasVisibles" :key="`${s.anio}-${s.semana}`" class="space-y-1.5">
          <h2 class="px-1 text-xs font-semibold text-slate-500">Semana {{ s.semana }} · {{ s.anio }}</h2>
          <ul class="divide-y divide-slate-200 rounded-lg border bg-white">
            <li v-for="a in s.arqueos" :key="a.id">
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
                <ArqueoEvaluacion :evaluacion="evaluar(a.esperado, a.contado)" class="flex-none text-right text-xs" />
                <ChevronRight class="size-4 flex-none text-slate-400" :stroke-width="2" />
              </button>
            </li>
          </ul>
        </section>
        <button
          v-if="hayAnteriores"
          type="button"
          class="btn-primary-outline w-full"
          @click="semanasALaVista += SEMANAS_POR_TANDA"
        >
          Ver semanas anteriores
        </button>
        <p v-else-if="arqueos.length >= TOPE_LISTA_ARQUEOS" class="text-center text-xs text-slate-500">
          Se muestran los {{ TOPE_LISTA_ARQUEOS }} más recientes
        </p>
      </template>
    </div>
  </MainCT>
</template>
