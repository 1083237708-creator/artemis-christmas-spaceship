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
  orb,
  metal,
  luminous,
  canvasMap,
  instances,
  up,
} from './geometry.js';
import { trimTree } from './festive-trim.js';

const gold = metal('#c48a42', 0.29, 0.72);
const brass = metal('#81501e', 0.42, 0.65);
const bark = metal('#65412a', 0.9, 0);
const needles = metal('#ffffff', 0.79, 0, { side: T.DoubleSide });
const tipAxis = v(0, 0, 1);
let sparkleMap, twigGeometry;
function twig() {
  if (twigGeometry) return twigGeometry;
  const rand = random(214),
    vertices = [],
    colors = [];
  for (let i = 0; i < 18; i++) {
    const u = (i + 1) / 20,
      point = v(0, 0.016 * Math.sin(u * 4), u);
    for (let side = 0; side < 3; side++) {
      const a = (side * TAU) / 3 + i * 0.88 + rand() * 0.45;
      const radial = v(Math.cos(a), Math.sin(a), 0);
      const r = (0.055 + 0.145 * Math.sin(Math.PI * (u * 0.87 + 0.09))) * (rand() * 0.4 + 0.6);
      const tip = point
        .clone()
        .addScaledVector(radial, r)
        .add(v(0, 0.009, 0.046 + (1 - u) * 0.057));
      const edge = v(-radial.y, radial.x, 0).multiplyScalar(0.021 * (1 - u * 0.48));
      const middle = point.clone().lerp(tip, 0.45);
      const light = 0.47 + rand() * 0.44;
      for (const [j, p] of [
        point,
        middle.clone().add(edge),
        tip,
        point,
        tip,
        middle.clone().sub(edge),
      ].entries()) {
        vertices.push(...p.toArray());
        const f = j === 1 || j === 5 ? light : light * 0.74;
        colors.push(f, f, f * 0.92);
      }
    }
  }
  twigGeometry = new T.BufferGeometry();
  twigGeometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  twigGeometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  twigGeometry.computeVertexNormals();
  return twigGeometry;
}
needles.vertexColors = true;

export function sparkle(parent, pos, scale, opacity = 1, tint = '#ffd084') {
  sparkleMap ??= canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 62);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.06, '#fff');
    g.addColorStop(0.16, '#fff7d680');
    g.addColorStop(0.48, '#ffd08123');
    g.addColorStop(1, '#ffc36500');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    const im = c.getImageData(0, 0, 128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const u = (x - 63.5) / 64,
          w = (y - 63.5) / 64,
          i = (y * 128 + x) * 4;
        const arm = (a, b, length) =>
          Math.exp(-Math.abs(b) * (76 + 194 * Math.abs(a))) *
          Math.pow(Math.max(0, 1 - Math.abs(a) / length), 1.75);
        const cross =
          arm(u, w, 1) +
          arm(w, u, 0.95) +
          0.31 * arm((u + w) * 0.707, (u - w) * 0.707, 0.65) +
          0.31 * arm((u - w) * 0.707, (u + w) * 0.707, 0.65);
        im.data[i] = 255;
        im.data[i + 1] = 245;
        im.data[i + 2] = 210;
        im.data[i + 3] = Math.min(255, im.data[i + 3] + cross * 226);
      }
    c.putImageData(im, 0, 0);
  });
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: sparkleMap,
      color: tint,
      depthWrite: false,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.position.set(...pos);
  sprite.scale.set(scale, scale, 1);
  parent.add(sprite);
  return sprite;
}
function starShape(points, outer, inner) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + (TAU * i) / (points * 2),
      r = i % 2 ? inner : outer;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}
