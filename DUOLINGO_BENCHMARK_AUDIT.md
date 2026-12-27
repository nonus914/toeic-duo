# Audit Benchmark — `toeic-duo` vs Duolingo iOS

> **Mode d'audit** : Lecture seule strict (aucun code, JSON ou asset modifié).
> **Viewports testés** : iPhone SE (`375×667`, DPR 2) et iPhone 14/15 (`390×844`, DPR 2) via Edge MCP.
> **Erreurs console / réseau** : `0` erreur console, `0` erreur HTTP (`4xx`/`5xx`) sur `153` requêtes.
> **Emojis système dans `src/`** : `0` occurrence détectée (regex Unicode sur tous les `.ts`/`.tsx`).

---

## 1. Tableau de score comparatif (/10)

| # | Critère Duolingo iOS | Note actuelle | Standard Duolingo | Preuve chiffrée principale |
|---:|---|---:|---:|---|
| 1 | Mémoire musculaire du pouce & CTA fixe | **5.5 / 10** | 10 / 10 | `VÉRIFIER` (`top:593, bottom:655, left:16, w:343, h:62`) vs `CONTINUER` erreur (`top:591, bottom:643, left:161, w:198, h:52`) → **Δleft `+145px`, Δwidth `-145px`, Δbottom `-12px`, Δheight `-10px`** |
| 2 | Physique tactile 3D & micro-animations (Juice) | **7.0 / 10** | 10 / 10 | `border-b-4 active:border-b-0` dans `ChunkyButton.tsx:30` provoque un saut de `4px` ; `NotebookWordBank` a `layoutId` sans `<LayoutGroup>` ; `sfx.play('tap')` absent sur `CompleteConversationView` et `SpotTheErrorView` |
| 3 | Épuration visuelle, hiérarchie & espace blanc | **6.5 / 10** | 10 / 10 | `Quêtes du jour` consomme **`310px` (46.5% de l'écran `375×667`)** ; `FeedbackBanner` monte à **`287px` (43% de l'écran)** |
| 4 | Personnages & vivacité (SVG vs Rive) | **7.8 / 10** | 10 / 10 | 6 personnages distincts avec 5 expressions (`CastCharacter.tsx`), buste propre `93×102px` à côté de la bulle `241×124px` ; **mais `TapToSpeakView.tsx:241` oublie `onSpeakingChange`** |
| 5 | Popover de traduction mot-à-mot | **8.8 / 10** | 10 / 10 | 1er mot `please` (`left:50, right:270`), dernier mot `afternoon` (`left:63, right:283`) sur `375px` (`inBounds: true`), fermeture `pointerdown` OK |
| 6 | Parcours (`PathPage`) & `BottomNav` | **6.8 / 10** | 10 / 10 | `BottomNav` irréprochable (`5×69×54px`, labels 1 ligne `10px`), `scrollWidth === innerWidth` ; **mais 1er nœud caché sous la nav à `375×667` (`bottom:649 > navTop:589`)** et **bannière d'unité non sticky (`top:-168` à `scrollY=600`)** |
| 7 | Rythme de session, Combo, 3 Cœurs, Revanche & Victoire | **8.2 / 10** | 10 / 10 | 3 cœurs, perte immédiate (`3 → 2`), pitch combo `+1` à `+7` demi-tons, barre `onFire`, Tour de revanche sans perte de cœur, badge *Sans faute !*, jauge `/990` |
| 8 | Interactivité tactile & vocale (Swipe & Speak) | **7.2 / 10** | 10 / 10 | `VocabPage` swipe propre (`overflow-x:hidden`, `touch-action:pan-y`), `TapToSpeakView` avec `mic` (`62px`) et `skip` (`44px`) ; **mais bouton `mute-speaking-15m` = `17px` de haut** (`27px` sous le minimum tactile `44px`) |
| 9 | Contenu, audio & cohérence pédagogique | **8.5 / 10** | 10 / 10 | `540` exercices, `missing_transFr = 0`, `313/313` MP3 générés, `0` erreur 404 sur `153` requêtes réseau |
| 10 | Global (Proximité « vrai Duolingo iOS ») | **7.4 / 10** | 10 / 10 | Socle très solide ; les écarts restants sont surtout de la **précision géométrique et du rythme de pouce**, pas de la refonte structurelle |

**Moyenne des 9 axes mesurés : `7.37 / 10`.**

---

## 2. Mesures détaillées par critère

