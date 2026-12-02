import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { v } from './geometry.js';
import { opening } from './ship.js';

const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
const mix = T.MathUtils.lerp;
const center = v(0.05, 2.38, -3.33);
const up = v(0, 1, 0);
const shot = (position, look, lens = 0) => ({ position: v(...position), look: v(...look), lens });
const cabin = shot([0.99, 2.06, -8.09], [0.27, 2.15, -0.02]);
const portrait = shot([-0.18, 2.23, -8.1], [-0.99, 1.78, -0.1], 8);
const cabinClose = shot([0.93, 2.01, -7.95], [0.27, 2.14, -0.02]);
const portraitClose = shot([-0.16, 2.20, -8.06], [-0.98, 1.78, -0.1], 8);
const eyeHeight = 1.66;
const crouchHeight = 0.78;
const roam = shot([0.46, eyeHeight, -6.26], [-0.12, 1.75, -0.02]);
const hero = shot([26.9, 10.38, 9.56], center.toArray(), -9);
const flightFinish = shot([12.0, 9.6, -29.6], center.toArray(), -5);
export const wideDeparture = 12.12;
const wideIntro = shot([0.66, 2.78, -9.59], [0.1, 1.54, -0.92], -4.7);
const wideGlide = shot([0.30, 2.65, -9.25], [0.00, 1.46, -0.83], -4.3);
const wideGifts = shot([0.15, 2.51, -8.91], [0.00, 1.38, -0.85], -4.6);
const wideWindow = shot([0.36, 2.67, -9.00], [0.36, 1.72, -0.2], -4.3);
const wideHero = shot([29.3, 11.05, 9.93], center.toArray(), -8.1);

const x = opening.x,
  y = opening.y;
const passageEnd = v(x, y, 1.22);
const sweep = new T.CatmullRomCurve3([
  passageEnd,
  v(x + 0.095, y + 0.126, 2.58),
  v(1.85, 3.28, 4.13),
  v(5.8, 5.23, 7.7),
  v(14.1, 7.5, 10.78),
  hero.position,
]);
const orbitCurve = new T.CatmullRomCurve3([
  hero.position,
  v(28.1, 11.8, 5.86),
  v(28.8, 10.24, -6.29),
  v(24.0, 9.33, -20),
  flightFinish.position,
]);
const cameraMatrix = new T.Matrix4();
const qa = new T.Quaternion(),
  qb = new T.Quaternion();
const arrival = v();
const paneAim = v(x, y, 40);
function orientation(result, p, target) {
  return result.setFromRotationMatrix(cameraMatrix.lookAt(p, target, up));
}
function applyBetween(camera, a, b, f) {
  camera.position.copy(a.position).lerp(b.position, f);
  orientation(qa, a.position, a.look);
  orientation(qb, b.position, b.look);
  camera.quaternion.copy(qa).slerp(qb, f);
  return mix(a.lens, b.lens, f);
}
const duration = 3.02;
const spherical = (p) => new T.Spherical().setFromVector3(p.clone().sub(center));
const cabinetFootprints = [
  [1.52, 3.98, -4.91, -1.03], // bed
  [-3.76, -2.43, -3.43, -0.74], // desk
  [-3.11, 3.79, -1.34, -0.32], // window console
  [2.04, 3.59, -7.84, -6.38], // armchair
  [1.26, 2.03, -7.32, -6.66], // turntable
  [-3.79, -1.28, -8.37, -7.68], // lockers
  [-3.72, -2.83, -7.16, -6.27], // EVA helmet plinth
  [-1.46, 1.46, -8.37, -8.045], // pressure hatch
  [-0.28, 0.28, -8.08, -7.78], // wheel
];
const bodyRadius = 0.155;
const deckEdges = [-3.93, 3.93, -8.26, -0.53];

