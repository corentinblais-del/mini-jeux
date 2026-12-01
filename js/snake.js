/* ==========================================================================
   Pixel Arcade — Snake.
   Un serpent avance case par case sur un terrain de 20 × 20. Chaque pomme
   mangée allonge le serpent, marque un point et accélère légèrement le jeu.
   Partie perdue en cas de contact avec un mur ou le corps du serpent.
   Contrôles : flèches du clavier, ou glissement du doigt sur mobile
   (un simple appui sur le terrain met le jeu en pause / le relance).
   ========================================================================== */

"use strict";

/* ----- Références aux éléments de la page -------------------------------- */

const canvas = document.getElementById("jeu-canvas");
const contexte = canvas.getContext("2d");
const elementStatut = document.getElementById("statut");
const elementScore = document.getElementById("score");
const elementRecord = document.getElementById("record");

/* ----- Constantes du jeu -------------------------------------------------- */

const TAILLE_CASE = 20;                              // taille d'une case en pixels
const COLONNES = canvas.width / TAILLE_CASE;         // 20 colonnes
const LIGNES = canvas.height / TAILLE_CASE;          // 20 lignes
const DUREE_PAS_DEPART = 130;                        // vitesse de départ (ms par case)
const ACCELERATION = 3;                              // ms gagnées par pomme mangée
const DUREE_PAS_MINI = 60;                           // vitesse maximale atteignable

const COULEURS = {
  fond: "#0f1220",
  grille: "#1b2036",
  serpent: "#00ff9d",
  tete: "#7dffc4",
  pomme: "#ff5470",
};

/* États possibles de la partie. */
const ETAT_PRETE = "prete";       // affichée, en attente du premier appui
const ETAT_EN_COURS = "enCours";  // le serpent avance
const ETAT_PAUSE = "pause";       // interrompue par le joueur
const ETAT_PERDUE = "perdue";     // terminée sur une collision

/* ----- État de la partie -------------------------------------------------- */

let serpent;            // tableau de {x, y} : la tête est en position 0
let direction;          // direction actuelle : {x: -1|0|1, y: -1|0|1}
let prochaineDirection; // direction choisie, appliquée au prochain pas
let pomme;              // position de la pomme : {x, y}
let score;              // nombre de pommes mangées
let etatPartie;         // un des quatre états ci-dessus
let dureePas;           // durée actuelle d'un pas (diminue avec le score)
let minuteur = null;    // identifiant du setTimeout qui fait avancer le serpent

/* ----- Cycle de vie de la partie ------------------------------------------ */

/** (Re)démarre une partie : serpent de 3 cases au centre, pomme aléatoire. */
function demarrerSnake() {
  arreterBoucle();
  const xDepart = Math.floor(COLONNES / 2);
  const yDepart = Math.floor(LIGNES / 2);
  serpent = [
    { x: xDepart, y: yDepart },
    { x: xDepart - 1, y: yDepart },
    { x: xDepart - 2, y: yDepart },
  ];
  direction = { x: 1, y: 0 };         // regarde vers la droite, immobile au départ
  prochaineDirection = direction;
  score = 0;
  dureePas = DUREE_PAS_DEPART;
  etatPartie = ETAT_PRETE;
  pomme = placerPomme();
  majScoresSnake();
  setStatut("Appuyez sur une flèche ou glissez le doigt pour démarrer", "");
  dessiner();
}

/** Choisit une case libre au hasard pour y placer la pomme. */
function placerPomme() {
  let position;
  do {
    position = {
      x: Math.floor(Math.random() * COLONNES),
      y: Math.floor(Math.random() * LIGNES),
    };
  } while (serpent.some((morceau) => morceau.x === position.x && morceau.y === position.y));
  return position;
}

/** Démarre la boucle de jeu (un pas toutes les dureePas millisecondes). */
function lancerBoucle() {
  arreterBoucle();
  minuteur = setTimeout(boucleJeu, dureePas);
}

/** Arrête la boucle de jeu, quel que soit son état. */
function arreterBoucle() {
  if (minuteur !== null) {
    clearTimeout(minuteur);
    minuteur = null;
  }
}

/** Boucle principale : avance d'une case puis se reprogramme. */
function boucleJeu() {
  avancer();
  if (etatPartie === ETAT_EN_COURS) lancerBoucle();
}

/** Fait avancer le serpent d'une case et gère pomme, collisions et fin. */
function avancer() {
  direction = prochaineDirection;
  const tete = {
    x: serpent[0].x + direction.x,
    y: serpent[0].y + direction.y,
  };

  // Collision avec un mur ou le corps : fin de partie.
  const mordu = tete.x < 0 || tete.x >= COLONNES ||
                tete.y < 0 || tete.y >= LIGNES ||
                serpent.some((morceau) => morceau.x === tete.x && morceau.y === tete.y);
  if (mordu) {
    terminerPartie();
    return;
  }

  // On ajoute la nouvelle tête devant le serpent.
  serpent.unshift(tete);

  if (tete.x === pomme.x && tete.y === pomme.y) {
    // Pomme mangée : le serpent grandit (on ne retire pas la queue),
    // le score augmente et le jeu accélère légèrement.
    score += 1;
    dureePas = Math.max(DUREE_PAS_MINI, dureePas - ACCELERATION);
    pomme = placerPomme();
    majScoresSnake();
  } else {
    // Pas de pomme : la queue disparaît pour que la longueur reste constante.
    serpent.pop();
  }

  dessiner();
}

