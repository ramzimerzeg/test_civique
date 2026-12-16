/**
 * Persistance locale (localStorage).
 *
 * Deux espaces distincts :
 *  - PROGRESS_KEY : la progression de l'apprenant (une entrée par question rencontrée).
 *    L'absence d'entrée est significative : c'est une question JAMAIS VUE.
 *  - BANK_KEY     : une banque de questions importée qui remplace la banque livrée
 *    (pour coller la liste officielle des 258 le jour où on l'a).
 */

const PROGRESS_KEY = 'nat.progress.v1'
const BANK_KEY = 'nat.bank.v1'
const PREFS_KEY = 'nat.prefs.v1'

const emptyProgress = () => ({
  version: 1,
  createdAt: new Date().toISOString(),
  items: {}, // id -> { seen, ok, ko, box, due, last, lastOk }
  exams: [], // historique des examens blancs
})

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('Écriture impossible dans localStorage', err)
  }
}

export function loadProgress() {
  const p = read(PROGRESS_KEY, null)
  if (!p || typeof p !== 'object' || !p.items) return emptyProgress()
  if (!Array.isArray(p.exams)) p.exams = []
  return p
}

export function saveProgress(progress) {
  write(PROGRESS_KEY, progress)
}

export function resetProgress() {
  const fresh = emptyProgress()
  write(PROGRESS_KEY, fresh)
  return fresh
}

export function loadCustomBank() {
  return read(BANK_KEY, null)
}

export function saveCustomBank(bank) {
  write(BANK_KEY, bank)
}

export function clearCustomBank() {
  try {
    localStorage.removeItem(BANK_KEY)
  } catch {
    /* ignore */
  }
}

export function loadPrefs() {
  return read(PREFS_KEY, { sessionSize: 20, instantFeedback: true })
}

export function savePrefs(prefs) {
  write(PREFS_KEY, prefs)
}

/** Export complet (progression + banque perso) pour sauvegarde / changement de machine. */
export function exportAll() {
  return {
    exportedAt: new Date().toISOString(),
    progress: loadProgress(),
    bank: loadCustomBank(),
    prefs: loadPrefs(),
  }
}

export function importAll(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Fichier illisible.')
  if (payload.progress?.items) write(PROGRESS_KEY, payload.progress)
  if (payload.bank) write(BANK_KEY, payload.bank)
  if (payload.prefs) write(PREFS_KEY, payload.prefs)
}
