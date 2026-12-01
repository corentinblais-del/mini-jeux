/* ==========================================================================
   Pixel Arcade — Pong.
   La raquette du joueur (à gauche) suit la souris, le doigt ou les flèches
   ↑↓ ; l'ordinateur (à droite) suit la balle avec une vitesse limitée, donc
   il est battable. Premier à 5 points gagne le match ; chaque match gagné
   allonge la série de victoires (localStorage), une défaite la remet à zéro.
   Un clic/tap sur le terrain met le jeu en pause et le relance.
   ========================================================================== */

"use strict";

/* ----- Références aux éléments de la page -------------------------------- */

const canvas = document.getElementById("pong-canvas");
const contexte = canvas.getContext("2d");
const elementStatut = document.getElementById("statut");
const elementPointsJoueur = document.getElementById("points-joueur");
const elementPointsOrdi = document.getElementById("points-ordi");
const elementSerie = document.getElementById("serie");
const elementRecord = document.getElementById("record");

/* ----- Constantes du jeu -------------------------------------------------- */

const LARGEUR = canvas.width;          // 480 px
const HAUTEUR = canvas.height;         // 320 px
const RAQUETTE_LARGEUR = 10;
const RAQUETTE_HAUTEUR = 64;
const RAQUETTE_JOUEUR_X = 16;                            // raquette gauche
const RAQUETTE_ORDI_X = LARGEUR - 16 - RAQUETTE_LARGEUR; // raquette droite
const VITESSE_BALL_DEPART = 3.2;       // vitesse initiale de la balle (px/frame)
const ACCELERATION_BALL = 1.05;        // la balle accélère à chaque raquette
const VITESSE_BALL_MAXI = 8;
const VITESSE_ORDI = 2.8;              // vitesse max de l'ordinateur : il est battable
const VITESSE_CLAVIER = 7;             // déplacement de la raquette aux flèches
const POINTS_POUR_GAGNER = 5;
const DELAI_SERVICE = 900;             // pause (ms) après chaque point

const COULEURS = {
  fond: "#ffffff",
  filet: "#e2dfef",
  joueur: "#2fae87",
  ordi: "#8a80f0",
  balle: "#4a4763",
};

/* États possibles de la partie. */
const ETAT_PRETE = "prete";
const ETAT_EN_COURS = "enCours";
const ETAT_PAUSE = "pause";
const ETAT_FINI = "fini";

/* ----- État de la partie -------------------------------------------------- */

let raquetteJoueurY;   // position verticale du haut de la raquette du joueur
let raquetteOrdiY;
let balleX, balleY;    // position de la balle (coin haut-gauche)
let balleVx, balleVy;  // vitesse de la balle
let attenteService;    // true pendant la pause après un point
let minuteurService;   // identifiant du setTimeout de remise en jeu
let pointsJoueur;      // points du match en cours
let pointsOrdi;
let serieVictoires;    // matchs gagnés d'affilée
let etatPartie;        // un des quatre états ci-dessus
let cadre = null;      // identifiant du requestAnimationFrame en cours
let fleches;           // flèches tenues enfoncées : { haut: bool, bas: bool }

/* ----- Cycle de vie du match ---------------------------------------------- */

/** (Re)démarre un match : positions et scores à zéro, balle en attente. */
function demarrerPong() {
  arreterBoucle();
  if (minuteurService) clearTimeout(minuteurService);
  raquetteJoueurY = (HAUTEUR - RAQUETTE_HAUTEUR) / 2;
  raquetteOrdiY = raquetteJoueurY;
  pointsJoueur = 0;
  pointsOrdi = 0;
  fleches = { haut: false, bas: false };
  attenteService = true;
  etatPartie = ETAT_PRETE;
  remettreBalleEnJeu(Math.random() < 0.5 ? 1 : -1);
  majScoresPong();
  setStatut("Déplacez la souris, le doigt ou les flèches ↑↓ — cliquez pour lancer !", "");
  dessiner();
}

/** Replace la balle au centre, avec une direction horizontale donnée (-1 ou 1). */
function remettreBalleEnJeu(direction) {
  balleX = LARGEUR / 2 - 4;
  balleY = HAUTEUR / 2 - 4;
  balleVx = direction * VITESSE_BALL_DEPART;
  balleVy = (Math.random() * 2 - 1) * VITESSE_BALL_DEPART * 0.7;
}

/** Démarre la boucle d'animation (une étape par image, ~60 fois par seconde). */
function lancerBoucle() {
  arreterBoucle();
  cadre = requestAnimationFrame(boucleJeu);
}

/** Arrête la boucle d'animation. */
function arreterBoucle() {
  if (cadre !== null) {
    cancelAnimationFrame(cadre);
    cadre = null;
  }
}

/** Boucle principale : une étape de simulation, puis on redemande une image. */
function boucleJeu() {
  etapeJeu();
  if (etatPartie === ETAT_EN_COURS) {
    cadre = requestAnimationFrame(boucleJeu);
  } else {
    cadre = null;
  }
}

