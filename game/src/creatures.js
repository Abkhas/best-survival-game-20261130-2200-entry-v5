// GREYMAW v5a "THE RING OF EYES" — creatures.js
// The pack, read by SHAPE. Eight wolves, each a different silhouette:
// size + colour + posture + glowing eyes. GREYMAW is the alpha — 1.8x,
// near-white, torn ear, a scar down the flank — biggest, brightest,
// closest at one point of the ring. SABLE lunges at the ring's edge, down
// the red dashed path. The rest of the pack IS the ring: eight pairs of
// glowing eyes in a circle around the fire, no labels on them.
//
// Ash: a hooded figure behind the fire, spear in hand, feeding the fire
// on the cover and throwing on the night shot. Seen from behind, low
// camera — the player is Ash, not a spectator.
import { mulberry32 } from './random.js';

const THREE = window.THREE;

// One wolf: body, head, snout, ears, tail, four legs, two glowing eyes.
// Posture is the state: LUNGING stretches low and forward, HOWLING arches
// the neck up, BRISTLING raises the hackles, STALKING crouches, CIRCLING
// stands square, PROWLING leans forward, SLINKING stays low and long.
export function buildWolf(w, rng) {
  const g = new THREE.Group();
  const s = w.size;
  const bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(w.colour), roughness: 0.9, flatShading: true });
  const bellyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(w.belly), roughness: 0.9, flatShading: true });

  // Body: a long low box, slightly tapered by a second box at the chest.
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9 * s, 0.62 * s, 0.62 * s), bodyMat);
  body.position.y = 0.85 * s;
  g.add(body);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.6 * s, 0.55 * s, 0.55 * s), bellyMat);
  chest.position.set(0.85 * s, 0.8 * s, 0);
  g.add(chest);

  // Head + snout + ears. GREYMAW's left ear is torn (shorter, bent).
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55 * s, 0.5 * s, 0.5 * s), bodyMat);
  head.position.set(1.25 * s, 1.15 * s, 0);
  g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.28 * s, 0.3 * s), bellyMat);
  snout.position.set(1.65 * s, 1.05 * s, 0);
  g.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 0.14 * s, 0.16 * s), new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.7 }));
  nose.position.set(1.92 * s, 1.08 * s, 0);
  g.add(nose);
  const earGeo = new THREE.ConeGeometry(0.14 * s, 0.42 * s, 4);
  const earL = new THREE.Mesh(earGeo, bodyMat);
  earL.position.set(1.15 * s, 1.55 * s, 0.18 * s);
  const earR = new THREE.Mesh(earGeo, bodyMat);
  earR.position.set(1.15 * s, 1.55 * s, -0.18 * s);
  if (w.id === 'greymaw') {
    // Torn ear: the left ear is half height and bent outward.
    earL.scale.set(1, 0.5, 1);
    earL.rotation.z = -0.5;
    // Scar: a thin dark slash down the flank.
    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.7 * s, 0.05 * s, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a5a4a, roughness: 0.9 }));
    scar.position.set(0.1 * s, 1.05 * s, 0.32 * s);
    scar.rotation.z = 0.5;
    g.add(scar);
  }
  g.add(earL, earR);

  // Tail: raised for HOWLING/BRISTLING, low for SLINKING/LUNGING.
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.8 * s, 0.16 * s, 0.16 * s), bodyMat);
  tail.position.set(-1.15 * s, 0.95 * s, 0);
  tail.rotation.z = w.state === 'HOWLING' ? 0.7 : w.state === 'BRISTLING' ? 0.5 : w.state === 'SLINKING' ? -0.35 : 0.15;
  g.add(tail);

  // Hackles for BRISTLE: a row of dark spikes along the back.
  if (w.state === 'BRISTLING') {
    const hackMat = new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 5; i++) {
      const hk = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.4 * s, 4), hackMat);
      hk.position.set((0.5 - i * 0.35) * s, 1.3 * s, 0);
      g.add(hk);
    }
  }

  // Legs: four thin legs, splayed for LUNGING, tucked for STALKING.
  const legGeo = new THREE.BoxGeometry(0.14 * s, 0.7 * s, 0.14 * s);
  const legPos = [[0.75, 0.22], [0.75, -0.22], [-0.75, 0.22], [-0.75, -0.22]];
  for (const [lx, lz] of legPos) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx * s, 0.35 * s, lz * s);
    if (w.state === 'LUNGING' && lx > 0) leg.rotation.z = -0.5;
    if (w.state === 'LUNGING' && lx < 0) leg.rotation.z = 0.6;
    if (w.state === 'STALKING') leg.position.y = 0.28 * s;
    g.add(leg);
  }

  // Glowing eyes: two bright spheres, each with a larger faint halo
  // behind it — the ring of eyes must read from across the dark.
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(w.eyes) });
  const haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(w.eyes), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const ez of [0.14, -0.14]) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 8, 6), haloMat);
    halo.position.set(1.5 * s, 1.22 * s, ez * s);
    g.add(halo);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 8, 6), eyeMat);
    eye.position.set(1.52 * s, 1.22 * s, ez * s);
    g.add(eye);
  }

  // Posture: the whole body leans into the state.
  if (w.state === 'LUNGING') { g.rotation.z = -0.18; g.position.y = -0.08 * s; }
  if (w.state === 'HOWLING') { g.rotation.z = 0.12; head.rotation.z = 0.35; }
  if (w.state === 'STALKING') { g.position.y = -0.15 * s; }
  if (w.state === 'SLINKING') { g.position.y = -0.1 * s; g.scale.y = 0.85; }

  return g;
}

