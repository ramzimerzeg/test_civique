import { useMemo } from 'react'
import { THEMES, themeByKey } from '../data/index.js'
import { counters } from '../lib/selection.js'
import { weaknessScore, successRate, statusOf, STATUS } from '../lib/srs.js'

const fmtDate = (iso) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

const fmtDur = (ms) => `${Math.floor(ms / 60000)} min`

export default function Stats({ bank, progress }) {
  const all = useMemo(() => [...bank.knowledge, ...bank.situations], [bank])
  const global = useMemo(() => counters(all, progress), [all, progress])

  const answers = useMemo(() => {
    let seen = 0
    let ok = 0
    for (const it of Object.values(progress.items)) {
      seen += it.seen
      ok += it.ok
    }
    return { seen, ok, rate: seen === 0 ? null : ok / seen }
  }, [progress])

  const rows = useMemo(
    () =>
      THEMES.map((t) => {
        const pool = all.filter((q) => q.theme === t.key)
        const c = counters(pool, progress)
        let seen = 0
        let ok = 0
        for (const q of pool) {
          const it = progress.items[q.id]
          if (it) {
            seen += it.seen
            ok += it.ok
          }
        }
        return { ...t, ...c, rate: seen === 0 ? null : ok / seen }
      }).filter((r) => r.total > 0),
    [all, progress],
  )

  const hardest = useMemo(
    () =>
      all
        .map((q) => ({ q, item: progress.items[q.id] }))
        .filter((r) => r.item && r.item.ko > 0)
        .sort((a, b) => weaknessScore(b.item) - weaknessScore(a.item))
        .slice(0, 10),
    [all, progress],
  )

  const nextDue = useMemo(() => {
    const dates = Object.values(progress.items)
      .filter((it) => it.due && statusOf(it) !== STATUS.NEW)
      .map((it) => new Date(it.due).getTime())
      .filter((t) => t > Date.now())
      .sort((a, b) => a - b)
    return dates[0] ?? null
  }, [progress])

  return (
    <div className="stack">
      <section className="card">
        <h2>Progression générale</h2>
        <div className="kpis">
          <div className="kpi">
            <strong>{global.seen}</strong>
            <span>questions rencontrées</span>
          </div>
          <div className="kpi accent">
            <strong>{global.never}</strong>
            <span>jamais vues</span>
          </div>
          <div className="kpi">
            <strong>{global.mastered}</strong>
            <span>acquises</span>
          </div>
          <div className="kpi">
            <strong>{answers.rate === null ? '—' : `${Math.round(answers.rate * 100)} %`}</strong>
            <span>de réussite ({answers.seen} réponses)</span>
          </div>
        </div>
        {nextDue && (
          <p className="muted">
            Prochaine révision programmée : {fmtDate(new Date(nextDue).toISOString())}
          </p>
        )}
      </section>

      <section className="card">
        <h3>Détail par thème</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Thème</th>
              <th>Vues</th>
              <th>Jamais vues</th>
              <th>À réviser</th>
              <th>Acquises</th>
              <th>Réussite</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  <span className="dot" style={{ background: r.color }} /> {r.short}
                </td>
                <td>
                  {r.seen}/{r.total}
                </td>
                <td className={r.never > 0 ? 'warn' : ''}>{r.never}</td>
                <td>{r.due}</td>
                <td>{r.mastered}</td>
                <td>{r.rate === null ? '—' : `${Math.round(r.rate * 100)} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {hardest.length > 0 && (
        <section className="card">
          <h3>Vos dix questions les plus fragiles</h3>
          <ol className="hardest">
            {hardest.map(({ q, item }) => (
              <li key={q.id}>
                <span className="tag" style={{ background: themeByKey[q.theme]?.color }}>
                  {themeByKey[q.theme]?.short}
                </span>
                <div>
                  <p className="q">{q.q}</p>
                  <p className="a">→ {q.choices[q.answer]}</p>
                  <p className="muted small">
                    {item.ko} erreur(s) sur {item.seen} · {Math.round(successRate(item) * 100)} % de
                    réussite
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card">
        <h3>Historique des examens blancs</h3>
        {progress.exams.length === 0 ? (
          <p className="muted">Aucun examen blanc passé pour l'instant.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Score</th>
                <th>%</th>
                <th>Durée</th>
              </tr>
            </thead>
            <tbody>
              {progress.exams.map((e, i) => {
                const pct = Math.round((e.score / e.total) * 100)
                return (
                  <tr key={i}>
                    <td>{fmtDate(e.date)}</td>
                    <td>
                      {e.score}/{e.total}
                    </td>
                    <td className={pct >= 80 ? 'good' : pct >= 60 ? '' : 'warn'}>{pct} %</td>
                    <td>{fmtDur(e.durationMs)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
