import * as T from 'three';
import {
  TAU,
  v,
  random,
  mesh,
  box,
  group,
  sphere,
  rod,
  tube,
  roundedBlock,
  rounded,
  metal,
  luminous,
  sign,
  canvasMap,
  instances,
  orb,
} from './geometry.js';
import { makeTree } from './tree.js';

const patina = canvasMap(256, 256, (c, w, h) => {
  const rand = random(157);
  c.fillStyle = '#d1c3af';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 115; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() * 34 + 3;
    const stain = c.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, i % 3 ? '#35251626' : '#f9f0d370');
    stain.addColorStop(1, '#58483900');
    c.fillStyle = stain;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 3 ? '#39383427' : '#f6f4d34b';
    c.fillRect(rand() * w, rand() * h, rand() * 12 + 0.4, 0.52);
  }
});
const ochre = metal('#a58969', 0.59, 0.49, { side: T.DoubleSide, map: patina });
const powder = metal('#b7a88e', 0.64, 0.32, { side: T.DoubleSide, map: patina });
const frontArmor = metal('#8e765d', 0.59, 0.46, { map: patina });
const graphite = metal('#3e3837', 0.55, 0.58, { side: T.DoubleSide });
const vermilion = metal('#9c4731', 0.52, 0.39, { side: T.DoubleSide });
const navAmber = luminous('#ffad56', 1.21);

function quad(parent, material, points) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return mesh(parent, geometry, material);
}

function section(z, width, belt, roof, keel) {
  return [
    [-width * 0.76, roof, z],
    [width * 0.76, roof, z],
    [width, belt + 0.55, z],
    [width, belt - 0.52, z],
    [width * 0.66, keel, z],
    [-width * 0.66, keel, z],
    [-width, belt - 0.52, z],
    [-width, belt + 0.55, z],
  ];
}
function hullSurface(parent, slices, materials) {
  for (let i = 1; i < slices.length; i++) {
    for (let edge = 0; edge < slices[i].length; edge++) {
      if (!materials[edge]) continue;
      const after = (edge + 1) % slices[i].length;
      quad(parent, materials[edge], [
        slices[i - 1][edge],
        slices[i - 1][after],
        slices[i][after],
        slices[i][edge],
      ]);
    }
  }
}
function wedge(parent, m) {
  const slices = [
    section(0.14, 4.37, -0.65, 1.01, -0.92),
    section(1.1, 4.27, -0.61, 0.89, -0.9),
    section(3.35, 3.2, -0.51, 0.67, -0.69),
    section(5.4, 1.69, -0.39, 0.4, -0.39),
    section(6.83, 0.58, -0.27, 0.25, -0.2),
  ];
  hullSurface(parent, slices, [powder, ochre, ochre, frontArmor, graphite, frontArmor, ochre, ochre]);
  const tip = slices.at(-1);
  for (let i = 1; i < 7; i++) quad(parent, graphite, [tip[0], tip[i], tip[i + 1], tip[i + 1]]);
  for (let j = 1; j < slices.length; j++) {
    const a = slices[j - 1],
      b = slices[j];
    for (const [ia, ib] of [
      [0, 1],
      [1, 2],
      [7, 0],
      [2, 3],
      [6, 7],
    ]) {
      const start = v(...a[ia]).lerp(v(...b[ia]), 0.94);
      const end = v(...a[ib]).lerp(v(...b[ib]), 0.94);
      rod(parent, m.dark, start, end, 0.027);
    }
    for (const [ia, ib] of [
      [0, 1],
      [1, 2],
      [7, 0],
    ]) {
      const a0 = v(...a[ia]),
        a1 = v(...a[ib]),
        b0 = v(...b[ia]),
        b1 = v(...b[ib]);
      const segments = ia === 0 ? 8 : 2;
      for (let p = 0; p < segments; p++) {
        const f = (p + 0.5) / segments;
        const point = a0.clone().lerp(a1, f).lerp(b0.clone().lerp(b1, f), 0.86);
        sphere(parent, m.dark, point.toArray(), [0.023, 0.026, 0.023]);
      }
    }
  }
  for (const s of [-1, 1]) {
    const points = slices.map((r) => r[s > 0 ? 1 : 0]);
    tube(parent, points, 0.073, graphite, false, 30);
    tube(
      parent,
      points.map(([x, y, z]) => [x * 0.972, y + 0.019, z]),
      0.017,
      vermilion,
      false,
      28,
    );
    box(parent, navAmber, [s * 0.295, 0.182, 6.843], [0.27, 0.039, 0.029]);
    for (let i = 1; i < slices.length; i++) {
      const index = s > 0 ? 2 : 7;
      const start = v(...slices[i - 1][index]).lerp(v(...slices[i][index]), 0.18);
      const end = v(...slices[i - 1][index]).lerp(v(...slices[i][index]), 0.88);
      for (const vertex of [start, end]) {
        vertex.x += s * 0.014;
        vertex.y -= 0.04;
      }
      rod(parent, m.dark, start, end, 0.045);
      rod(
        parent,
        navAmber,
        start.clone().add(v(s * 0.026, 0, 0)),
        end.clone().add(v(s * 0.026, 0, 0)),
        0.012,
      );
    }
    for (let i = 0; i < 3; i++) {
      const z = 1.55 + i * 0.44;
      box(parent, graphite, [s * 2.55, 0.85 - (z - 1.55) * 0.096, z], [0.28, 0.027, 0.22]);
    }
  }
  const plate = sign(
    parent,
    ['ARTEMIS', '07  /  CHRISTMAS VOYAGE'],
    [0, 0.809, 2.39],
    [2.58, 0.68],
    '#f1d5a7',
    '#44382f',
  );
  plate.rotation.x = -Math.PI / 2 + 0.098;
}

