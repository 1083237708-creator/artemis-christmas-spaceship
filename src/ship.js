import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  rounded,
  roundedBlock,
  canvasMap,
  instances,
  orb,
  sign,
  metal,
  luminous,
} from './geometry.js';
import { makeTree, sparkle } from './tree.js';
import { makeLivingCabin } from './living-cabin.js';
import { makeAftCabin } from './aft-cabin.js';
import { makeExterior } from './exterior.js';
import { dressDeck } from './festive-trim.js';

export const opening = { x: 0.79, y: 2.66, w: 4.92, h: 2.64, r: 0.67 };

function wearMap(bump = false) {
  return canvasMap(
    384,
    384,
    (c, w, h) => {
      const rand = random(bump ? 22 : 373);
      c.fillStyle = bump ? '#878787' : '#d8c1a5';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 135; i++) {
        const x = rand() * w,
          y = rand() * h,
          r = 6 + rand() * 62;
        const stain = c.createRadialGradient(x, y, 0, x, y, r);
        stain.addColorStop(
          0,
          bump ? (i % 2 ? '#24242430' : '#cdcdcd30') : i % 3 ? '#44322223' : '#fff0cb3c',
        );
        stain.addColorStop(1, '#66503b00');
        c.fillStyle = stain;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 19000; i++) {
        c.fillStyle = i % 2 ? (bump ? '#20202057' : '#47301c29') : bump ? '#e6e6e64a' : '#f9e1bd45';
        c.fillRect(rand() * w, rand() * h, 0.4 + rand() * (i % 9 === 0 ? 18 : 3.6), 0.4 + rand());
      }
      if (!bump) {
        c.lineWidth = 4;
        c.strokeStyle = '#2c1c1572';
        c.strokeRect(2, 2, w - 4, h - 4);
        c.strokeStyle = '#fff1ce3e';
        c.lineWidth = 1.2;
        c.strokeRect(5, 5, w - 10, h - 10);
      }
    },
    !bump,
  );
}
const brushed = wearMap(true);
const cabinFinish = wearMap();
const finish = { map: cabinFinish, bumpMap: brushed, bumpScale: 0.042 };
const hull = metal('#b79471', 0.61, 0.28, finish);
const armor = metal('#e9c79d', 0.59, 0.31, finish);
const dark = metal('#31231e', 0.46, 0.48, { bumpMap: brushed, bumpScale: 0.026 });
const rim = metal('#6e472d', 0.44, 0.59, finish);
const bronze = metal('#8c5136', 0.49, 0.51, finish);
const lightMetal = metal('#c0a68e', 0.45, 0.55, finish);
const black = metal('#190f0c', 0.54, 0.24);
const brass = metal('#c8956a', 0.43, 0.59, { bumpMap: brushed, bumpScale: 0.02 });
const warm = luminous('#f0b070', 1.65);
const softWarm = luminous('#f0b070', 0.83);
const cool = luminous('#97bdbe', 0.82);

