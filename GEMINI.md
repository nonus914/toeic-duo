# Projet : TOEIC Master (PWA mobile façon Duolingo Premium pour le TOEIC L&R)

## Objectif & Contexte
Application PWA mobile personnelle, offline-first, déployée gratuitement sur Cloudflare Pages (compatible wrapper Capacitor 8 Android), conçue pour préparer le TOEIC Listening & Reading avec une ergonomie inspirée de Duolingo Premium (zéro pub, pratique illimitée, parcours visuel, streak, XP, Practice Hub, Explain My Answer).
Seuils de référence : B2 ingénieur CTI >= 785 pts (400 Listening + 385 Reading), cible excellence C1 >= 945 pts (objectif 950–990).

## Stack Technique Imposée
- Frontend : React + TypeScript strict + Vite + Tailwind CSS + `vite-plugin-pwa`
- Animations & Polish UI : `framer-motion` (transitions GPU `transform`/`opacity`), `canvas-confetti`, `lucide-react`, Web Audio API pour bruitages courts CC0
- Base locale : Dexie.js v4 (`dexie`, `dexie-react-hooks`, `dexie-export-import`)
- Répétition espacée : `ts-fsrs` (FSRS-7 par défaut, middlewares `desiredRetention`, `learningSteps`, `leech`, `stats`)
- Backend léger : Cloudflare Pages Function (`functions/api/explain.ts`) proxy vers Google AI Studio (`gemini-3.8-flash` ou `gemini-3.5-flash-lite`) avec cache local dans Dexie
- Vérification obligatoire : `npm test` + `npm run build` après chaque lot de modifications

## Design System « Chunky 3D » & Mascotte (Milo)
- Polices : Nunito (600, 700, 800) pour l'UI, JetBrains Mono pour les timers et scores.
- Couleurs : Vert `#58CC02` (ombre `#46A302`), Orange `#FF9600` (ombre `#E07B00`), Turquoise `#1CB0F6` (ombre `#1899D6`), Rouge doux `#FF4B4B`, Dark mode `#131F24`.
- Boutons tactiles 3D : `rounded-2xl border-b-4 active:border-b-0 active:translate-y-1 transition-transform`.
- Mascotte Milo dans `public/mascot/` (`idle.png`, `happy.png`, `celebrate.png`, `thinking.png`, `oops.png`), avec fallback SVG propre si une image manque encore.
- Deux modes visuels stricts :
  1. Mode Gamifié (Parcours & Drills) : parcours sinueux en S, barre de progression animée, combos, confettis, sons courts, réactions de Milo.
  2. Mode Focus Examen (Examen Blanc 2h00) : interface sobre, pas de confettis, pas de sons de récompense, mascotte masquée.

## Contraintes Mobiles Critiques (iOS 26+ & Android)
- Mobile-first strict (viewport de référence 390x844, `env(safe-area-inset-*)`, zones tactiles >= 44px).
- NE JAMAIS mettre en cache toute la bibliothèque MP3 dans le Service Worker (plafond Cache API Safari ~50 Mo) : cacher l'App Shell + JSON uniquement, streamer les MP3 à la demande.
- Audio Listening : déverrouillage `AudioContext` sur geste utilisateur explicite ; en mode examen, écoute UNIQUE stricte (aucune pause ni retour arrière) ; phase de pré-lecture chronométrée avant l'audio pour Parts 3 et 4 ; lien discret de secours si lecture bloquée en PWA iOS.
- Réglages : bouton Export/Import JSON complet de la base Dexie + appel `navigator.storage.persist()`.

## Règles Métier ETS TOEIC L&R
- 7 Parts exactes :
  - P1 : 6 Q (photo + 4 descriptions audio cachées)
  - P2 : 25 Q (audio pur, 3 choix A/B/C sans texte)
  - P3 : 39 Q (13 dialogues x 3 Q, 2 ou 3 locuteurs, parfois avec graphique/tableau)
  - P4 : 30 Q (10 exposés x 3 Q, parfois avec graphique/tableau)
  - P5 : 30 Q (phrases à trous, 4 choix)
  - P6 : 16 Q (4 textes x 4 blancs dont 1 phrase entière à insérer par texte)
  - P7 : 54 Q (29 passages simples + 25 doubles/triples passages avec vue à onglets sur mobile)
- Score indicatif : 5–495 par section, 10–990 total, aucune pénalité pour mauvaise réponse, affichage séparé Listening et Reading + niveaux CECRL.
- Chronomètre Reading 75 min avec jalons visuels : 10 min P5, 10 min P6, 55 min P7.