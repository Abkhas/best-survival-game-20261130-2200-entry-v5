// GREYMAW v5a "THE RING OF EYES" — world.js
// The painted 3D world: a pine-island camp at dusk, seen from low behind
// Ash. Gradient sky, moon, fog, vertex-coloured textured ground, a fire
// that actually lights the ground and the trees around it, 42 faceted
// pines, and the camp's structures — rune circle, ruined cabin, beacon
// tower, palisade, spike traps, woodpile, lamp posts. No flat primitives:
// every surface has colour variation, every light has a falloff.
import { mulberry32 } from './random.js';

const THREE = window.THREE;

// A canvas gradient texture — used for the sky dome and the firelight ring.
function gradientTexture(stops, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, h);
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Radial gradient (centre bright -> edge transparent) for the fire glow.
function radialTexture(inner, outer, size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene, opts = {}) {
  const rng = mulberry32(opts.seed ?? 7);
  const dusk = opts.dusk !== false; // false = dawn (pink/gold sky, low sun)
  const out = { fire: new THREE.Vector3(0, 0, 0), ash: null, trees: [], embers: null, flame: [] };

  // ---- Sky: a big dome with a painted gradient, plus a moon and stars.
  const skyTex = dusk
    ? gradientTexture([[0, '#1b1440'], [0.45, '#4a2a63'], [0.7, '#a34d54'], [0.85, '#e08a4e'], [1, '#f2b25c']], 4, 512)
    : gradientTexture([[0, '#3a2a5e'], [0.4, '#8a4a6e'], [0.65, '#e08a6e'], [0.85, '#f2b25c'], [1, '#ffd98a']], 4, 512);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(220, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  // Moon: a pale disc high in the dusk sky (dawn: a low sun disc instead,
  // set low on the horizon behind the treeline — never over the headline
  // or the vitals panel).
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(dusk ? 9 : 8, 32),
    new THREE.MeshBasicMaterial({ color: dusk ? 0xf5ead0 : 0xffd98a, fog: false }),
  );
  moon.position.set(dusk ? -70 : -95, dusk ? 95 : 8, -160);
  moon.lookAt(0, 10, 0);
  scene.add(moon);

  // Stars: small bright points scattered high in the dusk sky.
  if (dusk) {
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 260; i++) {
      const a = rng() * Math.PI * 2;
      const e = 0.25 + rng() * 1.1;
      const r = 200;
      starPos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false }));
    scene.add(stars);
  }

  // ---- Fog: the treeline dissolves into dark blue-purple distance.
  scene.fog = new THREE.FogExp2(dusk ? 0x141024 : 0x3a2a4a, 0.016);

  // ---- Ground: a big disc, displaced and vertex-coloured — dirt, moss,
  // pine-needle earth and worn paths, never a flat ellipse.
  const groundGeo = new THREE.CircleGeometry(60, 72, 0, Math.PI * 2);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  const colours = [];
  const cDirt = new THREE.Color('#4a3626');
  const cMoss = new THREE.Color('#2e4a26');
  const cEarth = new THREE.Color('#5e4630');
  const cPine = new THREE.Color('#26301e');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    // Gentle undulation, stronger near the treeline.
    const h = (Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.35 + Math.sin((x + z) * 0.12) * 0.5) * Math.min(1, r / 25);
    pos.setY(i, h);
    // Patches: moss near the fire clearing, pine needles under the trees,
    // worn dirt on the paths between the camp structures.
    const n = Math.sin(x * 0.55 + 1.7) * Math.cos(z * 0.45 - 0.6) + Math.sin((x - z) * 0.22) * 0.7;
    if (r < 12) tmp.copy(cMoss).lerp(cDirt, Math.max(0, Math.min(1, (n + 1) / 2)));
    else if (r < 30) tmp.copy(cEarth).lerp(cPine, Math.max(0, Math.min(1, (n + 1.4) / 2.4)));
    else tmp.copy(cPine).lerp(cDirt, Math.max(0, Math.min(1, (n + 1) / 2.5)));
    // The firelight warms the ground near the fire — gently, or the whole
    // clearing reads as one flat orange wash.
    const warm = Math.max(0, 1 - r / 14);
    tmp.lerp(new THREE.Color('#8a5a2a'), warm * 0.22);
    colours.push(tmp.r, tmp.g, tmp.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Firelight ring: a glowing disc on the ground, radius = firelight.
  const ringTex = radialTexture('rgba(255,170,60,0.85)', 'rgba(255,120,30,0)', 256);
  const ring = new THREE.Mesh(
    new THREE.CircleGeometry(opts.firelight ?? 9, 48),
    new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  scene.add(ring);
  out.ring = ring;

  // ---- The campfire: stone ring, logs, three flame cones, smoke, embers,
  // and a point light that actually lights the ground and the trees.
  const fire = new THREE.Group();
  fire.position.set(0, 0, 0);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6e6a62, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.4), stoneMat);
    st.position.set(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95);
    st.rotation.y = -a + (rng() - 0.5) * 0.4;
    st.rotation.z = (rng() - 0.5) * 0.15;
    fire.add(st);
  }
  const logMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 6), logMat);
    log.position.set(Math.cos(a) * 0.35, 0.22, Math.sin(a) * 0.35);
    log.rotation.z = Math.PI / 2 - 0.5;
    log.rotation.y = a;
    fire.add(log);
  }
  // Flames: three cones, orange core + yellow heart, emissive so they glow.
  // Tall enough to read as the camp's heart from behind Ash.
  const flameCols = [0xff7a1a, 0xffb13d, 0xffe066];
  const flameSizes = [1.5, 1.15, 0.75];
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(
      new THREE.ConeGeometry(0.62 - i * 0.12, flameSizes[i] * 1.6, 7),
      new THREE.MeshBasicMaterial({ color: flameCols[i], transparent: true, opacity: 0.92 }),
    );
    fl.position.set((rng() - 0.5) * 0.15, 0.55 + flameSizes[i] * 0.7, (rng() - 0.5) * 0.15);
    fire.add(fl);
    out.flame.push(fl);
  }
  // Smoke: soft grey planes rising and drifting — small and faint, or they
  // read as a white slab in the middle of the frame.
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x9a9aa8, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.9 + i * 0.3, 1.4 + i * 0.3), smokeMat);
    sm.position.set((rng() - 0.5) * 0.5, 2.4 + i * 1.0, (rng() - 0.5) * 0.5);
    sm.rotation.y = rng() * Math.PI;
    fire.add(sm);
  }
  // Embers: 22 bright points rising from the fire.
  const emberGeo = new THREE.BufferGeometry();
  const emberPos = [];
  for (let i = 0; i < 22; i++) {
    emberPos.push((rng() - 0.5) * 1.2, 0.6 + rng() * 2.4, (rng() - 0.5) * 1.2);
  }
  emberGeo.setAttribute('position', new THREE.Float32BufferAttribute(emberPos, 3));
  const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: 0xffb13d, size: 0.14, transparent: true, opacity: 0.95 }));
  fire.add(embers);
  out.embers = embers;
  // The light itself: warm orange, flickering in main.js. Bright enough
  // to light the ring, not so bright the ground flattens to orange.
  const fireLight = new THREE.PointLight(0xff8a2a, 55, 30, 1.6);
  fireLight.position.set(0, 1.6, 0);
  fire.add(fireLight);
  out.fireLight = fireLight;
  scene.add(fire);

  // ---- Trees: 42 faceted pines — dark green-blue cones on trunks, each
  // a different height and lean, ringing the camp at the treeline.
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.95, flatShading: true });
  const pineCols = [0x1d2e1a, 0x243d22, 0x18241c, 0x2a3d2a];
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const r = 24 + rng() * 28;
    const h = 6 + rng() * 7;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h * 0.3, 6), trunkMat);
    trunk.position.y = h * 0.15;
    tree.add(trunk);
    const col = pineCols[Math.floor(rng() * pineCols.length)];
    const pineMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, flatShading: true });
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((2.4 - t * 0.55) * (0.8 + rng() * 0.3), h * 0.42, 7), pineMat);
      cone.position.y = h * (0.32 + t * 0.26);
      tree.add(cone);
    }
    tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    tree.rotation.z = (rng() - 0.5) * 0.08;
    tree.rotation.y = rng() * Math.PI * 2;
    scene.add(tree);
    out.trees.push(tree);
  }

  // ---- Rune stone circle: five standing stones with a glowing rune line.
  const runeMat = new THREE.MeshStandardMaterial({ color: 0x8a8578, roughness: 0.85, flatShading: true });
  const runeGlow = new THREE.MeshBasicMaterial({ color: 0xffd94d, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6 + rng() * 0.7, 0.45), runeMat);
    st.position.set(Math.cos(a) * 6.5, 0.9, Math.sin(a) * 6.5 - 4);
    st.rotation.y = -a;
    st.rotation.z = (rng() - 0.5) * 0.1;
    scene.add(st);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), runeGlow);
    rune.position.set(st.position.x - Math.sin(a) * 0.25, 1.0, st.position.z + Math.cos(a) * 0.25);
    rune.rotation.y = -a + Math.PI / 2;
    scene.add(rune);
  }

  // ---- Ruined cabin: a leaning box + prism roof, one warm window.
  const cabin = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.95, flatShading: true });
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.8), wallMat);
  cabinBody.position.y = 1.1;
  cabin.add(cabinBody);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.95, flatShading: true });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.4, 4), roofMat);
  roof.position.y = 2.9;
  roof.rotation.y = Math.PI / 4;
  cabin.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ color: 0xffb13d }));
  win.position.set(0, 1.3, 1.42);
  cabin.add(win);
  // Chimney smoke.
  const chSmoke = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), smokeMat.clone());
  chSmoke.position.set(1.0, 4.2, -0.4);
  cabin.add(chSmoke);
  cabin.position.set(-11, 0, -9);
  cabin.rotation.y = 0.7;
  cabin.rotation.z = 0.05;
  scene.add(cabin);

  // ---- Beacon tower: a narrow stone cylinder + brazier + flame, set
  // back at the treeline so it reads as a tower, not a slab.
  const beacon = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 7, 8), new THREE.MeshStandardMaterial({ color: 0x6e6a62, roughness: 0.9, flatShading: true }));
  tower.position.y = 3.5;
  beacon.add(tower);
  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.55, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9, flatShading: true }));
  brazier.position.y = 7.2;
  beacon.add(brazier);
  const bFlame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 7), new THREE.MeshBasicMaterial({ color: 0xffb13d, transparent: true, opacity: 0.95 }));
  bFlame.position.y = 8.2;
  beacon.add(bFlame);
  const bLight = new THREE.PointLight(0xffb13d, 22, 20, 1.8);
  bLight.position.y = 8.2;
  beacon.add(bLight);
  beacon.position.set(17, 0, -17);
  scene.add(beacon);
  out.beacon = beacon;

  // ---- Palisade arc: pointed stakes in a half-ring behind the fire.
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * 0.75 + (i / 13) * Math.PI * 0.5;
    const stake = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.6, 5), stakeMat);
    stake.position.set(Math.cos(a) * 14, 1.3, Math.sin(a) * 14);
    stake.rotation.z = (rng() - 0.5) * 0.08;
    scene.add(stake);
  }

  // ---- Spike traps: small cones in a fan in front of the fire.
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0x8a7a5e, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 8; i++) {
    const a = -0.6 + i * 0.17;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 5), spikeMat);
    sp.position.set(Math.sin(a) * 7.5, 0.45, -Math.cos(a) * 7.5);
    scene.add(sp);
  }

  // ---- Woodpile: stacked logs by the fire.
  const woodpile = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4 - r; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 6), logMat);
      lg.rotation.z = Math.PI / 2;
      lg.position.set(0, 0.22 + r * 0.42, (i - (3 - r) / 2) * 0.5);
      woodpile.add(lg);
    }
  }
  woodpile.position.set(3.2, 0, 2.4);
  woodpile.rotation.y = 0.5;
  scene.add(woodpile);

  // ---- Lamp posts: a pole + a small warm lamp, set wide so they frame
  // the shot instead of looming at the edges as blank billboards.
  for (const [lx, lz] of [[-8.5, 3.0], [8.5, 3.5]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.9 }));
    pole.position.set(lx, 1.5, lz);
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), new THREE.MeshBasicMaterial({ color: 0xffb13d }));
    lamp.position.set(lx, 3.1, lz);
    scene.add(lamp);
    const ll = new THREE.PointLight(0xffb13d, 8, 10, 1.8);
    ll.position.set(lx, 3.1, lz);
    scene.add(ll);
  }

  // ---- The lake: a dark reflective-looking disc off to the left, with a
  // broken moon-path shimmer (a thin bright plane on the water).
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(16, 40),
    new THREE.MeshStandardMaterial({ color: 0x1a2a44, roughness: 0.25, metalness: 0.4 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(-26, 0.05, -18);
  scene.add(lake);
  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 14),
    new THREE.MeshBasicMaterial({ color: 0xd8c890, transparent: true, opacity: 0.35 }),
  );
  shimmer.rotation.x = -Math.PI / 2;
  shimmer.rotation.z = 0.5;
  shimmer.position.set(-24, 0.09, -14);
  scene.add(shimmer);

  // ---- Ambient + moon light so the night is never pitch black, plus a
  // dim warm fill from behind the camera so the wolves' camera-facing
  // sides read as fur, not pure silhouette.
  scene.add(new THREE.AmbientLight(dusk ? 0x2a2440 : 0x4a3550, 1.4));
  const moonLight = new THREE.DirectionalLight(dusk ? 0x8a9ac8 : 0xffc890, dusk ? 0.7 : 1.1);
  moonLight.position.set(-30, 40, -20);
  scene.add(moonLight);
  const fill = new THREE.DirectionalLight(0xffd9a0, 0.55);
  fill.position.set(0, 8, 30);
  scene.add(fill);

  return out;
}
