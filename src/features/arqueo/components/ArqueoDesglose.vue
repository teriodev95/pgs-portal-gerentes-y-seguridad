<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import { toCurrency } from '@/shared/utils'
import type { DesgloseArqueo, LadoDesglose, PartidaDesglose } from '../types/arqueo.types'
import { conceptoDe } from '../utils/arqueo'

// De dónde sale el esperado: ingresos y egresos del flujo, plegados por sección
// para que la cifra grande siga siendo lo primero que se lee.
const props = defineProps<{ desglose: DesgloseArqueo }>()

interface Seccion {
  clave: string
  titulo: string
  partidas: PartidaDesglose[]
  total: number
}

const SECCIONES: [keyof Omit<LadoDesglose, 'total'>, string][] = [
  ['ventas', 'Ventas'],
  ['asignaciones', 'Asignaciones'],
  ['otros', 'Otros'],
  ['gastos', 'Gastos']
]

const seccionesDe = (lado: LadoDesglose, prefijo: string): Seccion[] =>
  SECCIONES.map(([clave, titulo]) => {
    const partidas = lado[clave] ?? []
    return { clave: `${prefijo}-${clave}`, titulo, partidas, total: partidas.reduce((s, p) => s + Number(p.monto), 0) }
  }).filter((s) => s.partidas.length > 0)

const lados = computed(() => [
  { titulo: 'Ingresos', total: props.desglose.ingresos.total, secciones: seccionesDe(props.desglose.ingresos, 'in') },
  { titulo: 'Egresos', total: props.desglose.egresos.total, secciones: seccionesDe(props.desglose.egresos, 'eg') }
])

const abierta = ref<string | null>(null)
const alternar = (clave: string) => (abierta.value = abierta.value === clave ? null : clave)
</script>

<template>
  <div class="divide-y divide-slate-200">
    <section v-for="lado in lados" :key="lado.titulo" class="py-2">
      <div class="flex items-baseline justify-between px-4 py-1.5">
        <h3 class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{{ lado.titulo }}</h3>
        <p class="text-sm font-bold text-slate-900">{{ toCurrency(lado.total) }}</p>
      </div>

      <p v-if="!lado.secciones.length" class="px-4 pb-2 text-xs text-slate-400">Sin movimientos.</p>

      <ul v-else>
        <li v-for="seccion in lado.secciones" :key="seccion.clave">
          <button
            type="button"
            class="flex min-h-11 w-full items-center justify-between px-4 text-left text-slate-900"
            :aria-expanded="abierta === seccion.clave"
            @click="alternar(seccion.clave)"
          >
            <span class="text-sm">
              {{ seccion.titulo }}
              <span class="text-xs text-slate-400">· {{ seccion.partidas.length }}</span>
            </span>
            <span class="flex items-center gap-2 text-sm font-semibold">
              {{ toCurrency(seccion.total) }}
              <ChevronRight
                class="size-4 text-slate-400 transition-transform"
                :class="abierta === seccion.clave ? 'rotate-90' : ''"
                :stroke-width="2"
              />
            </span>
          </button>

          <ul v-if="abierta === seccion.clave" class="bg-slate-50 px-4 pb-2">
            <li
              v-for="(p, i) in seccion.partidas"
              :key="i"
              class="flex items-baseline justify-between gap-3 py-1.5 text-xs"
            >
              <span class="min-w-0 truncate text-slate-600">
                {{ conceptoDe(p) }}<template v-if="p.folio"> · {{ p.folio }}</template>
              </span>
              <span class="shrink-0 font-semibold text-slate-900">{{ toCurrency(Number(p.monto)) }}</span>
            </li>
          </ul>
        </li>
      </ul>
    </section>
  </div>
</template>
