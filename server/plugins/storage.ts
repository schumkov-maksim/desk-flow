import type { Driver } from 'unstorage'
import fsDriver from 'unstorage/drivers/fs'

/**
 * Wählt den Speicher für `useStorage('db')` zur Laufzeit:
 *  - Upstash Redis, wenn Zugangsdaten gesetzt sind (Vercel / Production)
 *  - sonst lokale JSON-Dateien unter .data/db (Entwicklung)
 *
 * Zur Laufzeit statt in nuxt.config, damit keine Zugangsdaten in den Build gelangen.
 * Vercel-Marketplace setzt KV_REST_API_*, Upstash direkt UPSTASH_REDIS_REST_*.
 */
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

export default defineNitroPlugin(() => {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN
  const storage = useStorage()

  if (url && token) {
    // Erst bei Bedarf laden – lokal wird der Redis-Client nie gebraucht
    storage.mount('db', lazyDriver(async () => {
      const { default: upstashDriver } = await import('unstorage/drivers/upstash')
      return upstashDriver({ url, token, base: 'kanban' })
    }))
    return
  }

  if (env.VERCEL) {
    // Auf Vercel ist das Dateisystem schreibgeschützt – lieber klar scheitern
    throw new Error('Kein Datenspeicher: Upstash Redis mit dem Vercel-Projekt verbinden (KV_REST_API_URL / KV_REST_API_TOKEN).')
  }

  storage.mount('db', fsDriver({ base: './.data/db' }))
})

/** Treiber, der den eigentlichen Treiber erst beim ersten Zugriff lädt */
function lazyDriver(load: () => Promise<Driver>): Driver {
  let driver: Promise<Driver> | undefined
  const get = () => (driver ??= load())

  return {
    name: 'lazy',
    hasItem: async (key, opts) => (await get()).hasItem(key, opts),
    getItem: async (key, opts) => (await get()).getItem(key, opts),
    setItem: async (key, value, opts) => (await get()).setItem?.(key, value, opts),
    removeItem: async (key, opts) => (await get()).removeItem?.(key, opts),
    getKeys: async (base, opts) => (await get()).getKeys(base, opts),
    clear: async (base, opts) => (await get()).clear?.(base, opts),
  }
}
