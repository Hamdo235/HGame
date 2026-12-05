Tu es un game designer expérimenté, spécialisé dans les jeux d'action et de combat style anime. Je vais te décrire en détail un jeu que j'ai fait développer, qui est maintenant terminé : **LIMIT BREAKER**. Je l'ai fini et je l'adore. Lis tout attentivement, puis réponds à ma demande à la fin.

---

## 1. Qui je suis et comment le jeu est fabriqué (contraintes à respecter)

- Je joue sur **iPhone 15 Pro Max** (iOS 18). Je n'ai **pas de Mac**, donc pas de Xcode, pas d'App Store, pas de Swift.
- Le jeu est une **web app jouable dans Safari**, en mode **paysage**, ajoutable à l'écran d'accueil comme une vraie app (PWA, marche hors connexion).
- Il est développé par une IA (Claude) en **JavaScript + Three.js (3D WebGL)**, sans moteur de jeu.
- **Tout est généré par le code** : personnages (formes arrondies, rendu « toon » avec contours façon manga), animations par poses, effets (particules, auras, rayons, éclairs), arènes, météo, **sons et musique synthétisés** (Web Audio). Il n'y a **aucune image, aucun modèle 3D, aucun son enregistré**.
- Le jeu tourne à 60 images/s sur mon iPhone, avec une résolution qui s'adapte automatiquement.
- Sauvegarde automatique sur le téléphone + **code de sauvegarde** à copier/coller.
- Règle absolue : **contenu 100 % original**. On s'inspire d'un *genre* (anime de combat avec transformations), mais on ne copie jamais un jeu, un manga ou un univers existant (pas de noms, personnages, attaques ou looks d'œuvres existantes).

## 2. Ce que j'aime (mes goûts de joueur)

- Les jeux d'**action style anime**, le **fantasme de puissance**, les **transformations** spectaculaires.
- Sentir la puissance : **impacts lourds**, écran qui tremble, gel de l'image à l'impact, ennemis normaux **balayés** quand je suis dans une haute forme.
- Que les transformations soient **rapides** à déclencher (pas une longue cinématique à chaque fois).
- Je n'aime **pas** quand les boss me tuent en 2-3 coups pendant que moi je dois enchaîner pendant des minutes.
- Je n'aimais pas que ma barre d'énergie se vide toute seule quand j'étais transformé (on l'a supprimé).

## 3. Le concept

**Limit Breaker** est un **jeu de combat 3D en arène, en vue à la 3e personne, avec vol libre** (on se bat au sol et dans les airs, en 3D complète). Le héros, **Kaen**, débloque des **Éveils** (transformations) de plus en plus puissants et affronte des boss de plus en plus démesurés, jusqu'à des êtres qui existent hors du temps et de la réalité.

