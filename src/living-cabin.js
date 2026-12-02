import * as T from 'three';
import {
  TAU,
  v,
  random,
  mesh,
  box,
  sphere,
  group,
  rod,
  tube,
  roundedBlock,
  metal,
  canvasMap,
  luminous,
  sign,
  instances,
  orb,
} from './geometry.js';

const weave = canvasMap(
  256,
  256,
  (c, w, h) => {
    const rand = random(916);
    c.fillStyle = '#929292';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? '#e5e5e540' : '#32323256';
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand());
    }
  },
  false,
);
weave.wrapS = weave.wrapT = T.RepeatWrapping;
weave.repeat.set(6, 6);

const linen = metal('#f1d7b4', 0.93, 0, { bumpMap: weave, bumpScale: 0.015, side: T.DoubleSide });
const upholstery = metal('#bb9b7d', 0.91, 0, { bumpMap: weave, bumpScale: 0.016 });
const bark = metal('#392319', 0.9, 0);
const cocoa = metal('#453023', 0.32, 0.01);
const biscuit = metal('#b37d4b', 0.94, 0);
const jade = metal('#566247', 0.34, 0.2, { side: T.DoubleSide });
const leafMaterial = metal('#ffffff', 0.68, 0.04, { side: T.DoubleSide });
const amber = luminous('#f0b070', 1.36);
const statusAmber = luminous('#f0b070', 0.76);
const statusMint = luminous('#9bbab2', 0.55);
const leaf = new T.PlaneGeometry(2, 1, 10, 14);
const leafVertices = leaf.attributes.position;
for (let i = 0; i < leafVertices.count; i++) {
  const u = leafVertices.getX(i),
    t = leafVertices.getY(i) + 0.5;
  const blade = Math.pow(Math.max(0.001, Math.sin(t * Math.PI)), 0.79) * (0.93 + 0.12 * Math.sin(t * 17));
  leafVertices.setXYZ(
    i,
    u * 0.235 * blade,
    (0.074 - 0.063 * u * u) * blade + 0.13 * Math.sin(t * 2.85) - 0.139 * t * t,
    t * 0.86 + 0.037 * Math.abs(u) * Math.sin(t * 3.4),
  );
}
leaf.computeVertexNormals();
const plantTints = ['#263e22', '#42552b', '#596a32', '#283c28', '#697c41'].map((hex) => new T.Color(hex));
const leafAxis = v(0, 0, 1);
function addLeaf(list, point, direction, size, tint, width = 1) {
  list.push({
    p: point,
    q: new T.Quaternion().setFromUnitVectors(leafAxis, direction.normalize()),
    s: v(size * width, size, size),
    c: plantTints[tint % plantTints.length],
  });
}
function planter(parent, m, position, size, seed, broad = false) {
  const p = group(parent, position);
  const [w, d] = size;
  box(p, m.bronze, [0, 0.09, 0], [w, 0.18, d]);
  box(p, m.rim, [0, 0.172, 0], [w + 0.046, 0.045, d + 0.036]);
  box(p, bark, [0, 0.195, 0], [w - 0.084, 0.023, d - 0.089]);
  const rand = random(seed),
    leaves = [];
  for (let f = 0; f < (broad ? 15 : 18); f++) {
    const a = rand() * TAU;
    const origin = v((rand() - 0.5) * w * 0.86, 0.18, (rand() - 0.5) * d * 0.72);
    const delta = v(
      Math.cos(a) * (0.16 + rand() * 0.38),
      0.2 + rand() * 0.21,
      Math.sin(a) * (0.13 + rand() * 0.31),
    );
    const size = broad ? 0.45 + rand() * 0.42 : 0.17 + rand() * 0.19;
    const tip = origin.clone().add(delta);
    const curve = new T.QuadraticBezierCurve3(
      origin,
      origin
        .clone()
        .addScaledVector(delta, 0.35)
        .add(v(0, 0.16, 0)),
      tip,
    );
    if (broad) {
      tube(p, curve.getPoints(4), 0.007, bark, false, 6);
      addLeaf(leaves, tip, delta.clone().setY(delta.y * 0.17), size, f, 1.4);
    } else {
      for (let k = 1; k < 7; k++) {
        const at = curve.getPoint(k / 7),
          s = size * (1 - k * 0.095);
        for (const side of [-1, 1])
          addLeaf(
            leaves,
            at,
            v(delta.x + side * delta.z * 2.5, 0.07, delta.z - side * delta.x * 2.5),
            s,
            f + k,
            0.73,
          );
      }
    }
  }
  instances(p, leaf, leafMaterial, leaves);
}
function ivy(parent, m) {
  const rand = random(320),
    leaves = [];
  box(parent, m.dark, [3.68, 4.13, -2.25], [0.66, 0.57, 3.83]);
  box(parent, m.bronze, [3.36, 3.91, -2.25], [0.11, 0.14, 3.95]);
  for (let k = 0; k < 27; k++) {
    const origin = v(3.27 + rand() * 0.55, 4.01 + rand() * 0.11, -0.47 - k * 0.126);
    const len = 0.36 + rand() * 1.4;
    const stem = new T.CatmullRomCurve3([
      origin,
      origin.clone().add(v(-0.18, -len * 0.21, -0.12)),
      origin.clone().add(v(-0.13 + rand() * 0.25, -len * 0.58, 0.15)),
      origin.clone().add(v(-0.31 + rand() * 0.31, -len, 0.31 - rand() * 0.55)),
    ]);
    tube(parent, stem.getPoints(7), 0.008, bark, false, 10);
    for (let j = 0; j < 12; j++) {
      const side = j % 2 ? 1 : -1;
      addLeaf(
        leaves,
        stem.getPoint(j / 12),
        v(-0.6 + rand(), -0.28 - rand() * 0.39, side * (0.2 + rand())),
        0.14 + rand() * 0.26,
        j + k,
        1.28,
      );
    }
  }
  instances(parent, leaf, leafMaterial, leaves);
}
function bed(parent, moving, m) {
  const p = group(parent, [2.67, 0, -2.83]);
  mesh(p, roundedBlock(2.26, 0.58, 0.13, 3.72, null, 0.049), m.dark, [0, 0.33, -1.96]);
  mesh(p, roundedBlock(2.2, 0.213, 0.1, 3.58, null, 0.039), upholstery, [0, 0.683, -1.87]);
  const board = mesh(p, roundedBlock(2.24, 1.22, 0.16, 0.15, null, 0.067), m.bronze, [0, 0.92, 1.66]);
  board.rotation.x = -0.13;
  const cushion = new T.SphereGeometry(1, 36, 24);
  const vertices = cushion.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const square = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.63);
    vertices.setXYZ(i, square(x), y * (1 - 0.14 * Math.sin(x * 13 + z * 11)), square(z));
  }
  cushion.computeVertexNormals();
  for (const [x, y, z, sx, sy, sz, angle] of [
    [-0.54, 1.05, 1.45, 0.55, 0.16, 0.46, 0.88],
    [0.54, 1.08, 1.48, 0.51, 0.17, 0.45, 0.96],
    [-0.43, 0.955, 1.11, 0.55, 0.137, 0.4, 0.48],
    [0.49, 0.945, 1.09, 0.5, 0.15, 0.37, 0.44],
  ]) {
    const pillow = mesh(p, cushion, linen, [x, y, z], [sx, sy, sz]);
    pillow.rotation.set(-angle, x * 0.15, x * -0.11);
  }
  const duvet = new T.PlaneGeometry(2.83, 3.59, 86, 108);
  const pos = duvet.attributes.position;
  const uv = duvet.attributes.uv;
  const footEdge = -2.265;
  const footDrape = (z) => 0.68 * (Math.max(0, -z - 1.93) / 0.34) ** 1.6;
  const sideDrape = new Float32Array(pos.count);
  const footDrapes = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - 0.15,
      z = pos.getY(i) - 0.47;
    const edge = Math.max(0, -x - 1.125);
    const taper = T.MathUtils.smoothstep(z, -1.9, 0.95);
    const offset = Math.sin(z * 2.1 + x) * 0.047 * taper;
    const fold = (phase) => Math.sin(phase) * 0.42 + Math.pow(0.5 + 0.5 * Math.sin(phase), 5) * 0.66;
    const folds =
      0.051 * fold(z * 9.6 + x * 8.3 + Math.sin(x * 6 - z * 2) * 1.36) +
      0.038 * fold(z * 4.2 - x * 13.6 + Math.sin(z * 3.3) * 1.65);
    const crease = 0.028 * Math.sin(x * 33.3 - z * 19.2) * Math.sin(x * 5 + z * 5) ** 4;
    sideDrape[i] = 0.63 * (edge / 0.445) ** 1.61;
    footDrapes[i] = footDrape(z);
    const drop = Math.max(sideDrape[i], footDrapes[i]);
    pos.setXYZ(
      i,
      x + offset + edge * 0.105,
      0.912 + folds + crease - drop,
      z + 0.061 * Math.sin(x * 4.7 + z * 2) * taper,
    );
    uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 2);
  }
  duvet.computeVertexNormals();
  duvet.computeBoundingBox();
  duvet.boundingBox.max.y += 0.15;
  duvet.boundingBox.min.y -= 0.07;
  duvet.computeBoundingSphere();
  duvet.boundingSphere.radius += 0.15;
  const cloth = group(moving, p.position.toArray());
  const blanket = mesh(cloth, duvet, linen);
  blanket.name = 'duvet';
  blanket.userData.deforming = true;
  const cardMap = canvasMap(640, 400, (c, w, h) => {
    c.fillStyle = '#eac79a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a55d44';
    c.lineWidth = 4;
    c.strokeRect(20, 20, w - 40, h - 40);
    c.fillStyle = '#743e32';
    c.font = 'italic 58px Georgia';
    c.fillText('Merry Christmas', 86, 154);
    c.font = 'italic 32px Georgia';
    c.fillText('Wish you were here.', 114, 221);
    c.font = 'italic 27px Georgia';
    c.fillText('— from the Artemis crew', 232, 309);
    for (let i = 0; i < 5; i++) c.fillText('✦', 46 + i * 134, 57 + i * 15);
  });
  const postcard = mesh(cloth, new T.PlaneGeometry(0.58, 0.363), metal('#ffffff', 0.88, 0, { map: cardMap }), [-0.746, 0.831, -1.56]);
  postcard.rotation.set(-Math.PI / 2, 0, Math.PI - 0.24);
  const rest = pos.array.slice();
  const rollWidths = new Float32Array(pos.count);
  const rollDistances = new Float32Array(pos.count);
  const rollHeights = new Float32Array(pos.count);
  const acrossCorner = (x) => 1 - T.MathUtils.smoothstep(x, -0.39, 0.72);
  // Integrate a smooth ramp so the heel of the roll joins the still cloth without a kink.
  function gather(z) {
    const depth = Math.max(0, -0.40 - z);
    if (depth >= 0.48) return (depth - 0.24) * 0.692;
    const s = depth / 0.48;
    return 0.48 * 0.692 * s ** 3 * (1 - s * 0.5);
  }
  const footTravel = gather(footEdge);
  const gaussian = (x) => Math.exp(-x * x);
  for (let i = 0; i < pos.count; i++) {
    const x = rest[i * 3], z = rest[i * 3 + 2];
    const across = acrossCorner(x);
    const travel = gather(z);
    const fromHem = z + travel - footEdge - footTravel;
    const ridge = 0.120 * gaussian((fromHem - 0.070) / 0.071)
      + 0.055 * gaussian((fromHem - 0.20) / 0.074)
      + 0.027 * gaussian((fromHem - 0.32) / 0.081)
      - 0.092 * gaussian(fromHem / 0.037);
    const onTop = 1 - T.MathUtils.smoothstep(sideDrape[i], 0, 0.22);
    rollWidths[i] = across;
    rollDistances[i] = travel;
    rollHeights[i] = onTop * (ridge - 0.58 * gaussian(fromHem / 0.34) *
      (rest[i * 3 + 1] - 0.912 + Math.max(sideDrape[i], footDrapes[i])));
  }
  pos.setUsage(T.DynamicDrawUsage);
  duvet.attributes.normal.setUsage(T.DynamicDrawUsage);
  const presses = [];
  let opened = false, fold = 0, from = 0, rollAge = 1;
  const rollTime = 0.84;
  const pressTime = 0.9;
  const toggle = () => { opened = !opened; from = fold; rollAge = 0; };
  function actionAt(point) {
    if (point.x > -0.33) return 'press';
    const hem = footEdge + acrossCorner(point.x) * footTravel * fold;
    const atCorner = point.z <= hem + T.MathUtils.lerp(1.08, 0.26, fold);
    return atCorner ? (opened ? 'close' : 'open') : 'press';
  }
  return {
    mesh: blanket,
    postcard,
    get fold() { return fold; },
    actionAt,
    touch(point) {
      const action = actionAt(point);
      if (action !== 'press') toggle();
      else {
        if (presses.length === 4) presses.shift();
        presses.push({ x: point.x, z: point.z, age: 0 });
      }
      return action;
    },
    close() {
      if (opened) toggle();
    },
    update(dt) {
      if (!dt || (rollAge >= rollTime && !presses.length)) return;
      rollAge = Math.min(rollTime, rollAge + dt);
      fold = T.MathUtils.lerp(from, Number(opened), T.MathUtils.smootherstep(rollAge, 0, rollTime));
      for (let i = presses.length - 1; i >= 0; i--) {
        const press = presses[i];
        press.age += dt;
        if (press.age >= pressTime) { presses.splice(i, 1); continue; }
        const a = press.age;
        const decay = Math.exp(-a * 4.8) * (1 - T.MathUtils.smoothstep(a, 0.65, pressTime));
        press.indent = 0.112 * T.MathUtils.smoothstep(a, 0, 0.072) * decay * Math.cos(a * 7.3);
        press.ring = 0.013 * T.MathUtils.smoothstep(a, 0.035, 0.18) * decay;
        press.radius = a * 0.94;
      }
      const vertices = pos.array;
      for (let i = 0, k = 0; i < pos.count; i++, k += 3) {
        const x = rest[k], z = rest[k + 2];
        const roll = rollWidths[i] * fold;
        const gathered = z + rollDistances[i] * roll;
        let y = rest[k + 1];
        if (roll > 0) {
          y += Math.max(sideDrape[i], footDrapes[i]) - Math.max(sideDrape[i], footDrape(gathered));
          y += roll * rollHeights[i];
        }
        let pressure = 0;
        for (const press of presses) {
          const dx = x - press.x, dz = gathered - press.z;
          const d2 = dx * dx + dz * dz;
          if (d2 > 1.21) continue;
          const distance = Math.sqrt(d2);
          pressure += -press.indent * Math.exp(-d2 / 0.033) + press.ring * gaussian((distance - press.radius) / 0.085);
        }
        pressure = T.MathUtils.clamp(pressure, -0.071, 0.022);
        // Limit compression to the space above the mattress and postcard.
        const supported = Math.abs(x) < 1.10 && gathered > -1.91 && gathered < 1.74;
        vertices[k + 1] = y + (pressure < 0 && supported ? Math.max(pressure, Math.min(0, 0.838 - y)) : pressure);
        vertices[k + 2] = gathered;
      }
      pos.needsUpdate = true;
      duvet.computeVertexNormals();
    },
  };
}

