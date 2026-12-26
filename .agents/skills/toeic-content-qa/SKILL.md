---
name: toeic-content-qa
description: Valide et génère des exercices TOEIC L&R conformes au format ETS officiel (Parts 1 à 7, 13 contextes professionnels, 12 pièges grammaticaux) au format JSON strict.
---

# Protocole de qualité TOEIC L&R

Lors de la création ou de la relecture de tout fichier JSON dans `public/data/toeic/` :

1. **Unicité stricte de la réponse** : une seule option doit être grammaticalement et sémantiquement correcte. Aucun distracteur ne doit être défendable dans le contexte.
2. **Nombre exact d'options** :
   - Part 2 : exactement 3 options (`A`, `B`, `C`), texte masqué pendant l'écoute.
   - Parts 1, 3, 4, 5, 6, 7 : exactement 4 options (`A`, `B`, `C`, `D`).
3. **Distribution équilibrée** : sur tout lot >= 20 questions, chaque lettre correcte doit représenter entre 20 % et 30 % des réponses.
4. **Étiquetage grammatical obligatoire (Parts 5 et 6)** : chaque question doit porter un `grammarTag` parmi les 12 structures clés :
   `word-form`, `tense`, `agreement`, `passive`, `preposition`, `connector`, `gerund-infinitive`, `pronoun`, `relative-clause`, `adjective-ed-ing`, `collocation`, `inversion-subjunctive`.
5. **Pièges réalistes ETS** :
   - Part 1 : inclure au moins un piège phonétique (homophone) ou de voix passive (`is being` vs `has been`).
   - Part 2 : inclure des réponses indirectes naturelles et des distracteurs qui répètent un mot de la question.
   - Part 7 : reformuler la bonne réponse par paraphrase plutôt que de copier mot pour mot le texte source ; dans les doubles/triples passages, inclure des questions nécessitant de croiser deux documents.
6. **Explication pédagogique (`explanationFr`)** : rédiger en français concis la règle clé et la raison exacte pour laquelle les distracteurs échouent.
7. **Validation automatique** : toujours exécuter le validateur de schéma JSON avant de déclarer la tâche terminée.