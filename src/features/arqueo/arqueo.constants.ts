/** Arqueos: los hace Seguridad o Regional; Elysia vuelve a exigir que la gerencia sea suya. */
export const puedeArquear = (tipo?: string) => tipo === 'Seguridad' || tipo === 'Regional'

/** Tope de la lista de Elysia (`GET /arqueos`): con más, solo llegan los más recientes. */
export const TOPE_LISTA_ARQUEOS = 200

/** «Mis arqueos» pinta las semanas de cuatro en cuatro para no saturar la pantalla. */
export const SEMANAS_POR_TANDA = 4