function bedsideRail(parent, m) {
  const rail = group(parent, [3.69, 2.35, -2.91]);
  rail.rotation.y = 1.42;
  rod(rail, m.brass, v(-0.88, 0, 0), v(0.88, 0, 0), 0.021);
  for (const x of [-0.88, 0.88]) {
    rod(rail, m.dark, v(x, 0, 0), v(x, 0, 0.35 - 0.16 * x), 0.021);
    sphere(rail, m.brass, [x, 0, 0], [0.035, 0.035, 0.035]);
  }
  return rail;
}

function screenMap(seed) {
  return canvasMap(512, 288, (c, w, h) => {
    const rand = random(67 + seed);
    const color = ['#88cbd8', '#c5a16c', '#8fbcad'][seed];
    c.fillStyle = '#101e25';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#3e6d7373';
    for (let x = 28; x < w - 12; x += 25) c.strokeRect(x, 65, 1, 155);
    for (let y = 74; y < 220; y += 21) c.strokeRect(20, y, w - 40, 1);
    c.fillStyle = color;
    c.font = '17px Consolas';
    c.fillText(['ARTEMIS / TELEMETRY', 'ORBIT / 024', 'CABIN / NOMINAL'][seed], 22, 39);
    c.font = '12px Consolas';
    c.fillText('LIFE SUPPORT    ■      LINK   07      ■    UTC', 23, 255);
    c.lineWidth = 2.6;
    c.strokeStyle = color;
    c.beginPath();
    for (let n = 0; n < 100; n++) {
      const y = 155 + Math.sin(n * 0.19 + seed) * 27 + Math.sin(n * 0.7) * 11 + rand() * 12;
      if (n) c.lineTo(23 + n * 4.7, y);
      else c.moveTo(23, y);
    }
    c.stroke();
    c.lineWidth = 1;
    c.strokeRect(13, 13, w - 26, h - 26);
  });
}