function resolveContact(body, velocity, distance, nx, nz) {
  const overlap = bodyRadius - distance;
  if (overlap < -0.00001) return;
  if (overlap > 0) {
    body.x += overlap * nx;
    body.z += overlap * nz;
  }
  const inward = velocity.x * nx + velocity.z * nz;
  if (inward < 0) {
    velocity.x -= inward * nx;
    velocity.z -= inward * nz;
  }
}
function slideBox(body, velocity, x0, x1, z0, z1) {
  if (body.x < x0 - bodyRadius || body.x > x1 + bodyRadius ||
      body.z < z0 - bodyRadius || body.z > z1 + bodyRadius) return;
  const dx = body.x - T.MathUtils.clamp(body.x, x0, x1);
  const dz = body.z - T.MathUtils.clamp(body.z, z0, z1);
  if (dx || dz) {
    const distance = Math.hypot(dx, dz);
    resolveContact(body, velocity, distance, dx / distance, dz / distance);
    return;
  }
  // A moving drawer can overtake the capsule. Find the nearest exit in that case.
  const left = body.x - x0, right = x1 - body.x, back = body.z - z0, front = z1 - body.z;
  const nearest = Math.min(left, right, back, front);
  if (nearest === left) resolveContact(body, velocity, -left, -1, 0);
  else if (nearest === right) resolveContact(body, velocity, -right, 1, 0);
  else if (nearest === back) resolveContact(body, velocity, -back, 0, -1);
  else resolveContact(body, velocity, -front, 0, 1);
}
function slideCabin(body, velocity, extension) {
  const [left, right, back, front] = deckEdges;
  // Repeat the projections to resolve simultaneous furniture and wall contacts.
  for (let pass = 0; pass < 3; pass++) {
    const dx = body.x + 1.63, dz = body.z + 1.94;
    const distance = Math.hypot(dx, dz);
    if (distance < 1.08 + bodyRadius)
      resolveContact(body, velocity, distance - 1.08, distance ? dx / distance : 1, distance ? dz / distance : 0);
    for (const box of cabinetFootprints) slideBox(body, velocity, ...box);
    if (extension > 0.041) slideBox(body, velocity, -3.52, -2.56, -3.42 - extension, -3.42);
    resolveContact(body, velocity, body.x - left, 1, 0);
    resolveContact(body, velocity, right - body.x, -1, 0);
    resolveContact(body, velocity, body.z - back, 0, 1);
    resolveContact(body, velocity, front - body.z, 0, -1);
  }
}