const glassVertex = `
  varying vec3 wp; varying vec3 wn; varying vec2 aperture;
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    wn=normalize(mat3(modelMatrix)*normal); aperture=position.xy;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const glass = new T.ShaderMaterial({
  vertexShader: glassVertex,
  uniforms: {
    halfSize: { value: new T.Vector2(opening.w / 2, opening.h / 2) },
    roundness: { value: opening.r },
    dome: { value: 0 },
  },
  fragmentShader: `
    varying vec3 wp; varying vec3 wn; varying vec2 aperture;
    uniform vec2 halfSize; uniform float roundness; uniform float dome;
    float hash(vec2 n){return fract(sin(dot(n,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec3 viewDir=normalize(cameraPosition-wp+vec3(1e-5));
      float angle=pow(clamp(1.-abs(dot(viewDir,normalize(wn))),1e-5,1.),3.2);
      vec2 q=abs(aperture)-(halfSize-vec2(roundness));
      float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-roundness;
      float margin=dome>.5?1.:smoothstep(-.24,.02,edge);
      float smallScratch=pow(max(1e-5,sin(aperture.x*246.+aperture.y*91.)),20.)*
        step(.78,hash(floor(vec2(aperture.x*15.,aperture.y*22.))))*margin;
      vec3 tint=mix(vec3(.06,.19,.30),vec3(.30,.55,.75),angle+margin*.12);
      float reflection=(aperture.y+.44*aperture.x-1.52)*4.;
      float shimmer=exp(-reflection*reflection)*.043;
      float alpha=(angle*.18+margin*.18+smallScratch*.06+shimmer)+dome*.026;
      gl_FragColor=vec4(tint,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
});
const windowParts = (parent, x, y, z, w, h, r, side = false, main = false) => {
  const p = group(parent, [x, y, z]);
  if (side) p.rotation.y = Math.PI / 2;
  mesh(p, roundedBlock(w + 0.67, h + 0.67, r + 0.24, 0.24, [w, h, r], 0.07), rim, [0, 0, -0.31]);
  mesh(
    p,
    roundedBlock(w + 0.37, h + 0.42, r + 0.16, 0.095, [w - 0.035, h - 0.035, r], 0.031),
    rim,
    [0, 0, -0.365],
  );
  mesh(
    p,
    roundedBlock(w + 0.75, h + 0.71, r + 0.26, 0.22, [w + 0.05, h + 0.053, r + 0.04], 0.065),
    armor,
    [0, 0, 0.027],
  );
  mesh(
    p,
    roundedBlock(w + 0.23, h + 0.24, r + 0.1, 0.09, [w - 0.025, h - 0.026, r], 0.018),
    dark,
    [0, 0, 0.193],
  );
  const paneMat = main ? glass : glass.clone();
  if (!main) {
    paneMat.uniforms.halfSize.value.set(w / 2, h / 2);
    paneMat.uniforms.roundness.value = r;
  }
  const pane = mesh(
    p,
    new T.ShapeGeometry(rounded(new T.Shape(), w + 0.08, h + 0.08, r), 16),
    paneMat,
    [0, 0, -0.045],
  );
  pane.renderOrder = 5;
  if (main) {
    for (const s of [-1, 1]) {
      box(p, bronze, [0, s * (h / 2 + 0.21), -0.401], [w - 0.95, 0.106, 0.15]);
      box(p, s === 1 ? warm : softWarm, [0, s * (h / 2 + 0.243), -0.487], [w - 1.27, 0.012, 0.016]);
      for (let i = 0; i < 12; i++) {
        const xx = (i / 11 - 0.5) * (w - 0.9);
        mesh(p, new T.CylinderGeometry(0.029, 0.029, 0.026, 6), lightMetal, [
          xx,
          s * (h / 2 + 0.205),
          -0.5,
        ]).rotation.x = Math.PI / 2;
        mesh(p, new T.CylinderGeometry(0.026, 0.03, 0.024, 6), dark, [
          xx,
          s * (h / 2 + 0.24),
          0.263,
        ]).rotation.x = Math.PI / 2;
      }
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const yy = (i / 4 - 0.5) * (h - 0.9);
        mesh(p, new T.CylinderGeometry(0.03, 0.033, 0.027, 6), lightMetal, [
          s * (w / 2 + 0.218),
          yy,
          -0.423,
        ]).rotation.x = Math.PI / 2;
      }
  }
  return { p, pane };
};
const sockShape = new T.Shape();
sockShape.moveTo(-0.125, 0.04);
sockShape.lineTo(0.121, 0.04);
sockShape.quadraticCurveTo(0.146, -0.17, 0.124, -0.3);
sockShape.quadraticCurveTo(0.119, -0.354, -0.02, -0.45);
sockShape.quadraticCurveTo(-0.228, -0.59, -0.307, -0.472);
sockShape.quadraticCurveTo(-0.37, -0.39, -0.248, -0.328);
sockShape.lineTo(-0.114, -0.274);
sockShape.quadraticCurveTo(-0.136, -0.106, -0.125, 0.04);
const sockGeo = new T.ExtrudeGeometry(sockShape, {
  depth: 0.06,
  bevelEnabled: true,
  bevelThickness: 0.026,
  bevelSize: 0.02,
  bevelSegments: 2,
  curveSegments: 12,
});
const fabric = canvasMap(
  256,
  256,
  (c, w, h) => {
    c.fillStyle = '#957c67';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 24; j++) {
        c.strokeStyle = j % 2 ? '#f2d7c4' : '#594238';
        const x = i * 12,
          y = j * 11;
        c.beginPath();
        c.moveTo(x - 5, y);
        c.quadraticCurveTo(x, y + 13, x + 5, y);
        c.stroke();
      }
  },
  false,
);
const cuff = metal('#e4c9a0', 1, 0, { bumpMap: fabric, bumpScale: 0.045 });
function stockings(rail) {
  return [-0.59, 0, 0.59].map((x, i) => {
    const p = group(rail, [x, -0.006, -0.044]);
    p.rotation.z = [-0.16, 0.08, 0.21][i];
    mesh(
      p,
      sockGeo,
      metal(['#832c30', '#9c4c39', '#7d312d'][i], 0.97, 0, { bumpMap: fabric, bumpScale: 0.067 }),
      [0, -0.06, 0],
    );
    mesh(p, roundedBlock(0.296, 0.142, 0.038, 0.076, null, 0.025), cuff, [0, -0.052, -0.025]);
    for (let j = 0; j < 7; j++)
      sphere(
        p,
        cuff,
        [-0.091 + Math.cos((j * TAU) / 7) * 0.057, -0.305 + Math.sin((j * TAU) / 7) * 0.057, -0.036],
        [0.014, 0.014, 0.012],
      );
    sphere(p, brass, [0, 0.021, -0.021], [0.034, 0.034, 0.021]);
    return { p, rest: p.rotation.z, v: 0, angle: 0 };
  });
}
function balloons(parent) {
  const tints = ['#a1232e', '#b18144', '#b03931'];
  return [
    [-3.59, 3.49, -2.88],
    [-3.53, 2.85, -3.54],
    [3.85, 2.15, -4.29],
  ].map((pos, i) => {
    const p = group(parent, pos),
      color = metal(tints[i], 0.26, 0.6, { envMapIntensity: 1.28 });
    p.rotation.z = [-0.14, 0.19, 0.21][i];
    sphere(p, color, [0, 0, 0], [0.223, 0.295, 0.218]);
    mesh(p, new T.ConeGeometry(0.055, 0.072, 12), color, [0, -0.296, 0]);
    tube(
      p,
      [
        [0, -0.302, 0],
        [0.061, -0.47, 0.025],
        [0.03, -0.67, -0.02],
        [0.101, -0.81, 0.031],
      ],
      0.005,
      brass,
      false,
      11,
    );
    return { p, base: v(...pos), v: v(), phase: i * 2.1, kicks: 0, respawn: 0 };
  });
}
function batchStatic(root, moving = []) {
  root.updateMatrixWorld(true);
  const excluded = new Set();
  for (const part of moving) part.traverse((child) => excluded.add(child));
  const toRoot = root.matrixWorld.clone().invert(),
    batches = new Map();
  root.traverse((o) => {
    if (
      !o.isMesh || excluded.has(o) ||
      o.isInstancedMesh ||
      Array.isArray(o.material) ||
      o.material.isShaderMaterial ||
      o.material.transparent
    )
      return;
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(o);
  });
  for (const [mat, items] of batches) {
    if (items.length < 4) continue;
    const allNormals = items.every((o) => o.geometry.attributes.normal),
      allUvs = items.every((o) => o.geometry.attributes.uv);
    const geos = items.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const attr of Object.keys(g.attributes))
        if (attr !== 'position' && !(allNormals && attr === 'normal') && !(allUvs && attr === 'uv'))
          g.deleteAttribute(attr);
      return g.applyMatrix4(toRoot.clone().multiply(o.matrixWorld));
    });
    const geo = mergeGeometries(geos);
    if (geo) {
      mesh(root, geo, mat);
      items.forEach((o) => o.removeFromParent());
    }
    geos.forEach((g) => g.dispose());
  }
}

