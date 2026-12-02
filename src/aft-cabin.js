import * as T from 'three';
import {
  TAU, v, random, mesh, box, sphere, group, rod, tube, roundedBlock as extrudedBlock,
  metal, canvasMap, luminous, sign, instances, orb,
} from './geometry.js';

function roundedBlock(w, h, ...dimensions) {
  const geometry = extrudedBlock(w, h, ...dimensions);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getZ(i)) < 0.95) continue;
    uv.setXY(i, 0.5 + position.getX(i) / (w + 0.1), 0.5 + position.getY(i) / (h + 0.1));
  }
  return geometry;
}

function hatch(parent, m) {
  const p = group(parent, [0, 1.94, -8.23]);
  mesh(p, roundedBlock(2.91, 3.8, 0.63, 0.13, [2.51, 3.41, 0.49]), m.dark);
  mesh(p, roundedBlock(2.62, 3.53, 0.52, 0.13, [2.41, 3.29, 0.46], 0.024), m.bronze, [0, 0, 0.088]);
  mesh(p, roundedBlock(2.41, 3.3, 0.43, 0.104), m.black, [0, 0, 0.027]);
  mesh(p, roundedBlock(2.24, 3.14, 0.39, 0.086), m.hull, [0, 0, 0.052]);
  for (const side of [-1, 1]) {
    mesh(p, roundedBlock(0.71, 1.34, 0.14, 0.04, null, 0.016), m.rim, [side * 0.59, -0.52, 0.155]);
    mesh(p, roundedBlock(0.62, 1.24, 0.11, 0.032, null, 0.014), m.dark, [side * 0.59, -0.52, 0.174]);
    for (const y of [-1.06, 0.86]) {
      box(p, m.black, [side * 1.225, y, 0.246], [0.196, 0.38, 0.11]);
      box(p, m.brass, [side * 1.225, y, 0.313], [0.09, 0.25, 0.023]);
    }
    box(p, m.softWarm, [side * 1.41, 0.2, 0.192], [0.025, 0.97, 0.028]);
    for (const y of [-1.42, -0.86, 0.06, 0.92, 1.42])
      sphere(p, m.brass, [side * 1.32, y, 0.229], [0.02, 0.02, 0.012]);
  }
  box(p, m.black, [0, -0.37, 0.169], [0.025, 2.08, 0.012]);
  box(p, m.dark, [0, 1.99, 0.072], [1.5, 0.33, 0.19]);
  box(p, m.softWarm, [0, 2.084, 0.185], [0.68, 0.032, 0.016]);
  sign(p, ['AIRLOCK  02', 'GREENHOUSE TRANSFER'], [0, 1.946, 0.177], [1.33, 0.25], '#dbad77');
  box(p, m.brass, [0, -1.839, 0.24], [2.17, 0.086, 0.26]);
  for (let j = 0; j < 11; j++)
    box(p, m.black, [(j - 5) * 0.138, -1.79, 0.275], [0.066, 0.012, 0.086]);

  const wreath = group(p, [0, 0.87, 0.248]);
  mesh(wreath, new T.TorusGeometry(0.347, 0.049, 9, 45), metal('#303828', 0.94, 0));
  const rand = random(731);
  const foliage = [];
  const bulbs = [];
  for (let i = 0; i < 212; i++) {
    const a = i * 2.399, r = 0.3 + rand() * 0.106;
    foliage.push({
      p: v(Math.cos(a) * r, Math.sin(a) * r, (rand() - 0.3) * 0.09),
      s: v(0.011 + rand() * 0.01, 0.036 + rand() * 0.05, 0.012),
      q: new T.Quaternion().setFromEuler(new T.Euler(rand() * 0.9, 0, a + 0.82)),
      c: new T.Color(['#28432c', '#485936', '#344f32'][i % 3]),
    });
    if (i % 12 === 0) bulbs.push({ p: v(Math.cos(a) * r, Math.sin(a) * r, 0.067), s: v(0.013, 0.013, 0.013), q: new T.Quaternion() });
  }
  instances(wreath, new T.IcosahedronGeometry(1, 0), metal('#ffffff', 0.9, 0), foliage);
  instances(wreath, orb, m.warm, bulbs);
  for (const side of [-1, 1]) {
    const tie = sphere(wreath, metal('#702a23', 0.78, 0.1), [side * 0.066, -0.35, 0.079], [0.091, 0.034, 0.021]);
    tie.rotation.z = side * 0.55;
  }
  rod(p, m.brass, v(0, 1.33, 0.16), v(0, 1.24, 0.25), 0.012);

  const lock = group(p, [0, -0.242, 0.262]);
  const wheel = group(lock, [0, 0, 0.119]);
  mesh(lock, new T.CylinderGeometry(0.265, 0.265, 0.088, 32).rotateX(Math.PI / 2), m.black);
  mesh(lock, new T.TorusGeometry(0.237, 0.021, 8, 36), m.rim, [0, 0, 0.051]);
  mesh(wheel, new T.TorusGeometry(0.217, 0.027, 12, 40), m.brass);
  mesh(wheel, new T.CylinderGeometry(0.067, 0.076, 0.079, 24).rotateX(Math.PI / 2), m.rim);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    rod(wheel, m.brass, v(), v(0.211 * Math.cos(a), 0.211 * Math.sin(a), 0), 0.016);
  }
  sphere(wheel, m.softWarm, [0.21, 0, 0.026], [0.025, 0.012, 0.01]);
  let turn = 0;
  return {
    wheel,
    requestTransfer() {
      turn += Math.PI;
      return '深空温室走廊 · 即将解锁';
    },
    update(dt) { wheel.rotation.z = T.MathUtils.damp(wheel.rotation.z, turn, 8, dt); },
  };
}

