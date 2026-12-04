import type { Board, Card } from '#shared/types/kanban'

/** Datum relativ zu heute als `YYYY-MM-DD` */
function inDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

let seq = 0
function card(partial: Partial<Card> & Pick<Card, 'title'>): Card {
  const now = new Date().toISOString()
  return {
    id: `card-${++seq}`,
    description: '',
    tagIds: [],
    assigneeIds: [],
    priority: null,
    dueDate: null,
    checklist: [],
    comments: [],
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}

function checklist(total: number, done: number) {
  return Array.from({ length: total }, (_, i) => ({
    id: `cl-${seq}-${i}`,
    text: `Schritt ${i + 1}`,
    done: i < done,
  }))
}

/** Startdaten, wenn noch kein Board gespeichert ist */
export function createSeedBoards(): Board[] {
  seq = 0

  const cards = {
    moodboard: card({ title: 'Moodboard für neue Startseite erstellen', tagIds: ['design'], assigneeIds: ['jw'] }),
    texte: card({ title: 'Texte für „Über uns“ überarbeiten', tagIds: ['content', 'seo'], assigneeIds: ['lb'], dueDate: inDays(14) }),
    darkmode: card({ title: 'Dark-Mode-Variablen definieren', tagIds: ['frontend'], assigneeIds: ['ms'], priority: 'low' }),
    analytics: card({ title: 'Analytics-Events dokumentieren' }),
    hero: card({
      title: 'Hero-Bereich: 3 Layout-Varianten',
      description: 'Varianten für Desktop und Mobile, inkl. Animation beim Scrollen.',
      tagIds: ['design', 'urgent'],
      assigneeIds: ['jw', 'ms'],
      dueDate: inDays(1),
      priority: 'high',
    }),
    pinia: card({ title: 'Pinia-Store für Boards anlegen', tagIds: ['frontend'], assigneeIds: ['ms'], priority: 'mid' }),
    rest: card({ title: 'REST-Endpunkte für Karten', tagIds: ['backend'], assigneeIds: ['ak'], priority: 'high' }),
    dnd: card({ title: 'Drag & Drop zwischen Spalten', tagIds: ['frontend'], assigneeIds: ['ms'] }),
    icons: card({ title: 'Icon-Set vereinheitlichen', tagIds: ['design'], assigneeIds: ['jw'], dueDate: inDays(5) }),
    jwt: card({ title: 'Authentifizierung mit JWT', tagIds: ['backend'], assigneeIds: ['ak'], priority: 'high' }),
    nav: card({ title: 'Responsive Navigation', tagIds: ['frontend'], assigneeIds: ['ms', 'lb'] }),
    newsletter: card({ title: 'Newsletter-Template', tagIds: ['content'], assigneeIds: ['lb'], dueDate: inDays(3) }),
    palette: card({ title: 'Farbpalette festlegen', tagIds: ['design'], assigneeIds: ['jw'] }),
    setup: card({ title: 'Nuxt-Projekt aufsetzen', tagIds: ['frontend'], assigneeIds: ['ms'] }),
    kickoff: card({ title: 'Kick-off-Meeting' }),
  }
  cards.pinia.checklist = checklist(4, 0)
  cards.dnd.checklist = checklist(8, 5)
  cards.nav.checklist = checklist(6, 6)

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
  cards.hero.comments = [
    { id: 'cm-1', authorId: 'jw', text: 'Erste Skizzen liegen im Figma – Variante B gefällt mir am besten.', createdAt: hoursAgo(26) },
    { id: 'cm-2', authorId: 'ms', text: 'Sieht gut aus! Für Mobile sollten wir die Animation reduzieren.', createdAt: hoursAgo(3) },
  ]
  cards.dnd.comments = [
    { id: 'cm-3', authorId: 'ak', text: 'Touch-Geräte bitte mit kurzer Verzögerung testen.', createdAt: hoursAgo(1) },
  ]

  const ids = (...list: Card[]) => list.map(c => c.id)

  return [
    {
      id: 'website-relaunch',
      title: 'Website Relaunch',
      subtitle: 'Sprint 14',
      color: 'violet',
      position: 0,
      version: 0,
      tags: [
        { id: 'design', label: 'Design', color: 'violet' },
        { id: 'frontend', label: 'Frontend', color: 'teal' },
        { id: 'backend', label: 'Backend', color: 'sky' },
        { id: 'content', label: 'Content', color: 'amber' },
        { id: 'urgent', label: 'Dringend', color: 'rose' },
        { id: 'seo', label: 'SEO', color: 'slate' },
      ],
      members: [
        { id: 'ms', name: 'Maksim S.', initials: 'MS', color: '#6d5dfc' },
        { id: 'ak', name: 'Anna K.', initials: 'AK', color: '#14b8a6' },
        { id: 'lb', name: 'Lukas B.', initials: 'LB', color: '#f59e0b' },
        { id: 'jw', name: 'Julia W.', initials: 'JW', color: '#ec4899' },
      ],
      columns: [
        { id: 'backlog', title: 'Backlog', color: 'slate', wipLimit: null, isDone: false, cardIds: ids(cards.moodboard, cards.texte, cards.darkmode, cards.analytics) },
        { id: 'todo', title: 'Zu erledigen', color: 'sky', wipLimit: null, isDone: false, cardIds: ids(cards.hero, cards.pinia, cards.rest) },
        { id: 'progress', title: 'In Arbeit', color: 'amber', wipLimit: 4, isDone: false, cardIds: ids(cards.dnd, cards.icons, cards.jwt) },
        { id: 'review', title: 'Review', color: 'violet', wipLimit: null, isDone: false, cardIds: ids(cards.nav, cards.newsletter) },
        { id: 'done', title: 'Erledigt', color: 'green', wipLimit: null, isDone: true, cardIds: ids(cards.palette, cards.setup, cards.kickoff) },
      ],
      cards: Object.values(cards),
    },
    {
      id: 'mobile-app',
      title: 'Mobile App',
      subtitle: 'Discovery',
      color: 'teal',
      position: 1,
      version: 0,
      tags: [{ id: 'ux', label: 'UX', color: 'teal' }],
      members: [{ id: 'ms', name: 'Maksim S.', initials: 'MS', color: '#6d5dfc' }],
      columns: [
        { id: 'todo', title: 'Zu erledigen', color: 'sky', wipLimit: null, isDone: false, cardIds: [] },
        { id: 'progress', title: 'In Arbeit', color: 'amber', wipLimit: 3, isDone: false, cardIds: [] },
        { id: 'done', title: 'Erledigt', color: 'green', wipLimit: null, isDone: true, cardIds: [] },
      ],
      cards: [],
    },
  ]
}
