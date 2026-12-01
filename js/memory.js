/* ==========================================================================
   Pixel Arcade — Memory (8 paires à retrouver dans une grille de 16 cartes).
   Le chronomètre démarre au premier retournement ; le meilleur temps (le plus
   court) est sauvegardé dans localStorage. Les cartes sont des boutons :
   jouable à la souris, au doigt et au clavier (Tab + Entrée/Espace).
   ========================================================================== */

"use strict";

/* ----- Références aux éléments de la page -------------------------------- */

const grilleMemory = document.getElementById("grille-memory");
const elementStatut = document.getElementById("statut");
const elementTemps = document.getElementById("temps");
const elementCoups = document.getElementById("coups");
const elementRecord = document.getElementById("record");

/* ----- Constantes du jeu -------------------------------------------------- */

/* Les 8 symboles qui forment les paires (deux cartes par symbole). */
const SYMBOLES = ["🍎", "🍌", "🍇", "🍓", "🥕", "🌽", "🐙", "🦋"];

const NOMBRE_PAIRES = SYMBOLES.length;
const DELAI_RECACHEMENT = 800; // ms avant de recacher deux cartes non identiques

/* ----- État de la partie -------------------------------------------------- */

let cartes;            // tableau des 16 boutons, dans l'ordre de la grille
let symboleParCarte;   // symbole caché derrière chaque carte
let premiereCarte;     // index de la première carte retournée, ou null
let verrouillage;      // true pendant le délai où deux cartes se recachent
let pairesTrouvees;    // nombre de paires complétées
let coups;             // nombre de tentatives (deux cartes retournées)
let secondes;          // durée écoulée depuis la première carte retournée
let minuterie = null;  // identifiant du setInterval du chronomètre

/* ----- Cycle de vie de la partie ------------------------------------------ */

/** (Re)démarre une partie : cartes mélangées, chronomètre et compteurs à zéro. */
function demarrerMemory() {
  arreterChronometre();
  premiereCarte = null;
  verrouillage = false;
  pairesTrouvees = 0;
  coups = 0;
  secondes = 0;
  majScoresMemory();
  setStatut("Retournez une première carte pour démarrer le chronomètre !", "");

  // On construit le paquet : chaque symbole en deux exemplaires, puis on
  // mélange avec l'algorithme de Fisher-Yates (tirage uniforme et efficace).
  const paquet = [...SYMBOLES, ...SYMBOLES];
  for (let i = paquet.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [paquet[i], paquet[j]] = [paquet[j], paquet[i]];
  }
  symboleParCarte = paquet;

  // On reconstruit la grille : toutes les cartes face cachée ("❓").
  grilleMemory.innerHTML = "";
  cartes = paquet.map((_, index) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "carte-memory";
    bouton.textContent = "❓";
    bouton.setAttribute("aria-label", "Carte " + (index + 1));
    bouton.addEventListener("click", () => retournerCarte(index));
    grilleMemory.appendChild(bouton);
    return bouton;
  });
}

/**
 * Retourne la carte d'index donné et lance la logique de paire.
 * @param {number} index - position de la carte cliquée (0 à 15).
 */
function retournerCarte(index) {
  const bouton = cartes[index];
  const dejaVisible = bouton.classList.contains("revelee") ||
                      bouton.classList.contains("troupee");
  if (verrouillage || dejaVisible) return;

  // Première carte retournée de la partie : on démarre le chronomètre.
  if (minuterie === null && secondes === 0 && coups === 0 && pairesTrouvees === 0) {
    lancerChronometre();
  }

  bouton.textContent = symboleParCarte[index];
  bouton.classList.add("revelee");

  if (premiereCarte === null) {
    // C'est la première des deux cartes : on attend la suivante.
    premiereCarte = index;
    return;
  }

  // Deuxième carte : on compte un coup et on compare les symboles.
  coups += 1;
  majScoresMemory();

  if (symboleParCarte[index] === symboleParCarte[premiereCarte]) {
    marquerPaireTrouvee(premiereCarte, index);
    premiereCarte = null;
  } else {
    // Non identiques : on bloque les clics le temps de les montrer,
    // puis on les retourne face cachée.
    verrouillage = true;
    const paire = [premiereCarte, index];
    premiereCarte = null;
    setTimeout(() => {
      paire.forEach((i) => {
        cartes[i].textContent = "❓";
        cartes[i].classList.remove("revelee");
      });
      verrouillage = false;
    }, DELAI_RECACHEMENT);
  }
}

/** Valide une paire : cartes marquées « trouvées » et test de fin de partie. */
function marquerPaireTrouvee(indexA, indexB) {
  [indexA, indexB].forEach((i) => {
    cartes[i].classList.remove("revelee");
    cartes[i].classList.add("troupee");
  });
  pairesTrouvees += 1;

  if (pairesTrouvees === NOMBRE_PAIRES) {
    arreterChronometre();
    // Record = temps le plus court : on passe donc "plusHautEstMieux" à false.
    const nouveauRecord = Scores.enregistrer("memory", secondes, false);
    majScoresMemory();
    setStatut(
      "🎉 Gagné ! Toutes les paires en " + secondes + " s" +
      (nouveauRecord ? " — nouveau record ! 🏆" : "."),
      "gagne"
    );
  }
}

/* ----- Chronomètre --------------------------------------------------------- */

/** Démarre le chronomètre : +1 seconde chaque seconde. */
function lancerChronometre() {
  arreterChronometre();
  minuterie = setInterval(() => {
    secondes += 1;
    elementTemps.textContent = secondes;
  }, 1000);
}

/** Arrête le chronomètre, quel que soit son état. */
function arreterChronometre() {
  if (minuterie !== null) {
    clearInterval(minuterie);
    minuterie = null;
  }
}

/* ----- Affichage ------------------------------------------------------------ */

/** Met à jour le temps, les coups et le record affichés. */
function majScoresMemory() {
  elementTemps.textContent = secondes;
  elementCoups.textContent = coups;
  const record = Scores.obtenir("memory");
  elementRecord.textContent = record === null ? "—" : record;
}

/** Change le texte du bandeau de statut et sa classe de couleur. */
function setStatut(texte, classe) {
  elementStatut.textContent = texte;
  elementStatut.className = "statut" + (classe ? " " + classe : "");
}

/* ----- Branchement des interactions ---------------------------------------- */

lierRejouer(demarrerMemory);

/* ----- Initialisation ------------------------------------------------------ */

demarrerMemory();
