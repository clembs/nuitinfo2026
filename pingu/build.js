'use strict';

const fs = require('node:fs');
const path = require('node:path');

const projectDirectory = __dirname;
const sourceFiles = [
  'src/01-configuration-utilitaires.js',
  'src/02-physique.js',
  'src/03-lettres-niveaux.js',
  'src/04-effets-pingouin.js',
  'src/05-rendu-interface.js',
  'src/06-regles-victoire.js',
  'src/07-controles-cycle-de-vie.js'
];

const banner = `/*!
 * PINGU — « Les lettres tombent »
 * Fichier généré depuis les modules de pingu/src/ avec : node pingu/build.js
 * Ne pas modifier ce fichier directement.
 */
(function () {
  'use strict';

  if (window.PinguJeu) return;

  var SCRIPT = document.currentScript;

`;

const source = sourceFiles
  .map((file) => fs.readFileSync(path.join(projectDirectory, file), 'utf8').trimEnd())
  .join('\n\n');

const output = `${banner}${source}\n\n})();\n`;
fs.writeFileSync(path.join(projectDirectory, 'pingu-jeu.js'), output);
console.log(`pingu-jeu.js généré depuis ${sourceFiles.length} fichiers source.`);