function bridge(parent, m) {
  // This outer optical panel presents the bridge port row from space.
  // Its back face lets the cabin camera look out through the interior observation glass.
  const slope = (y) => 0.62 - 0.223 * (y - 1.13);
  const drawPlate = (mat, x1, x2, y1, y2, offset = 0) =>
    quad(parent, mat, [
      [x1, y1, slope(y1) + offset],
      [x2, y1, slope(y1) + offset],
      [x2, y2, slope(y2) + offset],
      [x1, y2, slope(y2) + offset],
    ]);
  drawPlate(frontArmor, -4.37, 4.37, 0.99, 4.93);
  drawPlate(vermilion, -3.86, 3.86, 1.66, 1.76, 0.018);
  drawPlate(graphite, -3.4, 3.4, 2.9, 3.72, 0.025);
  const brownGlass = metal('#ad662f', 0.32, 0.21, { emissive: '#b6692b', emissiveIntensity: 0.48 });
  const ochreGlass = metal('#585048', 0.28, 0.37, { emissive: '#ce7529', emissiveIntensity: 0.24 });
  const bezels = [m.bronze, m.brass];
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.775,
      y = 3.31;
    const port = group(parent, [x, y, slope(y) + 0.046]);
    port.rotation.x = -0.219;
    mesh(port, roundedBlock(0.671, 0.63, 0.154, 0.059, null, 0.024), bezels[i % 2]);
    mesh(
      port,
      roundedBlock(0.544, 0.48, 0.124, 0.061, null, 0.02),
      i % 3 === 2 ? ochreGlass : brownGlass,
      [0, 0, 0.061],
    );
    box(port, navAmber, [0, -0.19, 0.132], [0.414, 0.034, 0.02]);
    box(port, m.dark, [0, 0.093, 0.129], [0.018, 0.26, 0.02]);
  }
  for (const s of [-1, 1]) {
    const x1 = s < 0 ? -4.32 : 3.61,
      x2 = s < 0 ? -3.61 : 4.32;
    drawPlate(powder, x1, x2, 1.24, 4.52, 0.018);
    for (let j = 0; j < 8; j++) {
      const y = 1.37 + j * 0.403;
      sphere(parent, m.dark, [s * 4.03, y, slope(y) + 0.033], [0.035, 0.04, 0.013]);
    }
    for (let i = 0; i < 4; i++) {
      const y = 1.94 + i * 0.14;
      box(parent, graphite, [s * 2.87, y, slope(y) + 0.03], [0.94, 0.044, 0.018]);
    }
  }
  const badge = sign(
    parent,
    ['ARTEMIS', '07  /  OBSERVATION VESSEL'],
    [0, 4.225, slope(4.225) + 0.093],
    [2.44, 0.42],
    '#f5dbb4',
    '#30231c',
  );
  badge.rotation.x = -0.219;
  for (const [x, h] of [
    [-1.62, 1.06],
    [-2.01, 0.74],
  ]) {
    box(parent, m.dark, [x, 4.92, -0.81], [0.28, 0.16, 0.3]);
    rod(parent, m.brass, v(x, 4.98, -0.81), v(x + 0.087, 4.98 + h, -0.96), 0.029);
    sphere(parent, navAmber, [x + 0.087, 4.98 + h, -0.96], [0.039, 0.039, 0.039]);
  }
}

