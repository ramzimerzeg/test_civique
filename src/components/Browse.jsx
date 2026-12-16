import { useMemo, useState } from 'react'
import { THEMES, themeByKey } from '../data/index.js'
import { statusOf, STATUS, isDue, successRate } from '../lib/srs.js'

const STATUS_FILTERS = [
  { key: 'all', label: 'Toutes' },
  { key: 'never', label: 'Jamais vues' },
  { key: 'due', label: 'À réviser' },
  { key: 'failed', label: 'Déjà ratées' },
  { key: 'mastered', label: 'Acquises' },
]

const STATUS_LABEL = {
  [STATUS.NEW]: 'Jamais vue',
  [STATUS.LEARNING]: 'En cours',
  [STATUS.REVIEWING]: 'En consolidation',
  [STATUS.MASTERED]: 'Acquise',
}

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

export default function Browse({ questions, progress }) {
  const [theme, setTheme] = useState('all')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)

  const filtered = useMemo(() => {
    const needle = normalize(search.trim())
    return questions.filter((q) => {
      if (theme !== 'all' && q.theme !== theme) return false

      const item = progress.items[q.id]
      const st = statusOf(item)
      if (status === 'never' && st !== STATUS.NEW) return false
      if (status === 'due' && !isDue(item)) return false
      if (status === 'failed' && !(item && item.ko > 0)) return false
      if (status === 'mastered' && st !== STATUS.MASTERED) return false

      if (needle) {
        const hay = normalize(
          [q.q, q.scenario ?? '', q.choices.join(' '), q.explanation ?? ''].join(' '),
        )
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [questions, progress, theme, status, search])

  return (
    <div className="stack">
      <section className="card">
        <h2>Fiches de révision</h2>
        <p className="muted">
          Toutes les questions, consultables librement. Utile pour relire avant l'examen — les
          consultations ici ne comptent pas comme des réponses et ne modifient pas votre
          progression.
        </p>

        <div className="filters">
          <input
            type="search"
            placeholder="Rechercher un mot (laïcité, 1789, Marianne…)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="chips">
            <button
              className={theme === 'all' ? 'chip on' : 'chip'}
              onClick={() => setTheme('all')}
            >
              Tous les thèmes
            </button>
            {THEMES.map((t) => (
              <button
                key={t.key}
                className={theme === t.key ? 'chip on' : 'chip'}
                onClick={() => setTheme(t.key)}
                style={theme === t.key ? { background: t.color, borderColor: t.color } : undefined}
              >
                {t.short}
              </button>
            ))}
          </div>
          <div className="chips">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.key}
                className={status === s.key ? 'chip on' : 'chip'}
                onClick={() => setStatus(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <p className="count">
          {filtered.length} question{filtered.length > 1 ? 's' : ''} affichée
          {filtered.length > 1 ? 's' : ''}
        </p>
      </section>

      <ul className="fiches">
        {filtered.map((q) => {
          const item = progress.items[q.id]
          const st = statusOf(item)
          const rate = successRate(item)
          const open = openId === q.id
          return (
            <li key={q.id} className={`card fiche ${open ? 'open' : ''}`}>
              <button className="fiche-head" onClick={() => setOpenId(open ? null : q.id)}>
                <span className="tag" style={{ background: themeByKey[q.theme]?.color }}>
                  {themeByKey[q.theme]?.short}
                </span>
                <span className="fiche-q">{q.q}</span>
                <span className={`state ${st}`}>{STATUS_LABEL[st]}</span>
              </button>

              {open && (
                <div className="fiche-body">
                  {q.scenario && <p className="scenario">{q.scenario}</p>}
                  <ul className="choices static">
                    {q.choices.map((c, i) => (
                      <li key={i} className={i === q.answer ? 'right' : ''}>
                        {c}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="expl">{q.explanation}</p>}
                  <p className="muted small">
                    {item && item.seen > 0
                      ? `Vue ${item.seen} fois · ${Math.round(rate * 100)} % de réussite · ${item.ko} erreur(s)`
                      : "Jamais posée pour l'instant"}
                    {' · '}
                    <code>{q.id}</code>
                  </p>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {filtered.length === 0 && (
        <div className="notice">Aucune question ne correspond à ces filtres.</div>
      )}
    </div>
  )
}
