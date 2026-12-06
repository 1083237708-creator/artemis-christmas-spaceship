import * as T from 'three';
import {
  TAU,
  v,
  random,
  mesh,
  box,
  group,
  sphere,
  metal,
  canvasMap,
  roundedBlock,
  orb,
} from './geometry.js';
import { makeGiftBurst, makeGiftSplat } from './splats.js';
import { makeDoll } from './dolls.js';
import { makeHearts } from './hearts.js';
import { sparkle } from './tree.js';

const plateName = {
  woobles: '毛线企鹅与圣诞树',
  blue_coat: '蓝大衣小胖',
  bear_torch: '火把熊娃',
  orange_elf: '橙色灯泡精灵',
  icecream: '冰淇淋樱桃娃',
  clown_lamb: '小丑帽小羊',
};
const specs = [
  {
    kind: 'woobles',
    at: [-0.88, 0.003, -2.86],
    heading: Math.PI + 0.14,
    poseTilt: 0.0,
    posePitch: 0.0,
    sway: 0.008,
    size: [0.89, 0.63, 0.74],
    span: 1.45,
    turn: -0.46,
    palette: ['#962f3a', '#ecc377', '#f5dba6'],
    pattern: 1,
  },
  {
    kind: 'blue_coat',
    at: [-1.79, 0.003, -3.54],
    heading: Math.PI - 0.44,
    poseTilt: 0.075,
    posePitch: 0.04,
    sway: 0.036,
    size: [0.73, 0.52, 0.65],
    span: 0.91,
    turn: 0.58,
    palette: ['#285943', '#e5bd77', '#f2e2b9'],
    pattern: 0,
  },
  {
    kind: 'bear_torch',
    at: [0.54, 0.003, -2.48],
    heading: Math.PI + 0.36,
    poseTilt: -0.068,
    posePitch: -0.03,
    sway: 0.032,
    glow: { center: [0.279, 0.572, 0.152], radius: [0.105, 0.101, 0.12] },
    size: [0.68, 0.5, 0.59],
    span: 1.05,
    turn: -0.34,
    palette: ['#38627b', '#d3e0dd', '#e5d7b8'],
    pattern: 2,
  },
  {
    kind: 'orange_elf',
    at: [-2.42, 0.003, -4.56],
    heading: Math.PI - 0.56,
    poseTilt: -0.095,
    posePitch: 0.05,
    sway: 0.048,
    glow: { center: [0.244, 1.015, -0.011], radius: [0.060, 0.083, 0.075] },
    size: [0.57, 0.28, 0.51],
    span: 0.94,
    turn: 0.68,
    palette: ['#8d4871', '#dcb3ba', '#ffdcc7'],
    pattern: 2,
  },
  {
    kind: 'icecream',
    at: [-0.21, 0.003, -4.28],
    heading: Math.PI - 0.26,
    poseTilt: 0.062,
    posePitch: 0.035,
    sway: 0.028,
    size: [0.53, 0.36, 0.49],
    span: 0.88,
    turn: -0.54,
    palette: ['#5c4e78', '#cfab7c', '#e9dbff'],
    pattern: 2,
  },
  {
    kind: 'clown_lamb',
    at: [1.06, 0.003, -4.18],
    heading: Math.PI + 0.42,
    poseTilt: -0.085,
    posePitch: -0.04,
    sway: 0.044,
    size: [0.49, 0.47, 0.48],
    span: 0.86,
    turn: 0.44,
    palette: ['#af763b', '#6d2837', '#f3d8a4'],
    pattern: 0,
  },
];
const { clamp, damp } = T.MathUtils;
const beadsPerGift = 6;
const sockBeadStart = specs.length * beadsPerGift;
const colors = ['#d93146', '#e6944f', '#f7d38a', '#359478', '#6badcf', '#eca1b0', '#806ac6'];
const candyMats = colors.map(
  (color) =>
    new T.MeshPhysicalMaterial({
      color,
      roughness: 0.27,
      metalness: 0.26,
      clearcoat: 1,
      envMapIntensity: 1.08,
    }),
);
const hardCandy = new T.IcosahedronGeometry(1, 1);
const wrapCache = new Map();
function wrapping(palette, pattern) {
  const code = palette.join() + pattern;
  if (wrapCache.has(code)) return wrapCache.get(code);
  const rand = random(22 + pattern);
  const map = canvasMap(256, 256, (c, w, h) => {
    c.fillStyle = palette[0];
    c.fillRect(0, 0, w, h);
    if (pattern === 2) {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 9; i++) {
          c.save();
          c.translate(i * 36 + (j % 2) * 18, j * 35);
          c.rotate((j * 7 + i) * 0.37);
          c.strokeStyle = palette[2] + 'a8';
          c.lineWidth = 1.0;
          for (let ray = 0; ray < 6; ray++) {
            c.rotate(TAU / 6);
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(8, 0);
            c.moveTo(4, 0);
            c.lineTo(6, -3);
            c.moveTo(4, 0);
            c.lineTo(6, 3);
            c.stroke();
          }
          c.restore();
        }
    } else {
      c.fillStyle = pattern === 1 ? '#29131755' : '#16292369';
      for (let i = 0; i < 4; i++) {
        c.fillRect(i * 64 + 11, 0, 17, h);
        c.fillRect(0, i * 64 + 11, w, 17);
      }
      c.fillStyle = palette[2] + '5b';
      for (let i = 0; i < 8; i++) {
        c.fillRect(i * 32 + 3, 0, 1, h);
        c.fillRect(0, i * 32 + 3, w, 1);
        c.fillRect(i * 32 + 6, 0, 1, h);
        c.fillRect(0, i * 32 + 6, w, 1);
      }
    }
    for (let i = 0; i < 5400; i++) {
      c.fillStyle = i % 2 ? '#fff1c127' : '#2d171424';
      c.fillRect(rand() * w, rand() * h, 2, 1);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const mat = metal('#ffffff', 0.65, 0.12, { map });
  wrapCache.set(code, mat);
  return mat;
}
function bow(parent, metalMat, y, width) {
  for (const side of [-1, 1]) {
    const loop = new T.CatmullRomCurve3([
      v(0, y, 0),
      v(side * 0.12 * width, y + 0.145 * width, 0.012),
      v(side * 0.36 * width, y + 0.195 * width, 0.026),
      v(side * 0.42 * width, y + 0.1 * width, 0.013),
      v(side * 0.33 * width, y + 0.046 * width, -0.009),
      v(0, y, -0.014),
    ]);
    const tail = new T.CatmullRomCurve3([
      v(0, y, 0),
      v(side * 0.092 * width, y + 0.026, -0.092),
      v(side * 0.154 * width, y - 0.01, -0.2),
      v(side * 0.25 * width, y - 0.061, -0.27),
    ]);
    for (const curve of [loop, tail]) {
      const coords = [],
        idx = [],
        slices = 22;
      for (let j = 0; j <= slices; j++) {
        const t = j / slices,
          p = curve.getPointAt(t),
          w = 0.048 * width * (0.5 + 0.5 * Math.sin(Math.PI * t));
        const tilt = 0.48 * Math.sin(t * 10 + side);
        for (const [u, d] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          coords.push(p.x, p.y + u * w * tilt + d * 0.012 * width, p.z + u * w);
        }
        if (j === 0) continue;
        const a = (j - 1) * 4,
          b = j * 4;
        for (const [c, d] of [
          [0, 1],
          [1, 3],
          [3, 2],
          [2, 0],
        ])
          idx.push(a + c, b + c, b + d, a + c, b + d, a + d);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      mesh(parent, g, metalMat);
    }
  }
  sphere(parent, metalMat, [0, y - 0.013, 0], [0.072 * width, 0.049 * width, 0.063 * width]);
}
function cartonGeometry(w, h, d, r, bevel) {
  const g = roundedBlock(w, h, r, d, null, bevel),
    pos = g.attributes.position,
    norm = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i)),
      ny = Math.abs(norm.getY(i)),
      nz = Math.abs(norm.getZ(i));
    if (nz >= nx && nz >= ny) uv.setXY(i, 0.5 + x / w, 0.5 + y / w);
    else if (ny >= nx) uv.setXY(i, 0.5 + x / w, z / w);
    else uv.setXY(i, z / w, 0.5 + y / w);
  }
  return g;
}
function parcel(parent, position, size, turn, palette, pattern) {
  const [w, h, d] = size;
  const root = group(parent, position);
  const p = group(root);
  root.rotation.y = turn;
  const paper = wrapping(palette, pattern);
  const satin = metal(palette[1], 0.32, 0.47, { side: T.DoubleSide });
  const seam = metal(palette[0], 0.73, 0.15);
  mesh(p, cartonGeometry(w - 0.054, h * 0.84, d - 0.059, 0.035, 0.029), paper, [
    0,
    h * 0.425,
    -d / 2 + 0.03,
  ]);
  mesh(p, cartonGeometry(w - 0.035, h * 0.17, d - 0.034, 0.024, 0.026), paper, [
    0,
    h * 0.911,
    -d / 2 + 0.017,
  ]);
  box(p, seam, [0, h * 0.829, 0], [w + 0.002, 0.018, d + 0.004]);
  const ribbonW = w * 0.125;
  box(p, satin, [0, h / 2, 0], [ribbonW, h + 0.021, d + 0.025]);
  box(p, satin, [0, h / 2, 0], [w + 0.039, h + 0.022, ribbonW]);
  bow(p, satin, h + 0.075, w);
  root.updateWorldMatrix(true, true);
  const bottom = new T.Box3().setFromObject(p).min.y;
  p.position.y = root.position.y - bottom;
  return root;
}
function makeBeadField(scene) {
  const rand = random(73812),
    pool = [];
  for (let i = 0; i < sockBeadStart + 27; i++) {
    const m = mesh(scene, i % 4 === 1 ? hardCandy : orb, candyMats[i % candyMats.length]);
    m.visible = false;
    pool.push({
      m,
      vel: v(),
      r: 0,
      spin: v(),
      phase: rand() * TAU,
      floor: false,
      bounces: 0,
      floatingFrom: null,
    });
  }
  const clear = (start, count) => {
    for (let i = start; i < start + count; i++) {
      pool[i].m.visible = false;
      pool[i].floor = false;
    }
  };
  return {
    clear,
    all: pool,
    burst(origin, count, start, small = false) {
      for (let i = 0; i < count; i++) {
        const b = pool[start + i];
        const fromDesk = origin.y > 0.9 && !small;
        const a = fromDesk ? -0.26 + (rand() - 0.5) * 0.85 : (i / count) * TAU + rand() * 0.45;
        const power = fromDesk ? 2.1 + rand() * 0.8 : (small ? 0.3 : 0.68) + rand() * (small ? 1.02 : 1.99);
        b.r = (small ? 0.036 : 0.074) + rand() * (small ? 0.027 : 0.054);
        b.m.scale.set(b.r, b.r * (0.84 + rand() * 0.3), b.r);
        b.m.position.copy(origin).add(v(Math.cos(a) * 0.28, 0.2 + rand() * 0.28, Math.sin(a) * 0.22));
        b.m.rotation.set(rand(), rand(), rand());
        b.m.visible = true;
        b.vel.set(
          Math.cos(a) * power,
          fromDesk ? 2.1 + rand() * 0.89 : (small ? 0.61 : 1.26) + rand() * (small ? 1.72 : 2.18),
          Math.sin(a) * power,
        );
        b.spin.set(rand() * 0.9, rand() * 5, rand() * 6);
        b.floor = false;
        b.bounces = 0;
        b.floatingFrom = null;
      }
    },
    update(dt, t, zero) {
      for (const b of pool) {
        if (!b.m.visible) continue;
        const { position: p, rotation: r } = b.m;
        let ground = b.r;
        const overDesk = p.x >= -3.69 && p.x <= -2.51 && p.z >= -3.41 && p.z <= -0.79;
        const overSill = p.x >= -3.05 && p.x <= 3.77 && p.z >= -1.15 && p.z <= -0.38;
        if (overDesk && p.y >= 1.111 + b.r - Math.abs(b.vel.y * dt) - 0.005) ground += 1.111;
        if (overSill && p.y >= 1.165 + b.r - Math.abs(b.vel.y * dt) - 0.005) ground += 1.165;
        if (zero) {
          b.floatingFrom ??= p.clone();
          const anchor = b.floatingFrom;
          const height =
            anchor.y + 0.68 + 0.15 * Math.sin(b.phase) + 0.11 * Math.sin(t * 1.5 + b.phase * 1.6);
          b.vel.y += (height - p.y) * 6.2 * dt;
          b.vel.x += ((anchor.x - p.x) * 2 + Math.sin(t * 1.4 + b.phase) * 0.16) * dt;
          b.vel.z += ((anchor.z - p.z) * 2 + Math.cos(t + b.phase) * 0.17) * dt;
          b.vel.multiplyScalar(Math.exp(-dt * 3.3));
          b.floor = false;
        } else {
          b.floatingFrom = null;
          if (!b.floor) {
            b.vel.y -= dt * 8.8;
            b.vel.x *= Math.exp(-dt * 0.2);
            b.vel.z *= Math.exp(-dt * 0.2);
          }
        }
        if (!b.floor) p.addScaledVector(b.vel, dt);
        if (p.y < ground) {
          p.y = ground;
          if (!zero && b.vel.y < 0) {
            b.bounces++;
            b.vel.y *= -0.53;
            b.vel.x *= 0.65;
            b.vel.z *= 0.65;
            if (b.vel.y < 0.22) {
              b.vel.set(0, 0, 0);
              b.floor = true;
            }
          } else b.vel.y = Math.max(0, b.vel.y);
        }
        if (p.y > 4.58) {
          p.y = 4.58;
          b.vel.y = Math.min(0, b.vel.y * -0.56);
        }
        if (p.x < -3.84 || p.x > 3.84) {
          p.x = clamp(p.x, -3.84, 3.84);
          b.vel.x *= -0.62;
        }
        if (p.z < -7.66 || p.z > -0.2) {
          p.z = clamp(p.z, -7.66, -0.2);
          b.vel.z *= -0.62;
        }
        if (!b.floor) {
          const rate = zero ? 0.35 : clamp(b.vel.length(), 0.05, 1.2);
          r.x += dt * b.spin.x * rate;
          r.y += dt * b.spin.y * rate;
          r.z += dt * b.spin.z * rate;
        }
      }
    },
  };
}
function makeSparks(scene) {
  const capacity = 248,
    rand = random(1294),
    sparks = [],
    positions = new Float32Array(capacity * 3),
    shades = new Float32Array(capacity * 3),
    radii = new Float32Array(capacity);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('shade', new T.BufferAttribute(shades, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('radius', new T.BufferAttribute(radii, 1).setUsage(T.DynamicDrawUsage));
  const mat = new T.ShaderMaterial({
    uniforms: { pixel: { value: 640 } },
    vertexShader: `attribute vec3 shade;attribute float radius;uniform float pixel;varying vec3 tint;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*pixel/max(.1,-p.z),0.,34.);tint=shade;}`,
    fragmentShader: `varying vec3 tint;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float soft=exp(-d*d*7.)*(1.-smoothstep(.68,1.,d));gl_FragColor=vec4(tint*1.65,soft);}`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const dots = new T.Points(geo, mat);
  dots.frustumCulled = false;
  scene.add(dots);
  dots.visible = false;
  let id = 0;
  for (let i = 0; i < capacity; i++)
    sparks.push({ p: v(), speed: v(), tone: new T.Color(), time: 0, life: 0, size: 0, secondary: false });
  let secondaryCount = 0;
  return {
    get secondaryCount() { return secondaryCount; },
    resize(height) {
      mat.uniforms.pixel.value = height;
    },
    clear() {
      sparks.forEach((s) => (s.time = 0));
      dots.visible = false;
      secondaryCount = 0;
    },
    burst(origin, count, palette, energy, secondary = false) {
      for (let i = 0; i < count; i++) {
        const s = sparks[id++ % capacity],
          a = rand() * TAU,
          b = rand() * 2 - 1,
          m = Math.sqrt(1 - b * b),
          force = energy * (0.36 + rand() * 0.78);
        s.p.copy(origin);
        s.life = s.time = secondary ? 0.48 + rand() * 0.49 : 0.44 + rand() * 0.76;
        s.size = secondary ? 0.051 + rand() * 0.039 : 0.02 + rand() * 0.035;
        s.secondary = secondary;
        const rise = secondary ? Math.abs(b) * force * 0.84 + 0.67 : b * force + 0.57;
        s.speed.set(Math.cos(a) * m * force, rise, Math.sin(a) * m * force);
        s.tone.set(palette[i % palette.length]);
        if (secondary) s.tone.multiplyScalar(1.58);
      }
    },
    update(dt, zero) {
      let active = 0;
      secondaryCount = 0;
      for (const s of sparks) {
        if (s.time <= 0) continue;
        s.time -= dt;
        if (s.time <= 0) continue;
        if (s.secondary) secondaryCount++;
        s.p.addScaledVector(s.speed, dt);
        s.speed.y -= dt * (zero ? 0.24 : 1.8);
        s.speed.multiplyScalar(Math.exp(-dt * 1.16));
        const a = Math.max(0, s.time / s.life),
          i = active++;
        s.p.toArray(positions, i * 3);
        shades[i * 3] = s.tone.r * a;
        shades[i * 3 + 1] = s.tone.g * a;
        shades[i * 3 + 2] = s.tone.b * a;
        radii[i] = s.size * (0.48 + 0.52 * a);
      }
      dots.visible = active > 0;
      geo.setDrawRange(0, active);
      if (active) {
        geo.attributes.position.needsUpdate = true;
        geo.attributes.shade.needsUpdate = true;
        geo.attributes.radius.needsUpdate = true;
      }
    },
  };
}
function shadowMap() {
  return canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, '#100707db');
    g.addColorStop(0.52, '#140a0869');
    g.addColorStop(1, '#120a0800');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
function contact(scene, map, x, z, w, d, opacity = 0.9) {
  const m = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const part = mesh(scene, new T.PlaneGeometry(w, d), m, [x, 0.036, z]);
  part.rotateX(-Math.PI / 2);
  return part;
}
export async function makeGifts(scene) {
  const mobile = matchMedia('(pointer:coarse)').matches;
  const shadows = shadowMap();
  const beads = makeBeadField(scene);
  const sparks = makeSparks(scene);
  const hearts = makeHearts(scene);
  contact(scene, shadows, -1.63, -1.94, 3.04, 2.89, 0.83);
  const pending = specs.map(async (spec, index) => {
    const base = v(...spec.at);
    const actor = group(scene, spec.at),
      deathRoot = group(scene, spec.at);
    const wrapped = parcel(scene, spec.at, spec.size, spec.turn, spec.palette, spec.pattern);
    wrapped.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = true;
      part.receiveShadow = true;
      part.layers.enable(1);
    });
    const pos = [spec.at[0], spec.at[1] + 0.43, spec.at[2]];
    const glint = sparkle(scene, pos, 1.94, 0);
    const shade = contact(scene, shadows, base.x, base.z, spec.size[0] * 1.68, spec.size[2] * 1.63);
    shade.position.y = base.y + 0.004;
    const [burst, reveal] = await Promise.all([
      makeGiftBurst(deathRoot, spec.size, spec.palette, 60 + index * 6, mobile),
      spec.kind === 'woobles' ? makeGiftSplat(actor, spec.span) : makeDoll(actor, spec),
    ]);
    return {
      spec,
      base,
      wrapped,
      actor,
      deathRoot,
      burst,
      reveal,
      glint,
      shade,
      start: -1000,
      fired: false,
      height: 0,
      spin: 0,
    };
  });
  const gifts = await Promise.all(pending);
  const impulse = v();
  let lastPop = null;
  const api = {
    gifts,

    beads,
    sparks,
    hearts,
    get lastPop() { return lastPop; },
    popBead(index, t) {
      const hit = beads.all[index];
      if (!hit?.m.visible) return false;
      hit.m.visible = false;
      hit.floor = false;
      const origin = hit.m.position;
      let neighbors = 0;
      for (const bead of beads.all) {
        if (!bead.m.visible) continue;
        impulse.subVectors(bead.m.position, origin);
        const distance = impulse.length();
        if (distance > 0.78) continue;
        const wave = 1 - distance / 0.78;
        impulse.y = 0;
        if (distance > 0.001) bead.vel.addScaledVector(impulse.normalize(), 1.47 * wave);
        bead.vel.y = Math.max(bead.vel.y, 0.43 + 1.43 * wave);
        bead.floor = false;
        neighbors++;
      }
      sparks.burst(origin.clone().add(v(0, hit.r * 0.55, 0)), 34,
        [colors[index % colors.length], colors[(index + 3) % colors.length], '#ffe7bf', '#fff1d4'], 1.76, true);
      hearts.bead(origin.clone().add(v(0, hit.r * 0.55, 0)), t);
      lastPop = { index, neighbors, time: t };
      return true;
    },
    popMini(point) {
      sparks.burst(point, 38, ['#ffbf69', '#ffe9b2', '#f2a34f', '#fff3cf'], 1.16, true);
    },
    open(i, t) {
      const g = gifts[i];
      if (g.fired) return false;
      const next = g.wrapped.position;
      g.deathRoot.position.copy(next);
      g.deathRoot.rotation.copy(g.wrapped.rotation);
      g.glint.position.copy(next).y += 0.49;
      beads.burst(next, beadsPerGift - (i % 2), i * beadsPerGift);
      const origin = next.clone().add(v(0, g.spec.size[1] * 0.76, 0));
      sparks.burst(origin, 44, [...g.spec.palette, '#fff1c8', '#de763b'], 2.31);
      hearts.gift(origin, t, i);
      g.actor.position.copy(next);
      g.fired = true;
      g.start = t;
      g.wrapped.visible = false;
      return true;
    },
    reset() {
      lastPop = null;
      gifts.forEach((g, i) => {
        g.fired = false;
        g.start = -1000;
        g.wrapped.visible = true;
        g.height = 0;
        g.spin = 0;
        g.wrapped.position.copy(g.base);
        g.wrapped.rotation.set(0, g.spec.turn, 0);
        g.actor.position.copy(g.base);
        g.actor.rotation.set(0, 0, 0);
        g.glint.material.opacity = 0;
        g.burst.update(-1, false);
        g.reveal.update(-1, false);
        beads.clear(i * beadsPerGift, beadsPerGift);
      });
      beads.clear(sockBeadStart, 27);
      sparks.clear();
      hearts.clear();
    },
    kickSock(i, s) {
      s.v += (i === 1 ? -1 : 1) * 5.4;
      const pos = s.p.getWorldPosition(v()).add(v(-0.1, -0.32, -0.19));
      beads.burst(pos, 8, sockBeadStart + i * 9, true);
      sparks.burst(pos, 13, ['#ffe8b7', '#ed947c', '#bcf8cd'], 0.78);
    },
    kickBalloon(b, t) {
      b.kicks++;
      if (b.kicks >= 2) {
        b.p.visible = false;
        b.respawn = t + 7;
        sparks.burst(b.p.position, 48, ['#ffe3a5', '#fac77b', '#f78079'], 1.62);
      } else b.v.add(v(Math.sin(b.phase + 1) * 1.85, 0.64, -0.93));
    },
    update(t, dt, zero, wire, outside, camera) {
      gifts.forEach((g, i) => {
        const { base, wrapped, actor, shade, burst, reveal } = g;
        const elapsed = t - g.start;
        const floating = 0.69 + 0.14 * Math.sin(t * 1.45 + i * 1.5);
        g.height = damp(g.height, zero ? floating : 0, 3.5, dt);
        if (!zero && g.height < 0.0025) g.height = 0;
        wrapped.position.y = actor.position.y = base.y + g.height;
        const tilt = g.height * 0.12 * Math.sin(t * 1.07 + i);
        g.spin = zero ? T.MathUtils.euclideanModulo(g.spin + dt * 0.56 + Math.PI, TAU) - Math.PI
          : damp(g.spin, 0, 3.6, dt);
        wrapped.rotation.z = tilt;
        wrapped.rotation.y = g.spec.turn + g.height * 0.38 * Math.sin(t * 0.79 + i);
        const sway = g.fired ? (g.spec.sway ?? 0.03) : 0;
        const idleYaw = sway * 1.45 * Math.sin(t * (0.95 + i * 0.13) + i * 1.7);
        const idleRoll = (g.spec.poseTilt ?? 0) + sway * Math.cos(t * (1.2 + i * 0.17) + i * 2.1);
        const idlePitch = (g.spec.posePitch ?? 0) + sway * 0.45 * Math.sin(t * (1.5 + i * 0.11) + i);
        actor.rotation.set(
          idlePitch,
          (g.spec.heading ?? 0) + idleYaw + g.spin,
          idleRoll + tilt * 0.72,
        );
        const breath = g.fired && g.spec.kind !== 'woobles' ? 1 + 0.018 * Math.sin(t * (2.1 + i * 0.25) + i) : 1;
        actor.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
        const form = g.fired ? clamp(elapsed / 1.25, 0, 1) : -1;
        const explode = g.fired && elapsed < 1.1 ? clamp(elapsed / 1.1, 0, 1) : -1;
        burst.update(outside ? -1 : explode, wire);
        reveal.update(outside ? -1 : form, wire);
        const flash = g.fired ? Math.exp(-elapsed * 7.1) : 0;
        g.glint.material.opacity = flash * 0.93;
        g.glint.scale.setScalar(1.57 + Math.min(1.55, Math.max(0, elapsed) * 1.8));
        shade.material.opacity = (g.fired ? 0.49 : 0.89) / (1 + 2 * g.height);
      });
      beads.update(dt, t, zero);
      sparks.update(dt, zero);
      hearts.update(t, camera, wire || outside);
    },
  };
  return api;
}
export { plateName };