function topper(parent, y) {
  const star = group(parent, [0, y, 0]);
  const geo = new T.ExtrudeGeometry(starShape(5, 0.244, 0.102), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.047,
    bevelSize: 0.025,
    bevelSegments: 2,
    steps: 1,
  });
  geo.translate(0, 0, -0.022);
  mesh(star, geo, metal('#e6ad55', 0.28, 0.51, { emissive: '#ff9a38', emissiveIntensity: 0.65 }));
  mesh(
    star,
    new T.ExtrudeGeometry(starShape(5, 0.137, 0.057), {
      depth: 0.069,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
    luminous('#ffb967', 1.74),
    [0, 0, -0.033],
  );
  sparkle(star, [0, 0.015, -0.14], 0.88, 0.62);
  sparkle(star, [0, 0.015, 0.14], 0.88, 0.62);
  return star;
}
const ballMats = ['#ad101e', '#d87334', '#c6a66a', '#144949', '#ac312d', '#cfc0a6'].map(
  (color) =>
    new T.MeshPhysicalMaterial({
      color,
      metalness: 0.63,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.25,
    }),
);
const red = luminous('#ad2430', 0.68),
  creme = metal('#fff0cd', 0.57, 0.04);
const candyCurve = [
  [0, -0.17, 0],
  [0, -0.05, 0],
  [0, 0.09, 0],
  [0.021, 0.16, 0],
  [0.09, 0.17, 0],
  [0.124, 0.122, 0],
  [0.118, 0.078, 0],
];
const candyGeometry = new T.TubeGeometry(
  new T.CatmullRomCurve3(candyCurve.map((p) => v(...p))),
  30,
  0.026,
  8,
  false,
);
const stripeColors = [];
const candyPos = candyGeometry.attributes.position;
for (let i = 0; i < candyPos.count; i++) {
  const t = Math.floor(i / 9) / 30,
    a = ((i % 9) * TAU) / 8;
  const c = new T.Color(Math.sin(t * 52 + a) > -0.1 ? '#b12732' : '#f6dfb6');
  stripeColors.push(c.r, c.g, c.b);
}
candyGeometry.setAttribute('color', new T.Float32BufferAttribute(stripeColors, 3));
const candyMaterial = metal('#ffffff', 0.39, 0.01, { vertexColors: true });
const bellGeometry = new T.LatheGeometry(
  [
    [0.01, 0.11],
    [0.046, 0.102],
    [0.06, 0.076],
    [0.065, 0.024],
    [0.091, -0.056],
    [0.115, -0.072],
    [0.117, -0.083],
    [0.104, -0.091],
    [0.094, -0.078],
    [0.071, -0.058],
    [0.049, 0.02],
    [0.042, 0.075],
    [0.01, 0.09],
  ].map((p) => new T.Vector2(...p)),
  20,
);
const snowFlakeGeo = (() => {
  const points = [];
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6,
      dir = v(Math.cos(a), Math.sin(a), 0);
    points.push(v(), dir.clone().multiplyScalar(0.14));
    for (const sign of [-1, 1])
      points.push(
        dir.clone().multiplyScalar(0.085),
        dir
          .clone()
          .multiplyScalar(0.112)
          .add(v(-dir.y, dir.x, 0).multiplyScalar(0.044 * sign)),
      );
  }
  return new T.BufferGeometry().setFromPoints(points);
})();
function ornament(parent, type, angle, scale) {
  const set = group(parent);
  set.rotation.y = angle;
  set.scale.setScalar(scale);
  if (type === 0 || type === 1 || type === 5) {
    sphere(set, ballMats[type === 1 ? 2 : type === 5 ? 3 : 0], [0, -0.117, 0], [0.105, 0.111, 0.105]);
    mesh(set, new T.CylinderGeometry(0.029, 0.032, 0.037, 12), gold, [0, -0.008, 0]);
    sphere(set, luminous('#ffdeac', 0.9), [0.056, -0.081, -0.074], [0.017, 0.023, 0.007]);
    if (type === 1)
      mesh(set, new T.TorusGeometry(0.103, 0.0045, 5, 24), brass, [0, -0.114, 0]).rotation.x = Math.PI / 2;
  } else if (type === 2) {
    mesh(set, bellGeometry, gold, [0, -0.115, 0]);
    sphere(set, brass, [0, -0.209, 0], [0.034, 0.034, 0.034]);
  } else if (type === 3) {
    mesh(set, candyGeometry, candyMaterial, [-0.06, -0.126, 0]);
    if (scale > 1.04) sphere(set, red, [0, -0.165, 0], [0.04, 0.021, 0.008]);
  } else {
    const flake = new T.LineSegments(snowFlakeGeo, new T.LineBasicMaterial({ color: '#f4dbac' }));
    flake.position.y = -0.14;
    set.add(flake);
    sphere(set, creme, [0, -0.14, 0], [0.025, 0.025, 0.012]);
  }
  rod(set, brass, v(0, 0.016, 0), v(0, 0.103, 0), 0.006);
}
function addTreeSkirt(tree) {
  const textile = canvasMap(
    128,
    128,
    (c, w, h) => {
      c.fillStyle = '#868686';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4)
        for (let x = 0; x < w; x += 5) {
          c.strokeStyle = (x + y) % 3 ? '#bababa' : '#4d4d4d';
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 3, y + 4);
          c.stroke();
        }
    },
    false,
  );
  textile.wrapS = textile.wrapT = T.RepeatWrapping;
  const velvet = metal('#8b6246', 0.91, 0.02, { side: T.DoubleSide, bumpMap: textile, bumpScale: 0.04 });
  const pedestal = metal('#573124', 0.7, 0.28);
  mesh(tree, new T.CylinderGeometry(0.19, 0.33, 0.23, 24), pedestal, [0, 0.115, 0]);
  mesh(tree, new T.CylinderGeometry(0.29, 0.32, 0.047, 24), brass, [0, 0.027, 0]);
  const positions = [],
    indices = [],
    hem = [];
  const uvs = [];
  const segments = 84,
    rows = 7;
  for (let row = 0; row <= rows; row++) {
    const f = row / rows;
    for (let i = 0; i <= segments; i++) {
      const angle = (TAU * i) / segments;
      const wave = 0.65 * Math.sin(angle * 15) + 0.35 * Math.sin(angle * 9 + 0.7);
      const radius = 0.14 + 0.89 * f + f * wave * 0.049;
      const y = 0.018 + 0.213 * (1 - f) ** 2.7 + f * (0.02 + 0.018 * wave);
      const x = radius * Math.cos(angle),
        z = radius * Math.sin(angle);
      positions.push(x, y, z);
      uvs.push(x * 2, z * 2);
      if (row === rows && i < segments) hem.push([x, y + 0.006, z]);
      if (i && row) {
        const a = row * (segments + 1) + i;
        indices.push(a, a - 1, a - segments - 1, a - 1, a - segments - 2, a - segments - 1);
      }
    }
  }
  const cloth = new T.BufferGeometry();
  cloth.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  cloth.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  cloth.setIndex(indices);
  cloth.computeVertexNormals();
  mesh(tree, cloth, velvet);
  tube(tree, hem, 0.013, gold, true, segments);
}

