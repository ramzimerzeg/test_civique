import { useMemo, useState } from 'react'
import { THEMES, OFFICIAL_TARGET } from '../data/index.js'
import { counters } from '../lib/selection.js'

const EMPTY_MESSAGES = {
  new: "Bravo : vous avez déjà rencontré toutes les questions de ce lot. Passez en révision.",
  due: "Rien à réviser pour l'instant — revenez plus tard, ou attaquez des questions jamais vues.",
  weak: "Aucune question ratée en mémoire. Continuez à découvrir de nouvelles questions.",
  mixed: 'Aucune question disponible pour cette sélection.',
}

export default function Dashboard({ bank, progress, prefs, onPrefs, onStart, onExam }) {
  const [notice, setNotice] = useState(null)

  const all = useMemo(() => [...bank.knowledge, ...bank.situations], [bank])
  const global = useMemo(() => counters(all, progress), [all, progress])

  const perTheme = useMemo(
    () =>
      THEMES.map((t) => {
        const pool = all.filter((q) => q.theme === t.key)
        return { ...t, pool, stats: counters(pool, progress) }
      }).filter((t) => t.pool.length > 0),
    [all, progress],
  )

  const launch = (mode, themeKey) => {
    const res = onStart(mode, themeKey)
    setNotice(res?.empty ? EMPTY_MESSAGES[mode] ?? EMPTY_MESSAGES.mixed : null)
  }

  const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100))
  const coverage = pct(global.seen, global.total)
  const complete = bank.knowledge.length >= OFFICIAL_TARGET.knowledge

  return (
    <div className="stack">
      <section className="card hero">
        <div className="hero-main">
          <h2>Où en êtes-vous ?</h2>
          <div className="bigstat">
            <strong>{global.never}</strong>
            <span>
              question{global.never > 1 ? 's' : ''} jamais vue{global.never > 1 ? 's' : ''}
              <em> sur {global.total}</em>
            </span>
          </div>
          <div className="bar big">
            <div className="fill" style={{ width: `${coverage}%` }} />
          </div>
          <p className="muted">
            {global.seen} rencontrée{global.seen > 1 ? 's' : ''} ({coverage} %) ·{' '}
            {global.mastered} acquise{global.mastered > 1 ? 's' : ''} ·{' '}
            <strong>{global.due}</strong> à réviser aujourd'hui
          </p>
        </div>

        <div className="hero-actions">
          <button className="btn primary" onClick={() => launch('mixed')}>
            Continuer l'entraînement
            <small>Révisions dues + nouvelles questions</small>
          </button>
          <div className="btn-row">
            <button className="btn" onClick={() => launch('new')}>
              Découvrir du neuf
              <small>{global.never} restantes</small>
            </button>
            <button className="btn" onClick={() => launch('due')}>
              Réviser
              <small>{global.due} dues</small>
            </button>
            <button className="btn" onClick={() => launch('weak')}>
              Points faibles
              <small>Ce que vous ratez</small>
            </button>
          </div>
          <button className="btn exam" onClick={onExam}>
            Examen blanc — 40 questions
            <small>28 connaissances + 12 mises en situation, en conditions réelles</small>
          </button>
        </div>
      </section>

      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}

      <section className="card">
        <div className="card-head">
          <h3>Progression par thème</h3>
          <label className="size-select">
            Questions par session
            <select
              value={prefs.sessionSize}
              onChange={(e) => onPrefs({ ...prefs, sessionSize: Number(e.target.value) })}
            >
              {[10, 15, 20, 30, 40].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul className="themes">
          {perTheme.map((t) => {
            const done = pct(t.stats.seen, t.stats.total)
            return (
              <li key={t.key}>
                <div className="theme-line">
                  <span className="dot" style={{ background: t.color }} />
                  <span className="theme-label">{t.label}</span>
                  <span className="theme-num">
                    {t.stats.seen}/{t.stats.total}
                  </span>
                  <button className="btn small" onClick={() => launch('mixed', t.key)}>
                    S'entraîner
                  </button>
                </div>
                <div className="bar">
                  <div className="fill" style={{ width: `${done}%`, background: t.color }} />
                </div>
                <p className="theme-meta muted">
                  {t.stats.never > 0 ? (
                    <>
                      <strong>{t.stats.never}</strong> jamais vue
                      {t.stats.never > 1 ? 's' : ''}
                    </>
                  ) : (
                    'Toutes vues au moins une fois'
                  )}
                  {t.stats.due > 0 && <> · {t.stats.due} à réviser</>}
                  {t.stats.mastered > 0 && <> · {t.stats.mastered} acquises</>}
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="card note">
        <h3>À propos de cette banque de questions</h3>
        <p>
          L'examen officiel s'appuie sur <strong>{OFFICIAL_TARGET.knowledge} questions de
          connaissances</strong> et <strong>{OFFICIAL_TARGET.situations} mises en situation</strong>.
          Le jour J, 40 questions sont tirées au sort : 28 de connaissances et les 12 mises en
          situation.
        </p>
        <p>
          Cette application contient <strong>{bank.knowledge.length}</strong> questions de
          connaissances et <strong>{bank.situations.length}</strong> mises en situation
          {bank.custom && ' (banque importée par vos soins)'}.
          {complete && ' La banque de connaissances est donc complète.'}
        </p>
        {!bank.custom && (
          <>
            <p className="muted">
              Les énoncés des {OFFICIAL_TARGET.knowledge} questions de connaissances suivent la
              liste officielle et sa numérotation (<code>NAT001</code> à{' '}
              <code>NAT{OFFICIAL_TARGET.knowledge}</code>, visible sur chaque fiche). Les
              propositions de réponse et les explications ont été rédigées pour l'entraînement :
              elles ne sont pas celles du ministère.
            </p>
            <p className="muted">
              Les 12 mises en situation ne sont pas publiées par le ministère. Celles-ci sont des
              scénarios représentatifs, construits sur les mêmes principes que l'examen.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
