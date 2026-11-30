/* ==========================================================================
   Pixel Arcade — Code commun à toutes les pages.
   Contient :
   - l'objet Scores : lecture / écriture du meilleur score dans localStorage ;
   - majMeilleursScoresAffiches() : utilisé par la page d'accueil ;
   - lierRejouer() : branche le bouton « Rejouer » d'une page de jeu.
   ========================================================================== */

"use strict";

/* ----- Gestion des meilleurs scores (localStorage) ---------------------- */

const Scores = {
  /* Préfixe unique : évite d'entrer en collision avec d'autres sites. */
  PREFIXE: "pixel-arcade-score-",

  /**
   * Renvoie le meilleur score enregistré pour un jeu (nombre), ou null.
   * @param {string} jeu - identifiant court du jeu, ex. "morpion".
   */
  obtenir(jeu) {
    const brut = localStorage.getItem(this.PREFIXE + jeu);
    const valeur = Number(brut);
    return brut !== null && Number.isFinite(valeur) ? valeur : null;
  },

  /**
   * Enregistre un score s'il devient le nouveau record.
   * @param {string} jeu - identifiant du jeu.
   * @param {number} valeur - score obtenu dans la partie qui vient de finir.
   * @param {boolean} plusHautEstMieux - false pour les jeux où un score bas
   *   est meilleur (ex. temps du Memory, en secondes).
   * @returns {boolean} true si un nouveau record a été établi.
   */
  enregistrer(jeu, valeur, plusHautEstMieux = true) {
    if (!Number.isFinite(valeur)) return false;
    const precedent = this.obtenir(jeu);
    const meilleur =
      precedent === null ||
      (plusHautEstMieux ? valeur > precedent : valeur < precedent);
    if (meilleur) localStorage.setItem(this.PREFIXE + jeu, String(valeur));
    return meilleur;
  },

  /** Efface le record d'un jeu (utile pour un éventuel bouton de réinitialisation). */
  supprimer(jeu) {
    localStorage.removeItem(this.PREFIXE + jeu);
  },
};

/* ----- Page d'accueil : affichage des records dans les cartes ------------ */

/**
 * Remplit chaque élément [data-meilleur-score] avec le record correspondant.
 * L'attribut data-unite précise l'unité affichée (ex. "victoires", "s").
 * L'attribut data-inverser="true" signale qu'un score bas est meilleur.
 */
function majMeilleursScoresAffiches() {
  document.querySelectorAll("[data-meilleur-score]").forEach((element) => {
    const jeu = element.dataset.meilleurScore;
    const record = Scores.obtenir(jeu);
    if (record === null) return; // aucune partie jouée : on laisse vide
    const unite = element.dataset.unite ? " " + element.dataset.unite : "";
    const prefixe = element.dataset.inverser === "true" ? "Record : " : "Meilleur : ";
    element.textContent = prefixe + record + unite;
  });
}

/* ----- Pages de jeu : bouton « Rejouer » --------------------------------- */

/**
 * Branche une fonction de redémarrage sur le bouton « Rejouer ».
 * @param {Function} redemarrer - fonction qui relance une partie.
 * @param {string} [idBouton="rejouer"] - id du bouton dans la page.
 */
function lierRejouer(redemarrer, idBouton = "rejouer") {
  const bouton = document.getElementById(idBouton);
  if (bouton) bouton.addEventListener("click", redemarrer);
}

/* Au chargement, on met à jour les records affichés (utile pour l'accueil). */
document.addEventListener("DOMContentLoaded", majMeilleursScoresAffiches);