function refreshments(parent, effects) {
  const cup = group(parent, [-2.99, 1.113, -2.49]);
  mesh(cup, new T.CylinderGeometry(0.108, 0.082, 0.168, 30, 1, true), jade, [0, 0.089, 0]);
  mesh(cup, new T.CylinderGeometry(0.081, 0.081, 0.019, 26), jade, [0, 0.012, 0]);
  mesh(cup, new T.CylinderGeometry(0.103, 0.103, 0.008, 30), cocoa, [0, 0.158, 0]);
  mesh(cup, new T.TorusGeometry(0.105, 0.006, 8, 32), jade, [0, 0.174, 0]).rotation.x = Math.PI / 2;
  mesh(cup, new T.TorusGeometry(0.045, 0.01, 9, 22, Math.PI * 1.55), jade, [0.113, 0.09, 0]).rotation.z =
    -2.42;
  const plate = [-2.83, 1.13, -3.28];
  mesh(parent, new T.CylinderGeometry(0.15, 0.135, 0.023, 24), linen, plate);
  const rand = random(78);
  for (let i = 0; i < 3; i++) {
    const cookie = group(parent, [
      plate[0] + (i - 1) * 0.051,
      1.151 + (i === 1 ? 0.016 : 0),
      plate[2] + (i % 2 ? 0.04 : -0.02),
    ]);
    mesh(cookie, new T.CylinderGeometry(0.049, 0.051, 0.019, 12), biscuit);
    for (let j = 0; j < 5; j++) {
      sphere(cookie, cocoa, [(rand() - 0.5) * 0.06, 0.011, (rand() - 0.5) * 0.06], [0.006, 0.003, 0.006]);
    }
  }

  const geometry = new T.PlaneGeometry(0.4, 0.65);
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader:
      'varying vec2 p; void main(){p=uv;vec4 c=modelViewMatrix*vec4(0,0,0,1);gl_Position=projectionMatrix*(c+vec4(position.xy,0,0));}',
    fragmentShader: [
      'varying vec2 p; uniform float clock;',
      'void main(){float h=p.y; float x=p.x-.5; float width=.032+.12*h;',
      'float curl=(sin(h*9.-clock*1.8)+.45*sin(h*19.+clock*1.1))*.11*h;',
      'float d=(x-curl)/width; float a=exp(-d*d)*max(0.,sin(h*3.14159))*(.38+.25*sin(h*19.-clock*3.4));',
      'gl_FragColor=vec4(.80,.81,.77,.44*a);}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
  });
  mesh(effects, geometry, material, [cup.position.x, 1.54, cup.position.z]);
  return material;
}

