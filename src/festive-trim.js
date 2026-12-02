import * as T from 'three';
import { group, instances, mesh, metal, random, TAU, v } from './geometry.js';

const ice = metal('#e8eff7', 0.27, 0.49, { emissive: '#b7c9dd', emissiveIntensity: 0.26 });
const champagne = metal('#e9c990', 0.24, 0.68, { emissive: '#d4a46c', emissiveIntensity: 0.15 });
const snow = metal('#e5ecf7', 0.78, 0.03, { emissive: '#aac4e5', emissiveIntensity: 0.12 });
const redRibbon = metal('#a93442', 0.28, 0.63, { side: T.DoubleSide, emissive: '#6b1c26', emissiveIntensity: 0.16 });
const goldRibbon = metal('#dca768', 0.25, 0.61, { side: T.DoubleSide, emissive: '#8f572e', emissiveIntensity: 0.17 });

function snowflakeGeometry() {
  const rim = new T.Shape();
  for (let i = 0; i < 6; i++) {
    const angle = TAU * i / 6;
    const branch = [
      [0.17, -0.08], [0.45, -0.07], [0.67, -0.28], [0.76, -0.19], [0.62, -0.06],
      [0.94, -0.062], [1.0, 0], [0.94, 0.062], [0.62, 0.06], [0.76, 0.19],
      [0.67, 0.28], [0.45, 0.07], [0.17, 0.08],
    ];
    for (const [j, [x, y]] of branch.entries()) {
      const px = Math.cos(angle) * x - Math.sin(angle) * y;
      const py = Math.sin(angle) * x + Math.cos(angle) * y;
      if (i || j) rim.lineTo(px, py);
      else rim.moveTo(px, py);
    }
  }
  rim.closePath();
  return new T.ExtrudeGeometry(rim, {
    depth: 0.05, bevelThickness: 0.024, bevelSize: 0.017, bevelSegments: 1, curveSegments: 1,
  }).translate(0, 0, -0.025);
}

export function trimTree(tree, radius, twigs) {
  const rand = random(13071);
  const flake = snowflakeGeometry();
  const string = new T.CylinderGeometry(0.006, 0.006, 1, 6);
  const crystals = group(tree);
  const cold = [], gold = [], loops = [];
  for (let i = 0; i < 22; i++) {
    const y = 0.72 + i * 0.125 + rand() * 0.1;
    const theta = i * 2.399 + 0.28;
    const r = radius(y) * 1.09 + 0.08;
    const point = v(Math.cos(theta) * r, y, Math.sin(theta) * r);
    const s = 0.073 + rand() * 0.058;
    (i % 3 ? cold : gold).push({
      p: point.clone().add(v(0, -s, 0)), s: v(s, s, s),
      q: new T.Quaternion().setFromEuler(new T.Euler(0.12, Math.PI / 2 - theta + (rand() - 0.5) * 0.52, rand())),
    });
    loops.push({ p: point.clone().add(v(0, s * 0.24, 0)), s: v(1, s * 1.12, 1), q: new T.Quaternion() });
  }
  instances(crystals, flake, ice, cold);
  instances(crystals, flake, champagne, gold);
  instances(crystals, string, champagne, loops);

  const clumps = [];
  for (const twig of twigs) {
    if (twig.p.y < 0.65 || Math.hypot(twig.p.x, twig.p.z) < radius(twig.p.y) * 0.68 || rand() > 0.22) continue;
    const pos = v(0, 0, twig.s.z * 0.53).applyQuaternion(twig.q).add(twig.p);
    pos.y += 0.012;
    const spread = 0.016 + rand() * 0.022;
    clumps.push({ p: pos, s: v(spread, spread * 0.40, spread * (0.42 + rand())), q: twig.q });
  }
  instances(crystals, new T.IcosahedronGeometry(1, 1), snow, clumps);
  return { flakes: cold.length + gold.length, clumps: clumps.length };
}

