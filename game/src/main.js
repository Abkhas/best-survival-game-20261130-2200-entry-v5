// GREYMAW v5a "THE RING OF EYES" — main.js
// The game loop and the four staged shots. The game is a real playable
// loop (WASD move, E gather, F feed, Q horn, Space spear, F/B fire-or-
// wall) on a live 3D camp; the four screenshots are the same run staged
// at its four moments — cover (20:00, the ring closes), night (the spear
// flies), ledger (the proof), dawn (day 8, the pack retreats).
//
// ?shot=cover|night|ledger|dawn&seed=7 renders one staged shot and sets
// window.__shotReady. No shot param = the live game, window.__gameReady.
// The HUD is drawn on a 2D canvas over the WebGL canvas, in the same
// gold-plaque skin as the world.
import { GAME, SAVE, WOLVES, recipeCount, creatureCount } from './config.js';
import { buildWorld } from './world.js';
import { buildPack, buildTelegraph, buildAsh, buildDog } from './creatures.js';
import { drawCoverHUD, drawNightHUD, drawLedgerHUD, drawDawnHUD } from './render.js';
import { bindInput } from './input.js';

const THREE = window.THREE;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
const SEED = Number(params.get('seed') || GAME.seed);
const DAWN = SHOT === 'dawn';

const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const hud = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 800, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1280 / 800, 0.1, 500);

// Low camera behind Ash — raised just enough (4.2m) that the ring reads
// as a circle around the fire instead of three wolves in a row, still
// low enough that Ash fills the foreground and the treeline looms.
camera.position.set(0, 4.2, 15);
camera.lookAt(0, 0.5, -8);

// ---- The world, the pack, Ash, the dog, the telegraph.
const world = buildWorld(scene, { seed: SEED, dusk: !DAWN, firelight: DAWN ? 3 : SAVE.cover.firelight });
const pack = buildPack(scene, WOLVES, SEED);

// Dawn: the pack retreats — each wolf 10m further out, facing away.
if (DAWN) {
  for (const w of WOLVES) {
    const wolf = pack.group.children[WOLVES.indexOf(w)];
    const a = w.angle;
    wolf.position.set(Math.sin(a) * (w.dist + 10), 0, -Math.cos(a) * (w.dist + 10));
    wolf.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)) + Math.PI / 2;
  }
}

// Ash: feeding the fire on the cover, throwing on the night, standing at dawn.
// Set right of the fire and closer to it, so he reads as the player
// without blocking the fire — never a black cone across the middle.
const ash = buildAsh({ feeding: SHOT === 'cover', throwing: SHOT === 'night' });
ash.position.set(2.2, 0, 1.5);
ash.scale.setScalar(0.9);
ash.rotation.y = Math.PI; // back to the camera, facing the fire
scene.add(ash);
world.ash = ash;

// BISCUIT by the fire.
const dog = buildDog();
dog.position.set(-2.6, 0, 3.2);
dog.rotation.y = 0.8;
scene.add(dog);

// The telegraph: one dashed path + one lunge cone from SABLE to the ring.
const sable = WOLVES.find((w) => w.id === 'sable');
const sablePos = pack.positions.sable.clone();
const telegraph = buildTelegraph(scene, sablePos, {
  spearArc: SHOT === 'night' ? { from: new THREE.Vector3(1.2, 2.2, 5.5), to: sablePos.clone().setY(1.2) } : null,
});
if (DAWN) { telegraph.path.visible = false; telegraph.cone.visible = false; }

// ---- Live state: the numbers the keys change.
const live = {
  wood: SAVE.pack.wood,
  firelight: SAVE.cover.firelight,
  steps: SAVE.totals.steps,
  packDist: 0,
  wall: 0,
  bossHits: SAVE.totals.bossHits,
  log: ['NIGHT 7 20:00: FIRELIGHT 9m — WOLVES AT 11m — DAWN IN 1:58'],
};
bindInput(live);
window.__game = { live, save: SAVE, recipes: recipeCount, creatures: creatureCount };

// ---- Project a 3D point to 2D screen coordinates (for the HUD labels).
function project(v) {
  const p = v.clone().project(camera);
  return { x: (p.x + 1) / 2 * 1280, y: (1 - p.y) / 2 * 800, behind: p.z > 1 };
}

// ---- Render one frame, then draw the HUD for the shot.
let frame = 0;
function renderFrame() {
  frame += 1;
  const t = frame * 0.016;
  // The fire breathes: light flickers, flames sway, embers rise.
  if (world.fireLight) world.fireLight.intensity = 55 + Math.sin(t * 7) * 6 + Math.sin(t * 13) * 4;
  if (world.flame) {
    world.flame.forEach((f, i) => {
      f.scale.y = 1 + Math.sin(t * 6 + i * 2.1) * 0.12;
      f.rotation.z = Math.sin(t * 3 + i) * 0.06;
    });
  }
  if (world.embers) {
    const pos = world.embers.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + 0.02;
      if (y > 3.2) y = 0.6;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
  renderer.render(scene, camera);
}

function drawHUD() {
  hud.clearRect(0, 0, 1280, 800);
  if (SHOT === 'ledger') { drawLedgerHUD(hud); return; }
  // Label anchors, projected from the 3D world. The GREYMAW label sits
  // up-right of the boss and LUNGE! sits left of SABLE, so the two never
  // collide over the fire (cycle 3 caught them overlapping). The gather
  // popup sits left of the fire, clear of Ash and the dog.
  const greymawPos = project(pack.positions.greymaw.clone().setY(2.6));
  greymawPos.x += 110; greymawPos.y -= 45;
  const lungePos = project(sablePos.clone().setY(2.2));
  lungePos.x -= 60;
  const gatherPos = { x: 470, y: 450 };
  const p = { greymaw: greymawPos, lunge: lungePos, gather: gatherPos };
  if (SHOT === 'night') drawNightHUD(hud, p);
  else if (SHOT === 'dawn') drawDawnHUD(hud);
  else drawCoverHUD(hud, p);
}

// ---- Boot.
renderFrame();
drawHUD();
if (SHOT) {
  // Staged shot: one more frame so the HUD is settled, then signal ready.
  requestAnimationFrame(() => {
    renderFrame();
    drawHUD();
    window.__shotReady = true;
  });
} else {
  // Live game: keep rendering, keep the fire breathing.
  const loop = () => {
    renderFrame();
    drawHUD();
    requestAnimationFrame(loop);
  };
  document.title = `GREYMAW — ${GAME.quote} · DAY 7`;
  window.__gameReady = true;
  loop();
}
