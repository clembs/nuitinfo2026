'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { minify } = require('terser');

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

async function build() {
  const source = sourceFiles
    .map((file) => fs.readFileSync(path.join(projectDirectory, file), 'utf8').trimEnd())
    .join('\n\n');
  const result = await minify(`${banner}${source}\n\n})();\n`, {
    format: { comments: /^!/ }
  });

  if (!result.code) throw new Error('Terser n’a produit aucun code.');
  fs.writeFileSync(path.join(projectDirectory, 'pingu-jeu.js'), `${result.code}\n`);
  console.log(`pingu-jeu.js minifié depuis ${sourceFiles.length} fichiers source.`);
}

build().catch((error) => {
  console.error('Échec de la génération de pingu-jeu.js :', error);
  process.exitCode = 1;
});
