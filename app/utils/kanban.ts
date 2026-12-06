import type { Card } from '#shared/types/kanban'

const DAY = 24 * 60 * 60 * 1000

/** Lokales Kalenderdatum als YYYY-MM-DD. */
export function localDateKey(date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Tage bis zum Fälligkeitsdatum (negativ = überfällig) */
export function daysUntil(isoDate: string, now = new Date()): number {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number]
  return Math.round((new Date(y, m - 1, d).getTime() - startOfDay(now)) / DAY)
}

export interface DueInfo {
  label: string
  tone: 'default' | 'warn'
}

/** „Heute“, „Morgen“, „Überfällig“ oder „12. Dez“ */
export function formatDue(isoDate: string, now = new Date()): DueInfo {
  const days = daysUntil(isoDate, now)
  if (days < 0) return { label: 'Überfällig', tone: 'warn' }
  if (days === 0) return { label: 'Heute', tone: 'warn' }
  if (days === 1) return { label: 'Morgen', tone: 'warn' }

  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number]
  const label = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' })
    .format(new Date(y, m - 1, d))
    .replace(/\.$/, '') // „12. Dez.“ → „12. Dez“
  return { label, tone: 'default' }
}

/** „gerade eben“, „vor 5 Min.“, „vor 3 Std.“, „gestern“, „12. Dez“ */
export function formatRelative(iso: string, now = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'gerade eben'
  if (diff < 3600) return `vor ${Math.floor(diff / 60)} Min.`
  if (diff < 86_400) return `vor ${Math.floor(diff / 3600)} Std.`
  if (diff < 172_800) return 'gestern'
  return new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' }).format(new Date(iso)).replace(/\.$/, '')
}

export function checklistProgress(card: Pick<Card, 'checklist'>) {
  const total = card.checklist.length
  const done = card.checklist.filter(i => i.done).length
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 }
}

export const PRIORITY_LABELS = {
  low: 'Niedrig',
  mid: 'Mittel',
  high: 'Hoch',
} as const

/** Client-seitige ID (z. B. für Checklisten-Einträge) */
export function uid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
