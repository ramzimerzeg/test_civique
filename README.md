# Entraînement — examen civique (naturalisation)

Application locale d'entraînement à l'examen civique, avec répétition espacée, suivi des
questions jamais vues et examen blanc en conditions réelles.

## Démarrer

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # version optimisée dans dist/
```

Aucun serveur, aucun compte : tout tourne dans le navigateur, et la progression est enregistrée
en local (`localStorage`).

## Comment travailler avec

Cinq façons d'attaquer les questions, choisies depuis l'accueil :

| Mode | À quoi il sert |
|---|---|
| **Continuer l'entraînement** | Le mode par défaut : révisions dues en priorité, complétées par des questions jamais vues. C'est celui à utiliser tous les jours. |
| **Découvrir du neuf** | Uniquement des questions jamais rencontrées, dans l'ordre du programme. |
| **Réviser** | Uniquement ce que l'algorithme estime être en train de s'oublier. |
| **Points faibles** | Les questions déjà ratées, classées de la plus fragile à la moins fragile. |
| **Examen blanc** | 40 questions (28 de connaissances + 12 mises en situation), aucune correction avant la remise de la copie, chronomètre. |

Un entraînement par thème est également possible depuis la liste des thèmes.

### Ne pas perdre le fil

C'est le point central de l'application :

- l'accueil affiche en grand le **nombre de questions jamais vues** sur le total, thème par thème ;
- l'onglet **Fiches** permet de filtrer explicitement sur « jamais vues », « à réviser », « déjà
  ratées » ou « acquises » ;
- l'onglet **Progression** donne le taux de réussite par thème, les dix questions les plus
  fragiles et l'historique des examens blancs.

### La répétition espacée

Système de Leitner à 6 boîtes. Une bonne réponse fait monter d'une boîte, une erreur ramène à
zéro :

| Boîte | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Revoir dans | 10 min | 1 jour | 3 jours | 7 jours | 16 jours | 35 jours |

Une question est dite **acquise** à partir de la boîte 4. L'ordre des propositions est mélangé à
chaque passage : impossible de mémoriser « c'était la deuxième ».

Raccourcis clavier pendant une session : `1`–`4` pour répondre, `Entrée` pour passer à la suite.

## La banque de questions

L'examen officiel repose sur **258 questions de connaissances** publiées par le ministère de
l'Intérieur, plus **12 mises en situation** non publiées. Le jour J, 40 questions sont tirées :
28 de connaissances et les 12 mises en situation.

L'application contient **les 258 questions de connaissances**, dans l'ordre et avec la
numérotation officiels : chaque question porte l'identifiant `NAT001` à `NAT258`, affiché en bas
de sa fiche. Vous pouvez ainsi la croiser avec n'importe quelle autre source.

Trois précisions sur ce contenu :

- **Les énoncés** suivent la liste officielle.
- **Les propositions de réponse et les explications** ont été rédigées pour l'entraînement. Le
  ministère ne publie pas les réponses : elles s'appuient sur le droit en vigueur et le Livret du
  citoyen, mais la formulation exacte des choix le jour J peut différer.
- **Les 12 mises en situation** ne sont pas publiées. Celles fournies sont des scénarios
  représentatifs, construits sur les mêmes principes (laïcité, égalité femmes-hommes, ordre
  public, devoirs du citoyen).

### Remplacer ou compléter la banque

Vous pouvez importer votre propre fichier depuis **Réglages → Importer une banque de questions**.
Le moteur de révision, les statistiques et le suivi des questions jamais vues s'appliquent alors
à la nouvelle banque.

```json
{
  "knowledge": [
    {
      "id": "NAT001",
      "theme": "republique",
      "q": "Quelle est la devise de la République française ?",
      "choices": ["Liberté, Égalité, Fraternité", "Travail, Famille, Patrie"],
      "answer": 0,
      "explanation": "Facultatif mais très utile pour réviser."
    }
  ],
  "situations": [
    {
      "id": "SIT01",
      "scenario": "Le contexte de la mise en situation.",
      "q": "Que faites-vous ?",
      "choices": ["La bonne conduite", "Une conduite contraire aux valeurs"],
      "answer": 0
    }
  ]
}
```

Thèmes acceptés : `republique`, `institutions`, `droits`, `histoire`, `societe`, `situations`.

L'`id` est la clé de la progression : gardez-le stable d'une version à l'autre, sinon la question
repasse en « jamais vue ».

## Structure

```
src/
  data/
    theme-republique.json    NAT001-NAT038  principes, valeurs, laïcité
    theme-institutions.json  NAT039-NAT094  institutions, élections, Europe
    theme-droits.json        NAT095-NAT131  droits et devoirs du citoyen
    theme-histoire.json      NAT132-NAT214  histoire, géographie, culture
    theme-societe.json       NAT215-NAT258  vivre dans la société française
    situations.json          SIT01-SIT12    mises en situation
    index.js                 assemblage, thèmes, validation d'une banque importée
  lib/
    srs.js                   répétition espacée (Leitner)
    selection.js             construction des sessions et de l'examen blanc
    storage.js               persistance locale, export/import
  components/
    Dashboard.jsx  Quiz.jsx  Exam.jsx  Browse.jsx  Stats.jsx  Settings.jsx
```

## Sauvegarde

La progression vit dans le `localStorage` de ce navigateur : elle disparaît si vous videz les
données du site. **Réglages → Exporter ma progression** produit un fichier JSON à conserver ou à
réimporter sur une autre machine.
