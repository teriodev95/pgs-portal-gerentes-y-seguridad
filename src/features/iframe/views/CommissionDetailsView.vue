<script setup lang="ts">
import { ROUTE_NAME } from '@/router';
import { useStore } from '@/shared/stores';
import { computed, onBeforeMount, ref } from 'vue';
import { useNotification } from '@/shared/composables/useNotification';
import { MSG_SEMANA_NO_DISPONIBLE } from '@/shared/services/semana-validacion';
import { getSemanaAnterior, type ISemana } from '@/shared/services/semana-calendario';
import { useRouter } from 'vue-router';
import NavbarCT from '@/shared/components/ui/NavbarCT.vue';
import MainCT from '@/shared/components/ui/MainCT.vue';
import { XPRESS_ENDPOINTS } from '@/shared/config/endpoints';

const $store = useStore()
const $router = useRouter()

const { showError } = useNotification()

const previousWeek = ref<ISemana>()
const url = computed(() =>
  previousWeek.value &&
  `${XPRESS_ENDPOINTS.commissionUrl}/agencia?anio=${previousWeek.value.year}&semana=${previousWeek.value.week}&agencia=${$store.agencySelected}`
)

onBeforeMount(async () => {
  try {
    previousWeek.value = await getSemanaAnterior($store.currentDate)
  } catch {
    showError(MSG_SEMANA_NO_DISPONIBLE)
  }
})


function handleBack() {
  $router.push({ name: ROUTE_NAME.WEEKLY_CLOSE })
}
</script>

<template>
  <MainCT>
    <NavbarCT
      :title="`Detalles Sem ${previousWeek?.week ?? ''}`"
      :show-back="true"
      @back="handleBack"
    />

    <section class="space-y-4 p-2">
      <iframe v-if="url" :src="url" frameborder="0" class="w-full min-h-screen" ></iframe>
    </section>
  </MainCT>
</template>