const moduleMats = ['#a88462', '#be956b', '#8a644a', '#c49b70', '#9b7656', '#d1a87d'].map((color) =>
  metal(color, 0.58, 0.31, finish),
);
const panelGlow = [softWarm, cool, luminous('#83a693', 0.59)];
const bolt = new T.CylinderGeometry(0.018, 0.019, 0.017, 6).rotateX(Math.PI / 2);
const panels = [
  [0.0, 2.5, 1.1, 1.47, 'rack'],
  [1.1, 2.5, 0.53, 0.72, 'vent'],
  [1.63, 2.5, 0.61, 0.72, 'light'],
  [2.24, 2.5, 0.78, 0.72, 'readout'],
  [1.1, 3.22, 0.9, 0.75, 'vert'],
  [2, 3.22, 1.02, 0.75, 'vent'],
  [0, 3.97, 1.16, 0.44, 'light'],
  [1.16, 3.97, 0.54, 0.44, 'light'],
  [1.7, 3.97, 1.32, 0.44, 'light'],
  [0, 1.72, 0.65, 0.78, 'readout'],
  [0.65, 1.72, 0.84, 0.78, 'vent'],
  [1.49, 1.72, 0.74, 0.78, 'light'],
  [2.23, 1.72, 0.79, 0.78, 'vert'],
  [0, 0.77, 1.19, 0.95, 'vent'],
  [1.19, 0.77, 0.85, 0.95, 'vert'],
  [2.04, 0.77, 0.98, 0.95, 'blank'],
  [0, 0.21, 0.84, 0.56, 'light'],
  [0.84, 0.21, 1.03, 0.56, 'blank'],
  [1.87, 0.21, 1.15, 0.56, 'light'],
  [0, 4.41, 0.69, 0.35, 'light'],
  [0.69, 4.41, 1.24, 0.35, 'blank'],
  [1.93, 4.41, 1.09, 0.35, 'light'],
];
function equipmentWall(parent, position, angle, scale, seed) {
  const wall = group(parent, position);
  wall.rotation.y = angle;
  wall.scale.x = scale;
  const rand = random(seed);
  panels.forEach(([u, vv, w, h, type], i) => {
    // The relief is built from separately beveled cabinets and recessed faceplates.
    const x = u + w / 2,
      y = vv + h / 2,
      z = 0.041 + rand() * 0.08;
    mesh(wall, roundedBlock(w - 0.042, h - 0.04, 0.051, 0.066, null, 0.012), dark, [x, y, 0]);
    const housing = group(wall, [x, y, z]);
    mesh(
      housing,
      roundedBlock(w - 0.084, h - 0.079, 0.047, 0.033 + rand() * 0.049, null, 0.018),
      moduleMats[(i + seed) % moduleMats.length],
      [0, 0, -0.028],
    );
    for (const a of [-1, 1])
      for (const b of [-1, 1]) mesh(housing, bolt, rim, [a * (w / 2 - 0.075), b * (h / 2 - 0.068), 0.06]);
    if (type === 'light' || type === 'vert') {
      const vertical = type === 'vert';
      const width = vertical ? 0.044 : w * (0.27 + rand() * 0.41),
        height = vertical ? h * 0.57 : 0.038;
      mesh(
        housing,
        roundedBlock(width + 0.063, height + 0.052, 0.02, 0.015, null, 0.009),
        black,
        [0, 0.015, 0.062],
      );
      mesh(
        housing,
        roundedBlock(width, height, 0.013, 0.009, null, 0.004),
        i % 3 ? warm : softWarm,
        [0, 0.015, 0.079],
      );
    } else if (type === 'vent') {
      box(housing, black, [0, -0.014, 0.065], [w * 0.6, h * 0.48, 0.035]);
      for (let row = 0; row < 6; row++)
        box(housing, dark, [0, (row - 2.5) * h * 0.069, 0.085], [w * 0.54, h * 0.027, 0.023]);
    } else if (type === 'readout') {
      box(housing, dark, [0, 0.013, 0.07], [w * 0.54, h * 0.39, 0.074]);
      box(housing, black, [0, 0.013, 0.11], [w * 0.46, h * 0.32, 0.011]);
      for (let col = 0; col < 7; col++) {
        box(
          housing,
          panelGlow[(col + i) % 3],
          [(col - 3) * w * 0.055, (rand() - 0.3) * h * 0.15, 0.12],
          [w * 0.024, h * 0.04, 0.006],
        );
      }
    } else if (type === 'rack') {
      box(housing, brass, [0, 0, 0.058], [w * 0.81, h * 0.85, 0.056]);
      box(housing, black, [0, 0, 0.094], [w * 0.75, h * 0.8, 0.05]);
      for (let a = 0; a < 8; a++)
        for (let b = 0; b < 5; b++) {
          box(
            housing,
            rand() > 0.28 ? panelGlow[(a + b) % 3] : rim,
            [w * (0.023 * (a - 3.5)), 0.47 - b * 0.053, 0.127],
            [0.025, 0.017, 0.009],
          );
        }
      for (let a = 0; a < 4; a++) {
        const x = (a - 1.5) * w * 0.153;
        box(housing, dark, [x, -0.139, 0.123], [0.022, 0.54, 0.025]);
        box(housing, lightMetal, [x, -0.36 + rand() * 0.41, 0.145], [w * 0.1, 0.052, 0.04]);
      }
      for (let a = 0; a < 5; a++)
        box(housing, a === 4 ? softWarm : hull, [(a - 2) * w * 0.11, -0.49, 0.14], [0.067, 0.044, 0.025]);
    } else {
      box(housing, rim, [0, -h * 0.22, 0.064], [w * 0.61, 0.022, 0.015]);
      box(housing, dark, [0, -h * 0.26, 0.064], [w * 0.54, 0.011, 0.016]);
    }
  });
}
function deck(shell) {
  const tiles = ['#191511', '#201914', '#191614', '#251c17'].map((c) =>
    metal(c, 0.32, 0.65, { bumpMap: brushed, bumpScale: 0.019, envMapIntensity: 0.6 }),
  );
  box(shell, black, [0, -0.1, -4.12], [8.27, 0.18, 8.31]);
  for (let z = 0; z < 8; z++)
    for (let x = 0; x < 8; x++) {
      box(
        shell,
        tiles[(x * 7 + z * 13 + x * z) % 4],
        [x * 1.025 - 3.588, -0.015, -0.517 - z * 1.026],
        [1.012, 0.03, 1.012],
      );
    }
  for (const x of [-1.64, 0.25, 2.14]) {
    box(shell, dark, [x, 0.007, -1.63], [1.84, 0.012, 0.265]);
    for (let j = 0; j < 31; j++)
      box(shell, tiles[3], [x - 0.87 + j * 0.058, 0.017, -1.63], [0.027, 0.011, 0.222]);
  }
  return tiles;
}
function ceiling(shell) {
  box(shell, dark, [0, 4.88, -4.11], [8.35, 0.17, 8.3]);
  for (let j = 0; j < 6; j++) {
    const z = -0.675 - j * 1.37;
    for (let i = 0; i < 4; i++) {
      box(shell, i % 2 ? hull : armor, [i * 2.04 - 3.06, 4.758, z], [2.018, 0.093, 1.328]);
      const cut = i % 2 ? 0.41 : -0.43;
      box(shell, rim, [i * 2.04 - 3.06 + cut, 4.703, z - 0.33], [1.01, 0.018, 0.025]);
    }
    if (j % 2 === 0) {
      box(shell, dark, [0, 4.588, z - 0.55], [8.27, 0.21, 0.335]);
      box(shell, bronze, [0, 4.476, z - 0.55], [8.03, 0.023, 0.125]);
      box(shell, softWarm, [0, 4.459, z - 0.57], [7.61, 0.018, 0.031]);
    }
  }
  for (const x of [-3.44, 3.49]) {
    box(shell, dark, [x, 4.5, -4.11], [0.46, 0.3, 8.23]);
    box(shell, softWarm, [x, 4.34, -4.11], [0.032, 0.015, 7.75]);
  }
  for (const [x, z] of [
    [1.04, -2.03],
    [-0.88, -4.68],
    [1.15, -6.98],
  ]) {
    box(shell, rim, [x, 4.679, z], [0.93, 0.064, 0.44]);
    box(shell, luminous('#efb882', 0.89), [x, 4.639, z], [0.81, 0.027, 0.35]);
  }
}
function viewportPanel(window) {
  const p = window.p;
  for (const [i, x] of [
    [0, -0.33],
    [1, 0.32],
  ]) {
    box(p, black, [x, 1.684, -0.239], [0.53, 0.167, 0.12]);
    const read = sign(
      p,
      [i === 0 ? 'ALT  412' : 'ORB  024'],
      [x, 1.687, -0.304],
      [0.41, 0.102],
      '#93b4ad',
      '#111c1a',
    );
    read.rotation.y = Math.PI;
  }
  for (const side of [-1, 1]) box(p, warm, [side * 1.51, 1.675, -0.313], [1.48, 0.026, 0.017]);
  const beads = [];
  const line = [];
  for (let i = 0; i <= 32; i++) {
    const x = (i / 32 - 0.5) * 4.39,
      y = 1.561 - 0.018 * Math.cos(i * 0.59);
    const p = v(x, y, -0.475);
    line.push(p);
    beads.push({ p, q: new T.Quaternion(), s: v(0.015, 0.016, 0.014) });
  }
  tube(p, line, 0.006, black, false, 48);
  instances(p, orb, warm, beads);
  for (let i = 0; i < 3; i++) {
    const x = -2.9 - i * 0.105,
      y = 1.67 + i * 0.1,
      z = -0.44 + i * 0.071;
    tube(
      p,
      [
        [0.73, y, z],
        [-2.62 - i * 0.083, y, z],
        [x, y - 0.16, z],
        [x, 1.14, z],
        [x, -1.04, z],
      ],
      0.036,
      i % 2 ? brass : bronze,
      false,
      23,
    );
    for (const h of [-0.82, 0.57, 1.14]) box(p, dark, [x, h, z], [0.122, 0.083, 0.099]);
    for (const xx of [-1.78, 0.41]) box(p, dark, [xx, y, z], [0.079, 0.091, 0.094]);
  }
}
export function makeShip(scene) {
  const ship = group(scene),
    body = group(ship),
    cabin = group(ship),
    exterior = group(ship);
  const common = { hull, armor, dark, rim, bronze, lightMetal, brass, warm, softWarm, cool, black };
  const shell = group(cabin);
  const tiles = deck(shell);
  ceiling(shell);
  box(shell, hull, [0, 2.43, -8.37], [8.32, 4.98, 0.17]);
  for (const side of [-1, 1]) {
    box(shell, rim, [side * 4.16, 2.43, -4.13], [0.2, 4.9, 8.35]);
    for (let j = 0; j < 7; j++) {
      box(
        shell,
        side > 0 ? moduleMats[(j + 2) % 4] : hull,
        [side * 4.035, 2.42, -0.61 - j * 1.18],
        [0.1, 4.78, 1.157],
      );
      box(shell, bronze, [side * 3.975, 0.265, -0.61 - j * 1.18], [0.082, 0.42, 1.155]);
    }
  }
  equipmentWall(shell, [3.944, 0, -1.61], -Math.PI / 2, 0.42, 3);
  equipmentWall(shell, [-3.997, 0, -0.09], Math.PI / 2, 1.04, 5);
  equipmentWall(shell, [-3.997, 0, -3.23], Math.PI / 2, 1.03, 7);
  equipmentWall(shell, [-3.997, 0, -6.34], Math.PI / 2, 0.64, 4);
  for (const side of [-1, 1]) {
    box(shell, dark, [side * 2.65, 4.18, -8.202], [2.37, 0.56, 0.17]);
    box(shell, bronze, [side * 2.65, 3.879, -8.089], [2.39, 0.046, 0.025]);
    box(shell, softWarm, [side * 2.65, 4.09, -8.104], [1.83, 0.025, 0.034]);
    box(shell, rim, [side * 3.914, 2.04, -8.159], [0.185, 3.83, 0.117]);
  }

  const front = new T.Shape();
  rounded(front, 8.72, 5.48, 0.28);
  const hole = rounded(new T.Path(), opening.w, opening.h, opening.r);
  const aperture = new T.Path();
  hole
    .getPoints(16)
    .forEach(({ x, y }, i) => aperture[i ? 'lineTo' : 'moveTo'](x + opening.x, y + opening.y - 2.38));
  aperture.closePath();
  front.holes.push(aperture);
  mesh(
    body,
    new T.ExtrudeGeometry(front, { depth: 0.24, bevelEnabled: false, curveSegments: 12 }),
    hull,
    [0, 2.38, -0.15],
  );
  const mainWindow = windowParts(
    body,
    opening.x,
    opening.y,
    0,
    opening.w,
    opening.h,
    opening.r,
    false,
    true,
  );
  viewportPanel(mainWindow);
  equipmentWall(shell, [-1.85, 0, -0.185], Math.PI, 0.73, 2);
  equipmentWall(shell, [4.145, 0, -0.185], Math.PI, 0.204, 5);
  batchStatic(shell);
  shell.traverse((part) => {
    if (part.isMesh && tiles.includes(part.material)) part.receiveShadow = true;
  });
  const trim = dressDeck(cabin);

  const details = makeLivingCabin(group(cabin), common);
  batchStatic(details.fixed);
  const aft = makeAftCabin(group(cabin), common, batchStatic);
  const socks = stockings(details.rail);
  const floaters = balloons(cabin);
  const tree = makeTree(cabin, [-1.63, 0.003, -1.94], 0.871);
  const outer = makeExterior(exterior, { ...common, batchStatic });
  batchStatic(body);
  const lights = group(cabin);
  for (const [color, intensity, range, position] of [
    ['#ffc083', 13.8, 4.75, [2.43, 2.03, -1.36]],
    ['#ffbe7c', 9.4, 3.15, [-2.75, 1.74, -2.54]],
  ]) {
    const light = new T.PointLight(color, intensity, range, 2);
    light.position.set(...position);
    light.layers.enable(1);
    lights.add(light);
  }
  const key = new T.SpotLight('#ffbd7d', 36, 7.4, 0.76, 0.63, 2);
  key.position.set(0.30, 3.84, -4.95);
  key.target.position.set(-0.54, 0.25, -2.94);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.34;
  key.shadow.camera.far = 7.4;
  key.shadow.focus = 0.91;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.022;
  key.layers.enable(1);
  lights.add(key, key.target);
  const earthshine = new T.PointLight('#6cb8ff', 7.4, 5.15, 2);
  earthshine.position.set(1.07, 2.62, -0.48);
  earthshine.layers.enable(1);
  lights.add(earthshine);
  const coolEdge = new T.SpotLight('#6cb8ff', 6.2, 3.95, 0.67, 0.78, 2);
  coolEdge.position.set(1.67, 1.86, -0.93);
  coolEdge.target.position.set(2.1, 0.72, -2.92);
  lights.add(coolEdge, coolEdge.target);
  shell.traverse((part) => {
    if (part.isMesh && (part.material === softWarm || part.material === warm)) part.layers.enable(1);
  });
  details.fixed.traverse((part) => {
    if (part.isMesh && (part.material === softWarm || part.material === warm)) part.layers.enable(1);
  });
  const highlight = sparkle(mainWindow.p, [1.69, 1.1, -0.27], 0.63, 0, '#dccab9');
  const sun = new T.DirectionalLight('#ffe1b6', 2.7);
  sun.position.set(8, 13, 7);
  exterior.add(sun);
  const bounce = new T.DirectionalLight('#b4b4a6', 0.58);
  bounce.position.set(-9, 0.5, -7);
  exterior.add(bounce);
  const ambient = new T.HemisphereLight('#f5c796', '#71432c', 0.244);
  ambient.layers.enable(1);
  cabin.add(ambient);
  return {
    ship,
    body,
    cabin,
    exterior,
    exteriorShell: outer.shell,
    mainWindow,
    tree,
    trim,
    lighting: { key, earthshine, ambient },
    details,
    aft,
    socks,
    floaters,
    greenhouseTree: outer.tree,
    update(t, dt, zero, cross, bellImpact) {
      tree.update(t, dt, zero, bellImpact);
      outer.update(t, dt);
      details.update(t, dt);
      aft.update(dt);
      const scan = Math.exp(-((cross * 0.82) ** 2));
      earthshine.intensity = 7.4 + scan * 2.1;
      key.intensity = 36 + Math.sin(t * 0.89) * 1.45;
      highlight.material.opacity = scan * 0.22;
      for (const s of socks) {
        s.v += (-49 * s.angle - 6 * s.v) * dt;
        s.angle += s.v * dt;
        s.p.rotation.z = s.rest + s.angle + (zero ? 0.08 * Math.sin(t * 2 + s.rest * 5) : 0);
      }
      for (const b of floaters) {
        if (!b.p.visible && t > b.respawn) {
          b.p.visible = true;
          b.kicks = 0;
          b.p.position.copy(b.base);
          b.v.set(0, 0, 0);
        }
        b.p.position.addScaledVector(b.v, dt);
        b.v.addScaledVector(
          v(b.base.x, b.base.y + (zero ? 0.26 : 0), b.base.z).sub(b.p.position),
          dt * 1.4,
        );
        b.v.multiplyScalar(Math.exp(-dt * 0.81));
        b.p.rotation.z = Math.sin(t * 0.9 + b.phase) * (0.096 + Math.abs(b.v.x) * 0.21);
        b.p.position.y += Math.cos(t * 1.4 + b.phase) * dt * 0.075;
      }
    },
  };
}
