// node vignette/construire.js : inclut les modèles (base64) dans poumon-vignette.js
// Stades : arbre-1.glb, arbre-2.glb… s'ils existent, sinon arbre.glb seul.
const fs = require('fs'), path = require('path'), d = __dirname;
let fichiers = fs.readdirSync(d).filter(f => /^arbre-\d+\.glb$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
if (!fichiers.length) fichiers = ['arbre.glb'];
const src = fs.readFileSync(path.join(d, 'source.js'), 'utf8');
if (!src.includes("['__ARBRES_B64__']")) throw new Error('marqueur absent');
const liste = '[' + fichiers.map(f => "'" + fs.readFileSync(path.join(d, f)).toString('base64') + "'").join(',\n') + ']';
fs.writeFileSync(path.join(d, 'poumon-vignette.js'), src.replace("['__ARBRES_B64__']", () => liste));
console.log(fichiers.join(', '), '→ poumon-vignette.js', fs.statSync(path.join(d, 'poumon-vignette.js')).size, 'octets');