/** Une étape de simulation : raquettes, balle, collisions, points. */
function etapeJeu() {
  // Raquette du joueur : flèches du clavier (la souris et le doigt la
  // déplacent directement via les gestionnaires d'événements).
  if (fleches.haut) raquetteJoueurY -= VITESSE_CLAVIER;
  if (fleches.bas) raquetteJoueurY += VITESSE_CLAVIER;
  raquetteJoueurY = bloquerRaquette(raquetteJoueurY);

  // Raquette de l'ordinateur : elle suit la balle avec une vitesse limitée
  // (et revient doucement au centre pendant la remise en jeu).
  const cibleOrdi = attenteService
    ? (HAUTEUR - RAQUETTE_HAUTEUR) / 2
    : balleY - RAQUETTE_HAUTEUR / 2;
  const delta = cibleOrdi - raquetteOrdiY;
  const vitesseOrdi = Math.min(VITESSE_ORDI, Math.abs(delta));
  if (Math.abs(delta) > 1) raquetteOrdiY += Math.sign(delta) * vitesseOrdi;
  raquetteOrdiY = bloquerRaquette(raquetteOrdiY);

  // Pendant la remise en jeu, la balle reste figée au centre.
  if (!attenteService) {
    deplacerBalle();
  }
  dessiner();
}

/** Limite une position de raquette pour qu'elle reste dans le terrain. */
function bloquerRaquette(y) {
  return Math.max(0, Math.min(HAUTEUR - RAQUETTE_HAUTEUR, y));
}

/** Déplace la balle d'un pas et gère rebonds, raquettes et points. */
function deplacerBalle() {
  balleX += balleVx;
  balleY += balleVy;

  // Rebond sur les murs du haut et du bas.
  if (balleY <= 0 || balleY >= HAUTEUR - 8) {
    balleVy = -balleVy;
    balleY = Math.max(0, Math.min(HAUTEUR - 8, balleY));
  }

  // Rebond sur la raquette du joueur (côté droit de la raquette).
  if (balleVx < 0 &&
      balleX <= RAQUETTE_JOUEUR_X + RAQUETTE_LARGEUR &&
      balleX >= RAQUETTE_JOUEUR_X - 8 &&
      balleY + 8 >= raquetteJoueurY &&
      balleY <= raquetteJoueurY + RAQUETTE_HAUTEUR) {
    rebondir(raquetteJoueurY, 1);
  }

  // Rebond sur la raquette de l'ordinateur (côté gauche de la raquette).
  if (balleVx > 0 &&
      balleX + 8 >= RAQUETTE_ORDI_X &&
      balleX + 8 <= RAQUETTE_ORDI_X + RAQUETTE_LARGEUR + 8 &&
      balleY + 8 >= raquetteOrdiY &&
      balleY <= raquetteOrdiY + RAQUETTE_HAUTEUR) {
    rebondir(raquetteOrdiY, -1);
  }

  // Balle sortie du terrain : point pour l'un des deux joueurs.
  if (balleX < -12) {
    marquerPoint("ordi");
  } else if (balleX > LARGEUR + 12) {
    marquerPoint("joueur");
  }
}

/**
 * Fait rebondir la balle sur une raquette : sens inversé, légère accélération,
 * et angle modifié selon l'endroit de l'impact (frapper en bord de raquette
 * renvoie la balle en biais).
 */
function rebondir(yRaquette, direction) {
  let impact = (balleY + 4 - (yRaquette + RAQUETTE_HAUTEUR / 2)) / (RAQUETTE_HAUTEUR / 2);
  // On impose un minimum d'inclinaison : sans lui, une balle frappée pile au
  // centre d'une raquette partirait parfaitement à l'horizontale et le
  // rallye pourrait durer indéfiniment (impasse).
  if (Math.abs(impact) < 0.15) {
    impact = impact < 0 ? -0.15 : 0.15;
  }
  const vitesse = Math.min(VITESSE_BALL_MAXI, Math.hypot(balleVx, balleVy) * ACCELERATION_BALL);
  balleVx = direction * vitesse * 0.8;
  balleVy = impact * vitesse * 0.6;
}

/** Un joueur a marqué : mise à jour du score et remise en jeu différée. */
function marquerPoint(qui) {
  if (qui === "joueur") pointsJoueur += 1;
  else pointsOrdi += 1;
  majScoresPong();

  if (pointsJoueur === POINTS_POUR_GAGNER || pointsOrdi === POINTS_POUR_GAGNER) {
    terminerMatch();
    return;
  }

  attenteService = true;
  remettreBalleEnJeu(qui === "joueur" ? 1 : -1); // vers le joueur qui a concédé
  minuteurService = setTimeout(() => (attenteService = false), DELAI_SERVICE);
}

