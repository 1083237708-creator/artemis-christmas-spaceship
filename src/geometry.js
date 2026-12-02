import * as T from 'three';

export const TAU = Math.PI * 2;
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
export const metal = (color, roughness = 0.41, metalness = 0.61, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const luminous = (color, strength = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(strength) });
export const up = v(0, 1, 0);
export const cube = new T.BoxGeometry(1, 1, 1);
export const orb = new T.SphereGeometry(1, 16, 12);
export const cylinder = new T.CylinderGeometry(1, 1, 1, 18, 1);
export function mesh(parent, geometry, material, pos = [0, 0, 0], scale = [1, 1, 1]) {
  const object = new T.Mesh(geometry, material);
  object.position.set(...pos);
  object.scale.set(...scale);
  parent.add(object);
  return object;
}
export function box(parent, material, pos, size) {
  return mesh(parent, cube, material, pos, size);
}
export function sphere(parent, material, pos, size) {
  return mesh(parent, orb, material, pos, size);
}
export function group(parent, pos = [0, 0, 0]) {
  const object = new T.Group();
  object.position.set(...pos);
  parent.add(object);
  return object;
}
export function rod(parent, material, a, b, radius) {
  const dir = b.clone().sub(a);
  const mid = a.clone().lerp(b, 0.5);
  const part = mesh(parent, cylinder, material, mid.toArray(), [radius, dir.length(), radius]);
  part.quaternion.setFromUnitVectors(up, dir.normalize());
  return part;
}
export function tube(parent, points, r, material, closed = false, segments = 32) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => (p.isVector3 ? p : v(...p))),
    closed,
  );
  return mesh(parent, new T.TubeGeometry(curve, segments, r, 6, closed), material);
}
export function rounded(path, w, h, r) {
  const x = w / 2,
    y = h / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  return path;
}
export function roundedBlock(w, h, r, d, hole, bevel = 0.045) {
  const shape = rounded(new T.Shape(), w, h, r);
  if (hole) shape.holes.push(rounded(new T.Path(), ...hole));
  return new T.ExtrudeGeometry(shape, {
    depth: d,
    steps: 1,
    curveSegments: 10,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
}
export function canvasMap(w, h, paint, standard = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  if (standard) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function sign(parent, lines, pos, size, ink = '#dec69d', backdrop) {
  const map = canvasMap(768, 192, (c, w, h) => {
    if (backdrop) {
      c.fillStyle = backdrop;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = ink;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = '600 76px Arial';
    c.fillText(lines[0], w / 2, lines[1] ? 69 : 96);
    if (lines[1]) {
      c.font = '30px Consolas';
      c.fillText(lines[1], w / 2, 145);
    }
  });
  return mesh(
    parent,
    new T.PlaneGeometry(...size),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }),
    pos,
  );
}
export function instances(parent, geometry, material, transforms) {
  const result = new T.InstancedMesh(geometry, material, transforms.length);
  const temp = new T.Object3D();
  transforms.forEach(({ p, s, q, c }, i) => {
    temp.position.copy(p);
    temp.scale.copy(s);
    temp.quaternion.copy(q);
    temp.updateMatrix();
    result.setMatrixAt(i, temp.matrix);
    if (c) result.setColorAt(i, c);
  });
  result.computeBoundingSphere();
  parent.add(result);
  return result;
}
export function polyline(parent, positions, material) {
  const geometry = new T.BufferGeometry().setFromPoints(positions);
  const link = new T.Line(geometry, material);
  parent.add(link);
  return link;
}
