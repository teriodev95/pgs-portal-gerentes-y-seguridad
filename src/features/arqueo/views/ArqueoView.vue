<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRight, RefreshCw } from 'lucide-vue-next'
import { ROUTE_NAME } from '@/router'
import { useStore } from '@/shared/stores'
import { toCurrency } from '@/shared/utils'
import MainCT from '@/shared/components/ui/MainCT.vue'
import NavbarCT from '@/shared/components/ui/NavbarCT.vue'
import LoadSkeleton from '@/shared/components/LoadSkeleton.vue'
import PinField from '@/shared/components/forms/PinField.vue'
import DenominationRow from '@/features/tabulator/components/DenominationRow.vue'
import ArqueoPasos from '../components/ArqueoPasos.vue'
import ArqueoDesglose from '../components/ArqueoDesglose.vue'
import { useArqueo } from '../composables/useArqueo'
import { TONO_ESTADO } from '../utils/arqueo'

const router = useRouter()
const $store = useStore()

const {
  paso,
  gerencias,
  gerencia,
  gerente,
  agencias,
  cargandoAgencias,
  errorAgencias,
  cargarAgencias,
  objetivo,
  previa,
  previaAt,
  cargandoPrevia,
  errorPrevia,
  cargarPrevia,
  elegir,
  conteo,
  contado,
  evaluacion,
  motivo,
  motivoObligatorio,
  arqueadoPin,
  auditorPin,
  enviando,
  errorEnvio,
  puedeTerminar,
  irAFirmas,
  terminar,
  retroceder
} = useArqueo()

const { billDenominations, coinDenominations, updateDenominationQuantity } = conteo

const subtitulos = computed(() => [
  objetivo.value?.agencia ?? gerencia.value,
  `Semana ${$store.currentDate.week}`
])

const horaPrevia = computed(() =>
  previaAt.value?.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })
)

const auditorNombre = computed(() =>
  [$store.user?.nombre, $store.user?.apellidoPaterno].filter(Boolean).join(' ')
)

const atras = () => {
  if (!retroceder()) router.push({ name: ROUTE_NAME.DASHBOARD_HOME })
}
</script>

