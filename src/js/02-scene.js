/* ---------- scène 3D ---------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe4ebee);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff1d6, 1.2); sun.position.set(6, 14, 10); scene.add(sun);
const spot = new THREE.SpotLight(0xffffff, 80, 14, 0.5, 0.5); spot.position.set(0, 7, 2); spot.target.position.set(0, 3.2, 0); scene.add(spot, spot.target);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const VUE = { pos: new THREE.Vector3(15, 9, 21), tgt: new THREE.Vector3(0, 3, 0) };
camera.position.copy(VUE.pos);

function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let arbre = null, brume = null, fanMat = null;
const ventilos = [];
// Ventilateurs repris du dernier commit (anneau métal + 5 pales), posés aux emplacements des ventilateurs du modèle Blender.
const metalVent = new THREE.MeshStandardMaterial({ color: 0xa9b6bb, metalness: 0.85, roughness: 0.28 });
fanMat = metalVent;
const POS_VENT = [];