function ribbonGeometry(length, twist, width) {
  const xyz = [], indices = [];
  const segments = 40;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = t * TAU * twist;
    const curl = t ** 1.25;
    const x = length * (t - 0.5) + Math.sin(a) * 0.047 * curl;
    const y = 0.016 + (1 - Math.cos(a)) * 0.030 * curl + 0.014 * Math.sin(t * Math.PI);
    const z = Math.sin(a) * 0.071 * (0.25 + curl);
    const roll = a * 0.71 + t * 0.43;
    const edge = width * (i === 0 || i === segments ? 0.72 : 1);
    for (const side of [-1, 1]) {
      xyz.push(x + side * Math.sin(a) * edge * 0.18, y + side * Math.sin(roll) * edge * 0.55,
        z + side * Math.cos(roll) * edge);
    }
    const j = i * 2;
    if (i < segments) indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function dressDeck(parent) {
  const floor = group(parent);
  const rand = random(12429);
  const spots = [
    [-2.16, -2.73], [-0.98, -2.26], [-2.42, -3.30], [-1.96, -2.90],
    [1.27, -4.43], [1.73, -5.06], [2.20, -5.12], [1.65, -4.90],
    [-3.0, -4.28], [-2.83, -3.88], [-3.09, -4.67], [-2.65, -5.49],
    [0.66, -6.12], [-0.53, -5.68], [-1.09, -5.28], [0.04, -6.44],
  ];
  for (const [i, [x, z]] of spots.entries()) {
    const ribbon = mesh(floor, ribbonGeometry(0.26 + rand() * 0.32, 1.03 + rand() * 0.9, 0.015 + rand() * 0.016),
      i % 3 ? goldRibbon : redRibbon, [x, 0.008, z]);
    ribbon.rotation.y = rand() * TAU;
    ribbon.castShadow = true;
    ribbon.receiveShadow = true;
    ribbon.layers.enable(1);
  }
  const confetti = [];
  for (const [x, z] of spots)
    for (let i = 0; i < 5; i++) {
      const s = 0.008 + rand() * 0.018;
      confetti.push({
        p: v(x + (rand() - 0.5) * 0.49, 0.013 + rand() * 0.011, z + (rand() - 0.5) * 0.36),
        s: v(s, s * 0.7, s),
        q: new T.Quaternion().setFromEuler(new T.Euler(-1.57 + rand() * 0.37, rand() * 0.26, rand() * TAU)),
        c: new T.Color(['#c66d60', '#b2874b', '#e2c28a', '#8d5734'][i % 4]),
      });
    }
  const foil = instances(floor, new T.PlaneGeometry(2, 0.9), metal('#ffffff', 0.32, 0.74, { side: T.DoubleSide }), confetti);
  foil.receiveShadow = true;
  const scales = [];
  const pineconeSpots = [[-1.33, -2.66], [-2.32, -2.97], [1.82, -5.17], [-2.80, -4.54]];
  for (const [x, z] of pineconeSpots) {
    const tip = new T.Quaternion().setFromEuler(new T.Euler(0.34, rand() * TAU, 1.23));
    for (let i = 0; i < 32; i++) {
      const h = i / 31, a = i * 2.399;
      const radius = Math.sin(Math.PI * (0.1 + h * 0.84)) * (1.07 - h * 0.47);
      const q = new T.Quaternion().setFromEuler(new T.Euler(Math.cos(a) * 0.68, a, Math.sin(a) * 0.68));
      const p = v(Math.cos(a) * radius * 0.039, (h - 0.5) * 0.152, Math.sin(a) * radius * 0.039);
      scales.push({
        p: p.applyQuaternion(tip).add(v(x, 0.072, z)), s: v(0.024, 0.028, 0.012),
        q: q.premultiply(tip),
        c: new T.Color(i % 4 === 0 ? '#bd8d5d' : '#6d4530'),
      });
    }
  }
  const pinecones = instances(floor, new T.IcosahedronGeometry(1, 1), metal('#ffffff', 0.68, 0.09), scales);
  pinecones.castShadow = true;
  pinecones.receiveShadow = true;
  return { ribbons: spots.length, confetti: confetti.length, pinecones: pineconeSpots.length };
}
