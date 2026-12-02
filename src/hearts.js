import * as T from 'three';
import { mesh, random, TAU, v } from './geometry.js';

const shape = new T.Shape();
shape.moveTo(0, -0.55);
shape.bezierCurveTo(-0.18, -0.35, -0.58, -0.06, -0.58, 0.23);
shape.bezierCurveTo(-0.58, 0.53, -0.25, 0.64, 0, 0.33);
shape.bezierCurveTo(0.25, 0.64, 0.58, 0.53, 0.58, 0.23);
shape.bezierCurveTo(0.58, -0.06, 0.18, -0.35, 0, -0.55);
const heart = new T.ExtrudeGeometry(shape, {
  depth: 0.15, bevelThickness: 0.065, bevelSize: 0.057, bevelSegments: 2, curveSegments: 7,
}).translate(0, 0, -0.075);
const colors = ['#ff829d', '#ff4f69', '#f7a172', '#ffd38c'];
const palette = colors.map((color) => new T.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: 0.66, roughness: 0.32, metalness: 0.14,
  transparent: true, depthWrite: false,
}));

export function makeHearts(scene) {
  const rand = random(8643);
  const pool = Array.from({ length: 96 }, (_, i) => {
    const heartMesh = mesh(scene, heart, palette[i % palette.length].clone());
    heartMesh.visible = false;
    return { heartMesh, from: v(), drift: v() };
  });
  const flash = new T.PointLight('#ffb585', 0, 3.25, 2);
  flash.layers.enable(1);
  scene.add(flash);
  let cursor = 0, flashStart = -1, flashPower = 0, stamp = null;
  function burst(origin, t, count, fromBead) {
    stamp = { count, main: fromBead ? 1 : 0, origin: origin.toArray(), time: t };
    for (let i = 0; i < count; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % pool.length;
      const main = fromBead && i === 0;
      const angle = TAU * i / count + (rand() - 0.5) * 0.55;
      const spread = fromBead ? 0.37 + rand() * 0.46 : 0.75 + rand() * 1.15;
      p.from.copy(origin);
      p.drift.set(main ? 0 : Math.cos(angle) * spread, main ? 0.68 : 0.32 + rand() * 0.87,
        main ? 0 : Math.sin(angle) * spread);
      p.start = t;
      p.life = main ? 1.75 : 1.11 + rand() * 0.58;
      p.size = main ? 0.235 : fromBead ? 0.087 + rand() * 0.052 : 0.088 + rand() * 0.087;
      p.turn = (rand() - 0.5) * (main ? 0.32 : 2.45);
      p.wobble = rand() * TAU;
      p.heartMesh.visible = true;
    }
    flash.position.copy(origin);
    flash.position.y = Math.max(0.23, flash.position.y);
    flash.color.set(fromBead ? '#ff9a9d' : '#ffc085');
    flashStart = t;
    flashPower = fromBead ? 5.5 : 15;
  }
  return {
    gift(origin, t, index) { burst(origin, t, 17 + index % 4, false); },
    bead(origin, t) { burst(origin, t, 6, true); },
    clear() {
      for (const p of pool) {
        p.heartMesh.visible = false;
        p.start = null;
      }
      flashStart = -1;
      flash.intensity = 0;
      stamp = null;
    },
    update(t, camera, wire) {
      const age = t - flashStart;
      flash.intensity = age < 0.35 && !wire ? flashPower * Math.pow(1 - age / 0.35, 2) : 0;
      for (const p of pool) {
        if (p.start == null) continue;
        const f = (t - p.start) / p.life;
        const heartMesh = p.heartMesh;
        if (f >= 1) {
          p.start = null;
          heartMesh.visible = false;
          continue;
        }
        heartMesh.visible = !wire;
        const rush = (1 - Math.exp(-5.6 * f)) * 0.83;
        const rise = (f + rush * 0.36);
        heartMesh.position.copy(p.from).addScaledVector(p.drift, rush);
        heartMesh.position.y = p.from.y + p.drift.y * rise;
        heartMesh.position.x += 0.045 * f * Math.sin(p.wobble + f * 10);
        heartMesh.quaternion.copy(camera.quaternion);
        heartMesh.rotateY(p.turn * (0.25 + f * 1.35));
        heartMesh.rotateZ(0.2 * Math.sin(p.wobble + f * 7));
        const opacity = 1 - T.MathUtils.smoothstep(f, 0.36, 1);
        heartMesh.scale.setScalar(p.size * (0.68 + 0.36 * T.MathUtils.smoothstep(f, 0, 0.16)) * (0.25 + 0.75 * opacity));
        heartMesh.material.opacity = opacity;
      }
    },
    get stats() {
      return { last: stamp, active: pool.filter(({ heartMesh }) => heartMesh.visible).length, intensity: flash.intensity };
    },
  };
}
