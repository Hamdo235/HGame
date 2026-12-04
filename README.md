# Limit Breaker 2.0

Jeu de combat 3D style anime, jouable dans Safari sur iPhone (web app, sans App Store).

- **Histoire** : Saga I (16 chapitres) + Saga II « L'Anomalie » (8 chapitres), 10 arènes dont 5 dimensions (Dieux, Chaos, Temporelle, Interdite, Originelle), météo (pluie, orage, brouillard).
- **Éléments** : chaque forme a un élément (Feu, Foudre, Ombre, Lumière, Terre, Temps) ; chaque boss a des faiblesses (×2,5 sur tes dégâts, et −40 % sur les siens : garde élémentaire) et des résistances (×0,35). Aucun coup ennemi ne peut retirer plus d'une petite part de ta vie : les boss de fin ne tuent plus en 2-3 coups. Roue des formes (maintenir ÉVEIL), forme de départ, choc d'Éveil à chaque changement. Les Éveils ne consomment plus de ki.
- **Ciblage** : touche un ennemi pour le viser (ou bouton CIBLE / sa barre de vie / Tab), marqueur au-dessus de la cible, flèches vers les ennemis hors écran, case « FORME EFFICACE » qui te transforme d'un toucher dans la forme qui fait mal à la cible.
- **5 formes spéciales** : Mini-Kaen, Colosse, Miroir, Multiplication, Dragon.
- **15 formes** (dont Démoniaque, Céleste, Instable, Primordiale, Transcendante), une attaque ULTIME par forme (jauge LIMITE).
- Boss à 2-5 phases : boucliers, sceaux, invocations, retour dans le temps, pièges au sol, IA qui s'adapte au style du joueur.
- Progression : Éclats, arbre de compétences (3 branches × 6), cosmétiques (tenues, accessoires, effets d'aura), 8 défis cosmiques, cinématiques de victoire/défaite, crédits.
- Poursuite aérienne après projection, prise et projection (GARDE + FRAPPE), réputation.
- Modes : Boss Rush, Tournoi Divin, Entraînement (puissance illimitée), Destruction, Survie 2.0 (modificateurs).
- **10 formes**, chacune avec son pouvoir : Kiai, Nova, Foudre en chaîne, Trou noir, Météore, Légion spectrale, Supernova, Instinct absolu, Arrêt du temps, Effacement (Forme Divine : le héros ne court plus, il marche).
- Chaque forme a 2 techniques, son propre tir de ki, son coup final et son dash. Maintenir POUVOIR ou TECH ouvre la roue de toutes les techniques débloquées (avec ralenti).
- Compteur de combo avec note D → SSS, maîtrise des formes, 15 défis.
- **Survie** : vagues infinies, record sauvegardé.
- **Combat libre** : rejoue contre les boss vaincus.
- Combos, tirs de ki, rayons chargés, chocs de rayons, garde et parade parfaite, téléportation, décors destructibles.

## Jouer
Ouvrir `index.html` via un serveur web (GitHub Pages, Netlify…), puis dans Safari : Partager → « Sur l'écran d'accueil ».

## Commandes clavier (PC)
WASD : bouger · Espace / Maj : monter / descendre · J : frappe · K : ki · L : garde · I : dash · U : charge · O : rayon · P : pouvoir · Y : technique · R : ultime · L+J : projection · T : éveil (maintenir = forme max) · Tab : cible · Échap : pause

Code : Three.js r149 (`vendor/`, licence MIT) + JavaScript sans dépendance. Personnages, effets, sons et musique sont générés en code.
