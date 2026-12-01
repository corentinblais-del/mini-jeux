/* ==========================================================================
   Pixel Arcade — Pierre-Feuille-Ciseaux.
   Matchs en « premier à 3 manches » contre l'ordinateur, qui joue au hasard.
   Une égalité ne rapporte rien. Chaque match gagné allonge la série de
   victoires (sauvegardée dans localStorage) ; une défaite la remet à zéro.
   Contrôles : clic/tap sur les trois armes, ou raccourcis clavier 1 / 2 / 3.
   ========================================================================== */

"use strict";

/* ----- Références aux éléments de la page -------------------------------- */

const boutonsArmes = Array.from(document.querySelectorAll(".arme"));
const elementStatut = document.getElementById("statut");
const elementDuel = document.getElementById("duel");
const elementPointsJoueur = document.getElementById("points-joueur");
const elementPointsOrdi = document.getElementById("points-ordi");
const elementSerie = document.getElementById("serie");
const elementRecord = document.getElementById("record");

/* ----- Constantes du jeu -------------------------------------------------- */

const POINTS_POUR_GAGNER = 3;

/* Symboles et libellés affichés pour chaque arme. */
const ARME_EMOJI = { pierre: "🪨", feuille: "📄", ciseaux: "✂️" };
const ARME_NOM = { pierre: "Pierre", feuille: "Feuille", ciseaux: "Ciseaux" };

/* Raccourcis clavier : 1, 2, 3 ou P, F, C. */
const TOUCHE_VERS_ARME = {
  1: "pierre", 2: "feuille", 3: "ciseaux",
  p: "pierre", f: "feuille", c: "ciseaux",
};

/* Ce qui bat quoi : arme -> arme qu'elle domine. */
const BATTU_PAR = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" };

/* ----- État de la partie -------------------------------------------------- */

let pointsJoueur;     // manches gagnées dans le match en cours
let pointsOrdi;
let serieVictoires;   // matchs gagnés d'affilée
let matchEnCours;     // false pendant la pause entre deux matchs
let relance = null;   // identifiant du setTimeout qui relance un nouveau match

/* ----- Cycle de vie du match ---------------------------------------------- */

/** (Re)démarre un match : scores à zéro, la série est conservée. */
function nouveauMatch() {
  if (relance !== null) {
    clearTimeout(relance);
    relance = null;
  }
  pointsJoueur = 0;
  pointsOrdi = 0;
  matchEnCours = true;
  majScoresPFC();
  setStatut("Choisissez votre arme ! Premier à " + POINTS_POUR_GAGNER + " manches gagne le match.", "");
  elementDuel.textContent = "🤜 contre 🤛";
  boutonsArmes.forEach((bouton) => (bouton.disabled = false));
}

/**
 * Joue une manche avec l'arme choisie par le joueur.
 * @param {string} choixJoueur - "pierre", "feuille" ou "ciseaux".
 */
function jouerManche(choixJoueur) {
  if (!matchEnCours) return;

  const armes = ["pierre", "feuille", "ciseaux"];
  const choixOrdi = armes[Math.floor(Math.random() * armes.length)];
  elementDuel.textContent = ARME_EMOJI[choixJoueur] + " contre " + ARME_EMOJI[choixOrdi];

  if (choixJoueur === choixOrdi) {
    setStatut("🤝 Égalité ! Personne ne marque.", "egalite");
  } else if (BATTU_PAR[choixJoueur] === choixOrdi) {
    pointsJoueur += 1;
    setStatut("✅ " + ARME_NOM[choixJoueur] + " bat " + ARME_NOM[choixOrdi] + " — point pour vous !", "gagne");
  } else {
    pointsOrdi += 1;
    setStatut("❌ " + ARME_NOM[choixOrdi] + " bat " + ARME_NOM[choixJoueur] + " — point pour l'ordinateur.", "perdu");
  }

  majScoresPFC();

  if (pointsJoueur === POINTS_POUR_GAGNER || pointsOrdi === POINTS_POUR_GAGNER) {
    terminerMatch();
  }
}

/** Termine le match : mise à jour de la série, puis nouveau match automatique. */
function terminerMatch() {
  matchEnCours = false;
  boutonsArmes.forEach((bouton) => (bouton.disabled = true));

  if (pointsJoueur === POINTS_POUR_GAGNER) {
    serieVictoires += 1;
    Scores.enregistrer("pierre-feuille-ciseaux", serieVictoires);
    setStatut(
      "🏆 Match gagné " + pointsJoueur + "–" + pointsOrdi + " ! Nouveau match dans un instant…",
      "gagne"
    );
  } else {
    serieVictoires = 0;
    setStatut(
      "💀 Match perdu " + pointsOrdi + "–" + pointsJoueur + ". Série remise à zéro. Nouveau match dans un instant…",
      "perdu"
    );
  }
  majScoresPFC();

  relance = setTimeout(nouveauMatch, 1800);
}

/* ----- Contrôles ------------------------------------------------------------ */

/* Souris et tactile : chaque bouton d'arme lance une manche. */
boutonsArmes.forEach((bouton) => {
  bouton.addEventListener("click", () => jouerManche(bouton.dataset.choix));
});

/* Clavier : les touches 1 / 2 / 3 (ou P / F / C) choisissent une arme. */
document.addEventListener("keydown", (evenement) => {
  const arme = TOUCHE_VERS_ARME[evenement.key.toLowerCase()];
  if (arme && matchEnCours) {
    evenement.preventDefault();
    jouerManche(arme);
  }
});

/* ----- Affichage ------------------------------------------------------------- */

/** Met à jour les points du match, la série et le record affichés. */
function majScoresPFC() {
  elementPointsJoueur.textContent = pointsJoueur;
  elementPointsOrdi.textContent = pointsOrdi;
  elementSerie.textContent = serieVictoires;
  elementRecord.textContent = Scores.obtenir("pierre-feuille-ciseaux") ?? 0;
}

/** Change le texte du bandeau de statut et sa classe de couleur. */
function setStatut(texte, classe) {
  elementStatut.textContent = texte;
  elementStatut.className = "statut" + (classe ? " " + classe : "");
}

/* ----- Branchement et initialisation ---------------------------------------- */

lierRejouer(nouveauMatch);

serieVictoires = 0;
nouveauMatch();
