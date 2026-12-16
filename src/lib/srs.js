/**
 * Répétition espacée — système de Leitner à 6 boîtes.
 *
 * Boîte 0 = jamais réussie / ratée récemment, revient dans la journée.
 * Chaque réussite fait monter d'une boîte, chaque échec redescend à la boîte 0
 * (une notion civique qu'on rate, on la reprend à zéro : c'est du par-cœur factuel,
 * pas une compétence qui se dégrade progressivement).
 */

export const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 16, 35]
export const MAX_BOX = BOX_INTERVALS_DAYS.length - 1

export const STATUS = {
  NEW: 'new', // jamais vue
  LEARNING: 'learning', // vue, boîtes 0-1
  REVIEWING: 'reviewing', // boîtes 2-3
  MASTERED: 'mastered', // boîtes 4-5
}

const DAY_MS = 24 * 60 * 60 * 1000

export function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/** Entrée de progression vierge, créée à la première rencontre d'une question. */
export function newItem() {
  return { seen: 0, ok: 0, ko: 0, box: 0, due: null, last: null, lastOk: null }
}

export function statusOf(item) {
  if (!item || item.seen === 0) return STATUS.NEW
  if (item.box <= 1) return STATUS.LEARNING
  if (item.box <= 3) return STATUS.REVIEWING
  return STATUS.MASTERED
}

/** Une question est « à réviser » si elle a déjà été vue et que sa date d'échéance est passée. */
export function isDue(item, now = new Date()) {
  if (!item || item.seen === 0) return false
  if (!item.due) return true
  return new Date(item.due).getTime() <= now.getTime()
}

/**
 * Applique une réponse à une entrée de progression et renvoie la nouvelle entrée.
 * `correct` : booléen. Ne mute jamais l'entrée d'origine.
 */
export function grade(item, correct, now = new Date()) {
  const base = item ? { ...item } : newItem()
  base.seen += 1
  base.last = now.toISOString()
  base.lastOk = correct

  if (correct) {
    base.ok += 1
    base.box = Math.min(base.box + 1, MAX_BOX)
  } else {
    base.ko += 1
    base.box = 0
  }

  const days = BOX_INTERVALS_DAYS[base.box]
  if (days === 0) {
    // Revient dans la même session de révision, 10 minutes plus tard au plus tôt.
    base.due = new Date(now.getTime() + 10 * 60 * 1000).toISOString()
  } else {
    const d = startOfToday()
    base.due = new Date(d.getTime() + days * DAY_MS).toISOString()
  }
  return base
}

/** Taux de réussite historique, ou null si jamais répondu. */
export function successRate(item) {
  if (!item || item.seen === 0) return null
  return item.ok / item.seen
}

/**
 * Score de fragilité : plus il est haut, plus la question mérite d'être retravaillée.
 * Combine le taux d'échec, le nombre d'échecs bruts et le fait d'avoir raté au dernier essai.
 */
export function weaknessScore(item) {
  if (!item || item.seen === 0) return 0
  const failRate = item.ko / item.seen
  const lastMiss = item.lastOk === false ? 0.5 : 0
  return failRate + Math.min(item.ko, 5) * 0.1 + lastMiss
}