/** Termine la partie : affichage, arrêt de la boucle, enregistrement du record. */
function terminerPartie() {
  etatPartie = ETAT_PERDUE;
  arreterBoucle();
  dessiner();
  Scores.enregistrer("snake", score);
  majScoresSnake();
  setStatut("💀 Perdu ! Score : " + score + ". Cliquez sur Rejouer.", "perdu");
}

/* ----- Contrôles ----------------------------------------------------------- */

/**
 * Change la direction demandée par le joueur. Le premier appui (ou l'appui
 * après une pause) relance le jeu. Le demi-tour immédiat — repartir en sens
 * inverse — est ignoré, sinon le serpent se mordrait instantanément.
 */
function changerDirection(nouvelle) {
  const demiTour = nouvelle.x === -direction.x && nouvelle.y === -direction.y;
  if (demiTour) return;

  prochaineDirection = nouvelle;
  if (etatPartie === ETAT_PRETE || etatPartie === ETAT_PAUSE) {
    etatPartie = ETAT_EN_COURS;
    setStatut("Mangez les 🍎 !", "gagne");
    lancerBoucle();
  }
}

/** Met le jeu en pause (ou le relance) — utilisé par un appui sur l'écran. */
function basculerPause() {
  if (etatPartie === ETAT_EN_COURS) {
    etatPartie = ETAT_PAUSE;
    arreterBoucle();
    setStatut("⏸️ Pause. Touchez l'écran pour reprendre.", "egalite");
  } else if (etatPartie === ETAT_PAUSE) {
    etatPartie = ETAT_EN_COURS;
    setStatut("Mangez les 🍎 !", "gagne");
    lancerBoucle();
  }
}

/** Traduit un code de touche flèche en direction (ou null si autre touche). */
function directionDepuisTouche(touche) {
  const directions = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };
  return directions[touche] || null;
}

/* Clavier : les flèches dirigent le serpent (et empêchent le défilement). */
document.addEventListener("keydown", (evenement) => {
  const nouvelle = directionDepuisTouche(evenement.key);
  if (nouvelle) {
    evenement.preventDefault();
    changerDirection(nouvelle);
  }
});

/* Tactile : on mémorise le point de départ du doigt, puis on compare. */
let origineTactile = null;

canvas.addEventListener("touchstart", (evenement) => {
  origineTactile = {
    x: evenement.touches[0].clientX,
    y: evenement.touches[0].clientY,
  };
  evenement.preventDefault();
}, { passive: false });

canvas.addEventListener("touchend", (evenement) => {
  if (!origineTactile) return;
  const fin = evenement.changedTouches[0];
  const deltaX = fin.clientX - origineTactile.x;
  const deltaY = fin.clientY - origineTactile.y;
  origineTactile = null;

  // Déplacement de moins de 20 pixels : simple appui = pause / reprise.
  if (Math.abs(deltaX) < 20 && Math.abs(deltaY) < 20) {
    basculerPause();
    return;
  }

  // Sinon, c'est un glissement : la direction dominante est retenue.
  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    changerDirection({ x: Math.sign(deltaX), y: 0 });
  } else {
    changerDirection({ x: 0, y: Math.sign(deltaY) });
  }
  evenement.preventDefault();
}, { passive: false });

/* ----- Affichage ----------------------------------------------------------- */

/** Redessine entièrement le terrain : fond, grille, pomme et serpent. */
function dessiner() {
  contexte.fillStyle = COULEURS.fond;
  contexte.fillRect(0, 0, canvas.width, canvas.height);

  // Grille discrète pour mieux repérer les cases.
  contexte.strokeStyle = COULEURS.grille;
  contexte.lineWidth = 1;
  for (let i = 1; i < COLONNES; i++) {
    contexte.beginPath();
    contexte.moveTo(i * TAILLE_CASE, 0);
    contexte.lineTo(i * TAILLE_CASE, canvas.height);
    contexte.stroke();
  }
  for (let j = 1; j < LIGNES; j++) {
    contexte.beginPath();
    contexte.moveTo(0, j * TAILLE_CASE);
    contexte.lineTo(canvas.width, j * TAILLE_CASE);
    contexte.stroke();
  }

  // Pomme (cercle rouge au centre de sa case).
  contexte.fillStyle = COULEURS.pomme;
  contexte.beginPath();
  contexte.arc(
    (pomme.x + 0.5) * TAILLE_CASE,
    (pomme.y + 0.5) * TAILLE_CASE,
    TAILLE_CASE * 0.35,
    0,
    Math.PI * 2
  );
  contexte.fill();

  // Serpent : chaque morceau est un carré, la tête plus claire.
  serpent.forEach((morceau, index) => {
    contexte.fillStyle = index === 0 ? COULEURS.tete : COULEURS.serpent;
    contexte.fillRect(
      morceau.x * TAILLE_CASE + 1,
      morceau.y * TAILLE_CASE + 1,
      TAILLE_CASE - 2,
      TAILLE_CASE - 2
    );
  });
}

/** Met à jour l'affichage du score et du record. */
function majScoresSnake() {
  elementScore.textContent = score;
  elementRecord.textContent = Scores.obtenir("snake") ?? 0;
}

/** Change le texte du bandeau de statut et sa classe de couleur. */
function setStatut(texte, classe) {
  elementStatut.textContent = texte;
  elementStatut.className = "statut" + (classe ? " " + classe : "");
}

/* ----- Branchement des interactions ---------------------------------------- */

lierRejouer(demarrerSnake);

/* ----- Initialisation ------------------------------------------------------ */

demarrerSnake();