function rugMap() {
  return canvasMap(512, 768, (c, w, h) => {
    const rand = random(1885);
    c.fillStyle = '#733d30';
    c.fillRect(0, 0, w, h);
    for (const [offset, color, width] of [[21, '#302722', 14], [37, '#b37858', 4], [49, '#4b2a22', 12], [61, '#bc8862', 3]]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.strokeRect(offset, offset, w - offset * 2, h - offset * 2);
    }
    for (const y of [184, 384, 584]) {
      for (const [r, color] of [[148, '#4b2b24'], [126, '#a56249'], [103, '#d09e71'], [83, '#674139'], [53, '#9f5d45'], [31, '#cf9c72']]) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(256, y - r * 0.61);
        c.lineTo(256 + r, y);
        c.lineTo(256, y + r * 0.61);
        c.lineTo(256 - r, y);
        c.fill();
      }
    }
    for (let i = 0; i < 40000; i++) {
      c.fillStyle = i % 2 ? '#f9c99c33' : '#230e0b57';
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 4, 1);
    }
  });
}

function musicCorner(parent, m) {
  const insulation = group(parent, [2.56, 0, -8.221]);
  for (const [i, h, y] of [[0, 1.09, 0.67], [1, 1.29, 1.868], [2, 1.06, 3.094]]) {
    const panel = group(insulation, [0, y, 0]);
    mesh(panel, roundedBlock(2.11, h, 0.09, 0.066, null, 0.022), m.rim);
    mesh(panel, roundedBlock(2, h - 0.11, 0.07, 0.061, null, 0.02), i === 1 ? m.dark : m.hull, [0, 0, 0.033]);
    box(panel, m.bronze, [0, h * 0.4, 0.111], [1.68, 0.025, 0.014]);
    for (const side of [-1, 1]) sphere(panel, m.brass, [0.914 * side, h * 0.326, 0.117], [0.017, 0.017, 0.014]);
  }
  sign(insulation, ['CREW LOUNGE', 'ARCHIVE / 33 RPM'], [-0.36, 3.34, 0.132], [0.88, 0.166], '#e1b581', '#34241d');
  for (let i = 0; i < 7; i++) box(insulation, m.black, [0.46 + (i % 2) * 0.061, 3.29 - i * 0.072, 0.124], [0.61, 0.02, 0.029]);
  box(insulation, m.softWarm, [-0.39, 2.985, 0.121], [0.78, 0.025, 0.012]);
  const rug = mesh(parent, new T.PlaneGeometry(2.86, 2.49), metal('#ffffff', 0.96, 0, { map: rugMap() }), [2.28, 0.023, -6.75]);
  rug.rotation.x = -Math.PI / 2;
  const contact = canvasMap(96, 96, (c) => {
    const grad = c.createRadialGradient(48, 48, 6, 48, 48, 48);
    grad.addColorStop(0, '#0c0806de');
    grad.addColorStop(0.56, '#0c08067d');
    grad.addColorStop(1, '#0c080600');
    c.fillStyle = grad;
    c.fillRect(0, 0, 96, 96);
  });
  for (const [x, z, w, d] of [[2.79, -7.23, 1.91, 1.65], [1.67, -6.99, 0.9, 0.84]])
    mesh(parent, new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: contact, depthWrite: false, transparent: true }), [x, 0.027, z]).rotation.x = -Math.PI / 2;
  const p = group(parent, [2.76, 0, -7.18]);
  p.rotation.y = -0.24;
  const walnut = metal('#4f3025', 0.49, 0.07);
  const fabric = metal('#302c2b', 0.9, 0);
  const fabricTop = metal('#45403d', 0.93, 0);
  const padded = (pos, w, h, d, mat, angle = 0) => {
    const cushion = mesh(p, roundedBlock(w, h, Math.min(h * 0.47, 0.1), d, null, 0.043), mat, pos);
    cushion.rotation.x = angle;
  };
  padded([0, 0.38, -0.53], 1.22, 0.27, 1.02, fabric);
  padded([0, 0.577, -0.49], 1.13, 0.145, 0.99, fabricTop);
  padded([0, 0.97, -0.563], 1.22, 0.83, 0.18, fabric, -0.16);
  for (const x of [-0.698, 0.698]) {
    for (const z of [-0.43, 0.42]) rod(p, walnut, v(x * 1.06, 0.045, z * 1.16), v(x, 0.79, z), 0.048);
    mesh(p, roundedBlock(0.133, 0.087, 0.037, 1.01, null, 0.015), walnut, [x, 0.825, -0.52]);
    box(p, m.brass, [x, 0.076, 0.455], [0.096, 0.105, 0.09]);
  }
  const cushion = mesh(p, roundedBlock(0.41, 0.41, 0.13, 0.105, null, 0.057), metal('#8d5544', 0.89, 0), [0.28, 0.91, -0.283]);
  cushion.rotation.set(-0.32, 0, 0.26);

  const lamp = group(parent, [3.52, 0, -7.72]);
  mesh(lamp, new T.CylinderGeometry(0.15, 0.204, 0.063, 26), m.dark, [0, 0.041, 0]);
  rod(lamp, m.brass, v(0, 0.057, 0), v(0, 2.1, 0), 0.026);
  const shade = metal('#f1d7b4', 0.81, 0, { emissive: '#f0b070', emissiveIntensity: 0.49, side: T.DoubleSide });
  mesh(lamp, new T.CylinderGeometry(0.186, 0.302, 0.37, 40, 1, true), shade, [0, 2.07, 0]);
  for (const [radius, y] of [[0.186, 2.256], [0.303, 1.886]]) {
    mesh(lamp, new T.TorusGeometry(radius, 0.009, 6, 36).rotateX(Math.PI / 2), m.brass, [0, y, 0]);
  }
  sphere(lamp, luminous('#ffd4a1', 2.2), [0, 1.955, 0], [0.067, 0.074, 0.067]);
  const light = new T.PointLight('#ffc184', 10.2, 3.45, 2);
  light.position.set(-0.08, 1.83, 0.09);
  lamp.add(light);

  const table = group(parent, [1.67, 0, -6.99]);
  for (const x of [-0.279, 0.279])
    for (const z of [-0.243, 0.243]) rod(table, walnut, v(x * 1.13, 0.032, z * 1.13), v(x, 0.714, z), 0.033);
  box(table, walnut, [0, 0.718, 0], [0.72, 0.083, 0.63]);
  box(table, m.dark, [0, 0.22, 0], [0.57, 0.026, 0.49]);
  const deck = group(table, [0, 0.758, 0]);
  mesh(deck, roundedBlock(0.655, 0.107, 0.039, 0.499, null, 0.016), walnut, [0, 0.064, -0.252]);
  box(deck, m.black, [0, 0.127, 0], [0.625, 0.039, 0.494]);
  const record = group(deck, [-0.071, 0.153, -0.018]);
  const blackVinyl = metal('#181719', 0.28, 0.22);
  mesh(record, new T.CylinderGeometry(0.203, 0.203, 0.012, 47), blackVinyl);
  for (const r of [0.093, 0.121, 0.15, 0.178, 0.194]) {
    mesh(record, new T.TorusGeometry(r, 0.0015, 4, 39).rotateX(Math.PI / 2), m.dark, [0, 0.007, 0]);
  }
  mesh(record, new T.CylinderGeometry(0.064, 0.064, 0.003, 25), metal('#a7593e', 0.8, 0), [0, 0.008, 0]);
  box(record, m.brass, [0.028, 0.012, 0], [0.039, 0.002, 0.012]);
  rod(deck, m.rim, v(-0.071, 0.149, -0.018), v(-0.071, 0.184, -0.018), 0.007);
  mesh(deck, new T.CylinderGeometry(0.043, 0.043, 0.033, 15), m.brass, [0.23, 0.162, -0.177]);
  const arm = group(deck, [0.23, 0.182, -0.177]);
  tube(arm, [[0, 0, 0], [0, 0.018, 0.095], [-0.025, 0.011, 0.257]], 0.009, m.lightMetal, false, 9);
  box(arm, m.brass, [-0.025, 0.008, 0.268], [0.046, 0.024, 0.053]);
  const led = box(deck, m.rim, [0.247, 0.155, 0.166], [0.038, 0.011, 0.028]);
  sign(deck, ['A-33'], [0.204, 0.076, 0.263], [0.16, 0.042], '#d6a773');
  let playing = false, speed = 0;
  return {
    deck,
    get playing() { return playing; },
    toggle() {
      playing = !playing;
      led.material = playing ? m.warm : m.rim;
      return playing;
    },
    update(dt) {
      speed = T.MathUtils.damp(speed, playing ? 1.7 : 0, 4.5, dt);
      record.rotation.y += speed * dt;
      arm.rotation.y = T.MathUtils.damp(arm.rotation.y, playing ? -0.67 : 0, 4.5, dt);
    },
    get rotation() { return record.rotation.y; },
  };
}

