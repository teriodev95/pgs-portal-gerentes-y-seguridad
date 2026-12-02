<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ROUTE_NAME } from '@/router'
import { formatFechaMx, formatHoraMx, toCurrency } from '@/shared/utils'
import MainCT from '@/shared/components/ui/MainCT.vue'
import NavbarCT from '@/shared/components/ui/NavbarCT.vue'
import LoadSkeleton from '@/shared/components/LoadSkeleton.vue'
import ArqueoImagen from '../components/ArqueoImagen.vue'
import { arqueoService, mensajeDe } from '../services/arqueo.service'
import type { Arqueo } from '../types/arqueo.types'
import { evaluar, objetivoDe, TONO_ESTADO } from '../utils/arqueo'

// Resultado de un arqueo guardado: lo que quedó al corte y su imagen para compartir.
const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)

const arqueo = ref<Arqueo | null>(null)
const error = ref<string | null>(null)

const evaluacion = computed(() => arqueo.value && evaluar(arqueo.value.esperado, arqueo.value.contado))
const corte = computed(() =>
  arqueo.value ? `${formatFechaMx(arqueo.value.corte_at)} · ${formatHoraMx(arqueo.value.corte_at)}` : ''
)
const arqueado = computed(() => arqueo.value?.desglose.arqueado?.nombre ?? '')

async function cargar() {
  error.value = null
  try {
    arqueo.value = await arqueoService.obtener(id)
  } catch (e) {
    error.value = mensajeDe(e, 'No se pudo cargar el arqueo.')
  }
}

onMounted(cargar)
</script>

<template>
  <MainCT>
    <NavbarCT
      title="Arqueo terminado"
      :subtitles="arqueo ? [objetivoDe(arqueo), `Corte ${corte}`] : ['Cargando…']"
      show-back-button
      @back="router.push({ name: ROUTE_NAME.ARQUEO_LISTA })"
    />

    <div class="space-y-3 px-4 pb-6 pt-3">
      <section v-if="error" class="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-center">
        <p class="text-sm text-slate-900">{{ error }}</p>
        <button type="button" class="btn-primary w-full" @click="cargar">Reintentar</button>
      </section>

      <LoadSkeleton v-else-if="!arqueo || !evaluacion" :items="5" />

      <template v-else>
        <section class="space-y-3 rounded-lg border bg-white p-4">
          <p class="rounded-lg border px-3 py-2 text-center text-2xl font-bold" :class="TONO_ESTADO[evaluacion.estado]">
            {{ evaluacion.texto }}
          </p>
          <dl class="grid grid-cols-2 gap-3 text-center">
            <div>
              <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Esperado al corte</dt>
              <dd class="text-base font-bold text-slate-900">{{ toCurrency(arqueo.esperado) }}</dd>
            </div>
            <div>
              <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Contado</dt>
              <dd class="text-base font-bold text-slate-900">{{ toCurrency(arqueo.contado) }}</dd>
            </div>
          </dl>
          <p v-if="arqueado" class="text-center text-xs text-slate-500">
            {{ arqueado }} · firmado con PIN a las {{ formatHoraMx(arqueo.corte_at) }}
          </p>
          <p v-if="arqueo.motivo" class="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <span class="font-semibold text-slate-900">Motivo:</span> {{ arqueo.motivo }}
          </p>
        </section>

        <ArqueoImagen
          :arqueo-id="arqueo.id"
          :nombre-archivo="`arqueo-${arqueo.agencia ?? arqueo.gerencia}-${arqueo.id}.png`"
          :texto="`Arqueo ${objetivoDe(arqueo)} · ${corte} · ${evaluacion.texto}`"
        />

        <button type="button" class="btn-primary-outline w-full bg-white" @click="router.push({ name: ROUTE_NAME.ARQUEO })">
          Hacer otro arqueo
        </button>
      </template>
    </div>
  </MainCT>
</template>