### Critère 1 — Mémoire musculaire du pouce & bouton CTA fixe (`ExerciseRunner.tsx`, `FeedbackBanner.tsx`, `ChunkyButton.tsx`)
Mesures relevées sur **`375×667`** (`Unité 0 → Niveau 1`, `Appuie sur ce que tu entends`) :
- **`VÉRIFIER` (avant soumission)** : `top: 593px`, `bottom: 655px`, `left: 16px`, `right: 359px`, `width: 343px`, `height: 62px`.
- **`CONTINUER` (mauvaise réponse, `FeedbackBanner`)** : `top: 591px`, `bottom: 643px`, `left: 161px`, `right: 359px`, `width: 198px`, `height: 52px`.
- **`Explain` (mauvaise réponse, `FeedbackBanner`)** : `top: 595px`, `bottom: 639px`, `left: 16px`, `right: 153px`, `width: 137px`, `height: 44px`.
- **Écarts mesurés** :
  - `Δleft = +145px` (le pouce gauche ou centre rate `CONTINUER` et tape **`Explain`** par réflexe !).
  - `Δwidth = -145px` (`343px` → `198px`).
  - `Δbottom = -12px` (`655px` → `643px`) à cause de la double marge `pb-safe` + `pb-3` (`FeedbackBanner.tsx:92,98`).
  - `Δheight = -10px` (`size="lg"` `62px` sur `VÉRIFIER` vs `size="md"` `52px` sur `CONTINUER`).
