import { useRef, useState } from 'react'
import { validateBank, THEMES } from '../data/index.js'
import {
  exportAll,
  importAll,
  loadProgress,
  resetProgress,
  saveCustomBank,
  clearCustomBank,
} from '../lib/storage.js'

const download = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const TEMPLATE = {
  knowledge: [
    {
      id: 'OFF001',
      theme: 'republique',
      q: 'Quelle est la devise de la République française ?',
      choices: ['Liberté, Égalité, Fraternité', 'Travail, Famille, Patrie'],
      answer: 0,
      explanation: 'Facultatif, mais très utile pour réviser.',
    },
  ],
  situations: [
    {
      id: 'OFFS01',
      theme: 'situations',
      scenario: 'Décrivez ici le contexte de la mise en situation.',
      q: 'Que faites-vous ?',
      choices: ['La bonne conduite', 'Une conduite contraire aux valeurs de la République'],
      answer: 0,
      explanation: 'Facultatif.',
    },
  ],
}

export default function Settings({ bank, prefs, onPrefs, onBankChange, onProgressChange }) {
  const [msg, setMsg] = useState(null)
  const bankInput = useRef(null)
  const saveInput = useRef(null)

  const readJson = (file, onOk) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        onOk(JSON.parse(reader.result))
      } catch (err) {
        setMsg({ type: 'error', text: `Fichier illisible : ${err.message}` })
      }
    }
    reader.readAsText(file)
  }

  const handleBankFile = (file) => {
    if (!file) return
    readJson(file, (raw) => {
      try {
        const valid = validateBank(raw)
        saveCustomBank(raw)
        onBankChange(raw)
        setMsg({
          type: 'ok',
          text: `Banque importée : ${valid.knowledge.length} questions de connaissances et ${valid.situations.length} mises en situation.`,
        })
      } catch (err) {
        setMsg({ type: 'error', text: `Import refusé — ${err.message}` })
      }
    })
  }

  const handleSaveFile = (file) => {
    if (!file) return
    readJson(file, (raw) => {
      try {
        importAll(raw)
        onProgressChange(loadProgress())
        if (raw.bank) onBankChange(raw.bank)
        setMsg({ type: 'ok', text: 'Sauvegarde restaurée.' })
      } catch (err) {
        setMsg({ type: 'error', text: `Restauration impossible — ${err.message}` })
      }
    })
  }

  return (
    <div className="stack">
      {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}

      <section className="card">
        <h2>Session d'entraînement</h2>
        <label className="field">
          Nombre de questions par session
          <select
            value={prefs.sessionSize}
            onChange={(e) => onPrefs({ ...prefs, sessionSize: Number(e.target.value) })}
          >
            {[10, 15, 20, 30, 40].map((n) => (
              <option key={n} value={n}>
                {n} questions
              </option>
            ))}
          </select>
        </label>
        <p className="muted">
          Vingt questions par session est un bon rythme : assez pour progresser, assez court pour
          s'y remettre tous les jours. La régularité compte plus que la durée.
        </p>
      </section>

      <section className="card">
        <h2>Sauvegarde de votre progression</h2>
        <p className="muted">
          Votre progression est enregistrée dans ce navigateur. Exportez-la si vous changez
          d'ordinateur ou videz vos données de navigation.
        </p>
        <div className="btn-row">
          <button
            className="btn"
            onClick={() => download('naturalisation-sauvegarde.json', exportAll())}
          >
            Exporter ma progression
          </button>
          <button className="btn" onClick={() => saveInput.current?.click()}>
            Restaurer une sauvegarde
          </button>
          <input
            ref={saveInput}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => handleSaveFile(e.target.files?.[0])}
          />
        </div>
      </section>

      <section className="card">
        <h2>Banque de questions</h2>
        <p>
          Banque active :{' '}
          <strong>
            {bank.custom ? 'banque importée' : "banque fournie avec l'application"}
          </strong>{' '}
          — {bank.knowledge.length} questions de connaissances, {bank.situations.length} mises en
          situation.
        </p>
        <p className="muted">
          L'examen officiel repose sur 258 questions de connaissances publiées par le ministère de
          l'Intérieur, plus 12 mises en situation non publiées. Si vous disposez de la liste
          officielle, mettez-la au format ci-dessous et importez-la : le moteur de révision, les
          statistiques et le suivi des questions jamais vues s'appliqueront automatiquement.
        </p>

        <div className="btn-row">
          <button className="btn primary" onClick={() => bankInput.current?.click()}>
            Importer une banque de questions
          </button>
          <input
            ref={bankInput}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => handleBankFile(e.target.files?.[0])}
          />
          <button className="btn" onClick={() => download('modele-banque.json', TEMPLATE)}>
            Télécharger un modèle
          </button>
          {bank.custom && (
            <button
              className="btn danger"
              onClick={() => {
                clearCustomBank()
                onBankChange(null)
                setMsg({ type: 'ok', text: "Retour à la banque fournie avec l'application." })
              }}
            >
              Revenir à la banque par défaut
            </button>
          )}
        </div>

        <details className="details">
          <summary>Format attendu du fichier JSON</summary>
          <pre>{`{
  "knowledge": [
    {
      "id": "OFF001",              // identifiant unique et stable
      "theme": "republique",       // ${THEMES.map((t) => t.key).join(' | ')}
      "q": "Texte de la question",
      "choices": ["Bonne réponse", "Distracteur", "..."],
      "answer": 0,                 // index de la bonne réponse
      "explanation": "Facultatif"
    }
  ],
  "situations": [
    { "id": "OFFS01", "scenario": "...", "q": "...", "choices": [...], "answer": 0 }
  ]
}`}</pre>
          <p className="muted small">
            L'identifiant <code>id</code> est la clé de votre progression : gardez-le stable d'une
            version à l'autre, sinon la question sera considérée comme jamais vue.
          </p>
        </details>
      </section>

      <section className="card danger-zone">
        <h2>Réinitialisation</h2>
        <p className="muted">
          Efface l'historique, les statuts et les dates de révision. Les questions redeviennent
          toutes « jamais vues ». Cette action est irréversible.
        </p>
        <button
          className="btn danger"
          onClick={() => {
            if (!window.confirm('Effacer définitivement toute votre progression ?')) return
            onProgressChange(resetProgress())
            setMsg({ type: 'ok', text: 'Progression remise à zéro.' })
          }}
        >
          Effacer toute ma progression
        </button>
      </section>
    </div>
  )
}