export function cameraMotion(camera, element, drawers, { reducedMotion, onFootstep }) {
  const standardNear = camera.near;
  const orbit = new OrbitControls(camera, element);
  orbit.target.copy(center);
  orbit.enabled = false;
  orbit.enablePan = false;
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.minDistance = 1.3;
  orbit.maxDistance = 116;
  orbit.minPolarAngle = 0.32;
  orbit.maxPolarAngle = 1.79;
  let mode = 'cabin',
    move = null,
    aspect = 1,
    frame = 'full',
    lastFov = 0,
    lensOffset = 0,
    roamLens = 0;
  let crouched = false, yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
  let gait = 0, stridePhase = 0, foot = 0, eyeOffset = 0;
  const head = new T.Euler(0, 0, 0, 'YXZ');
  const targetSphere = new T.Spherical();
  const position = v(), speed = v(), desired = v(), forward = v(), right = v(), displacement = v();
  const keys = new Set();
  const movingKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyZ']);
  const isPortrait = () => frame === 'portrait' || (frame !== 'wide' && aspect <= 0.75);
  const setup = () => (isPortrait() ? portrait : cabin);
  const close = () => (isPortrait() ? portraitClose : cabinClose);
  function setLens(delta, roamBlend = 0) {
    lensOffset = delta;
    roamLens = roamBlend;
    const base = isPortrait()
      ? T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(0.49 / Math.min(aspect, 9 / 16))), 78, 104)
      : aspect < 1.14 ? mix(59, 63, roamBlend) : mix(53, 62, roamBlend);
    const fov = base + delta;
    if (fov !== lastFov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      lastFov = fov;
    }
  }
  function setNear(near) {
    if (camera.near === near) return;
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  function cabinShot() {
    camera.position.copy(position);
    camera.position.y += eyeOffset;
    camera.quaternion.setFromEuler(head.set(pitch, yaw, 0, 'YXZ'));
    setLens(0, 1);
  }
  function cabinHome() {
    position.copy(roam.position);
    head.setFromQuaternion(orientation(qa, roam.position, roam.look));
    yaw = targetYaw = head.y;
    pitch = targetPitch = head.x;
    gait = stridePhase = eyeOffset = 0;
    cabinShot();
  }
  function reset() {
    move = null;
    mode = 'cabin';
    orbit.enabled = false;
    crouched = false;
    speed.set(0, 0, 0);
    setNear(standardNear);
    cabinHome();
  }
  function enableOrbit() {
    orbit.target.copy(center);
    orbit.enabled = true;
    orbit.minPolarAngle = 0.32;
    orbit.maxPolarAngle = 1.79;
    mode = 'space';
    speed.set(0, 0, 0);
    orbit.update();
  }
  function route(age, start, heading, roaming = false, lensStart = 0) {
    const progress = T.MathUtils.clamp(age / duration, 0, 1);
    const cut = 0.458;
    if (progress <= cut) {
      const f = progress / cut;
      // Accelerate out of the bunk and reach the center of the opening before yawing.
      const travel = f * f * (2.12 - 1.12 * f);
      camera.position.copy(start).lerp(passageEnd, travel);
      orientation(qa, camera.position, paneAim);
      camera.quaternion.copy(heading).slerp(qa, smooth(f * 1.9));
      const blend = smooth(f);
      setLens(mix(lensStart, 3, blend), roaming ? 1 - blend : 0);
    } else {
      const f = (progress - cut) / (1 - cut);
      const travel = 0.44 * f + 2.12 * f * f - 1.56 * f * f * f;
      sweep.getPointAt(travel, arrival);
      camera.position.copy(arrival);
      orientation(qa, camera.position, paneAim);
      orientation(qb, camera.position, center);
      camera.quaternion.copy(qa).slerp(qb, smooth(f * 1.62));
      setLens(mix(3, hero.lens, smooth(f)));
    }
  }
  function manual(t) {
    if (move?.type === 'leave' || move?.type === 'reverse') {
      const elapsed = t - move.start;
      const age = move.type === 'leave' ? elapsed : move.age - elapsed;
      const leaving = move.type === 'reverse';
      move = { ...move, type: leaving ? 'leave' : 'reverse', start: leaving ? t - age : t, age };
      mode = leaving ? 'departing' : 'returning';
      return;
    }
    if (mode === 'cabin') {
      move = {
        type: 'leave',
        start: t,
        position: camera.position.clone(),
        heading: camera.quaternion.clone(),
      };
      mode = 'departing';
    } else if (mode === 'space') {
      orbit.enabled = false;
      const from = spherical(camera.position),
        to = spherical(hero.position);
      to.theta = from.theta + Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta));
      move = { type: 'return', start: t, from, to, heading: camera.quaternion.clone(), fov: lensOffset };
      mode = 'returning';
    }
  }
  function director(t, wide) {
    orbit.enabled = false;
    if (wide) {
      if (t < wideDeparture) {
        mode = 'cabin';
        if (t < 4.8) setLens(applyBetween(camera, wideIntro, wideGlide, smooth(t / 4.8)));
        else if (t < 7.45) setLens(applyBetween(camera, wideGlide, wideGifts, smooth((t - 4.8) / 2.65)));
        else setLens(applyBetween(camera, wideGifts, wideWindow, smooth((t - 7.45) / (wideDeparture - 7.45))));
      } else if (t < wideDeparture + duration) {
        mode = 'departing';
        route(t - wideDeparture, wideWindow.position,
          orientation(new T.Quaternion(), wideWindow.position, wideWindow.look), false, wideWindow.lens);
      } else {
        mode = 'space';
        setLens(applyBetween(camera, hero, wideHero, smooth((t - wideDeparture - duration) / 5.15)));
      }
    } else if (t < 6.45) {
      mode = 'cabin';
      setLens(applyBetween(camera, setup(), close(), smooth(t / 1.1)));
    } else if (t < 9.47) {
      mode = 'departing';
      const p = close();
      route(t - 6.45, p.position, orientation(new T.Quaternion(), p.position, p.look), false, p.lens);
    } else if (t < 20.37) {
      mode = 'space';
      orbitCurve.getPointAt(smooth((t - 9.47) / 10.9), camera.position);
      camera.lookAt(center);
      setLens(mix(hero.lens, flightFinish.lens, smooth((t - 9.47) / 10.9)));
    } else {
      mode = 'space';
      setLens(applyBetween(camera, flightFinish, flightFinish, 0));
    }
    // Both director tracks can look through the rear bulkhead from outside the cabin.
    const rearCut = wide ? -7.46 : -7.66;
    setNear(mode === 'space' ? standardNear : Math.max(standardNear, rearCut - camera.position.z));
  }
  const axis = (positive, alternate, negative, reverse) =>
    Number(keys.has(positive) || keys.has(alternate)) - Number(keys.has(negative) || keys.has(reverse));
  function walk(t, dt) {
    const stride = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
    const strafe = axis('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft');
    const brisk = !crouched && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    yaw = T.MathUtils.damp(yaw, targetYaw, 18, dt);
    pitch = T.MathUtils.damp(pitch, targetPitch, 18, dt);
    if (Math.abs(yaw) > Math.PI * 2) {
      const revolution = Math.trunc(yaw / (Math.PI * 2)) * Math.PI * 2;
      yaw -= revolution;
      targetYaw -= revolution;
    }
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.crossVectors(forward, up);
    desired.copy(forward).multiplyScalar(stride).addScaledVector(right, strafe).clampLength(0, 1);
    const pace = crouched ? 1.06 : brisk ? 2.85 : 1.85;
    desired.multiplyScalar(pace);
    speed.lerp(desired, 1 - Math.exp(-dt * (stride || strafe ? 9.2 : 13)));
    const previousX = position.x, previousZ = position.z;
    const extension = Math.max(drawers[0].travel, drawers[1].travel, drawers[2].travel);
    if (speed.lengthSq() > 0.000001 || extension > 0.041) {
      const steps = Math.max(1, Math.ceil(speed.length() * dt / 0.052));
      for (let i = 0; i < steps; i++) {
        position.addScaledVector(speed, dt / steps);
        slideCabin(position, speed, extension);
      }
    }
    const traveled = Math.hypot(position.x - previousX, position.z - previousZ);
    const gaitTarget = dt && (stride || strafe) ? Math.min(1, traveled / (pace * dt)) : 0;
    gait = T.MathUtils.damp(gait, gaitTarget, 10, dt);
    if (gaitTarget > 0.09) {
      stridePhase += traveled / (crouched ? 0.48 : brisk ? 0.79 : 0.67);
      if (stridePhase >= 1) {
        stridePhase %= 1;
        onFootstep(foot++ % 2, crouched ? 0.38 : brisk ? 1 : 0.67);
      }
    }
    const breath = Math.sin(t * 1.65) * 0.003;
    eyeOffset = reducedMotion ? 0 : breath + gait * Math.cos(stridePhase * Math.PI * 2) * (brisk ? 0.019 : 0.012);
    position.y = T.MathUtils.damp(position.y, crouched ? crouchHeight : eyeHeight, 7.1, dt);
    cabinShot();
  }
  function fly(dt) {
    const stride = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
    const strafe = axis('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft');
    const rise = Number(keys.has('KeyQ')) - Number(keys.has('KeyZ'));
    if (stride || strafe || rise || speed.lengthSq() > 0.0001) {
      orbit.minPolarAngle = 0.055;
      orbit.maxPolarAngle = Math.PI - 0.055;
      forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      desired.copy(forward).multiplyScalar(stride).addScaledVector(right, strafe).addScaledVector(up, rise);
      const proximity = camera.position.distanceTo(center);
      desired.clampLength(0, 1).multiplyScalar(T.MathUtils.clamp(1.6 + proximity * 0.32, 2.25, 23));
      speed.lerp(desired, 1 - Math.exp(-dt * (stride || strafe || rise ? 5 : 8)));
      displacement.copy(speed).multiplyScalar(dt);
      camera.position.add(displacement);
      orbit.target.add(displacement);
    }
    orbit.update();
  }
  function update(t, dt) {
    if (!move) {
      if (mode === 'space' && orbit.enabled) fly(dt);
      else if (mode === 'cabin') walk(t, dt);
      return;
    }
    const elapsed = t - move.start;
    if (move.type === 'leave' || move.type === 'reverse') {
      const age = move.type === 'leave' ? elapsed : move.age - elapsed;
      route(age, move.position, move.heading, true);
      if (age >= duration) {
        move = null;
        enableOrbit();
      } else if (age <= 0 && move.type === 'reverse') {
        mode = 'cabin';
        move = null;
      }
    } else if (elapsed < 1.65) {
      const f = smooth(elapsed / 1.65);
      targetSphere.set(
        mix(move.from.radius, move.to.radius, f),
        mix(move.from.phi, move.to.phi, f),
        mix(move.from.theta, move.to.theta, f),
      );
      camera.position.copy(arrival.setFromSpherical(targetSphere).add(center));
      camera.quaternion.copy(move.heading).slerp(orientation(qa, camera.position, center), f);
      setLens(mix(move.fov, hero.lens, f));
    } else if (elapsed < 4.5) {
      route(
        duration * (1 - (elapsed - 1.65) / 2.85),
        roam.position,
        orientation(new T.Quaternion(), roam.position, roam.look),
        true,
      );
    } else reset();
  }
  reset();
  return {
    reset,
    manual,
    director,
    update,
    lookAround(dx, dy, pixels) {
      const sensitivity = Math.PI / (Math.max(500, pixels) * 0.92);
      targetYaw -= dx * sensitivity;
      targetPitch = T.MathUtils.clamp(targetPitch - dy * sensitivity, -1.44, 1.44);
    },
    completeDirector(wide) {
      move = null;
      setNear(standardNear);
      const end = wide ? wideHero : flightFinish;
      setLens(applyBetween(camera, end, end, 0));
      enableOrbit();
    },
    control(code, on) {
      if (!movingKeys.has(code) && code !== 'ShiftLeft' && code !== 'ShiftRight') return false;
      if (on) keys.add(code);
      else keys.delete(code);
      return true;
    },
    clearKeys() { keys.clear(); },
    toggleCrouch() {
      if (mode !== 'cabin' || move) return false;
      crouched = !crouched;
      return true;
    },
    resize(width, height, format) {
      aspect = width / height;
      frame = format;
      camera.aspect = aspect;
      lastFov = 0;
      setLens(lensOffset, roamLens);
    },
    get walking() { return { height: position.y, eyeOffset, gait, footsteps: foot, yaw, pitch, targetYaw, targetPitch }; },
    get crouched() { return crouched; },
    get mode() {
      return mode;
    },
    get outside() {
      return camera.position.z > 0.72 || mode === 'space';
    },
    get windowSweep() {
      return camera.position.z;
    },
    get pickingCabin() {
      return mode === 'cabin' && !move;
    },
  };
}
