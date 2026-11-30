/* ==========================================================================
   Pixel Arcade — Morpion (joueur ⭕ contre ordinateur ❌).
   Le joueur clique/tape sur une case, l'ordinateur répond aussitôt.
   Score : série de victoires consécutives (la défaite remet la série à zéro).
   ========================================================================== */

"use strict";

/* ----- Références aux éléments de la page -------------------------------- */

const casesMorpion = Array.from(document.querySelectorAll(".case-morpion"));
const elementStatut = document.getElementById("statut");
const elementSerie = document.getElementById("serie");
const elementRecord = document.getElementById("record");

/* ----- État de la partie -------------------------------------------------- */

/* Toutes les combinaisons gagnantes (index des cases 0 à 8). */
const LIGNES_GAGNANTES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // lignes
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // colonnes
  [0, 4, 8], [2, 4, 6],            // diagonales
];

let plateau;        // tableau de 9 cases : null, "joueur" ou "ordi"
let partieFinie;    // true dès qu'il y a un alignement ou un plateau plein
let serieVictoires; // victoires consécutives en cours

/* ----- Déroulement de la partie ------------------------------------------ */

/** (Re)démarre une partie : plateau vide, le joueur commence. */
function demarrerMorpion() {
  plateau = Array(9).fill(null);
  partieFinie = false;
  setStatut("À vous de jouer !", "");
  majScoresMorpion();
  casesMorpion.forEach((btn) => {
    btn.textContent = "";
    btn.disabled = false;
    btn.classList.remove("ordi", "gagnante");
  });
}

/** Clic (ou Entrée) du joueur sur une case vide. */
function jouerCase(index) {
  if (partieFinie || plateau[index] !== null) return;
  placerSymbole(index, "joueur");
  verifierFin("joueur");
  if (!partieFinie) {
    // Petit délai pour rendre le tour de l'ordinateur lisible à l'écran.
    setTimeout(tourOrdinateur, 350);
  }
}

/** Pose un symbole sur le plateau et met à jour le bouton correspondant. */
function placerSymbole(index, proprietaire) {
  plateau[index] = proprietaire;
  const bouton = casesMorpion[index];
  bouton.textContent = proprietaire === "joueur" ? "⭕" : "❌";
  bouton.disabled = true;
  if (proprietaire === "ordi") bouton.classList.add("ordi");
}

/** Tour de l'ordinateur : choisit une case puis vérifie la fin de partie. */
function tourOrdinateur() {
  if (partieFinie) return;
  const choix = choisirCoupOrdinateur();
  placerSymbole(choix, "ordi");
  verifierFin("ordi");
}

/**
 * Stratégie de l'ordinateur, du plus important au plus aléatoire :
 * 1. gagner immédiatement si possible ;
 * 2. bloquer le joueur s'il va gagner au coup suivant ;
 * 3. prendre le centre, puis un coin libre ;
 * 4. sinon, jouer une case libre au hasard.
 */
function choisirCoupOrdinateur() {
  const casesLibres = plateau
    .map((v, i) => (v === null ? i : null))
    .filter((i) => i !== null);

  // 1. Coup gagnant pour l'ordinateur.
  const gain = trouverCoupDecisif("ordi");
  if (gain !== null) return gain;

  // 2. Blocage du joueur.
  const blocage = trouverCoupDecisif("joueur");
  if (blocage !== null) return blocage;

  // 3. Centre puis coins.
  if (casesLibres.includes(4)) return 4;
  const coins = [0, 2, 6, 8].filter((c) => casesLibres.includes(c));
  if (coins.length > 0) return coins[Math.floor(Math.random() * coins.length)];

  // 4. Case quelconque.
  return casesLibres[Math.floor(Math.random() * casesLibres.length)];
}

/**
 * Renvoie l'index d'une case qui complèterait un alignement pour "qui",
 * ou null s'il n'y en a pas.
 */
function trouverCoupDecisif(qui) {
  for (const [a, b, c] of LIGNES_GAGNANTES) {
    const vides = [a, b, c].filter((i) => plateau[i] === null);
    const symboles = [plateau[a], plateau[b], plateau[c]]
      .filter((v) => v === qui).length;
    if (symboles === 2 && vides.length === 1) {
      return vides[0];
    }
  }
  return null;
}

/** Vérifie alignement ou match nul, met à jour statut et scores. */
function verifierFin(dernierJoueur) {
  const ligneGagnante = LIGNES_GAGNANTES.find(
    ([a, b, c]) =>
      plateau[a] !== null &&
      plateau[a] === plateau[b] &&
      plateau[b] === plateau[c]
  );

  if (ligneGagnante) {
    partieFinie = true;
    ligneGagnante.forEach((i) => casesMorpion[i].classList.add("gagnante"));
    bloquerGrille();
    if (dernierJoueur === "joueur") {
      serieVictoires += 1;
      setStatut("🎉 Gagné ! Bien joué.", "gagne");
    } else {
      serieVictoires = 0;
      setStatut("💀 Perdu ! L'ordinateur aligne trois symboles.", "perdu");
    }
    Scores.enregistrer("morpion", serieVictoires);
    majScoresMorpion();
    return;
  }

  if (plateau.every((v) => v !== null)) {
    partieFinie = true;
    bloquerGrille();
    setStatut("🤝 Égalité ! Votre série est conservée.", "egalite");
  }
}

/** Désactive toutes les cases pour empêcher de jouer après la fin. */
function bloquerGrille() {
  casesMorpion.forEach((btn) => (btn.disabled = true));
}

/** Met à jour l'affichage de la série et du record. */
function majScoresMorpion() {
  elementSerie.textContent = serieVictoires;
  elementRecord.textContent = Scores.obtenir("morpion") ?? 0;
}

/** Change le texte du bandeau de statut et sa classe de couleur. */
function setStatut(texte, classe) {
  elementStatut.textContent = texte;
  elementStatut.className = "statut" + (classe ? " " + classe : "");
}

/* ----- Branchement des interactions -------------------------------------- */

casesMorpion.forEach((bouton, index) => {
  bouton.addEventListener("click", () => jouerCase(index));
});

lierRejouer(demarrerMorpion);

/* ----- Initialisation ------------------------------------------------------ */

serieVictoires = 0;
demarrerMorpion();