/** Termine le match : série mise à jour, pause, puis nouveau match auto. */
function terminerMatch() {
  etatPartie = ETAT_FINI;
  attenteService = true;

  if (pointsJoueur === POINTS_POUR_GAGNER) {
    serieVictoires += 1;
    Scores.enregistrer("pong", serieVictoires);
    setStatut("🏆 Match gagné " + pointsJoueur + "–" + pointsOrdi + " ! Nouveau match dans un instant…", "gagne");
  } else {
    serieVictoires = 0;
    setStatut("💀 Match perdu " + pointsOrdi + "–" + pointsJoueur + ". Série remise à zéro. Nouveau match dans un instant…", "perdu");
  }
  majScoresPong();

  setTimeout(demarrerPong, 2500);
}

/* ----- Contrôles ------------------------------------------------------------ */

/** Démarre ou reprend le jeu (premier lancement, sortie de pause). */
function demarrerOuReprendre() {
  if (etatPartie === ETAT_PRETE || etatPartie === ETAT_PAUSE) {
    etatPartie = ETAT_EN_COURS;
    attenteService = true;
    minuteurService = setTimeout(() => (attenteService = false), DELAI_SERVICE);
    setStatut("Premier à " + POINTS_POUR_GAGNER + " points !", "gagne");
    lancerBoucle();
  }
}

/** Met le jeu en pause (utilisé par un clic/tap sur le terrain). */
function mettreEnPause() {
  if (etatPartie === ETAT_EN_COURS) {
    etatPartie = ETAT_PAUSE;
    arreterBoucle();
    if (minuteurService) clearTimeout(minuteurService);
    setStatut("⏸️ Pause. Cliquez sur le terrain pour reprendre.", "egalite");
  }
}

/** Clic ou tap sur le terrain : lancer, reprendre ou mettre en pause. */
function basculerPause() {
  if (etatPartie === ETAT_EN_COURS) mettreEnPause();
  else if (etatPartie === ETAT_PRETE || etatPartie === ETAT_PAUSE) demarrerOuReprendre();
}

/* Souris et tactile : la raquette suit le pointeur sur le terrain. */
function suivrePointeur(evenement) {
  const rectangle = canvas.getBoundingClientRect();
  const echelle = HAUTEUR / rectangle.height; // le canvas est réduit en CSS
  raquetteJoueurY = bloquerRaquette(
    (evenement.clientY - rectangle.top) * echelle - RAQUETTE_HAUTEUR / 2
  );
}

canvas.addEventListener("pointermove", suivrePointeur);
canvas.addEventListener("pointerdown", (evenement) => {
  suivrePointeur(evenement);
  basculerPause();
  evenement.preventDefault();
});

/* Clavier : flèches ↑↓ pour la raquette, espace ou entrée pour pause/lancer. */
document.addEventListener("keydown", (evenement) => {
  if (evenement.key === "ArrowUp") {
    fleches.haut = true;
    evenement.preventDefault();
  } else if (evenement.key === "ArrowDown") {
    fleches.bas = true;
    evenement.preventDefault();
  } else if (evenement.key === " " || evenement.key === "Enter") {
    basculerPause();
    evenement.preventDefault();
  }
});

document.addEventListener("keyup", (evenement) => {
  if (evenement.key === "ArrowUp") fleches.haut = false;
  if (evenement.key === "ArrowDown") fleches.bas = false;
});

/* ----- Affichage ------------------------------------------------------------ */

/** Redessine entièrement le terrain : filet, raquettes et balle. */
function dessiner() {
  contexte.fillStyle = COULEURS.fond;
  contexte.fillRect(0, 0, LARGEUR, HAUTEUR);

  // Filet central en pointillés.
  contexte.strokeStyle = COULEURS.filet;
  contexte.lineWidth = 2;
  contexte.setLineDash([8, 10]);
  contexte.beginPath();
  contexte.moveTo(LARGEUR / 2, 0);
  contexte.lineTo(LARGEUR / 2, HAUTEUR);
  contexte.stroke();
  contexte.setLineDash([]);

  // Raquettes (joueur à gauche en vert, ordinateur à droite en violet).
  contexte.fillStyle = COULEURS.joueur;
  contexte.fillRect(RAQUETTE_JOUEUR_X, raquetteJoueurY, RAQUETTE_LARGEUR, RAQUETTE_HAUTEUR);
  contexte.fillStyle = COULEURS.ordi;
  contexte.fillRect(RAQUETTE_ORDI_X, raquetteOrdiY, RAQUETTE_LARGEUR, RAQUETTE_HAUTEUR);

  // Balle.
  contexte.fillStyle = COULEURS.balle;
  contexte.fillRect(balleX, balleY, 8, 8);
}

/** Met à jour les points, la série et le record affichés. */
function majScoresPong() {
  elementPointsJoueur.textContent = pointsJoueur;
  elementPointsOrdi.textContent = pointsOrdi;
  elementSerie.textContent = serieVictoires;
  elementRecord.textContent = Scores.obtenir("pong") ?? 0;
}

/** Change le texte du bandeau de statut et sa classe de couleur. */
function setStatut(texte, classe) {
  elementStatut.textContent = texte;
  elementStatut.className = "statut" + (classe ? " " + classe : "");
}

/* ----- Branchement et initialisation ---------------------------------------- */

lierRejouer(demarrerPong);

serieVictoires = 0;
demarrerPong();