export function makeTree(parent, position, scale = 1, small = false) {
  const tree = group(parent, position);
  tree.scale.setScalar(scale);
  addTreeSkirt(tree);
  const rand = random(small ? 246 : 113),
    greens = ['#102b1b', '#153d24', '#20472a', '#2d4b29', '#33552e', '#163825'].map((c) => new T.Color(c));
  const h = 3.78;
  const radius = (y) =>
    1.39 * Math.pow(Math.max(0.018, 1 - y / h), 0.9) * (0.98 + 0.105 * Math.sin(y * 10));
  const twigs = [],
    limbs = [];
  mesh(tree, new T.CylinderGeometry(0.022, 0.074, 3.55, 10), bark, [0, 1.79, 0]);
  const tiers = small ? 15 : 32;
  for (let row = 0; row < tiers; row++) {
    const y = 0.34 + (row * 3.35) / tiers,
      n = (small ? 4 : 5) + Math.floor((1 - y / h) * 5);
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + row * 2.399 + rand() * 0.29;
      const outward = v(Math.cos(a), 0, Math.sin(a));
      const side = v(-outward.z, 0, outward.x);
      const r = radius(y) * (0.8 + rand() * 0.33),
        rise = (rand() - 0.3) * 0.29;
      const center = v(0, y + (rand() - 0.5) * 0.1, 0);
      const start = center.clone().addScaledVector(outward, 0.038);
      const end = center.clone().addScaledVector(outward, r);
      end.y += rise;
      const limb = end.clone().sub(start);
      limbs.push({
        p: start.clone().lerp(end, 0.5),
        s: v(0.016, limb.length(), 0.016),
        q: new T.Quaternion().setFromUnitVectors(up, limb.normalize()),
      });
      const count = small ? 4 : 6;
      for (let j = 0; j < count; j++) {
        const d = (j + 0.32) / count;
        const base = start.clone().lerp(end, d);
        for (const sign of [-1, 1]) {
          const tip = outward
            .clone()
            .multiplyScalar(0.43 + rand() * 0.29)
            .addScaledVector(side, sign * (0.42 + rand() * 0.36));
          tip.y = (rand() - 0.18) * 0.55 + rise * 0.35;
          const len = (0.15 + (1 - d) * 0.54) * (0.6 + 0.4 * r) * (0.72 + 0.35 * rand());
          twigs.push({
            p: base.clone(),
            s: v(len * 0.88, len * 0.88, len),
            q: new T.Quaternion().setFromUnitVectors(tipAxis, tip.normalize()),
            c: greens[Math.floor(rand() * greens.length)],
          });
        }
      }
      const len = (0.16 + r * 0.25) * (0.72 + rand() * 0.32);
      twigs.push({
        p: end.clone().lerp(start, 0.19),
        s: v(len, len, len * 1.48),
        q: new T.Quaternion().setFromUnitVectors(tipAxis, end.clone().sub(start).normalize()),
        c: greens[(row + i) % greens.length],
      });
    }
  }
  // Small overlapping needle clusters fill the interior between the larger branch tiers.
  for (let i = 0; i < (small ? 120 : 510); i++) {
    const y = 0.22 + rand() * 3.52,
      a = rand() * TAU,
      d = rand() * 0.75,
      len = 0.27 + rand() * 0.37;
    const normal = v(Math.cos(a), 0.23 + rand() * 0.62, Math.sin(a)).normalize();
    twigs.push({
      p: v(Math.cos(a) * radius(y) * d, y, Math.sin(a) * radius(y) * d),
      s: v(len, len, len),
      q: new T.Quaternion().setFromUnitVectors(tipAxis, normal),
      c: greens[i % greens.length],
    });
  }
  const branchNeedles = instances(tree, twig(), needles, twigs);
  branchNeedles.name = 'Christmas needles';
  branchNeedles.castShadow = !small;
  const branchLimbs = instances(tree, new T.CylinderGeometry(0.25, 1, 1, 5), bark, limbs);
  branchLimbs.castShadow = !small;
  const trim = small ? null : trimTree(tree, radius, twigs);
  const star = topper(tree, 4.03);

  const n = small ? 70 : 276,
    dots = new T.InstancedMesh(orb, luminous('#ffffff'), n);
  const row = new T.Object3D(),
    co = new T.Color(),
    bulbs = [],
    sparks = [];
  const wire = [],
    lampTints = ['#ffbf75', '#ffd18e', '#ffb366', '#ffd18b'];
  for (let i = 0; i < n; i++) {
    const hFrac = i / (n - 1),
      y = 0.31 + 3.38 * hFrac;
    const a = hFrac * TAU * 8.7;
    const r = radius(y) * 1.02 + 0.044;
    wire.push([Math.cos(a) * r * 0.91, y, Math.sin(a) * r * 0.91]);
    const phi = a + (rand() - 0.5) * 0.56,
      r2 = r * (0.82 + rand() * 0.31);
    const point = v(Math.cos(phi) * r2, y + (rand() - 0.5) * 0.17, Math.sin(phi) * r2);
    row.position.copy(point);
    row.scale.setScalar((small ? 0.022 : 0.019) * (0.62 + rand() * 0.65));
    row.updateMatrix();
    dots.setMatrixAt(i, row.matrix);
    bulbs.push({
      height: y,
      phase: rand() * TAU,
      tint: new T.Color(lampTints[i % 4]),
      strength: 1.72 + rand() * 2.0,
    });
    co.copy(bulbs[i].tint).multiplyScalar(bulbs[i].strength);
    dots.setColorAt(i, co);
    if (!small && i % 6 === 0 && (point.z < 0.16 || i % 24 === 0)) {
      const spr = sparkle(
        tree,
        point
          .clone()
          .addScaledVector(v(Math.cos(phi), 0, Math.sin(phi)), 0.03)
          .toArray(),
        0.23 + rand() * 0.31,
        0.62,
      );
      sparks.push({ spr, phase: a });
    }
  }
  dots.instanceColor.setUsage(T.DynamicDrawUsage);
  dots.computeBoundingSphere();
  tree.add(dots);
  if (!small) dots.layers.enable(1);
  tube(tree, wire, 0.004, metal('#292b19', 0.77, 0.1), false, small ? 190 : 440);
  if (!small) {
    const garland = [];
    for (let i = 0; i < 190; i++) {
      const f = i / 189,
        a = f * TAU * 5.7,
        y = 0.4 + f * 3.1 - 0.11 * Math.sin(a * 1.6);
      const r = radius(y) * 1.011;
      garland.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    tube(tree, garland, 0.007, metal('#5f4b23', 0.55, 0.53), false, 240);
    const flecks = garland.map((p, i) => ({
      p: v(...p),
      s: v(0.016, 0.017, 0.025).multiplyScalar(0.63 + rand() * 0.79),
      q: new T.Quaternion().setFromEuler(new T.Euler(rand(), i, rand())),
      c: new T.Color(i % 5 === 0 ? '#d5bb77' : '#887344'),
    }));
    instances(tree, new T.IcosahedronGeometry(1, 0), metal('#ffffff', 0.5, 0.57), flecks);
  }
  const hangings = [];
  for (let i = 0; i < (small ? 13 : 53); i++) {
    const y = 0.46 + (i / (small ? 13 : 53)) * 3.1 + rand() * 0.14,
      a = i * 2.399 + rand() * 0.5,
      r = radius(y) * 1.06 + 0.08;
    const item = group(tree, [Math.cos(a) * r, y, Math.sin(a) * r]);
    ornament(item, i % 6, a, 0.71 + rand() * 0.48);
    hangings.push({ item, phase: rand() * TAU, v: 0, angle: 0, bell: i % 6 === 2 });
  }
  const accent = small ? null : new T.PointLight('#ffb461', 6.3, 3.35, 2);
  if (accent) {
    accent.position.set(0.12, 1.92, -0.48);
    accent.layers.enable(1);
    tree.add(accent);
  }
  let wave = -5,
    last = -1,
    shakeAt = -5;
  const bells = small ? [] : hangings.filter((h) => h.bell).map((h, index) => ({
    h, index,
    rest: h.item.position.clone(),
    carrier: group(parent),
    velocity: v(),
    anchor: v(),
    radius: 0.105 * scale * h.item.children[0].scale.x,
    detachAt: Infinity,
    detached: false,
    grounded: false,
    floating: false,
    impacts: 0,
  }));
  const center = v();
  function release(bell) {
    const { h, carrier, velocity, index } = bell;
    carrier.position.copy(parent.worldToLocal(h.item.children[0].children[0].getWorldPosition(center)));
    carrier.rotation.set(0, 0, 0);
    carrier.updateWorldMatrix(true, false);
    carrier.attach(h.item);
    velocity.set(
      (carrier.position.x - tree.position.x) * 2.05 + (index % 3 - 0.86) * 0.33,
      0.08 + index * 0.011,
      -0.93 - 0.35 * (index % 3) + Math.min(0.32, carrier.position.z - tree.position.z),
    );
    bell.detached = true;
  }
  function moveBell(bell, t, dt, zero, impact) {
    const { carrier, velocity, anchor, index, radius } = bell;
    const p = carrier.position;
    if (zero) {
      if (!bell.floating) anchor.copy(p);
      bell.floating = true;
      bell.grounded = false;
      velocity.x += ((anchor.x - p.x) * 2 + Math.sin(t + index) * 0.18) * dt;
      velocity.y += (anchor.y + 0.84 + 0.18 * Math.sin(t * 1.6 + index) - p.y) * dt * 6;
      velocity.z += ((anchor.z - p.z) * 2 + Math.cos(t * 1.2 + index) * 0.24) * dt;
      velocity.multiplyScalar(Math.exp(-3.1 * dt));
    } else {
      bell.floating = false;
      if (!bell.grounded) velocity.y -= 9.1 * dt;
      const friction = Math.exp(-(bell.grounded ? 3.25 : 0.24) * dt);
      velocity.x *= friction;
      velocity.z *= friction;
    }
    p.addScaledVector(velocity, dt);
    if (p.y < radius) {
      p.y = radius;
      if (velocity.y < -0.42) {
        const strength = Math.min(1, -velocity.y / 4.6);
        velocity.y *= -0.42;
        velocity.x *= 0.76;
        velocity.z *= 0.76;
        bell.impacts++;
        impact?.(index, strength);
      } else {
        velocity.y = Math.max(0, velocity.y);
        bell.grounded = !zero && velocity.y === 0;
      }
    }
    if (p.x < -3.82 || p.x > 3.82) {
      p.x = T.MathUtils.clamp(p.x, -3.82, 3.82);
      velocity.x *= -0.52;
    }
    if (p.z < -7.95 || p.z > -0.26) {
      p.z = T.MathUtils.clamp(p.z, -7.95, -0.26);
      velocity.z *= -0.52;
    }
    carrier.rotation.x += dt * (zero ? 0.86 : velocity.z / radius);
    carrier.rotation.z += dt * (zero ? 0.58 : -velocity.x / radius);
    if (zero) carrier.rotation.y += dt * 0.67;
  }
  return {
    tree,
    star,
    trim,
    accent,
    hangings,
    bells,
    dropBells(t) {
      if (!bells.length || bells.some((b) => b.detachAt !== Infinity)) return false;
      shakeAt = wave = t;
      bells.forEach((b, i) => (b.detachAt = t + 0.12 + i * 0.119));
      return true;
    },
    resetBells() {
      const dropped = bells.some((b) => b.detachAt !== Infinity);
      shakeAt = -5;
      tree.rotation.set(0, 0, 0);
      for (const b of bells) {
        if (b.detached) {
          tree.add(b.h.item);
          b.h.item.position.copy(b.rest);
          b.h.item.rotation.set(0, 0, 0);
          b.h.item.scale.setScalar(1);
        }
        b.detachAt = Infinity;
        b.detached = b.grounded = b.floating = false;
        b.impacts = 0;
      }
      return dropped;
    },
    chime(index, time) {
      hangings[index].v += index % 2 ? 4.4 : -4.4;
      wave = time;
    },
    update(t, dt, zero, impact) {
      const shake = t - shakeAt;
      if (!small) {
        tree.rotation.z = shake < 1.4 ? Math.sin(shake * 19) * Math.exp(-shake * 4.1) * 0.063 : 0;
        tree.rotation.x = tree.rotation.z * 0.37;
      }
      for (const h of hangings) {
        h.v += (-27 * h.angle - 4.1 * h.v) * dt;
        h.angle += h.v * dt;
        h.item.rotation.z = h.angle + Math.sin(t * (zero ? 0.95 : 1.4) + h.phase) * (zero ? 0.14 : 0.022);
      }
      for (const bell of bells) {
        if (!bell.detached && t >= bell.detachAt) release(bell);
        if (bell.detached) moveBell(bell, t, dt, zero, impact);
      }
      if (!small && t - last > 1 / 30) {
        last = t;
        bulbs.forEach((b, i) => {
          const scan = t - wave,
            ping = scan < 1.65 ? Math.exp(-Math.pow((b.height - scan * 2.8) * 2.9, 2)) : 0;
          const flow = zero
            ? Math.pow(0.5 + 0.5 * Math.sin(t * 5 - b.height * 6 + b.phase * 0.52), 5) * 2.8
            : 0;
          co.copy(b.tint).multiplyScalar(
            b.strength * (0.91 + 0.16 * Math.sin(t * 2.3 + b.phase)) + ping * 4.6 + flow,
          );
          dots.setColorAt(i, co);
        });
        dots.instanceColor.needsUpdate = true;
        for (const { spr, phase } of sparks)
          spr.material.opacity = 0.51 + 0.12 * Math.sin(phase + t * 2.5) + (zero ? 0.16 : 0);
    if (accent) accent.intensity = 6.3 + Math.sin(t * 0.89) * 0.26;
      }
    },
  };
}
