// Assemble la page livrée (index.html, un seul fichier, marche en double-clic) à partir des sources.
// Usage : node build.js
// Directives dans src/index.html et dans les fichiers inclus :
//   /*@inclure chemin*/  //@inclure chemin  <!--@inclure chemin-->  → contenu du fichier (chemin depuis la racine du projet)
//   @glb(chemin.glb)                    → "base64 du fichier"
//   @glbs(a.glb, b.glb) ou @glbs(dossier/) → ["…", "…"] (dossier : fichiers .glb triés par nom)
const fs = require('fs'), path = require('path');
const RACINE = __dirname;
const lire = p => fs.readFileSync(path.join(RACINE, p), 'utf8');
const b64 = p => '"' + fs.readFileSync(path.join(RACINE, p.trim())).toString('base64') + '"';

function assembler(texte, pile = []) {
  return texte.split('\n').map(ligne => {
    const m = ligne.match(/^\s*(?:\/\*|\/\/|<!--)\s*@inclure\s+([^\s*]+?)\s*(?:\*\/|-->)?\s*$/);
    if (!m) return ligne;
    if (pile.includes(m[1])) throw new Error('inclusion circulaire : ' + [...pile, m[1]].join(' → '));
    return assembler(lire(m[1]).replace(/\r\n/g, '\n').replace(/\n$/, ''), [...pile, m[1]]);
  }).join('\n');
}

let h = assembler(lire('src/index.html').replace(/\r\n/g, '\n'));
h = h.replace(/@glbs\(([^)]*)\)/g, (_, liste) => {
  const items = liste.trim().endsWith('/')
    ? fs.readdirSync(path.join(RACINE, liste.trim())).filter(f => f.endsWith('.glb')).sort().map(f => liste.trim() + f)
    : liste.split(',').map(s => s.trim());
  return '[' + items.map(b64).join(',\n') + ']';
});
h = h.replace(/@glb\(([^)]*)\)/g, (_, p) => b64(p));
h = h.replace(/\n+$/, '\n');

// hors ligne : three.js, GSAP et Lenis sont intégrés au script (plus d'importmap ni de CDN)
const esbuild = require('esbuild');
h = h.replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '');
h = h.replace(/<script type="module">([\s\S]*?)<\/script>/, (_, code) => {
  const js = esbuild.buildSync({ stdin: { contents: code, resolveDir: RACINE, loader: 'js' }, bundle: true, format: 'esm', write: false, legalComments: 'inline', logLevel: 'error' }).outputFiles[0].text;
  return '<script type="module">\n' + js.replace(/<\/script/gi, '<\\/script') + '</script>';
});
fs.writeFileSync(path.join(RACINE, 'index.html'), h);

// contrôle de syntaxe du script module (les imports sont retirés : new Function ne les accepte pas)
const mod = h.match(/<script type="module">([\s\S]*?)<\/script>/);
try { new Function(mod[1].replace(/^import .*$/gm, '')); } catch (e) { console.error('ERREUR de syntaxe dans le script module :', e.message); process.exit(1); }
console.log('index.html assemblé :', (h.length / 1e6).toFixed(1), 'Mo');

// la vignette du site du musée a son propre assemblage
require('./vignette/construire.js');

// paquet npm : la vignette et l'expérience complète
fs.mkdirSync(path.join(RACINE, 'paquet/experience'), { recursive: true });
fs.copyFileSync(path.join(RACINE, 'vignette/poumon-vignette.js'), path.join(RACINE, 'paquet/vignette.js'));
fs.copyFileSync(path.join(RACINE, 'index.html'), path.join(RACINE, 'paquet/experience/index.html'));
