/**
 * Construction des sessions de travail.
 *
 * Principe pédagogique : on ne tire jamais au hasard dans tout le corpus.
 * On sert d'abord ce qui est dû (sinon l'oubli gagne), puis ce qui est fragile,
 * puis on introduit du neuf — et jamais plus de neuf que le cerveau n'en encaisse
 * dans une session.
 */

import { isDue, statusOf, STATUS, weaknessScore } from './srs.js'

export function shuffle(array, rng = Math.random) {
  const a = [...array]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Mélange les propositions d'une question et recalcule l'index de la bonne réponse. */
export function shuffleChoices(question) {
  const indexed = question.choices.map((text, i) => ({ text, i }))
  const mixed = shuffle(indexed)
  return {
    ...question,
    choices: mixed.map((c) => c.text),
    answer: mixed.findIndex((c) => c.i === question.answer),
  }
}

export function partition(questions, progress) {
  const now = new Date()
  const never = []
  const due = []
  const later = []
  for (const q of questions) {
    const item = progress.items[q.id]
    if (statusOf(item) === STATUS.NEW) never.push(q)
    else if (isDue(item, now)) due.push(q)
    else later.push(q)
  }
  return { never, due, later }
}

/**
 * Session « intelligente » (mode par défaut) :
 * révisions dues en priorité, complétées par des questions jamais vues,
 * puis si tout est à jour par les questions les plus fragiles.
 */
function buildMixed(questions, progress, size) {
  const { never, due, later } = partition(questions, progress)
  const out = []

  out.push(...shuffle(due).slice(0, Math.ceil(size * 0.7)))

  const roomForNew = size - out.length
  if (roomForNew > 0) out.push(...never.slice(0, roomForNew))

  if (out.length < size) {
    const filler = [...later]
      .sort((a, b) => weaknessScore(progress.items[b.id]) - weaknessScore(progress.items[a.id]))
      .slice(0, size - out.length)
    out.push(...filler)
  }
  return shuffle(out)
}

function buildNew(questions, progress, size) {
  const { never } = partition(questions, progress)
  return never.slice(0, size) // ordre du corpus : on progresse thème par thème
}

function buildDue(questions, progress, size) {
  const { due } = partition(questions, progress)
  return shuffle(due).slice(0, size)
}

function buildWeak(questions, progress, size) {
  return questions
    .filter((q) => {
      const it = progress.items[q.id]
      return it && it.seen > 0 && it.ko > 0
    })
    .sort((a, b) => weaknessScore(progress.items[b.id]) - weaknessScore(progress.items[a.id]))
    .slice(0, size)
}

/**
 * Examen blanc : reproduit le tirage réel — 28 questions de connaissances
 * tirées au sort parmi le corpus, plus les 12 mises en situation.
 */
export function buildExam(knowledge, situations) {
  const k = shuffle(knowledge).slice(0, 28)
  const s = shuffle(situations).slice(0, 12)
  return shuffle([...k, ...s]).map(shuffleChoices)
}

/**
 * @param {string} mode  'mixed' | 'new' | 'due' | 'weak'
 * @param {object[]} pool questions déjà filtrées par thème si besoin
 */
export function buildSession(mode, pool, progress, size = 20) {
  let picked
  switch (mode) {
    case 'new':
      picked = buildNew(pool, progress, size)
      break
    case 'due':
      picked = buildDue(pool, progress, size)
      break
    case 'weak':
      picked = buildWeak(pool, progress, size)
      break
    case 'mixed':
    default:
      picked = buildMixed(pool, progress, size)
      break
  }
  return picked.map(shuffleChoices)
}

/** Compteurs affichés sur le tableau de bord. */
export function counters(questions, progress) {
  const { never, due } = partition(questions, progress)
  let mastered = 0
  for (const q of questions) {
    if (statusOf(progress.items[q.id]) === STATUS.MASTERED) mastered += 1
  }
  return {
    total: questions.length,
    never: never.length,
    seen: questions.length - never.length,
    due: due.length,
    mastered,
  }
}