- **`bannerRect` (mauvaise réponse)** : `top: 380px`, `bottom: 667px`, **`height: 287px` (43 % de la hauteur d'écran iPhone SE)**.

### Critère 2 — Physique tactile 3D & micro-animations
- `ChunkyButton.tsx:30` : `border-b-4 active:border-b-0 active:translate-y-1`. Retirer `border-b-4` au clic change la hauteur réelle de layout de `4px` au lieu d'utiliser une ombre solide `shadow-[0_4px_0_...]` + `active:shadow-none active:translate-y-[4px]`.
- `NotebookWordBank` (`DuolingoQuestionStage.tsx:159-226`) : les tuiles utilisent `layoutId={tok.id}` avec un fantôme `div` de largeur exacte (`text-transparent`), mais aucun `<LayoutGroup>` n'englobe la zone de réponse et la banque.
- `sfx.play('tap')` est bien présent dans `FillGapTilesView.tsx:88` et `NotebookWordBank` (`DuolingoQuestionStage.tsx:167,212`), **mais absent** dans `CompleteConversationView.tsx:62-72` et `SpotTheErrorView.tsx:60-68`.

### Critère 3 — Épuration visuelle, hiérarchie & espace blanc
- **`PathPage` (`375×667`)** : `TopAppBar` (`54px`) + `Quêtes du jour` (`310px`) = **`364px` occupés avant le bandeau Unité 0 (`top: 432px`)**. Le bouton **`Test de placement express (5 min)`** est imbriqué *à l'intérieur* de la carte `Quêtes du jour` (carte/action parasite hors contexte quotidien).
- **`FeedbackBanner` (`375×667`)** : en affichant simultanément `MiloMascot (48px)` + titre + `Réponse attendue` + `englishSentence` encadré + `FR · translationFr` + `explanationShort` + 2 boutons, la hauteur atteint **`287px`**.

### Critère 4 — Personnages & vivacité (`CastCharacter.tsx`)
- Sur `375×667` (`Appuie sur ce que tu entends`) :
  - Buste `CastCharacter` : `left: 16`, `right: 108`, `width: 93px`, `height: 102px`.
  - Bulle de parole : `left: 118`, `right: 359`, `width: 241px`, `height: 124px`.
  - Espacement net `10px`, zéro rognage, flèche gauche bien ancrée.
- Les 5 expressions (`neutral`, `curious`, `speaking`, `happy`, `oops`) et les 6 silhouettes/coiffures (`alex-us`, `claire-uk`, `liam-ca`, `maya-au`, `kenji-us` avec lunettes, `sofia-uk` avec boucles d'oreilles) sont réellement distinctes.
- **Écart** : `TapToSpeakView.tsx:241-247` rend `<DualSpeedAudioButtons>` **sans** passer `onSpeakingChange`, donc la bouche et le halo ne s'animent **pas** pendant l'écoute de la phrase modèle (contrairement à `TapWhatYouHearView.tsx:67`, `TranslateSentenceView.tsx:76` et `CompleteConversationView.tsx:41`).

### Critère 5 — Popover mot-à-mot (`TapToTranslateText.tsx`)
Testé sur `375×667` (`Complète la phrase`, `4` mots cliquables) :
- 1er mot (`please`) : `left: 50`, `right: 270`, `top: 162`, `bottom: 212`, `width: 220` → **`inBounds: true`**.
- Dernier mot (`afternoon`) : `left: 63`, `right: 283`, `top: 225`, `bottom: 275`, `width: 220` → **`inBounds: true`**.
- Fermeture au `pointerdown` extérieur : **`true`**.
- **Point faible** : `maxWidth = 220px` fixe même pour une traduction courte (`"matin"`), ce qui rend la bulle inutilement large et la centre loin du mot sur les bords.

### Critère 6 — Parcours (`PathPage.tsx`) & `BottomNav.tsx`
- **iPhone SE (`375×667`)** :
  - `scrollWidth: 375 === innerWidth: 375` (0 débordement).
  - `u0BannerTop: 432px`, `firstNodeTop: 585px`, `firstNodeBottom: 649px`, `navTop: 589px` → **`firstNodeVisibleAt0: false`** (le 1er nœud vert est masqué sous la `BottomNav` au chargement !).
  - À `scrollY = 600` : `u0BannerStickyAt600: -168px` (pas d'en-tête d'unité sticky).
- **iPhone 14/15 (`390×844`)** :
  - `scrollWidth: 390 === innerWidth: 390` (0 débordement).
  - `firstNodeBottom: 649px <= navTop: 766px` → `firstNodeVisibleAt0: true`.
- **`BottomNav`** : `height: 78px` (avec `pb-safe` 12px), 5 onglets égaux (`69×54px` sur `375px`), tous les labels sur 1 ligne (`labelH: 10px`).

### Critère 7 — Rythme de session, Combo, 3 Cœurs, Revanche & Victoire
- Mécaniques présentes et solides : 3 cœurs (`3 → 2` confirmé sur erreur), barre `onFire` dès `combo >= 3`, carillon pitché `+1` à `+7` demi-tons, écran **« Tour de revanche »** sans retrait de cœur, célébration avec compteur XP animé, jauge `/990` et badge **« Sans faute ! »**.
- **Friction mineure** : sur `FeedbackBanner`, le bouton `Explain` occupe la même rangée que `CONTINUER` même sur une bonne réponse, ce qui casse le réflexe du pouce.

### Critère 8 — Interactivité tactile & vocale
- **`VocabPage` (`390×844`)** : `wrapperOverflowX: "hidden"`, `cardTouchAction: "pan-y"`, `scrollWidth: 390` — aucun conflit horizontal.
- **`TapToSpeakView` (`390×844`)** :
  - `skip-speaking-button` : `top: 325, bottom: 369, height: 44px` (OK).
  - `mic-speak-button` : `top: 404, bottom: 466, height: 62px` (OK).
  - **`mute-speaking-15m` : `top: 375, bottom: 392, height: 17px` (`-27px` sous le minimum iOS `44px` !)**.

### Critère 9 — Contenu, audio & réseau
- `public/data/interactive/exercises.json` : **`540` exercices**, **`missing_transFr = 0`**, `14` exercices `tap-to-speak` courts et naturels (ex. *"Could you please repeat that?"*, *"We need to finalize the contract today."*).
- Audio `edge-tts` : `313/313` fichiers prêts.
- Edge MCP `list_network_requests` : **`153` requêtes, `0` erreur `4xx`/`5xx`**.

---

## 3. Les 8 écarts les plus visibles à l'œil nu

1. **Le 1er nœud vert « COMMENCER » est caché sous la `BottomNav` sur iPhone SE (`375×667`)** — `PathPage.tsx` (`questsHeight: 310px`, `firstNodeBottom: 649 > navTop: 589`).
2. **Le bouton `CONTINUER` saute de `145px` à droite et remonte de `12px` par rapport à `VÉRIFIER`** — `ExerciseRunner.tsx` vs `FeedbackBanner.tsx:92-198`.
3. **La carte `Quêtes du jour` occupe 46,5 % de l'écran d'accueil (`310px`)** et héberge un bouton `Test de placement` qui n'est pas une quête.
4. **Absence d'en-tête d'unité sticky au scroll sur `PathPage`** — à `scrollY = 600`, le bandeau `Unité 0` est déjà à `-168px` hors champ.
5. **Le bandeau `FeedbackBanner` couvre 43 % de l'iPhone SE (`287px`)** en empilant mascote + réponse attendue + phrase anglaise + traduction FR + explication + 2 boutons.
6. **Le lien `Désactiver les exercices vocaux pendant 15 min` ne fait que `17px` de haut** (`TapToSpeakView.tsx:332-340`), coincé à `6px` de `Je ne peux pas parler maintenant`.
7. **La bouche du personnage ne bouge pas pendant l'audio dans `TapToSpeakView.tsx:241-247`** (`onSpeakingChange` manquant).
8. **`ChunkyButton` réduit sa hauteur de layout de `4px` au clic** (`border-b-4 active:border-b-0`, `ChunkyButton.tsx:30`).

---

## 4. Les 8 micro-détails « secret sauce » qui manquent

1. **Alignement pixel-exact `VÉRIFIER` ↔ `CONTINUER`** (même `bottom`, même `height: 52px`, `CONTINUER` pleine largeur et `Explain` en icône/pilule dans l'en-tête du bandeau feedback).
2. **`<LayoutGroup>` autour de `NotebookWordBank`** (`DuolingoQuestionStage.tsx`) pour que le vol des tuiles `layoutId` soit garanti fluide sur chaque re-render.
3. **Bandeau d'unité sticky compact** (`position: sticky; top: 54px`) qui change dynamiquement d'unité et de couleur au scroll.
4. **Repli par défaut des `Quêtes du jour` sur petits écrans** (bandeau compact `1 ligne : Quêtes 0/3 · +50 XP` qui s'ouvre au tap) pour que **le nœud actif vert soit immédiatement visible** sur iPhone SE.
5. **Micro-son `sfx.play('tap')` partout** : ajouter l'appel manquant sur `CompleteConversationView.tsx:66` et `SpotTheErrorView.tsx:64`.
6. **Ombre 3D sans `layout shift`** : remplacer `border-b-4 active:border-b-0` par `shadow-[0_4px_0_...]` + `active:shadow-none active:translate-y-[4px]` dans `ChunkyButton.tsx`.
7. **Largeur auto-ajustée (`w-fit max-w-[220px]`) pour `TapToTranslateText`** au lieu d'une largeur fixe de `220px` même sur `"matin"`.
8. **Auto-lancement discret de l'audio** sur l'entrée d'un exercice `tap-what-you-hear` (après premier geste utilisateur) pour supprimer 1 tap par question comme sur Duolingo.

---

## 5. Plan de rattrapage en 2 sprints chirurgicaux

### Sprint A — Feel & Visuel Duolingo (Impact maximal / Effort faible)
1. **`ExerciseRunner.tsx` + `FeedbackBanner.tsx`** : aligner `VÉRIFIER` et `CONTINUER` au pixel près (`size="md"`, `h-[52px]`, même `bottom`, pleine largeur) ; déplacer `Explain` en bouton compact en haut à droite du bandeau feedback ; plafonner la zone scrollable pour garder le bandeau sous `220px` sur `375×667`.
2. **`PathPage.tsx`** : replier `Quêtes du jour` en **1 ligne compacte (`~52px`)** par défaut pour faire remonter `Unité 0` + le 1er nœud actif largement au-dessus de la `BottomNav` sur `375×667` ; déplacer le bouton `Test de placement express` hors de la carte Quêtes.
3. **`TapToSpeakView.tsx`** : relier `onSpeakingChange` sur `<DualSpeedAudioButtons>` pour animer la bouche/halo pendant la phrase modèle ; donner `min-h-[44px]` au contrôle `mute-speaking-15m` (ou l'intégrer dans un menu compact).

### Sprint B — Polish & Micro-interactions (Finitions premium)
1. **`PathPage.tsx`** : ajouter un bandeau d'unité sticky (`sticky top-[54px]`) suivant l'unité visible via `IntersectionObserver`.
2. **`ChunkyButton.tsx`** : migrer `border-b-4 active:border-b-0` vers `shadow-[0_4px_0_...]` + `active:shadow-none active:translate-y-[4px]` (zéro saut de hauteur).
3. **`DuolingoQuestionStage.tsx`** : envelopper `NotebookWordBank` dans `<LayoutGroup id={...}>`.
4. **`CompleteConversationView.tsx` & `SpotTheErrorView.tsx`** : ajouter `sfx.play('tap')` sur la sélection d'une option.
5. **`TapToTranslateText.tsx`** : utiliser `width: 'auto'` + `maxWidth: 220` pour des infobulles serrées autour des mots courts.
