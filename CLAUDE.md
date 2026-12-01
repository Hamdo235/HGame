# Notes pour Claude — projets de jeux de l'utilisateur

## Contexte de l'utilisateur
- Joue et teste sur **iPhone**, n'a **pas de Mac** (donc pas de Swift/Xcode, pas d'App Store).
- Parle français. Aime les jeux d'action style anime, le fantasme de puissance, les transformations.
- Ses apps et jeux sont livrés comme **web apps jouables dans Safari** (artefact claude.ai privé + code sur GitHub),
  ajoutables à l'écran d'accueil comme une vraie app.

## Ce qui marche (approche validée sur Limit Breaker)
- **JavaScript + Three.js** (WebGL), sans moteur ni build : des fichiers `js/*.js` chargés dans `index.html`.
  Three.js r149 chargé depuis jsDelivr, avec une copie de secours dans `vendor/three.min.js`.
- **Tout est généré en code** : personnages (formes arrondies, rendu toon + contours façon manga),
  animations par poses, effets (particules, auras, rayons), arènes, **sons et musique en Web Audio**.
  Aucune image, aucun modèle 3D, aucun son enregistré.
- **iPhone/Safari** : mode paysage, joystick flottant + boutons tactiles (pointer events, multitouch),
  audio démarré au premier toucher, résolution dynamique selon les FPS, sauvegarde `localStorage`
  + code de sauvegarde exportable.
- Publication : artefact claude.ai (page sans `<!doctype>`/`<head>`, scripts locaux passés via `files`),
  plus le dépôt GitHub (version complète avec `manifest.json` et icônes).
- Tests : Playwright + Chromium (`--use-gl=swiftshader`) avec un robot qui joue, et des captures d'écran.

## Leçons de game design apprises avec l'utilisateur
- Il veut sentir la puissance : impacts lourds, ennemis normaux balayés dans les hautes formes.
- **Éviter la course à la puissance linéaire** : si chaque forme est juste « plus forte », les anciennes
  deviennent inutiles. Solution retenue : éléments, faiblesses et résistances, puissance resserrée,
  changements de forme récompensés (« choc d'Éveil »), formes spéciales différentes plutôt que plus fortes.
- Les transformations doivent être **rapides** après la première fois (roue des formes, forme de départ).
- Ne jamais copier un jeu ou un univers existant : genre inspiré, contenu 100 % original.

## Limit Breaker (ce dépôt)
- Fichiers principaux : `data.js`, `saga2.js`, `character.js`, `fx.js`, `world*.js`, `fighter.js`, `combat2.js`,
  `powers*.js`, `game*.js`, `ui.js`, `progress.js`, `forms3.js`. Les fichiers « 2/3 » étendent les précédents par
  enveloppes de prototype (ils doivent être chargés après eux).
