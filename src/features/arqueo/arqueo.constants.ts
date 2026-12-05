/** Arqueos: los hace Seguridad o Regional; Elysia vuelve a exigir que la gerencia sea suya. */
export const puedeArquear = (tipo?: string) => tipo === 'Seguridad' || tipo === 'Regional'

/** Tope de la lista de Elysia (`GET /arqueos`): con más, solo llegan los más recientes. */
export const TOPE_LISTA_ARQUEOS = 200
