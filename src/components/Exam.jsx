import { useEffect, useMemo, useState } from 'react'
import { themeByKey } from '../data/index.js'

const fmt = (ms) => {
  const s = Math.floor(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/**
 * Examen blanc : 40 questions, aucune correction avant la fin, comme le jour J.
 * La progression n'est enregistrée qu'au moment de la remise de la copie.
 */
export default function Exam({ questions, onAnswer, onFinish, onExit }) {
  const [answers, setAnswers] = useState(() => Array(questions.length).fill(null))
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    if (done) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [done])

  const current = questions[index]
  const answeredCount = answers.filter((a) => a !== null).length

  const select = (i) => {
    setAnswers((prev) => {
      const next = [...prev]
      next[index] = i
      return next
    })
  }

  const submit = () => {
    const wrong = []
    questions.forEach((q, i) => {
      const good = answers[i] === q.answer
      onAnswer(q.id, good)
      if (!good) wrong.push(q.id)
    })
    onFinish({
      date: new Date().toISOString(),
      total: questions.length,
      score: questions.length - wrong.length,
      durationMs: Date.now() - startedAt,
      wrongIds: wrong,
    })
    setDone(true)
    setConfirming(false)
  }

  const score = useMemo(
    () => questions.reduce((acc, q, i) => acc + (answers[i] === q.answer ? 1 : 0), 0),
    [questions, answers],
  )

  if (done) {
    const pct = Math.round((score / questions.length) * 100)
    return (
      <div className="app quiz">
        <div className="card result">
          <h2>Examen blanc terminé</h2>
          <div className={`score ${pct >= 80 ? 'good' : pct >= 60 ? 'mid' : 'bad'}`}>
            {score} / {questions.length}
            <small>
              {pct} % · durée {fmt(Date.now() - startedAt)}
            </small>
          </div>
          <p className="muted">
            Vos réponses ont été enregistrées : les questions ratées reviendront en priorité dans
            vos prochaines sessions.
          </p>
          <div className="btn-row">
            <button className="btn" onClick={onExit}>
              Retour à l'accueil
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Correction détaillée</h3>
          <ol className="correction">
            {questions.map((q, i) => {
              const good = answers[i] === q.answer
              return (
                <li key={q.id} className={good ? 'ok' : 'ko'}>
                  <div className="corr-head">
                    <span className="tag" style={{ background: themeByKey[q.theme]?.color }}>
                      {themeByKey[q.theme]?.short}
                    </span>
                    <span className={`verdict ${good ? 'ok' : 'ko'}`}>
                      {good ? 'Juste' : answers[i] === null ? 'Sans réponse' : 'Faux'}
                    </span>
                  </div>
                  {q.scenario && <p className="scenario">{q.scenario}</p>}
                  <p className="q">{q.q}</p>
                  {!good && answers[i] !== null && (
                    <p className="given">Votre réponse : {q.choices[answers[i]]}</p>
                  )}
                  <p className="a">Réponse : {q.choices[q.answer]}</p>
                  {q.explanation && <p className="expl">{q.explanation}</p>}
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    )
  }

  return (
    <div className="app quiz">
      <header className="quiz-head">
        <button className="link" onClick={onExit}>
          ← Abandonner
        </button>
        <span className="mode-badge exam">Examen blanc</span>
        <span className="counter">
          {fmt(now - startedAt)} · {answeredCount}/{questions.length} répondues
        </span>
      </header>

      <div className="grid-nav">
        {questions.map((q, i) => (
          <button
            key={q.id}
            className={`sq ${answers[i] !== null ? 'filled' : ''} ${i === index ? 'here' : ''}`}
            onClick={() => setIndex(i)}
            title={`Question ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="card question">
        <div className="q-meta">
          <span className="tag" style={{ background: themeByKey[current.theme]?.color }}>
            {themeByKey[current.theme]?.short}
          </span>
          {current.kind === 'situation' && <span className="tag sit">Mise en situation</span>}
          <span className="counter">Question {index + 1} / {questions.length}</span>
        </div>

        {current.scenario && <p className="scenario">{current.scenario}</p>}
        <h2 className="q-text">{current.q}</h2>

        <ul className="choices">
          {current.choices.map((c, i) => (
            <li key={i}>
              <button
                className={`choice ${answers[index] === i ? 'picked' : ''}`}
                onClick={() => select(i)}
              >
                <kbd>{i + 1}</kbd>
                <span>{c}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="btn-row">
          <button className="btn" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
            ← Précédente
          </button>
          <button
            className="btn"
            disabled={index === questions.length - 1}
            onClick={() => setIndex((i) => i + 1)}
          >
            Suivante →
          </button>
          <button className="btn primary" onClick={() => setConfirming(true)}>
            Remettre la copie
          </button>
        </div>

        {confirming && (
          <div className="confirm">
            <p>
              {answeredCount < questions.length
                ? `Il reste ${questions.length - answeredCount} question(s) sans réponse. Remettre quand même ?`
                : 'Remettre la copie et voir la correction ?'}
            </p>
            <div className="btn-row">
              <button className="btn primary" onClick={submit}>
                Oui, corriger
              </button>
              <button className="btn" onClick={() => setConfirming(false)}>
                Continuer l'examen
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