function lowPanel(parent, m, x, y, z, w, h, material = m.armor) {
  return mesh(parent, roundedBlock(w, h, Math.min(0.09, h * 0.27), 0.093, null, 0.021), material, [
    x,
    y,
    z,
  ]);
}
function display(parent, w, h, seed, position, zRotation = 0) {
  const map = screenMap(seed);
  const screen = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, color: '#bdccbd', side: T.DoubleSide }),
    position,
  );
  screen.rotation.z = zRotation;
  return screen;
}
function lamp(parent, m, position, deskLamp = false) {
  const p = group(parent, position);
  const cover = metal('#f1d7b4', 0.38, 0.06, { emissive: '#f0b070', emissiveIntensity: 1.18 });
  if (deskLamp) {
    mesh(p, new T.CylinderGeometry(0.09, 0.13, 0.056, 18), m.bronze, [0, 0.028, 0]);
    tube(
      p,
      [
        [0, 0.06, 0],
        [0, 0.42, 0],
        [-0.09, 0.61, 0.02],
        [-0.23, 0.63, 0.05],
      ],
      0.017,
      m.brass,
      false,
      15,
    );
    mesh(p, new T.CylinderGeometry(0.076, 0.154, 0.098, 22), m.bronze, [-0.23, 0.6, 0.05]);
    mesh(p, new T.CylinderGeometry(0.139, 0.139, 0.01, 20), cover, [-0.23, 0.55, 0.05]);
  } else {
    box(p, m.bronze, [0, 0.031, 0], [0.19, 0.062, 0.17]);
    mesh(p, roundedBlock(0.153, 0.16, 0.019, 0.117, null, 0.008), cover, [0, 0.145, -0.06]);
    box(p, m.rim, [0, 0.234, 0], [0.174, 0.02, 0.145]);
    for (const x of [-0.074, 0.074]) box(p, m.brass, [x, 0.15, -0.067], [0.009, 0.176, 0.01]);
  }
}
function consoleFurniture(parent, moving, m, effects) {
  const console = group(parent, [0.36, 0, -0.81]);
  box(console, m.dark, [0, 0.125, -0.17], [6.7, 0.25, 0.77]);
  box(console, m.armor, [0, 0.61, -0.12], [6.79, 0.93, 0.79]);
  box(console, m.rim, [0, 1.117, 0.05], [6.81, 0.078, 0.75]);
  box(console, m.bronze, [0, 1.155, 0.055], [6.82, 0.024, 0.75]);
  for (const [i, w, x] of [
    [0, 0.78, -2.78],
    [1, 1.08, -1.79],
    [2, 0.89, -0.73],
    [3, 1.28, 0.4],
    [4, 1.26, 1.75],
    [5, 0.76, 2.85],
  ]) {
    lowPanel(console, m, x, 0.64, -0.567, w, 0.66, i % 2 ? m.hull : m.armor);
    box(console, m.dark, [x, 0.885, -0.601], [w * 0.73, 0.027, 0.027]);
    if (i < 5) box(console, i % 2 ? statusAmber : m.brass, [x, 0.39, -0.6], [w * 0.43, 0.022, 0.017]);
    for (const sx of [-1, 1])
      sphere(console, m.dark, [x + sx * (w * 0.43), 0.923, -0.6], [0.018, 0.018, 0.012]);
  }
  lowPanel(console, m, -0.73, 0.63, -0.614, 0.51, 0.39, m.black);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 7; i++)
      box(
        console,
        (i * 7 + j * 11) % 8 < 5 ? statusAmber : m.bronze,
        [-0.936 + i * 0.069, 0.765 - j * 0.067, -0.63],
        [0.036, 0.022, 0.012],
      );
  const slope = group(console, [0.16, 1.08, -0.45]);
  slope.rotation.x = 1.01;
  slope.rotateY(Math.PI);
  mesh(slope, roundedBlock(4.53, 0.52, 0.084, 0.067, null, 0.024), m.dark, [0, 0, -0.071]);
  for (const [i, x] of [
    [0, 0.99],
    [1, -0.38],
  ]) {
    mesh(slope, roundedBlock(1.15, 0.39, 0.043, 0.033, null, 0.015), m.black, [x, 0.01, -0.03]);
    display(slope, 1.04, 0.306, i, [x, 0.011, 0.021]);
  }
  for (const [x, r] of [
    [-0.99, 0.112],
    [-1.3, 0.067],
    [1.77, 0.078],
  ]) {
    const knob = mesh(slope, new T.CylinderGeometry(r, r, 0.069, 15), m.rim, [x, 0, 0.045]);
    knob.rotation.x = Math.PI / 2;
    box(slope, statusAmber, [x, 0.037, 0.085], [0.012, 0.026, 0.004]);
  }
  for (let i = 0; i < 22; i++)
    box(
      slope,
      i % 7 === 0 ? statusMint : m.hull,
      [-2.02 + (i % 11) * 0.088, -0.16 + Math.floor(i / 11) * 0.071, 0.038],
      [0.062, 0.043, 0.028],
    );

  for (const [i, x] of [
    [0, 1.31],
    [1, 0.27],
    [2, -0.88],
  ]) {
    planter(console, m, [x, 1.16, 0.109], [0.82, 0.4], 70 + i * 8);
    lamp(console, m, [x - 0.515, 1.168, 0.166]);
  }
  planter(console, m, [2.906, 1.16, 0.11], [0.58, 0.47], 119, true);
  lamp(console, m, [2.46, 1.16, -0.213], true);
  for (let i = 0; i < 3; i++) {
    lowPanel(console, m, 2.08, 1.21 + i * 0.129, -0.11, 0.61 - i * 0.05, 0.118, i % 2 ? m.dark : m.hull);
    for (let j = 0; j < 6; j++)
      box(
        console,
        (j + i) % 3 ? m.black : statusMint,
        [1.86 + j * 0.078, 1.21 + i * 0.129, -0.13],
        [0.041, 0.023, 0.023],
      );
  }
  const desk = group(parent, [-3.04, 0, -2.082]);
  box(desk, m.dark, [-0.475, 0.51, 0], [0.10, 1.02, 2.57]);
  box(desk, m.dark, [0.503, 0.51, 0], [0.044, 1.02, 2.57]);
  box(desk, m.dark, [0, 0.51, 1.161], [1.05, 1.02, 0.25]);
  box(desk, m.dark, [0, 0.091, 0.12], [1.05, 0.18, 1.849]);
  box(desk, m.dark, [0, 0.117, -1.274], [1.05, 0.234, 0.061]);
  box(desk, m.dark, [0, 0.962, -1.286], [1.05, 0.09, 0.061]);
  for (const side of [-1, 1])
    box(desk, m.rim, [side * 0.494, 0.553, -1.281], [0.065, 0.91, 0.095]);
  box(desk, m.armor, [0, 1.058, 0], [1.19, 0.106, 2.63]);
  box(desk, m.bronze, [0, 1.034, -1.327], [1.21, 0.09, 0.049]);
  for (let j = 0; j < 3; j++) {
    box(desk, m.hull, [0.528, 0.32 + j * 0.243, 0.12], [0.019, 0.19, 1.84]);
    box(desk, m.brass, [0.541, 0.35 + j * 0.243, 0.61], [0.020, 0.021, 0.098]);
  }
  const drawers = deskDrawers(desk, moving, m);
  const meter = group(desk, [-0.32, 1.37, 0.42]);
  meter.rotation.y = Math.PI * 0.78;
  lowPanel(meter, m, 0, 0, -0.08, 0.66, 0.42, m.black);
  display(meter, 0.54, 0.296, 2, [0, 0.013, 0.027]);
  const clock = sign(desk, ['14:07'], [-0.17, 1.216, -1.2], [0.51, 0.154], '#efa15d', '#211612');
  clock.rotation.y = Math.PI * 0.93;
  box(desk, m.rim, [-0.17, 1.173, -1.2], [0.52, 0.097, 0.126]);
  return { steam: refreshments(parent, effects), drawers };
}

