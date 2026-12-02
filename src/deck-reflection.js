import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export function makeDeckReflection(parent, mobile) {
  // Capture only light strips, the Earth, and nearby props at deck scale.
  const shader = {
    name: 'DeckReflection',
    uniforms: {
      tDiffuse: { value: null },
      color: { value: null },
      textureMatrix: { value: null },
      stepSize: { value: new T.Vector2(mobile ? 1 / 192 : 1 / 256, mobile ? 1 / 108 : 1 / 144) },
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 reflectedUV;
      varying vec2 deckUV;
      varying vec3 deckPoint;
      void main() {
        reflectedUV = textureMatrix * vec4(position, 1.0);
        deckUV = uv;
        deckPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 stepSize;
      varying vec4 reflectedUV;
      varying vec2 deckUV;
      varying vec3 deckPoint;
      void main() {
        vec2 st = reflectedUV.xy / reflectedUV.w;
        vec2 spread = stepSize * vec2(2.1, 3.6);
        vec3 light = texture2D(tDiffuse, st).rgb * 0.32;
        light += texture2D(tDiffuse, st + vec2(spread.x, 0.)).rgb * 0.15;
        light += texture2D(tDiffuse, st - vec2(spread.x, 0.)).rgb * 0.15;
        light += texture2D(tDiffuse, st + vec2(0., spread.y)).rgb * 0.19;
        light += texture2D(tDiffuse, st - vec2(0., spread.y)).rgb * 0.19;
        vec2 edge = min(deckUV, 1. - deckUV);
        float border = smoothstep(0., 0.09, min(edge.x, edge.y));
        vec3 toCam = cameraPosition - deckPoint;
        float horizon = 1. - abs(toCam.y / max(length(toCam), 1e-4));
        vec2 tile = abs(fract((deckPoint.xz + vec2(4.10, 8.21)) / vec2(1.025, 1.026)) - 0.5);
        float seams = 1. - 0.72 * smoothstep(0.477, 0.5, max(tile.x, tile.y));
        gl_FragColor = vec4(min(light, vec3(2.0)) * vec3(0.86, 0.79, 0.77),
          border * seams * mix(0.065, 0.31, horizon * horizon));
      }
    `,
  };
  const deck = new Reflector(new T.PlaneGeometry(8.06, 7.79), {
    textureWidth: mobile ? 192 : 256,
    textureHeight: mobile ? 108 : 144,
    multisample: 0,
    clipBias: 0.0002,
    shader,
  });
  const baseBeforeRender = deck.onBeforeRender.bind(deck);
  let reflectTick = 0;
  deck.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    if (reflectTick++ % 3 !== 0) return;
    baseBeforeRender(renderer, scene, camera, geometry, material, group);
  };
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.002, -4.17);
  deck.material.transparent = true;
  deck.material.blending = T.AdditiveBlending;
  deck.material.depthWrite = false;
  deck.camera.layers.set(1);
  parent.add(deck);
  return deck;
}
