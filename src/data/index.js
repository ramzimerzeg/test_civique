/**
 * Assemblage de la banque de questions.
 *
 * Deux familles distinctes, comme le jour de l'examen :
 *  - « knowledge » : les questions de connaissances (28 tirées le jour J)
 *  - « situations » : les mises en situation (12 tirées le jour J)
 */

import republique from './theme-republique.json'
import institutions from './theme-institutions.json'
import droits from './theme-droits.json'
import histoire from './theme-histoire.json'
import societe from './theme-societe.json'
import situationsRaw from './situations.json'

export const THEMES = [
  {
    key: 'republique',
    label: 'Principes et valeurs de la République',
    short: 'Valeurs',
    color: '#2b5fd9',
  },
  {
    key: 'institutions',
    label: 'Système institutionnel',
    short: 'Institutions',
    color: '#6b46c1',
  },
  {
    key: 'droits',
    label: 'Droits et devoirs du citoyen',
    short: 'Droits & devoirs',
    color: '#0f7b6c',
  },
  {
    key: 'histoire',
    label: 'Histoire, géographie et culture',
    short: 'Histoire & culture',
    color: '#b45309',
  },
  {
    key: 'societe',
    label: 'Vivre dans la société française',
    short: 'Société',
    color: '#be2d5c',
  },
  {
    key: 'situations',
    label: 'Mises en situation',
    short: 'Situations',
    color: '#334155',
  },
]

export const themeByKey = Object.fromEntries(THEMES.map((t) => [t.key, t]))

const tag = (rows, theme, kind) => rows.map((q) => ({ ...q, theme, kind }))

const DEFAULT_KNOWLEDGE = [
  ...tag(republique, 'republique', 'knowledge'),
  ...tag(institutions, 'institutions', 'knowledge'),
  ...tag(droits, 'droits', 'knowledge'),
  ...tag(histoire, 'histoire', 'knowledge'),
  ...tag(societe, 'societe', 'knowledge'),
]

const DEFAULT_SITUATIONS = tag(situationsRaw, 'situations', 'situation')

/** Cible officielle : 258 questions de connaissances + 12 mises en situation. */
export const OFFICIAL_TARGET = { knowledge: 258, situations: 12 }

/**
 * Valide une banque importée et la normalise.
 * Format attendu : { knowledge: [...], situations: [...] }
 * Chaque question : { id, theme, q, choices[], answer, explanation?, scenario? }
 */
export function validateBank(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Le fichier ne contient pas un objet JSON.')
  const knowledge = raw.knowledge ?? raw.questions
  const situations = raw.situations ?? []
  if (!Array.isArray(knowledge)) throw new Error('Champ « knowledge » (ou « questions ») manquant ou invalide.')
  if (!Array.isArray(situations)) throw new Error('Champ « situations » invalide.')

  const seen = new Set()
  const check = (q, i, kind) => {
    const where = `${kind} #${i + 1}`
    if (!q.id) throw new Error(`${where} : identifiant « id » manquant.`)
    if (seen.has(q.id)) throw new Error(`Identifiant en double : ${q.id}`)
    seen.add(q.id)
    if (!q.q) throw new Error(`${where} (${q.id}) : texte de question manquant.`)
    if (!Array.isArray(q.choices) || q.choices.length < 2)
      throw new Error(`${where} (${q.id}) : au moins deux propositions sont nécessaires.`)
    if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.choices.length)
      throw new Error(`${where} (${q.id}) : index de bonne réponse invalide.`)
    const theme = themeByKey[q.theme] ? q.theme : kind === 'situation' ? 'situations' : 'republique'
    return { ...q, theme, kind }
  }

  return {
    knowledge: knowledge.map((q, i) => check(q, i, 'knowledge')),
    situations: situations.map((q, i) => check(q, i, 'situation')),
  }
}

/** Banque active : celle importée si elle existe, sinon celle livrée avec l'application. */
export function getBank(customBank) {
  if (customBank) {
    try {
      const v = validateBank(customBank)
      return { ...v, custom: true }
    } catch (err) {
      console.error('Banque importée invalide, retour à la banque par défaut :', err)
    }
  }
  return { knowledge: DEFAULT_KNOWLEDGE, situations: DEFAULT_SITUATIONS, custom: false }
}

export { DEFAULT_KNOWLEDGE, DEFAULT_SITUATIONS }