function solarTexture() {
  const rand = random(253);
  return canvasMap(512, 256, (c, w, h) => {
    c.fillStyle = '#302e32';
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 12; col++) {
        const x = 6 + col * 42,
          y = 6 + row * 49;
        const g = c.createLinearGradient(x, y, x + 32, y + 40);
        g.addColorStop(0, ['#293b50', '#30455d', '#263e54'][Math.floor(rand() * 3)]);
        g.addColorStop(1, '#161c32');
        c.fillStyle = g;
        c.fillRect(x, y, 38, 44);
        c.strokeStyle = '#84767091';
        c.strokeRect(x + 0.5, y + 0.5, 37, 43);
        c.strokeStyle = '#b7a38955';
        for (let j = 1; j < 8; j++) c.strokeRect(x + 1, y + j * 5, 36, 0.15);
        c.fillStyle = '#ac8e6277';
        c.fillRect(x + 17, y + 2, 1.5, 40);
      }
  });
}

function arrays(parent, m) {
  const cell = metal('#b8aa98', 0.44, 0.38, { map: solarTexture(), side: T.DoubleSide });
  for (const side of [-1, 1]) {
    const wing = group(parent, [side * 4.12, 1.31, -6.51]);
    wing.rotation.set(0, side * -0.13, side * -0.14);
    const outer = [
      [side * 0.56, 0.008, 1.5],
      [side * 0.56, 0.008, -1.64],
      [side * 6.19, 0.008, -2.04],
      [side * 6.19, 0.008, -0.75],
    ];
    quad(wing, cell, outer);
    quad(
      wing,
      graphite,
      outer.map(([x, y, z]) => [x, y - 0.066, z]),
    );
    for (let j = 0; j < 4; j++) rod(wing, m.brass, v(...outer[j]), v(...outer[(j + 1) % 4]), 0.039);
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      const lead = v(...outer[0]).lerp(v(...outer[3]), t);
      const trail = v(...outer[1]).lerp(v(...outer[2]), t);
      const next = v(...outer[0]).lerp(v(...outer[3]), t + 0.2);
      rod(wing, m.dark, lead, trail, 0.024);
      rod(wing, m.dark, lead.clone().setY(0.26), next, 0.042);
      if (i < 2) rod(wing, m.dark, lead.clone().setY(0.24), trail, 0.055);
    }
    for (const z of [-1.09, 0.64]) {
      rod(wing, m.dark, v(0, -0.18, z), v(side * 2.4, 0.19, z * 0.72 - 0.34), 0.079);
      rod(wing, m.rim, v(0.4 * side, 0.26, z), v(side * 2.4, 0.19, z * 0.72 - 0.34), 0.051);
    }
    box(wing, graphite, [side * 6.19, 0.02, -1.41], [0.42, 0.24, 1.35]);
    box(wing, m.armor, [side * 6.25, 0.14, -1.41], [0.31, 0.081, 1.12]);
    box(wing, navAmber, [side * 6.413, 0.06, -0.97], [0.029, 0.072, 0.132]);
  }
}
function greenhouse(parent, m) {
  const top = group(parent, [0.04, 4.84, -5.34]);
  const fixed = group(top);
  const half = 3.11,
    width = 1.29,
    height = 1.12;
  box(fixed, graphite, [0, 0.15, 0], [2.83, 0.3, 6.51]);
  for (const side of [-1, 1]) {
    box(fixed, m.brass, [side * width, 0.33, 0], [0.072, 0.081, 6.35]);
    box(fixed, m.softWarm, [side * (width - 0.078), 0.36, 0], [0.03, 0.025, 6.18]);
  }
  const positions = [],
    indices = [];
  const cross = 40,
    length = 32;
  function coord(t, a) {
    const end = Math.max(0, (Math.abs(t) - 0.64) / 0.36);
    const taper = 1 - 0.39 * end * end;
    return [width * Math.cos(a) * taper, 0.33 + height * Math.sin(a) * taper, t * half];
  }
  for (let ring = 0; ring <= length; ring++)
    for (let i = 0; i <= cross; i++) {
      positions.push(...coord((2 * ring) / length - 1, (Math.PI * i) / cross));
      if (i && ring) {
        const a = ring * (cross + 1) + i;
        indices.push(a, a - 1, a - cross - 1, a - 1, a - cross - 2, a - cross - 1);
      }
    }
  const shell = new T.BufferGeometry();
  shell.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  const glass = new T.MeshPhysicalMaterial({
    color: '#bd7538',
    metalness: 0.12,
    roughness: 0.18,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
    side: T.DoubleSide,
    emissive: '#bc591a',
    emissiveIntensity: 0.38,
  });
  const glazing = mesh(top, shell, glass);
  glazing.renderOrder = 6;
  for (const t of Array.from({ length: 17 }, (_, i) => i / 8 - 1)) {
    const arch = [];
    for (let i = 0; i <= 22; i++) arch.push(coord(t, (Math.PI * i) / 22));
    tube(fixed, arch, t % 0.25 === 0 ? 0.051 : 0.025, m.bronze, false, 24);
    if (Math.abs(t) === 1) {
      const cap = new T.BufferGeometry();
      cap.setAttribute('position', new T.Float32BufferAttribute(arch.flat(), 3));
      cap.setIndex(Array.from({ length: arch.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat());
      cap.computeVertexNormals();
      mesh(top, cap, glass).renderOrder = 6;
    }
  }
  for (const a of [0.12, 0.45, 0.78, 1.15, 1.57, 1.99, 2.36, 2.69, 3.02]) {
    const line = [];
    for (let i = 0; i <= 18; i++) line.push(coord((2 * i) / 18 - 1, a));
    tube(fixed, line, 0.022, m.rim, false, 23);
  }
  const tree = makeTree(top, [0, 0.33, -0.23], 0.228, true);
  const lamps = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      lamps.push({
        p: v(s * 1.19, 0.53, -2.86 + i * 0.62),
        s: v(0.042, 0.035, 0.044),
        q: new T.Quaternion(),
      });
    }
  }
  instances(fixed, orb, luminous('#ffc482', 2.45), lamps);
  const rand = random(641);
  const leaf = metal('#44542a', 0.7, 0.04);
  const growLight = luminous('#edb071', 0.64);
  for (let i = 0; i < 14; i++) {
    const z = -2.81 + i * 0.435;
    box(fixed, m.dark, [0, 0.385, z], [1.73, 0.18, 0.36]);
    box(fixed, growLight, [0, 0.48, z], [1.66, 0.018, 0.22]);
    for (let j = 0; j < 7; j++) {
      const x = (rand() - 0.5) * 1.97,
        y = 0.5 + rand() * 0.22,
        a = rand() * TAU;
      const frond = sphere(fixed, leaf, [x, y, z + (rand() - 0.5) * 0.29], [0.16, 0.045, 0.083]);
      frond.rotation.set(a * 0.19, a, a * 0.23);
    }
  }
  const light = new T.PointLight('#ffad63', 6.2, 3.5, 2);
  light.position.set(-0.54, 1.44, 1.13);
  top.add(light);
  m.batchStatic(fixed);
  return tree;
}