<template>
  <MainCT>
    <NavbarCT title="Arqueo" :subtitles="subtitulos" show-back-button @back="atras" />

    <div class="space-y-3 px-4 pb-6 pt-3">
      <ArqueoPasos :paso="paso" />

      <!-- 1. A quién -->
      <template v-if="paso === 1">
        <section class="space-y-3 rounded-lg border bg-white p-4">
          <h2 class="text-lg font-bold leading-6 text-slate-900">¿A quién arqueas?</h2>

          <div v-if="gerencias.length > 1" class="space-y-1">
            <label for="arqueo-gerencia" class="block text-sm font-medium text-slate-900">Gerencia</label>
            <select
              id="arqueo-gerencia"
              v-model="gerencia"
              class="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-blue-600"
            >
              <option v-for="g in gerencias" :key="g.gerencia" :value="g.gerencia">
                {{ g.gerencia }} · {{ g.gerente }}
              </option>
            </select>
          </div>
          <p v-else-if="!gerencia" class="text-sm text-slate-600">
            No tienes gerencias asignadas en esta sucursal. Cámbiala desde el inicio.
          </p>

          <ul v-if="gerencia" class="divide-y divide-slate-200 rounded-lg border border-slate-200">
            <li>
              <button
                type="button"
                class="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left active:bg-slate-100"
                @click="elegir('gerente')"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-semibold text-slate-900">Gerente · {{ gerencia }}</span>
                  <span class="block truncate text-xs text-slate-500">{{ gerente || 'Gerente a cargo' }}</span>
                </span>
                <ChevronRight class="size-4 flex-none text-slate-400" :stroke-width="2" />
              </button>
            </li>

            <li v-if="cargandoAgencias" class="p-3"><LoadSkeleton :items="3" /></li>

            <li v-else-if="errorAgencias" class="space-y-2 p-3 text-center">
              <p class="text-sm text-slate-700">{{ errorAgencias }}</p>
              <button type="button" class="btn-primary-outline w-full" @click="cargarAgencias">
                Reintentar
              </button>
            </li>

            <li v-for="a in agencias" v-else :key="a.agencia">
              <button
                type="button"
                class="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left active:bg-slate-100 disabled:opacity-50"
                :disabled="a.vacante"
                @click="elegir('agente', a.agencia)"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-semibold text-slate-900">Agente · {{ a.agencia }}</span>
                  <span class="block truncate text-xs text-slate-500">
                    {{ a.vacante ? 'Vacante: no hay a quién arquear' : a.agente }}
                  </span>
                </span>
                <ChevronRight v-if="!a.vacante" class="size-4 flex-none text-slate-400" :stroke-width="2" />
              </button>
            </li>
          </ul>
        </section>

        <button
          type="button"
          class="btn-primary-outline w-full bg-white"
          @click="router.push({ name: ROUTE_NAME.ARQUEO_LISTA })"
        >
          Ver mis arqueos de la semana
        </button>
      </template>

      <!-- 2. Conteo contra el esperado en vivo -->
      <template v-else-if="paso === 2">
        <div v-if="cargandoPrevia && !previa" class="flex flex-col items-center gap-3 py-16" role="status">
          <div class="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-blue-700" />
          <p class="text-xs font-medium text-slate-500">Calculando el efectivo esperado…</p>
        </div>

        <section v-else-if="!previa" class="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-center">
          <p class="text-sm text-slate-900">{{ errorPrevia }}</p>
          <button type="button" class="btn-primary w-full" @click="cargarPrevia">Reintentar</button>
        </section>

        <template v-else>
          <section class="rounded-lg border bg-white">
            <div class="space-y-1 p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Efectivo esperado · {{ previa.arqueado.nombre }}
              </p>
              <p class="text-3xl font-bold leading-9 text-slate-900">{{ toCurrency(previa.esperado) }}</p>
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs text-slate-500">En vivo a las {{ horaPrevia }}. El corte se toma al terminar.</p>
                <button
                  type="button"
                  class="flex flex-none items-center gap-1 p-1 text-xs font-medium text-blue-700 disabled:opacity-50"
                  :disabled="cargandoPrevia"
                  @click="cargarPrevia"
                >
                  <RefreshCw class="size-3.5" :class="cargandoPrevia ? 'animate-spin' : ''" :stroke-width="2" />
                  Actualizar
                </button>
              </div>
              <p v-if="errorPrevia" class="text-xs font-medium text-red-700" role="alert">{{ errorPrevia }}</p>
            </div>

            <details class="border-t border-slate-200">
              <summary class="cursor-pointer px-4 py-3 text-sm font-medium text-blue-700">
                Ver de dónde sale el esperado
              </summary>
              <ArqueoDesglose :desglose="previa.desglose" />
            </details>
          </section>

          <section class="space-y-6 rounded-lg border bg-white p-4">
            <div class="space-y-1">
              <h2 class="text-lg font-bold leading-6 text-slate-900">Cuenta el efectivo</h2>
              <p class="text-xs text-slate-500">Anota cuántas piezas hay de cada denominación.</p>
            </div>

            <div class="space-y-3">
              <h3 class="text-sm font-semibold text-slate-900">Billetes</h3>
              <DenominationRow
                v-for="(d, i) in billDenominations"
                :key="`b-${d.value}`"
                :value="d.value"
                :quantity="d.quantity"
                @update:quantity="(q) => updateDenominationQuantity(i, q)"
              />
            </div>

            <div class="space-y-3">
              <h3 class="text-sm font-semibold text-slate-900">Monedas</h3>
              <DenominationRow
                v-for="(d, i) in coinDenominations"
                :key="`m-${d.value}`"
                :value="d.value"
                :quantity="d.quantity"
                @update:quantity="(q) => updateDenominationQuantity(billDenominations.length + i, q)"
              />
            </div>
          </section>

          <!-- Contado y diferencia siempre a la vista mientras se cuenta -->
          <div class="sticky bottom-0 -mx-4 space-y-2 border-t border-slate-200 bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-4px_12px_rgba(15,23,42,0.08)]">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Contado</p>
                <p class="text-xl font-bold leading-6 text-slate-900">{{ toCurrency(contado) }}</p>
              </div>
              <p
                v-if="evaluacion"
                class="rounded-lg border px-3 py-1.5 text-sm font-bold"
                :class="TONO_ESTADO[evaluacion.estado]"
                role="status"
              >
                {{ evaluacion.texto }}
              </p>
            </div>
            <button type="button" class="btn-primary w-full disabled:opacity-50" :disabled="cargandoPrevia" @click="irAFirmas">
              Continuar a firmas
            </button>
          </div>
        </template>
      </template>

      <!-- 3. Firmas -->
      <template v-else-if="previa && evaluacion">
        <section class="space-y-3 rounded-lg border bg-white p-4">
          <p class="rounded-lg border px-3 py-2 text-center text-2xl font-bold" :class="TONO_ESTADO[evaluacion.estado]" role="status">
            {{ evaluacion.texto }}
          </p>
          <dl class="grid grid-cols-2 gap-3 text-center">
            <div>
              <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Esperado</dt>
              <dd class="text-base font-bold text-slate-900">{{ toCurrency(previa.esperado) }}</dd>
            </div>
            <div>
              <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Contado</dt>
              <dd class="text-base font-bold text-slate-900">{{ toCurrency(contado) }}</dd>
            </div>
          </dl>
        </section>

        <section v-if="evaluacion.estado !== 'correcto'" class="space-y-1 rounded-lg border bg-white p-4">
          <label for="arqueo-motivo" class="block text-sm font-medium text-slate-900">
            Motivo del {{ evaluacion.estado }}
            <span class="font-normal text-slate-500">{{ motivoObligatorio ? '(obligatorio)' : '(opcional)' }}</span>
          </label>
          <textarea
            id="arqueo-motivo"
            v-model="motivo"
            rows="3"
            maxlength="500"
            placeholder="Qué explica la diferencia"
            class="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-blue-600"
          />
        </section>

        <section class="space-y-4 rounded-lg border bg-white p-4">
          <div class="space-y-1">
            <h2 class="text-lg font-bold leading-6 text-slate-900">Firmas con PIN</h2>
            <p class="text-xs text-slate-500">Cada quien teclea su PIN personal. Se validan al terminar.</p>
          </div>

          <PinField
            id="arqueo-pin-arqueado"
            v-model="arqueadoPin"
            :label="`PIN de quien se arquea`"
            :hint="previa.arqueado.nombre"
            :disabled="enviando"
          />
          <PinField
            id="arqueo-pin-auditor"
            v-model="auditorPin"
            label="PIN del auditor"
            :hint="auditorNombre"
            :disabled="enviando"
          />
        </section>

        <p v-if="errorEnvio" class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-800" role="alert">
          {{ errorEnvio }}
        </p>

        <div class="space-y-2">
          <button type="button" class="btn-primary w-full disabled:opacity-50" :disabled="!puedeTerminar || enviando" @click="terminar">
            {{ enviando ? 'Guardando arqueo…' : 'Terminar arqueo' }}
          </button>
          <p class="text-center text-xs text-slate-500">
            Al terminar se toma el corte con la hora del servidor y ya no se puede cambiar.
            Si entró un movimiento, el esperado final puede variar.
          </p>
        </div>
      </template>
    </div>
  </MainCT>
</template>