Ambiance visuelle : HUD « encre et braise » (biseaux coupés, gros chiffres de **PUISSANCE**, bannières qui claquent : « COMBAT ! », « K.O. ! »), cheveux du héros qui changent de couleur et s'enflamment selon la forme, auras, lignes de vitesse, filtres d'écran (arrêt du temps en noir et blanc, glitch d'inversion de couleurs).

## 4. Les commandes (tactile)

- **Moitié gauche** : joystick flottant (là où on pose le pouce).
- **À droite, environ 12 boutons** :
  - **FRAPPE** (gros bouton, maintenir = combo) ;
  - **KI** (tir d'énergie) ;
  - **GARDE** (bloque ; parade parfaite si on garde juste au bon moment ; GARDE + FRAPPE = projection) ;
  - **DASH** ;
  - **CHARGE** (recharger le ki) ;
  - **RAYON** (rayon chargé, peut créer un *choc de rayons*) ;
  - **POUVOIR** et **TECH** (les 2 techniques de la forme ; maintenir = **roue de toutes les techniques** débloquées, avec ralenti) ;
  - **ÉVEIL** (se transformer ; maintenir = **roue des formes**) ;
  - **ULTIME** (quand la jauge LIMITE est pleine) ;
  - **▲ / ▼** (monter, descendre en vol) ;
  - **CIBLE** (changer de cible ; on peut aussi toucher un ennemi directement à l'écran).
- Options : taille des boutons, **mode gaucher**, aide à l'altitude, difficulté (facile, normal, difficile), qualité graphique, musique et sons.
- Clavier supporté sur PC.

## 5. Le système de combat

- **Combos** au corps à corps, avec un **coup final propre à chaque forme** (uppercut, explosion de flammes, foudre qui tombe, implosion, onde de choc, griffes infernales, faille dimensionnelle, etc.).
- **Compteur de combo** avec une **note de D à SSS**.
- **Tirs de ki** différents selon la forme : boule, feu qui brûle, éclairs qui rebondissent, orbes à tête chercheuse, lances de lumière, rochers…
- **Rayon chargé** : si deux rayons se rencontrent, c'est un **choc de rayons** (il faut tapoter FRAPPE pour gagner la poussée).
- **Garde**, **parade parfaite** (au bon timing), **garde brisée** par les coups lourds.
- **Projection** (GARDE + FRAPPE), puis **poursuite aérienne** : après un coup lourd, on peut foncer derrière l'ennemi projeté et continuer le combo en l'air.
- **Dash, téléportation**, décors **destructibles**.
- **Jauge LIMITE** qui se remplit en se battant, puis **attaque ULTIME** : une par forme, avec une carte de nom qui s'affiche (exemples : « Rayon Limite », « Phénix Écarlate », « Singularité », « Fin du Temps », « Big Bang », « Au-delà »).
- **Hitstop** (gel à l'impact), tremblement d'écran, chiffres de dégâts colorés, « K.O. ! » quand un ennemi normal est pulvérisé d'un coup.
- Dans les hautes formes, les **ennemis normaux sont balayés** et projetés à chaque coup.

### Les éléments (le cœur de l'équilibrage)

- Chaque forme a un **élément** : Neutre, Feu, Foudre, Ombre, Lumière, Terre, Temps (la dernière forme : tous les éléments).
- Chaque boss a des **faiblesses** et des **résistances**, affichées sous sa barre de vie. Certains boss changent de faiblesse à chaque phase, d'autres s'adaptent à la forme que tu utilises trop.
- Forme efficace : **tes dégâts ×2,5** et **ses coups te font 40 % de dégâts en moins** (« GARDE ÉLÉMENTAIRE »).
- Forme résistée : tes dégâts sont divisés par 3.
- Une case **« FORME EFFICACE »** apparaît sous la barre du boss : un toucher et tu passes directement dans la bonne forme.
- **Choc d'Éveil** : chaque changement de forme donne +30 % de dégâts pendant 3 s, ce qui récompense le fait de changer de forme en plein combat.
- Plafond de dégâts : aucun coup ennemi ne peut retirer plus d'une petite part de ta vie (fini les morts en 2 coups).
- But du design : **éviter que les anciennes formes deviennent inutiles**. Les puissances sont resserrées, et c'est l'élément qui fait la différence, pas seulement le niveau de la forme.

## 6. Les formes (Éveils)

Chaque forme a son look (couleur de cheveux, d'yeux, d'aura), 2 techniques, un tir de ki, un coup final, un dash, un passif et une attaque ultime. Elles ne consomment plus de ki en continu : il faut seulement 30 % de ki pour se transformer.

| # | Forme | Élément | Techniques | Passif |
|---|---|---|---|---|
| 0 | Forme de base | Neutre | Kiai, Rafale | — |
| 1 | Éveil I · Braise | Feu | Nova de Braise, Poing du Phénix | Les frappes enflamment l'ennemi |
| 2 | Éveil II · Tempête | Foudre | Foudre en chaîne, Éclair fulgurant | Dash presque gratuit qui électrocute |
| 3 | Éveil III · Néant | Ombre | Trou noir, Lame du Néant | Vol de vie (6 %) |
| 4 | Éveil IV · Titan | Terre | Chute du Titan, Séisme | Super-armure (les petits coups n'interrompent plus) |
| 5 | Éveil V · Spectre | Ombre | Légion spectrale, Pluie d'âmes | Un double fantôme frappe avec toi |
| 6 | Éveil VI · Solaire | Lumière | Supernova, Lance solaire | Régénération de vie |
| 7 | Forme Ultime · Argent | Neutre | Instinct absolu, Mille Poings | Esquive automatique de 50 % des attaques |
| 8 | Forme Chrono | Temps | Arrêt du temps (5 s), Accélération | Les ennemis proches sont ralentis |
| 9 | Forme Divine · Au-delà | Lumière | Effacement, Jugement | « Marche divine » : le héros ne court plus, il marche, et les attaques rebondissent sur lui |
| 10 | Forme Démoniaque | Ombre | Brasier infernal, Griffes du Démon | Rage : plus la vie baisse, plus il frappe fort |
| 11 | Forme Céleste | Lumière | Faille dimensionnelle, Pluie d'étoiles | Bouclier qui bloque un coup toutes les 4 s |
| 12 | Forme Instable | Foudre | Surcharge totale, Fracture du réel | L'énergie explose toute seule autour de lui |
| 13 | Forme Primordiale | Terre | Genèse, Défaire | Immunisée à l'arrêt du temps et aux sceaux |
| 14 | Forme Transcendante | Tous | Convergence, Infini | Se téléporte au lieu de bouger ; cumule les passifs des formes précédentes |

### 5 formes spéciales « loufoques »

Elles sont différentes plutôt que plus fortes, et se débloquent par des défis :

- **Mini-Kaen** : minuscule et ultra-rapide, 55 % d'esquive, combos de 10 coups.
- **Kaen Colossal** : 3 fois plus grand, ne peut pas voler, chaque pas fait trembler le sol.
- **Forme Miroir** : corps chromé qui renvoie tous les rayons et techniques ennemis.
- **Forme Multiplication** : 3 copies de lui frappent en même temps.
- **Forme Dragon** : un dragon d'énergie s'enroule autour de lui et mord les ennemis tout seul.

**Maîtrise** : plus on utilise une forme, plus sa maîtrise monte (jusqu'au niveau 5), avec plus de dégâts et des techniques rechargées plus vite.

## 7. L'histoire (24 chapitres, dialogues avec portraits colorés, bouton PASSER)

**Saga I · « Au-delà de la limite »** (16 chapitres) :

1. Le Réveil du Canyon
2. Patrouille du Néant
3. **Skarn la Brute**
4. La Ville en Cendres
5. **Lyss l'Éclair**
6. Le Temple des Nuages (la maîtresse **Oru**, mentor du héros)
7. **Drekk le Colosse**
8. L'Escouade d'Élite
9. **Vorath**
10. **Vorath, Dévoreur d'Étoiles**
11. Le Reflet (**Écho**, un Kaen sombre qui copie tes coups)
12. Les Sentinelles d'Or
13. **Nyx, Séraphin Noir**
14. **Aeon, Maître du Temps** (il rembobine le temps)
15. La Tour des Échos (les anciens boss reviennent)
16. Au-delà de la Limite (**Zéro, l'Origine**)

**Saga II · « L'Anomalie »** (8 chapitres) :

17. L'Anomalie (**Veyl**, un rival venu d'ailleurs)
18. **Mordrak, Seigneur du Chaos**
19. Les Légions du Chaos
20. La Lame des Dieux (**Ishra**)
21. Le Miroir (Veyl revient : il copie tes formes une par une)
22. Le Gardien des Heures (**Horlos**)
23. **Fracture**, celle qui brise les mondes
24. L'Avant-Tout (**Nihil**, le boss final, 5 phases)

Autres personnages : **Lumen**, ainsi que les soldats du Néant, les spectres et démons du Chaos, les séraphins et les gardes chroniques.

### Les boss

Ils ont 2 à 5 phases, avec une réplique à chaque phase. Selon les boss, on trouve :

- des boucliers et des sceaux qui bloquent tes techniques ;
- des invocations d'anciens boss ;
- un **retour dans le temps** ;
- des pièges au sol (lave, pics) ;
- la météo qui change en plein combat ;
- une copie de tes formes ;
- une **IA qui s'adapte à ton style** (si tu ne fais que frapper, elle apprend à contrer).

La musique change à la dernière phase.

### Les 10 arènes

Canyon Rouge, Ville en Cendres, Temple des Nuages, Planète Néant, Le Vide Blanc, puis 5 dimensions : Dimension du **Chaos**, des **Dieux**, **Temporelle**, **Interdite**, **Originelle**. Météo : pluie, orage, brouillard.

Cinématiques de victoire et de défaite, et crédits à la fin.

## 8. Modes de jeu

- **Histoire** (24 chapitres).
- **Survie** : vagues infinies, avec record sauvegardé et modificateurs.
- **Combat libre** : rejouer contre les boss déjà battus, dans l'arène de son choix.
- **Boss Rush** : tous les boss d'affilée.
- **Tournoi Divin**.
- **Entraînement** : puissance illimitée, compteur de dégâts par seconde.
- **Destruction** : marquer des points en détruisant l'arène.
- **8 Défis cosmiques**, des combats à contrainte : Sans filet, Pur esprit, Poings nus, Gravité écrasante, Fil du rasoir, Contre la montre, Retour aux sources, Duel divin.

## 9. Progression

- **Niveaux et XP** : 3 points de stats par niveau, à répartir entre Puissance, Vitesse, Endurance et Esprit. Un grand chiffre de **PUISSANCE** (façon « scouter ») résume ta force.
- **Éclats** (monnaie), dépensés dans un **arbre de compétences** de 3 branches × 6 compétences :
  - **Combat** : poings d'acier, poursuite plus longue, projection brutale, 6e coup de combo, parade facile, fureur au-delà de 20 coups ;
  - **Énergie** : ki 2× plus rapide, rayon chargé plus vite, double tir, recharge des techniques, jauge LIMITE plus rapide, ultimes plus forts ;
  - **Corps** : +15 % de vie, garde de fer, 10 % d'esquive, régénération, Éveil à 15 % de ki, maîtrise 2× plus rapide.
- **Cosmétiques** : tenues (Nuit, Braise, Jade, Ombre, Royal, Néon, Légende…), accessoires (bandeau, écharpe, épaulière, brassards dorés), effets d'aura, couleur de peau et de cheveux.
- **25 défis** (succès). Exemples : combo de 60 coups, note SSS, 10 parades parfaites, gagner un choc de rayons, arrêter le temps, battre un boss sans perdre plus de 10 % de vie, terminer le Boss Rush.
- **Réputation** : Inconnu → Guerrier → Héros → Légende → Mythe → Au-delà.

## 10. Ce qui pourrait être amélioré (mon avis et celui du développeur)

- Les personnages sont faits de formes simples générées par le code : style « jouet », pas de vrais modèles anime détaillés.
- Les animations sont faites à la main par poses, pas par motion capture.
- Il y a **beaucoup de boutons** à l'écran (12), ce qui peut être chargé sur un téléphone.
- Depuis qu'on a retiré la perte de ki en forme éveillée, on peut rester dans la forme la plus haute en permanence : l'équilibrage reste à surveiller.
- Les boss de fin ont énormément de vie : les combats sont longs.
- Une fois le jeu fini, il manque peut-être une raison forte d'y revenir (post-game).

## 11. Mes autres projets (pour éviter les doublons)

- **AWAKENING** : un roguelite en boucle temporelle, vue de dessus, pouvoirs automatiques, 2 boutons seulement.
- **IMPACT** : un jeu de combat **1 contre 1 vu de côté**, avec de vrais modèles 3D anime (VRoid) et des animations de motion capture (Mixamo). La phase 1 est jouable : un combattant contre un mannequin d'entraînement.

---

## MA DEMANDE

Réponds en **français**, de façon claire et concrète. Fais **deux parties** :

**PARTIE A — Ajouts pour Limit Breaker tel qu'il est**

Propose les **15 meilleures idées** à ajouter, classées par impact sur le plaisir de jeu. Pense à : nouveau contenu après la fin de l'histoire, nouvelles formes et mécaniques originales, nouveaux modes, rejouabilité, sensations de combat, équilibrage, interface tactile plus simple, mise en scène, multijoueur possible sur web, etc.

Pour chaque idée, donne :
- le nom ;
- ce que ça fait en jeu (concrètement, du point de vue du joueur) ;
- pourquoi c'est fun ;
- la difficulté de réalisation (facile, moyen, difficile) en tenant compte de mes contraintes (web app iPhone, tout généré en code, aucun fichier image, modèle 3D ou son).

**PARTIE B — « Limit Breaker 2 » : recommencer avec beaucoup de choses différentes**

Propose **2 ou 3 concepts** de suite ou de refonte complète, chacun **vraiment différent** du jeu actuel ET de mes autres projets (AWAKENING et IMPACT). Pour chaque concept :
- le pitch en 3 phrases ;
- la boucle de jeu (ce que je fais minute par minute) ;
- le système de transformation (comment le rendre neuf et non linéaire) ;
- les commandes tactiles (simples) ;
- l'histoire et l'univers (100 % originaux) ;
- la progression ;
- ce qu'il garde de Limit Breaker et ce qu'il change radicalement ;
- la faisabilité avec mes contraintes.

Termine par **ta recommandation** : laquelle des options (A ou un des concepts B) je devrais faire en premier, et pourquoi.

Rappel : tout doit être **original**. Aucune référence directe à un anime, un manga ou un jeu existant dans les noms, les attaques ou les personnages.
