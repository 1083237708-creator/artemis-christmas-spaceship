import * as T from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { random } from './geometry.js';

function hullSurvey(shell) {
  const rand = random(40328), parts = [];
  const position = new T.Vector3(), normal = new T.Vector3(), size = new T.Vector3();
  const worldToShell = shell.matrixWorld.clone().invert(), local = new T.Matrix4();
  shell.traverse((part) => {
    if (!part.isMesh || part.isInstancedMesh || part.material.transparent) return;
    part.geometry.computeBoundingBox();
    part.geometry.boundingBox.getSize(size);
    size.multiply(part.getWorldScale(position));
    parts.push({ part, weight: Math.sqrt(size.x * size.y + size.x * size.z + size.y * size.z) });
  });
  const positions = [], intensities = [];
  const scan = parts.sort((a, b) => b.weight - a.weight).slice(0, 26);
  const total = scan.reduce((sum, p) => sum + p.weight, 0);
  for (const { part, weight } of scan) {
    const sampler = new MeshSurfaceSampler(part).setRandomGenerator(rand).build();
    local.multiplyMatrices(worldToShell, part.matrixWorld);
    const length = Math.round(5740 * weight / total);
    for (let i = 0; i < length; i++) {
      sampler.sample(position, normal);
      position.applyMatrix4(local).addScaledVector(normal.transformDirection(local), 0.024);
      positions.push(...position.toArray());
      intensities.push(0.35 + rand() * 0.65);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('strength', new T.Float32BufferAttribute(intensities, 1));
  const material = new T.ShaderMaterial({
    vertexShader: `
      attribute float strength; varying float glow;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(55. * (0.5 + strength) / max(2., -p.z), 1.25, 4.0);
        glow = strength;
      }
    `,
    fragmentShader: `
      varying float glow;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        gl_FragColor = vec4(1.0, 0.52 + 0.28 * glow, 0.22, exp(-dot(p, p) * 19.) * glow);
      }
    `,
    depthWrite: false, transparent: true, blending: T.AdditiveBlending,
  });
  const points = new T.Points(geometry, material);
  shell.add(points);
  return points;
}

function needleLines(part, material) {
  const geometry = new T.BufferGeometry();
  const values = [];
  const matrix = new T.Matrix4();
  const p = new T.Vector3();
  const twig = [
    [0, 0, 0, 0, 0, 0.9],
    [0, 0, 0.3, -0.15, 0.09, 0.58],
    [0, 0, 0.48, 0.18, -0.04, 0.72],
  ];
  for (let i = 0; i < part.count; i += 3) {
    part.getMatrixAt(i, matrix);
    for (const segment of twig) {
      for (const offset of [0, 3]) {
        p.fromArray(segment, offset).applyMatrix4(matrix);
        values.push(p.x, p.y, p.z);
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3));
  return new T.LineSegments(geometry, material);
}

export function makeEngineering(ship) {
  const fill = new T.MeshBasicMaterial({
    color: '#211912',
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const gold = new T.LineBasicMaterial({ color: '#ffd27e', toneMapped: false });
  const white = new T.LineBasicMaterial({ color: '#f5e2bf', toneMapped: false });
  const instanceGold = new T.MeshBasicMaterial({ color: '#e89b43', wireframe: true });
  const instanceWhite = new T.MeshBasicMaterial({ color: '#f5e2bf', wireframe: true });
  const clothWire = new T.MeshBasicMaterial({ color: '#a97246', side: T.DoubleSide, wireframe: true });
  const meshEntries = [],
    effects = [];
  const edges = new Map();

  function collect(parent, accent) {
    parent.traverse((part) => {
      if (part.userData.doll) return;
      if (part.isSprite || part.isPoints || part.material?.isShaderMaterial) {
        effects.push(part);
      } else if (part.isMesh && part.material.visible && !Array.isArray(part.material)) {
        meshEntries.push({
          part,
          original: part.material,
          accent,
          contour: null,
          needles: part.name === 'Christmas needles',
        });
      }
    });
  }
  collect(ship.body, white);
  collect(ship.exterior, gold);
  collect(ship.cabin, gold);

  let survey;
  function set(on) {
    for (const entry of meshEntries) {
      if (entry.needles) {
        if (on && !entry.contour) {
          entry.contour = needleLines(entry.part, gold);
          entry.part.parent.add(entry.contour);
        }
        entry.part.visible = !on;
        if (entry.contour) entry.contour.visible = on;
        continue;
      }
      const { part, original, accent } = entry;
      if (part.userData.deforming) {
        part.material = on ? clothWire : original;
        continue;
      }
      if (part.isInstancedMesh) {
        part.material = on ? (accent === gold ? instanceGold : instanceWhite) : original;
        continue;
      }
      if (on && !entry.contour) {
        let outline = edges.get(part.geometry);
        if (!outline) {
          outline = new T.EdgesGeometry(part.geometry, 21);
          edges.set(part.geometry, outline);
        }
        entry.contour = new T.LineSegments(outline, accent);
        part.add(entry.contour);
      }
      part.material = on ? fill : original;
      if (entry.contour) entry.contour.visible = on;
    }
    for (const effect of effects) effect.visible = !on;
    if (on && !survey) survey = hullSurvey(ship.exteriorShell);
    if (survey) survey.visible = on;
  }
  return {
    set,
    count: meshEntries.length,
    get surveyCount() {
      return survey?.geometry.attributes.position.count ?? 0;
    },
    get contours() {
      return edges.size;
    },
  };
}