// Place the pack as a RING around the fire: angle around the fire, 0 =
// straight ahead from the camera (the fire is at the origin, the camera
// looks from +Z toward −Z, so angle 0 is far ahead). Each wolf faces the
// fire. Returns the group + a map of wolf id -> world position.
export function buildPack(scene, wolves, seed = 7) {
  const rng = mulberry32(seed + 11);
  const group = new THREE.Group();
  const positions = {};
  for (const w of wolves) {
    const wolf = buildWolf(w, rng);
    const x = Math.sin(w.angle) * w.dist;
    const z = -Math.cos(w.angle) * w.dist;
    wolf.position.set(x, 0, z);
    // Face the fire (the origin).
    wolf.rotation.y = Math.atan2(-x, -z) + Math.PI / 2;
    group.add(wolf);
    positions[w.id] = new THREE.Vector3(x, 1.2 * w.size, z);
  }
  scene.add(group);
  return { group, positions };
}

// The telegraph: ONE red dashed path from SABLE to the fire ring, ONE
// red lunge cone on the ground where SABLE is about to land, and the
// spear's parabolic arc (night shot only).
export function buildTelegraph(scene, from, opts = {}) {
  const out = {};
  // Dashed path: SABLE -> the fire ring edge.
  const pts = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push(new THREE.Vector3(
      from.x + (0 - from.x) * t,
      0.12,
      from.z + (0 - from.z) * t,
    ));
  }
  const pathGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const path = new THREE.Line(pathGeo, new THREE.LineDashedMaterial({ color: 0xff3a2a, dashSize: 0.7, gapSize: 0.45, linewidth: 2 }));
  path.computeLineDistances();
  scene.add(path);
  out.path = path;

  // Lunge cone: a translucent red fan on the ground at the path's end.
  const cone = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24, -0.5, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  );
  cone.rotation.x = -Math.PI / 2;
  cone.rotation.z = Math.atan2(from.x, from.z);
  cone.position.set(from.x * 0.45, 0.08, from.z * 0.45);
  scene.add(cone);
  out.cone = cone;

  // Spear arc (night shot): a curved dashed line from Ash's hand to SABLE.
  if (opts.spearArc) {
    const a = opts.spearArc;
    const arcPts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      arcPts.push(new THREE.Vector3(
        a.from.x + (a.to.x - a.from.x) * t,
        a.from.y + (a.to.y - a.from.y) * t + Math.sin(t * Math.PI) * 3.2,
        a.from.z + (a.to.z - a.from.z) * t,
      ));
    }
    const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), new THREE.LineDashedMaterial({ color: 0xffd94d, dashSize: 0.5, gapSize: 0.3 }));
    arc.computeLineDistances();
    scene.add(arc);
    out.arc = arc;
    // The spear itself, mid-flight at the arc's peak.
    const spear = buildSpear();
    const mid = arcPts[10];
    spear.position.copy(mid);
    spear.rotation.z = -0.9;
    spear.rotation.y = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z);
    scene.add(spear);
    out.spear = spear;
  }
  return out;
}

