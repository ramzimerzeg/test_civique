import { useEffect, useMemo, useRef, useState } from 'react'
import { themeByKey } from '../data/index.js'
import { statusOf, STATUS } from '../lib/srs.js'
import { shuffleChoices } from '../lib/selection.js'

const MODE_LABEL = {
  mixed: 'Entraînement',
  new: 'Nouvelles questions',
  due: 'Révision',
  weak: 'Points faibles',
}

export default function Quiz({ questions, mode, progress, onAnswer, onExit, onRestart }) {
  const [queue, setQueue] = useState(questions)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [missed, setMissed] = useState([])
  const [correctCount, setCorrectCount] = useState(0)
  const nextRef = useRef(null)

  // Statut figé à l'ouverture de la session : sert à afficher le badge « jamais vue ».
  const [freshIds] = useState(
    () =>
      new Set(
        questions
          .filter((q) => statusOf(progress.items[q.id]) === STATUS.NEW)
          .map((q) => q.id),
      ),
  )

  const current = queue[index]
  const finished = index >= queue.length
  const theme = current ? themeByKey[current.theme] : null

  const answered = picked !== null
  const isCorrect = answered && picked === current.answer

  const choose = (i) => {
    if (answered || !current) return
    setPicked(i)
    const good = i === current.answer
    if (good) setCorrectCount((c) => c + 1)
    else setMissed((m) => (m.some((q) => q.id === current.id) ? m : [...m, current]))
    onAnswer(current.id, good)
  }

  const next = () => {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  // Raccourcis clavier : 1-4 pour répondre, Entrée ou Espace pour continuer.
  useEffect(() => {
    const onKey = (e) => {
      if (finished) return
      if (!answered) {
        const n = Number(e.key)
        if (n >= 1 && n <= (current?.choices.length ?? 0)) {
          e.preventDefault()
          choose(n - 1)
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (answered) nextRef.current?.focus()
  }, [answered])

  const total = queue.length
  const scorePct = useMemo(
    () => (total === 0 ? 0 : Math.round((correctCount / total) * 100)),
    [correctCount, total],
  )

  if (finished) {
    return (
      <div className="app quiz">
        <div className="card result">
          <h2>Session terminée</h2>
          <div className={`score ${scorePct >= 80 ? 'good' : scorePct >= 50 ? 'mid' : 'bad'}`}>
            {correctCount} / {total}
            <small>{scorePct} % de bonnes réponses</small>
          </div>

          {missed.length > 0 ? (
            <>
              <h3>À retravailler ({missed.length})</h3>
              <ul className="missed">
                {missed.map((q) => (
                  <li key={q.id}>
                    <span className="tag" style={{ background: themeByKey[q.theme]?.color }}>
                      {themeByKey[q.theme]?.short}
                    </span>
                    <div>
                      <p className="q">{q.q}</p>
                      <p className="a">→ {q.choices[q.answer]}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="perfect">Sans faute. Ces questions reviendront plus tard, espacées dans le temps.</p>
          )}

          <div className="btn-row">
            {missed.length > 0 && (
              <button
                className="btn primary"
                onClick={() => {
                  setQueue(missed.map(shuffleChoices))
                  setMissed([])
                  setCorrectCount(0)
                  setIndex(0)
                  setPicked(null)
                }}
              >
                Rejouer les {missed.length} ratées
              </button>
            )}
            <button className="btn" onClick={onRestart}>
              Nouvelle session
            </button>
            <button className="btn" onClick={onExit}>
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app quiz">
      <header className="quiz-head">
        <button className="link" onClick={onExit}>
          ← Quitter
        </button>
        <span className="mode-badge">{MODE_LABEL[mode] ?? 'Entraînement'}</span>
        <span className="counter">
          {index + 1} / {total}
        </span>
      </header>
      <div className="bar thin">
        <div className="fill" style={{ width: `${(index / total) * 100}%` }} />
      </div>

      <div className="card question">
        <div className="q-meta">
          <span className="tag" style={{ background: theme?.color }}>
            {theme?.short}
          </span>
          {freshIds.has(current.id) && <span className="tag fresh">Jamais vue</span>}
          {current.kind === 'situation' && <span className="tag sit">Mise en situation</span>}
        </div>

        {current.scenario && <p className="scenario">{current.scenario}</p>}
        <h2 className="q-text">{current.q}</h2>

        <ul className="choices">
          {current.choices.map((c, i) => {
            let cls = 'choice'
            if (answered) {
              if (i === current.answer) cls += ' right'
              else if (i === picked) cls += ' wrong'
              else cls += ' dim'
            }
            return (
              <li key={i}>
                <button className={cls} onClick={() => choose(i)} disabled={answered}>
                  <kbd>{i + 1}</kbd>
                  <span>{c}</span>
                </button>
              </li>
            )
          })}
        </ul>

        {answered && (
          <div className={`feedback ${isCorrect ? 'ok' : 'ko'}`}>
            <strong>{isCorrect ? 'Correct' : 'Réponse attendue : ' + current.choices[current.answer]}</strong>
            {current.explanation && <p>{current.explanation}</p>}
            <button ref={nextRef} className="btn primary" onClick={next}>
              {index + 1 === total ? 'Voir le résultat' : 'Question suivante'} <kbd>Entrée</kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