function deskDrawers(desk, moving, m) {
  const propGroup = group(moving, [desk.position.x, 0, desk.position.z - 0.799]);
  propGroup.rotation.y = Math.PI / 2;
  const photoMap = canvasMap(320, 376, (c, w, h) => {
    c.fillStyle = '#e7d0af';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#15222d';
    c.fillRect(16, 16, 288, 296);
    const grad = c.createRadialGradient(126, 119, 12, 160, 153, 91);
    for (const [i, color] of [[0, '#abd1d0'], [0.45, '#4e97aa'], [0.89, '#294b72'], [1, '#152840']]) grad.addColorStop(i, color);
    c.fillStyle = grad;
    c.beginPath();
    c.arc(160, 153, 89, 0, TAU);
    c.fill();
    c.fillStyle = '#b2b17a';
    c.beginPath();
    for (const [x, y] of [[98, 121], [138, 92], [181, 111], [158, 129], [177, 155], [145, 171], [157, 196], [139, 204], [116, 161]]) c.lineTo(x, y);
    c.fill();
    c.fillStyle = '#754c36';
    c.font = 'italic 25px Georgia';
    c.fillText('Home • orbit 024', 52, 352);
  });
  const candyMat = metal('#ffffff', 0.44, 0.05, { vertexColors: true });
  const trail = new T.CatmullRomCurve3([v(-0.12, 0, 0.065), v(0.055, 0, 0.065), v(0.123, 0, 0.027), v(0.117, 0, -0.035), v(0.069, 0, -0.046)]);
  const striped = new T.TubeGeometry(trail, 36, 0.013, 9, false);
  const tint = ['#a9252b', '#f1d7b4'].map((s) => new T.Color(s));
  const colors = [];
  for (let i = 0; i < striped.attributes.position.count; i++)
    colors.push(...tint[Math.floor((Math.floor(i / 10) + (i % 10) / 8) / 2.9) % 2].toArray());
  striped.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const paper = metal('#9c3335', 0.56, 0.2);
  const ribbon = metal('#d2a15e', 0.35, 0.62);
  return Array.from({ length: 3 }, (_, i) => {
    const drawer = group(propGroup, [0.516, 0.32 + i * 0.243, 0]);
    const front = box(drawer, m.hull, [0, 0, 0], [0.042, 0.221, 0.918]);
    const handle = tube(drawer, [[0.014, 0.03, -0.146], [0.054, 0.03, -0.116], [0.054, 0.03, 0.116], [0.014, 0.03, 0.146]], 0.015, m.brass, false, 13);
    box(drawer, m.dark, [-0.421, -0.076, 0], [0.824, 0.03, 0.89]);
    box(drawer, m.bronze, [-0.813, -0.019, 0], [0.048, 0.11, 0.867]);
    for (const side of [-1, 1]) {
      box(drawer, m.bronze, [-0.42, -0.018, side * 0.421], [0.801, 0.11, 0.036]);
      box(drawer, m.lightMetal, [-0.434, -0.042, side * 0.446], [0.755, 0.034, 0.013]);
      box(propGroup, m.rim, [0.041, drawer.position.y - 0.048, side * 0.466], [0.871, 0.028, 0.019]);
    }
    const photo = mesh(drawer, new T.PlaneGeometry(0.25, 0.294), metal('#fff2de', 0.8, 0, { map: photoMap }), [-0.244, -0.059, i % 2 ? -0.195 : 0.21]);
    photo.rotation.set(-Math.PI / 2, 0, 0.25 - i * 0.27);
    const cane = mesh(drawer, striped, candyMat, [-0.399, -0.042, i % 2 ? 0.206 : -0.205]);
    cane.rotation.y = 0.3 - i * 0.52;
    const present = i === 2 ? group(drawer, [-0.169, -0.011, -0.215]) : null;
    if (present) {
      box(present, paper, [0, 0, 0], [0.161, 0.11, 0.168]);
      box(present, paper, [0, 0.047, 0], [0.179, 0.033, 0.177]);
      box(present, ribbon, [0, 0.066, 0], [0.181, 0.008, 0.027]);
      box(present, ribbon, [0, 0.066, 0], [0.026, 0.009, 0.18]);
      for (const side of [-1, 1])
        tube(present, [[0, 0.065, 0], [0.03 * side, 0.096, 0.019], [0.067 * side, 0.091, 0.01], [0.048 * side, 0.072, -0.016], [0, 0.065, 0]], 0.008, ribbon, false, 10);
    }
    let open = false;
    return {
      drawer, front, handle, present,
      get open() { return open; },
      get travel() { return drawer.position.x - 0.516; },
      toggle() { open = !open; },
      close() { open = false; },
      update(dt) { drawer.position.x = T.MathUtils.damp(drawer.position.x, open ? 1.372 : 0.516, 6.7, dt); },
    };
  });
}

export function makeLivingCabin(parent, m) {
  const fixed = group(parent),
    moving = group(parent),
    effects = group(parent);
  const duvet = bed(fixed, moving, m);
  const rail = bedsideRail(fixed, m);
  const { steam, drawers } = consoleFurniture(fixed, moving, m, effects);
  ivy(fixed, m);
  return {
    fixed,
    rail,
    duvet,
    drawers,
    closeProps() {
      duvet.close();
      for (const drawer of drawers) drawer.close();
    },
    update(t, dt) {
      steam.uniforms.clock.value = t;
      duvet.update(dt);
      for (const drawer of drawers) drawer.update(dt);
    },
  };
}