// A hunting spear: long shaft + stone head + fletching.
export function buildSpear() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x6e4a28, roughness: 0.9 }),
  );
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.5, 4),
    new THREE.MeshStandardMaterial({ color: 0x9a9aa0, roughness: 0.4, metalness: 0.6, flatShading: true }),
  );
  head.rotation.z = -Math.PI / 2;
  head.position.x = 1.3;
  g.add(head);
  const fletch = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.4, 4),
    new THREE.MeshStandardMaterial({ color: 0xc9a25e, roughness: 0.9 }),
  );
  fletch.rotation.z = Math.PI / 2;
  fletch.position.x = -1.15;
  g.add(fletch);
  return g;
}

// Ash: a hooded figure, seen from behind, cloak + head + spear in hand.
// feeding=true: Ash leans toward the fire, arm out with a log.
// throwing=true: Ash is mid-throw, arm raised back.
export function buildAsh(opts = {}) {
  const g = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.95, flatShading: true });
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), cloakMat);
  cloak.position.y = 0.75;
  g.add(cloak);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.9 }));
  head.position.y = 1.62;
  g.add(head);
  // Hood rim: a slightly larger cone cap over the head.
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 8), cloakMat);
  hood.position.y = 1.72;
  g.add(hood);
  // Arm + spear, held low and across the body — never a horizontal bar
  // across the middle of the frame.
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 6), cloakMat);
  if (opts.throwing) {
    arm.position.set(0.5, 1.5, -0.3);
    arm.rotation.z = -1.1;
    arm.rotation.x = 0.4;
  } else {
    arm.position.set(0.42, 1.15, 0.3);
    arm.rotation.x = -0.7;
  }
  g.add(arm);
  const spear = buildSpear();
  if (opts.throwing) {
    spear.position.set(0.7, 1.8, -0.5);
    spear.rotation.z = -0.7;
  } else {
    // Resting point-down beside Ash, not a bar across the frame.
    spear.position.set(0.62, 0.9, 0.55);
    spear.rotation.z = 0.35;
    spear.rotation.x = 0.15;
  }
  g.add(spear);
  // A log in the other hand when feeding the fire.
  if (opts.feeding) {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 1.0, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.95 }),
    );
    log.rotation.z = Math.PI / 2;
    log.position.set(-0.5, 1.05, 0.4);
    g.add(log);
  }
  return g;
}

// BISCUIT, the camp dog: a small brown dog by the fire, one ear up.
export function buildDog() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.9, flatShading: true });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.35), mat);
  body.position.y = 0.42;
  g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.32, 0.3), mat);
  head.position.set(0.55, 0.62, 0);
  g.add(head);
  const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 4), mat);
  ear.position.set(0.5, 0.85, 0.12);
  g.add(ear);
  const ear2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), mat);
  ear2.position.set(0.5, 0.82, -0.12);
  ear2.rotation.z = 0.5;
  g.add(ear2);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.1), mat);
  tail.position.set(-0.6, 0.55, 0);
  tail.rotation.z = 0.6;
  g.add(tail);
  for (const [lx, lz] of [[0.32, 0.12], [0.32, -0.12], [-0.32, 0.12], [-0.32, -0.12]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), mat);
    leg.position.set(lx, 0.15, lz);
    g.add(leg);
  }
  return g;
}