function lockers(parent, m) {
  const p = group(parent, [-2.541, 0, -8.086]);
  box(p, m.dark, [0, 1.48, 0], [2.5, 2.94, 0.53]);
  box(p, m.bronze, [0, 2.938, 0.061], [2.52, 0.14, 0.63]);
  sign(p, ['CREW STORAGE'], [0, 3.186, 0.12], [1.94, 0.23], '#e0b386', '#37261d');
  box(p, m.black, [0, 0.13, 0.25], [2.5, 0.24, 0.17]);
  box(p, m.warm, [0, 0.164, 0.351], [2.24, 0.029, 0.016]);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.815;
    const door = group(p, [x, 1.565, 0.281]);
    mesh(door, roundedBlock(0.779, 2.56, 0.06, 0.066, null, 0.015), i % 2 ? m.hull : m.armor);
    mesh(door, roundedBlock(0.675, 2.385, 0.054, 0.016, [0.623, 2.33, 0.047], 0), m.rim, [0, 0, 0.069]);
    box(door, m.dark, [0, 0.894, 0.078], [0.434, 0.239, 0.022]);
    for (let j = 0; j < 7; j++) {
      const louver = box(door, m.hull, [0, 0.802 + j * 0.031, 0.096], [0.411, 0.018, 0.049]);
      louver.rotation.x = -0.34;
    }
    sign(door, ['0' + (i + 1)], [-0.163, 0.53, 0.103], [0.224, 0.139], '#f0c99d', '#503426');
    tube(door, [[0.21, -0.115, 0.085], [0.21, -0.09, 0.16], [0.21, 0.092, 0.16], [0.21, 0.121, 0.085]], 0.021, m.lightMetal, false, 11);
    for (const y of [-0.86, 0.67]) box(door, m.rim, [-0.36, y, 0.085], [0.069, 0.15, 0.027]);
  }
  const stand = group(parent, [-3.27, 0, -6.72]);
  box(stand, m.dark, [0, 0.399, 0], [0.73, 0.792, 0.72]);
  box(stand, m.bronze, [0, 0.812, 0], [0.83, 0.079, 0.83]);
  sign(stand, ['EVA / 04'], [0, 0.561, 0.367], [0.42, 0.08], '#d2a77c');
  const helmet = group(stand, [0, 1.137, 0.03]);
  helmet.rotation.y = 0.39;
  const ceramic = metal('#d6c4ad', 0.42, 0.26, { bumpMap: m.armor.bumpMap, bumpScale: 0.011 });
  mesh(helmet, new T.SphereGeometry(1, 48, 31), ceramic, [0, 0.013, -0.053], [0.333, 0.318, 0.303]);
  mesh(helmet, new T.CylinderGeometry(0.226, 0.246, 0.075, 32), m.dark, [0, -0.25, -0.019]);
  const visorShape = new T.SphereGeometry(1, 38, 28, 0.13, Math.PI - 0.26, 0.78, 1.45);
  mesh(helmet, visorShape, m.rim, [0, 0.016, 0.004], [0.299, 0.252, 0.3]);
  mesh(helmet, visorShape, new T.MeshPhysicalMaterial({ color: '#613c26', metalness: 0.86, roughness: 0.15, clearcoat: 1, envMapIntensity: 1.75 }), [0, 0.025, 0.029], [0.278, 0.222, 0.288]);
  for (const x of [-0.303, 0.303]) {
    mesh(helmet, new T.CylinderGeometry(0.09, 0.1, 0.073, 24).rotateZ(Math.PI / 2), m.dark, [x, -0.043, -0.022]);
    sphere(helmet, m.brass, [x * 1.1, -0.043, -0.022], [0.017, 0.059, 0.058]);
  }
  box(helmet, m.softWarm, [-0.094, 0.214, 0.163], [0.079, 0.021, 0.027]);
}

export function makeAftCabin(parent, m, batchStatic) {
  const fixed = group(parent);
  const airlock = hatch(group(fixed), m);
  const music = musicCorner(group(fixed), m);
  lockers(fixed, m);
  batchStatic(fixed, [airlock.wheel, music.deck]);
  const light = new T.PointLight('#ffbd84', 2.6, 2.45, 2);
  light.position.set(-0.54, 2.94, -7.08);
  parent.add(light);
  return {
    airlock, music,
    update(dt) {
      airlock.update(dt);
      music.update(dt);
    },
  };
}
