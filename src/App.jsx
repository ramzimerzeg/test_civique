import { useCallback, useEffect, useMemo, useState } from 'react'
import { getBank } from './data/index.js'
import { loadProgress, saveProgress, loadCustomBank, loadPrefs, savePrefs } from './lib/storage.js'
import { grade } from './lib/srs.js'
import { buildSession, buildExam } from './lib/selection.js'

import Dashboard from './components/Dashboard.jsx'
import Quiz from './components/Quiz.jsx'
import Exam from './components/Exam.jsx'
import Browse from './components/Browse.jsx'
import Stats from './components/Stats.jsx'
import Settings from './components/Settings.jsx'

const NAV = [
  { key: 'home', label: 'Accueil' },
  { key: 'browse', label: 'Fiches' },
  { key: 'stats', label: 'Progression' },
  { key: 'settings', label: 'Réglages' },
]

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [customBank, setCustomBank] = useState(loadCustomBank)
  const [prefs, setPrefs] = useState(loadPrefs)
  const [view, setView] = useState('home')
  const [session, setSession] = useState(null) // { kind: 'quiz'|'exam', questions, label }

  const bank = useMemo(() => getBank(customBank), [customBank])
  const allQuestions = useMemo(
    () => [...bank.knowledge, ...bank.situations],
    [bank],
  )

  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => savePrefs(prefs), [prefs])

  /** Enregistre une réponse et met à jour la répétition espacée. */
  const recordAnswer = useCallback((questionId, correct) => {
    setProgress((prev) => ({
      ...prev,
      items: { ...prev.items, [questionId]: grade(prev.items[questionId], correct) },
    }))
  }, [])

  const recordExam = useCallback((result) => {
    setProgress((prev) => ({ ...prev, exams: [result, ...prev.exams].slice(0, 50) }))
  }, [])

  const startSession = useCallback(
    (mode, themeKey) => {
      const pool = themeKey
        ? allQuestions.filter((q) => q.theme === themeKey)
        : allQuestions
      const questions = buildSession(mode, pool, progress, prefs.sessionSize)
      if (questions.length === 0) return { empty: true, mode }
      setSession({ kind: 'quiz', questions, mode })
      return { empty: false }
    },
    [allQuestions, progress, prefs.sessionSize],
  )

  const startExam = useCallback(() => {
    setSession({ kind: 'exam', questions: buildExam(bank.knowledge, bank.situations) })
  }, [bank])

  const endSession = useCallback(() => setSession(null), [])

  if (session?.kind === 'quiz') {
    return (
      <Quiz
        questions={session.questions}
        mode={session.mode}
        progress={progress}
        onAnswer={recordAnswer}
        onExit={endSession}
        onRestart={() => {
          // Plus rien à servir dans ce mode : on renvoie l'utilisateur à l'accueil,
          // qui expliquera pourquoi (tout est vu, ou rien n'est encore dû).
          if (startSession(session.mode)?.empty) endSession()
        }}
      />
    )
  }

  if (session?.kind === 'exam') {
    return (
      <Exam
        questions={session.questions}
        onAnswer={recordAnswer}
        onFinish={recordExam}
        onExit={endSession}
      />
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="cocarde" aria-hidden="true" />
          <div>
            <h1>Examen civique</h1>
            <p>Entraînement — naturalisation</p>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.key}
              className={view === n.key ? 'nav active' : 'nav'}
              onClick={() => setView(n.key)}
            >
              {n.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="content">
        {view === 'home' && (
          <Dashboard
            bank={bank}
            progress={progress}
            prefs={prefs}
            onPrefs={setPrefs}
            onStart={startSession}
            onExam={startExam}
          />
        )}
        {view === 'browse' && <Browse questions={allQuestions} progress={progress} />}
        {view === 'stats' && <Stats bank={bank} progress={progress} />}
        {view === 'settings' && (
          <Settings
            bank={bank}
            prefs={prefs}
            onPrefs={setPrefs}
            onBankChange={setCustomBank}
            onProgressChange={setProgress}
          />
        )}
      </main>

      <footer className="footer">
        Outil d'entraînement personnel. Les questions posées le jour de l'examen relèvent de la
        banque officielle du ministère de l'Intérieur.
      </footer>
    </div>
  )
}
