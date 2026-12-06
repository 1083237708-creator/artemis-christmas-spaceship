import * as T from 'three';
import { PackedSplats, SplatMesh, SplatFileType, dyno } from '@sparkjsdev/spark';
import { v, random } from './geometry.js';

const identity = new T.Quaternion();
const rgba = new T.Color();
export function giftCloud(size, colors, seed) {
  const rand = random(seed),
    out = new PackedSplats({ maxSplats: 7500 });
  const pos = v(),
    scale = v(),
    palette = colors.map((c) => new T.Color(c));
  for (let i = 0; i < 7400; i++) {
    const axis = i % 3,
      sign = rand() < 0.5 ? -1 : 1;
    pos.set((rand() - 0.5) * size[0], (rand() - 0.5) * size[1], (rand() - 0.5) * size[2]);
    pos.setComponent(axis, size[axis] * 0.5 * sign);
    pos.y += size[1] * 0.5;
    const ribbon = Math.abs(pos.x) < 0.055 || Math.abs(pos.z) < 0.046;
    const diameter = 0.009 + rand() * 0.017;
    scale.setScalar(diameter);
    rgba
      .copy(palette[ribbon ? 1 : i % 13 === 0 ? 2 : 0])
      .multiplyScalar(0.7 + rand() * 0.34)
      .convertLinearToSRGB();
    out.pushSplat(pos, scale, identity, 0.62 + rand() * 0.34, rgba);
  }
  return out;
}
function animation(anchor, birth) {
  const prog = dyno.dynoFloat(-1),
    center = dyno.dynoVec3(anchor);
  const G = dyno.Gsplat;
  const modifier = dyno.dynoBlock({ gsplat: G }, { gsplat: G }, ({ gsplat }) => {
    const node = new dyno.Dyno({
      inTypes: { s: G, p: 'float', pivot: 'vec3' },
      outTypes: { result: G },
      inputs: { s: gsplat, p: prog, pivot: center },
      statements: ({ inputs, outputs }) => {
        const { s, p, pivot } = inputs,
          o = outputs.result;
        return [
          `
          ${o}=${s};
          float q=clamp(${p},0.0,1.0);
          float visibleMask=step(0.0,${p});
          float id=float(${o}.index);
          float randA=fract(sin(id*19.392+17.17)*17413.83);
          float randB=fract(sin(id*71.158+54.89)*12410.26);
          float randC=fract(sin(id*59.81+90.125)*56607.12);
          vec3 local=${o}.center-${pivot};
          vec3 scatter=vec3(randA-.5,randB-.45,randC-.5);
          ${
            birth
              ? `
            float order=clamp(q*1.37-randA*.32,0.,1.);
            float form=smoothstep(0.,.97,order);
            vec3 origin=vec3(0.,.22,0.);
            vec3 swirl=vec3(cos(randC*6.283+q*7.),randB*.85,sin(randC*6.283+q*7.));
            ${o}.center=${pivot}+mix(origin+swirl*(.06+randA*.23),local,form);
            ${o}.rgba.a*=smoothstep(0.,.22,order)*visibleMask;
            ${o}.scales*=mix(1.54,1.,form);
            ${o}.rgba.rgb=mix(${o}.rgba.rgb,vec3(.97,.66,.30),.38*(1.-form));
          `
              : `
            float rush=1.-exp(-q*6.);
            vec3 travel=normalize(vec3(local.x,local.y-.21,local.z)+scatter*.46+.0001);
            ${o}.center+=travel*(.27+randA*1.39)*rush+scatter*q*.52;
            ${o}.center.y+=.43*rush-.76*q*q;
            ${o}.rgba.a*=(1.-smoothstep(.20+randB*.27,1.,q))*visibleMask;
            ${o}.scales*=mix(.81+randC*.48,.35,q);
            ${o}.rgba.rgb=mix(${o}.rgba.rgb,vec3(1.,.73,.35),(.2+randB*.36)*(1.-q));
          `
          }
          if(${o}.rgba.a<.003) { ${o}.flags=0u; }
        `,
        ];
      },
    });
    return { gsplat: node.outputs.result };
  });
  return { prog, modifier };
}
function pointsFor(splat) {
  const positions = [],
    colors = [];
  const stride = Math.max(1, Math.ceil(splat.splats.getNumSplats() / 13500));
  const cold = new T.Color('#ffeac9');
  const gold = new T.Color('#ffb65c');
  const tint = new T.Color();
  splat.forEachSplat((i, p, s, q, alpha, rgb) => {
    if (i % stride || alpha < 0.25) return;
    positions.push(p.x, p.y, p.z);
    tint
      .copy(rgb)
      .convertSRGBToLinear()
      .lerp(i % 5 ? cold : gold, 0.76);
    colors.push(tint.r, tint.g, tint.b);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      vertexColors: true,
      size: 0.016,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
  );
  points.visible = false;
  points.position.copy(splat.position);
  points.quaternion.copy(splat.quaternion);
  points.scale.copy(splat.scale);
  return points;
}

async function requestPlush(kind, modifier, span) {
  const url = import.meta.env.BASE_URL + 'splats/' + kind + '.spz';
  const response = await fetch(url);
  if (!response.ok) throw new Error(kind + '.spz HTTP ' + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const packed = new SplatMesh({
    fileBytes: bytes,
    fileType: SplatFileType.SPZ,
    worldModifier: modifier,
    editable: false,
    raycastable: false,
    lod: true,
    nonLod: true,
    lodAbove: 22000,
    lodScale: 1.32,
    enableLod: true,
  });
  try {
    await packed.initialized;
    packed.rotation.set(Math.PI, 0, 0);
    const bounds = packed.getBoundingBox(false);
    const size = bounds.getSize(v());
    if (!size.toArray().every(Number.isFinite) || Math.min(size.x, size.y, size.z) <= 0) {
      throw new Error(kind + '.spz 边界无效');
    }
    const center = bounds.getCenter(v());
    const fit = Math.min(1.07 / size.y, span / Math.hypot(size.x, size.z));
    packed.scale.setScalar(fit);
    packed.position.set(-center.x * fit, bounds.max.y * fit, center.z * fit);
    return {
      packed,
      dimensions: size.multiplyScalar(fit).toArray(),
      alignedMinY: packed.position.y - bounds.max.y * fit,
    };
  } catch (error) {
    packed.dispose();
    throw error;
  }
}

export async function makeGiftBurst(deathRoot, size, palette, seed, disabled = false) {
  if (disabled) return { shrapnel: { visible: false }, update() {} };
  const death = animation(deathRoot.position, false);
  let shrapnel;
  try {
    shrapnel = new SplatMesh({
      packedSplats: giftCloud(size, palette, seed),
      worldModifier: death.modifier,
      editable: false,
      raycastable: false,
      enableLod: false,
    });
    deathRoot.add(shrapnel);
    await shrapnel.initialized;
    shrapnel.updateGenerator();
    shrapnel.visible = false;
  } catch (error) {
    // Splat initialization is optional; never let it block the whole cabin on iOS.
    shrapnel?.dispose?.();
    shrapnel = null;
  }
  return {
    shrapnel,
    update(explode, wire) {
      if (!shrapnel) return;
      shrapnel.visible = explode >= 0 && !wire;
      if (death.prog.value !== explode) {
        death.prog.value = explode;
        shrapnel.updateVersion();
      }
    },
  };
}

export async function makeGiftSplat(root, span) {
  const birth = animation(root.position, true);
  let plush, dimensions, alignedMinY;
  try {
    if (matchMedia('(pointer:coarse)').matches) throw new Error('Using lightweight mobile plush fallback');
    ({ packed: plush, dimensions, alignedMinY } = await requestPlush('woobles', birth.modifier, span));
  } catch (error) {
    // The large SPZ asset may fail to download on iOS Safari or constrained networks.
    const model = new T.Group();
    const fur = new T.MeshStandardMaterial({ color: '#d9b98f', roughness: 0.9 });
    const scarf = new T.MeshStandardMaterial({ color: '#9b343b', roughness: 0.8 });
    const body = new T.Mesh(new T.SphereGeometry(0.34, 20, 16), fur);
    body.position.y = 0.36;
    model.add(body);
    const head = new T.Mesh(new T.SphereGeometry(0.23, 20, 16), fur);
    head.position.y = 0.78;
    model.add(head);
    const hat = new T.Mesh(new T.ConeGeometry(0.17, 0.3, 12), scarf);
    hat.position.y = 1.02;
    model.add(hat);
    const band = new T.Mesh(new T.TorusGeometry(0.23, 0.045, 8, 24), scarf);
    band.position.y = 0.59;
    model.add(band);
    root.add(model);
    model.visible = false;
    return {
      source: 'procedural-fallback', model, dimensions: [0.68, 1.2, 0.68],
      alignedMinY: 0, count: 0,
      update(form) { model.visible = form >= 0; },
    };
  }
  root.add(plush);
  plush.updateGenerator();
  const cloud = pointsFor(plush);
  root.add(cloud);
  plush.visible = false;
  return {
    source: 'spz',
    plush,
    cloud,
    dimensions,
    alignedMinY,
    count: plush.splats.getNumSplats(),
    update(form, wire) {
      plush.visible = form >= 0 && !wire;
      if (birth.prog.value !== form) {
        birth.prog.value = form;
        plush.updateVersion();
      }
      cloud.visible = wire && form >= 0;
    },
  };
}
