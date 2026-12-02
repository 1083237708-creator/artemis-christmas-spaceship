import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { group, v } from './geometry.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const drawing = new T.MeshBasicMaterial({ color: '#f9c07f', wireframe: true });

function addGlow(part, region, transform) {
  const { material } = part;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dollTransform = { value: transform };
    shader.uniforms.propCenter = { value: v(...region.center) };
    shader.uniforms.propRadius = { value: v(...region.radius) };
    shader.vertexShader = 'uniform mat4 dollTransform; varying vec3 dollPoint;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndollPoint = (dollTransform * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 dollPoint; uniform vec3 propCenter, propRadius;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 propDelta = (dollPoint - propCenter) / propRadius;
      float propGlow = 1.0 - smoothstep(0.24, 1.0, dot(propDelta, propDelta));
      totalEmissiveRadiance += vec3(1.0, 0.41, 0.10) * propGlow * (0.16 + diffuseColor.r * 0.8);
    `);
  };
  material.customProgramCacheKey = () => 'localized-doll-glow';
}

export async function makeDoll(root, spec) {
  const url = import.meta.env.BASE_URL + 'models/doll_' + spec.kind + '.glb';
  const { scene } = await loader.loadAsync(url);
  scene.updateMatrixWorld(true);
  const sourceBounds = new T.Box3().setFromObject(scene, true);
  const size = sourceBounds.getSize(v());
  if (!size.toArray().every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error(spec.kind + ' GLB 边界无效');
  }
  const scale = spec.span / size.y;
  const center = sourceBounds.getCenter(v());
  const body = group(root);
  body.rotation.y = spec.front ?? 0;
  const fit = group(body);
  fit.scale.setScalar(scale);
  fit.position.set(-center.x * scale, -sourceBounds.min.y * scale, -center.z * scale);
  const meshes = [];
  let count = 0;
  scene.traverse((part) => {
    if (!part.isMesh) return;
    part.userData.doll = true;
    if (spec.glow) addGlow(part, spec.glow, part.matrixWorld.clone());
    meshes.push({ part, original: part.material });
    count += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
    part.castShadow = true;
    part.receiveShadow = true;
    part.layers.enable(1);
  });
  fit.add(scene);
  root.updateWorldMatrix(true, true);
  const bounds = new T.Box3().setFromObject(body, true);
  const alignedMinY = bounds.min.y - root.getWorldPosition(v()).y;
  const dimensions = bounds.getSize(v()).toArray();
  body.visible = false;

  return {
    source: 'glb', model: body, count, dimensions, alignedMinY,
    wire: false,
    update(form, wire) {
      body.visible = form >= 0;
      if (body.visible) {
        const grown = T.MathUtils.smoothstep(form, 0, 0.7);
        const spring = Math.sin(form * Math.PI * 4.8) * Math.pow(1 - form, 2) * grown;
        body.scale.set(0.018 + grown * 0.982 - spring * 0.22,
          0.018 + grown * 0.982 + spring * 0.51, 0.018 + grown * 0.982 - spring * 0.22);
      }
      if (this.wire !== wire) {
        this.wire = wire;
        for (const { part, original } of meshes) part.material = wire ? drawing : original;
      }
    },
  };
}
