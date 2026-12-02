<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Download, Share2 } from 'lucide-vue-next'
import { useShareData } from '@/shared/composables/useShareData'
import { useNotification } from '@/shared/composables/useNotification'
import { arqueoService } from '../services/arqueo.service'

// Imagen del arqueo (la genera el servidor) con sus dos salidas: descargar y compartir
// al grupo. Sin hoja de compartir con archivos (escritorio), compartir descarga.
const props = defineProps<{ arqueoId: number; nombreArchivo: string; texto: string }>()

const { shareData, canShareNatively, isSharing } = useShareData()
const { showSuccess } = useNotification()

const archivo = ref<File | null>(null)
const url = ref<string | null>(null)
const cargando = ref(true)
const error = ref(false)

async function cargar() {
  cargando.value = true
  error.value = false
  try {
    const blob = await arqueoService.getImagen(props.arqueoId)
    archivo.value = new File([blob], props.nombreArchivo, { type: 'image/png' })
    url.value = URL.createObjectURL(blob)
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}

function descargar() {
  if (!url.value) return
  const enlace = document.createElement('a')
  enlace.href = url.value
  enlace.download = props.nombreArchivo
  enlace.click()
  showSuccess('Imagen descargada')
}

async function compartir() {
  if (!archivo.value) return
  const datos = { files: [archivo.value], title: 'Arqueo', text: props.texto }
  // Se decide antes de abrir la hoja: si el auditor la cierra, cancelar es cancelar.
  if (canShareNatively(datos)) await shareData(datos)
  else descargar()
}

onMounted(cargar)
onBeforeUnmount(() => url.value && URL.revokeObjectURL(url.value))
</script>

<template>
  <section class="space-y-3" aria-label="Imagen del arqueo">
    <div class="flex gap-2">
      <button
        type="button"
        class="btn-primary flex flex-1 items-center justify-center gap-2 disabled:opacity-50"
        :disabled="!archivo || isSharing"
        @click="compartir"
      >
        <Share2 class="size-4" :stroke-width="2" /> Compartir al grupo
      </button>
      <button
        type="button"
        class="btn-primary-outline flex flex-1 items-center justify-center gap-2 disabled:opacity-50"
        :disabled="!archivo"
        @click="descargar"
      >
        <Download class="size-4" :stroke-width="2" /> Descargar
      </button>
    </div>

    <div v-if="cargando" class="flex flex-col items-center gap-3 rounded-lg border bg-white py-16" role="status">
      <div class="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-blue-700" />
      <p class="text-xs font-medium text-slate-500">Generando la imagen del arqueo…</p>
    </div>

    <div v-else-if="error" class="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-center">
      <p class="text-sm text-slate-900">
        El arqueo está guardado, pero no se pudo generar su imagen.
      </p>
      <button type="button" class="btn-primary-outline w-full" @click="cargar">Reintentar imagen</button>
    </div>

    <img
      v-else-if="url"
      :src="url"
      alt="Arqueo desglosado: ingresos, egresos, efectivo contado y firmas"
      class="w-full rounded-lg border bg-white"
    />
  </section>
</template>