const plumeVertex =
  'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const plumeFragment = [
  'varying vec2 st; uniform float clock; uniform float layer;',
  'void main(){',
  'float u=clamp(st.y,0.,1.); float x=st.x*2.-1.;',
  'float wave=sin(14.*u-clock*16.+layer*2.)*.031+sin(u*38.-clock*25.)*.012;',
  'float width=mix(.27,.73,smoothstep(0.,1.,u))*(1.-layer*.45);',
  'float span=(x-wave)/width; float profile=exp(-span*span*3.3)*(1.-smoothstep(.67,1.,abs(x)));',
  'float impulse=.74+.15*sin(u*26.-clock*22.)+.11*sin(u*49.-clock*28.+x*9.);',
  'float a=profile*impulse*smoothstep(0.,.055,u)*pow(max(1e-5,1.-u),2.25);',
  'vec3 c=mix(vec3(1.54,.62,.25),vec3(1.06,.30,.091),u);',
  'gl_FragColor=vec4(c*(.82+.36*layer),a*(.34+layer*.22));',
  '#include <tonemapping_fragment>',
  '#include <colorspace_fragment>',
  '}',
].join('\n');

function engines(parent, m) {
  const clock = { value: 0 };
  const pointsMaterial = new T.ShaderMaterial({
    uniforms: { clock },
    vertexShader: [
      'uniform float clock; attribute vec4 flow; varying float hot;',
      'void main(){float f=fract(flow.x+clock*flow.y); hot=(1.-f)*smoothstep(0.,.1,f);',
      'float a=flow.z+clock*.37+f*4.; float r=flow.w*(.34+f*.73);',
      'vec4 q=modelViewMatrix*vec4(cos(a)*r,2.20+f*5.8,sin(a)*r,1.);',
      'gl_Position=projectionMatrix*q; gl_PointSize=clamp((19.+21.*hot)/max(1.,-q.z),.55,4.);}',
    ].join('\n'),
    fragmentShader: [
      'varying float hot;',
      'void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(1.,.52,.23,hot*a*a*.24);}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const fixed = group(parent);
  {
    const p = group(fixed, [0, 2.2, -13.32]);
    p.scale.set(1.64, 0.82, 1.64);
    p.rotation.x = -Math.PI / 2;
    mesh(p, new T.CylinderGeometry(0.9, 0.72, 3.21, 26), graphite);
    mesh(p, new T.CylinderGeometry(0.94, 0.76, 0.95, 30), ochre, [0, 1.36, 0]);
    for (let i = 0; i < 5; i++)
      mesh(p, new T.TorusGeometry(0.83 + i * 0.021, 0.042, 7, 29), m.dark, [
        0,
        -1.12 + i * 0.64,
        0,
      ]).rotation.x = Math.PI / 2;
    mesh(p, new T.CylinderGeometry(0.78, 0.65, 0.46, 32, 1, true), m.black, [0, 1.88, 0]);
    mesh(p, new T.TorusGeometry(0.77, 0.065, 9, 36), m.brass, [0, 2.1, 0]).rotation.x = Math.PI / 2;
    mesh(p, new T.TorusGeometry(0.614, 0.043, 8, 35), navAmber, [0, 2.117, 0]).rotation.x = Math.PI / 2;
    mesh(p, new T.CylinderGeometry(0.6, 0.6, 0.03, 32), luminous('#ffa04d', 2.8), [0, 2.1, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10;
      const fin = box(p, m.armor, [0.84 * Math.cos(a), -0.3, 0.84 * Math.sin(a)], [0.14, 1.7, 0.11]);
      fin.rotation.y = -a;
    }
    for (const layer of [0, 1]) {
      const length = layer ? 3.35 : 5.1;
      const shader = new T.ShaderMaterial({
        uniforms: { clock, layer: { value: layer } },
        vertexShader: plumeVertex,
        fragmentShader: plumeFragment,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      });
      for (let i = 0; i < 3; i++) {
        const plume = mesh(p, new T.PlaneGeometry(layer ? 1.84 : 2.9, length), shader, [
          0,
          2.09 + length / 2,
          0,
        ]);
        plume.rotation.y = (Math.PI * i) / 3;
        plume.renderOrder = 7;
      }
    }
    const rand = random(192),
      flow = [];
    for (let i = 0; i < 220; i++)
      flow.push(rand(), 0.27 + rand() * 0.58, TAU * rand(), 0.11 + rand() * 1.42);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(220 * 3), 3));
    geometry.setAttribute('flow', new T.Float32BufferAttribute(flow, 4));
    const jet = new T.Points(geometry, pointsMaterial);
    jet.frustumCulled = false;
    p.add(jet);
  }
  m.batchStatic(fixed);
  return clock;
}

const windowGlass = metal('#e8b487', 0.29, 0.16, {
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  emissive: '#b85d21',
  emissiveIntensity: 0.27,
});
const sideWalls = metal('#402518', 0.69, 0.15, { emissive: '#5f3014', emissiveIntensity: 0.46 });
const warmInterior = luminous('#e3a259', 0.66);
const indoorLeaf = metal('#4b4928', 0.81, 0.035, { emissive: '#675318', emissiveIntensity: 0.25 });
function port(panel, m, y, width, height, seed) {
  const p = group(panel, [0, y, 0.063]);
  const r = height * 0.42;
  const [iw, ih, ir] = [width - 0.15, height - 0.11, r - 0.047];
  const hole = [iw, ih, ir];
  mesh(
    p,
    roundedBlock(width + 0.05, height + 0.05, r + 0.01, 0.102, hole, 0.019),
    m.bronze,
    [0, 0, -0.044],
  );
  mesh(p, roundedBlock(width - 0.027, height - 0.023, r, 0.067, hole, 0.013), vermilion, [0, 0, 0.035]);
  mesh(p, roundedBlock(iw + 0.012, ih + 0.013, ir, 0.013, null, 0.004), sideWalls, [0, 0, -0.07]);
  box(p, warmInterior, [0, ih * 0.34, -0.04], [iw * 0.78, ih * 0.087, 0.009]);
  box(p, m.dark, [0, -ih * 0.3, -0.028], [iw * 0.65, ih * 0.15, 0.011]);
  box(p, navAmber, [0, ih * 0.33, -0.031], [iw * 0.51, ih * 0.044, 0.01]);
  const rand = random(seed);
  for (let i = 0; i < 5; i++) {
    const x = (rand() - 0.5) * iw * 0.72;
    box(
      p,
      i % 3 === 0 ? warmInterior : m.bronze,
      [x, -ih * 0.15, -0.019],
      [iw * (0.055 + rand() * 0.13), ih * (0.09 + rand() * 0.31), 0.014],
    );
    if (i % 3 === 1)
      for (let j = 0; j < 3; j++)
        sphere(p, indoorLeaf, [x + (j - 1) * 0.041, -ih * 0.06 + j * 0.033, -0.006], [0.047, 0.032, 0.011]);
  }
  for (const side of [-1, 1])
    sphere(p, m.dark, [side * (width * 0.5 + 0.008), 0, 0.06], [0.023, 0.025, 0.014]);
  const pane = mesh(
    p,
    new T.ShapeGeometry(rounded(new T.Shape(), iw + 0.026, ih + 0.025, ir), 12),
    windowGlass,
    [0, 0, 0.105],
  );
  pane.renderOrder = 4;
}

function decks(shell, m) {
  const panels = [
    [0.072, 1.3],
    [-1.49, 1.73],
    [-3.28, 1.76],
    [-5.14, 1.88],
    [-7.09, 1.95],
    [-8.83, 1.46],
  ];
  for (const side of [-1, 1]) {
    for (const [i, [z, w]] of panels.entries()) {
      const x = 4.36 - (i === 5 ? 0.18 : 0);
      const panel = group(shell, [side * x, 0, z]);
      panel.rotation.y = (side * Math.PI) / 2;
      for (const [layer, y, h] of [
        [0, 1.025, 1.1],
        [1, 2.26, 1.32],
        [2, 3.63, 1.35],
      ]) {
        const winW = w * 0.7,
          winH = layer === 2 ? 0.417 : 0.54;
        const hole = [winW - 0.15, winH - 0.11, winH * 0.42 - 0.047];
        mesh(
          panel,
          roundedBlock(w - 0.041, h - 0.045, 0.047, 0.104, hole, 0.018),
          (i + layer) % 5 === 1 ? powder : ochre,
          [0, y, -0.061],
        );
        port(panel, m, y, winW, winH, 50 + layer * 17 + i * 13);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            sphere(panel, m.dark, [a * w * 0.415, y + b * h * 0.411, 0.06], [0.024, 0.025, 0.017]);
        box(panel, graphite, [0, y - h * 0.449, 0.048], [w * 0.87, 0.025, 0.031]);
      }
      box(panel, m.dark, [w * 0.479, 2.4, 0.063], [0.098, 4.29, 0.105]);
      box(panel, vermilion, [w * 0.479, 2.36, 0.122], [0.036, 3.43, 0.018]);
      for (const y of [0.55, 1.73, 2.98, 4.44])
        box(panel, m.dark, [w * 0.48, y, 0.128], [0.108, 0.081, 0.053]);
    }
    for (const y of [0.46, 1.59, 2.967, 4.38]) {
      rod(shell, graphite, v(side * 4.36, y, 0.71), v(side * 4.36, y, -8.08), 0.047);
      rod(shell, m.bronze, v(side * 4.418, y - 0.056, -1.22), v(side * 4.418, y - 0.056, -7.91), 0.026);
    }
    for (let i = 0; i < 8; i++) {
      const z = 0.06 - i * 1.075;
      box(shell, powder, [side * 2.89, 4.864, z], [0.89, 0.087, 0.98]);
      box(shell, m.dark, [side * 3.02, 4.919, z], [0.33, 0.024, 0.62]);
      for (let k = 0; k < 6; k++)
        box(shell, m.rim, [side * 3.025, 4.94, z - 0.26 + k * 0.105], [0.35, 0.025, 0.027]);
    }
    box(shell, m.dark, [side * 4.384, 1.51, -6.52], [0.34, 0.53, 1.01]);
    box(shell, m.rim, [side * 4.569, 1.51, -6.52], [0.065, 0.45, 0.84]);
    for (let i = 0; i < 5; i++)
      box(shell, m.dark, [side * 4.612, 1.35 + i * 0.082, -6.52], [0.027, 0.027, 0.68]);
  }
}

function servicePlates(shell, m) {
  for (const side of [-1, 1]) {
    for (const [i, z] of [
      [0, -1.97],
      [1, -3.94],
      [2, -5.75],
      [3, -8.1],
    ]) {
      const x = side * 4.44;
      box(shell, m.dark, [x, 1.65, z], [0.14, 0.28, 0.4]);
      box(shell, m.rim, [x + side * 0.079, 1.65, z], [0.041, 0.225, 0.319]);
      for (let j = 0; j < 4; j++)
        box(shell, graphite, [x + side * 0.104, 1.574 + j * 0.049, z], [0.021, 0.013, 0.241]);
      tube(
        shell,
        [
          [x, 1.54, z],
          [x + side * 0.125, 1.43, z + 0.103],
          [x + side * 0.12, 1.37, z + 0.29],
          [x, 1.39, z + 0.47],
        ],
        0.022,
        i % 2 ? m.dark : m.bronze,
        false,
        11,
      );
    }
  }
}
function aftRig(shell, m) {
  const corners = [
    [-3.56, 0.64],
    [3.56, 0.64],
    [3.25, 4.12],
    [-3.25, 4.12],
  ];
  for (const [i, [x, y]] of corners.entries()) {
    const [b, by] = corners[(i + 1) % 4];
    const end = v(x * 0.386, 2.19 + (y - 2.19) * 0.53, -12.88);
    rod(shell, m.dark, v(x, y, -9.42), end, 0.129);
    rod(shell, m.dark, v(b, by, -9.42), end, 0.089);
    rod(shell, m.brass, v(x * 0.76, y * 0.9 + 0.24, -9.93), end.clone().add(v(0.074, 0.091, 0.05)), 0.046);
    rod(shell, graphite, v(x, y, -9.39), v(b, by, -9.39), 0.113);
    rod(shell, graphite, end, v(b * 0.386, 2.19 + (by - 2.19) * 0.53, -12.88), 0.087);
  }
  for (const x of [-2.72, 2.72]) {
    const pod = group(shell, [x, -0.77, -5.12]);
    pod.rotation.x = Math.PI / 2;
    mesh(pod, new T.CylinderGeometry(0.42, 0.42, 6.74, 24), ochre);
    for (const y of [-3.39, 3.39]) sphere(pod, ochre, [0, y, 0], [0.42, 0.28, 0.42]);
    for (const z of [-2.83, -0.89, 1.12, 2.8]) {
      mesh(pod, new T.CylinderGeometry(0.454, 0.454, 0.145, 23), graphite, [0, z, 0]);
      rod(shell, m.dark, v(x, -0.65, -5.12 + z), v(x * 1.22, 0.47, -5.17 + z + 0.37), 0.081);
    }
    for (const xx of [-0.33, 0.33]) rod(pod, m.brass, v(xx, -3.31, 0.28), v(xx, 2.97, 0.28), 0.043);
  }
}
export function makeExterior(parent, m) {
  const shell = group(parent);
  const slices = [
    section(0.72, 4.36, 2.4, 4.86, -0.39),
    section(-3.19, 4.37, 2.4, 4.86, -0.48),
    section(-6.07, 4.37, 2.4, 4.86, -0.48),
    section(-8.6, 4.37, 2.4, 4.86, -0.47),
    section(-9.66, 3.87, 2.32, 4.67, -0.44),
  ];
  const facets = slices.map((slice, k) =>
    slice.map(([x, y, z], i) => [
      i === 0 || i === 1 ? x * 1.14 : i === 4 || i === 5 ? x * 1.34 : x,
      i === 2 || i === 7 ? 4.48 : i === 3 || i === 6 ? 0.49 : y,
      k === 0 && (i === 0 || i === 1) ? -0.215 : z,
    ]),
  );
  // The flanks are separately perforated armor. A recessed pressure skin backs the ports.
  hullSurface(shell, facets, [powder, ochre, null, ochre, graphite, ochre, null, ochre]);
  box(shell, m.dark, [0, 2.48, -4.83], [8.05, 3.98, 9.55]);
  box(shell, ochre, [0, 2.37, -9.63], [7.78, 4.11, 0.23]);
  box(shell, m.dark, [0, 2.16, -9.77], [5.04, 2.79, 0.23]);
  wedge(shell, m);
  bridge(shell, m);
  decks(shell, m);
  servicePlates(shell, m);
  aftRig(shell, m);
  arrays(shell, m);
  m.batchStatic(shell);
  const tree = greenhouse(parent, m),
    clock = engines(parent, m);
  return {
    shell,
    tree,
    update(t, dt) {
      clock.value = t;
      if (parent.visible) tree.update(t, dt, false);
    },
  };
}
