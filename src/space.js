import * as T from 'three';
import { TAU, v, random, mesh } from './geometry.js';
import earthUrl from './assets/earth.jpg';
import cloudsUrl from './assets/clouds.jpg';
import moonColor from './assets/moon-color.jpg';
import moonHeight from './assets/moon-height.jpg';

const sunDirection = v(-0.44, 0.41, -0.8).normalize();
const globe = new T.SphereGeometry(1, 96, 64);
const output = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
const vertex = [
  'varying vec3 nW; varying vec3 pW; varying vec2 st;',
  'void main(){vec4 p=modelMatrix*vec4(position,1.); pW=p.xyz;',
  'nW=normalize(mat3(modelMatrix)*normal); st=uv; gl_Position=projectionMatrix*viewMatrix*p;}',
].join('\n');
const shading = [
  'varying vec3 nW; varying vec3 pW; varying vec2 st;',
  'uniform vec3 sun;',
  'vec3 viewDir(){return normalize(cameraPosition-pW);}',
  'vec3 tangent(vec3 n){return normalize(vec3(n.z,0.,-n.x)+vec3(.00001,0.,0.));}',
  'float gridLine(float u){float d=abs(fract(u+.5)-.5);float w=clamp(fwidth(u),.006,.085);',
  'return 1.-smoothstep(.25*w,1.16*w,d);}',
  'vec3 gridColor(vec3 surface,vec3 n,vec3 eye){',
  'float grid=max(gridLine(st.x*24.),gridLine(st.y*12.));',
  'float rim=pow(max(1e-5,1.-max(0.,dot(n,eye))),42.);',
  'return surface*.08+vec3(.87,.56,.30)*max(grid*.25,rim*.44);}',
].join('\n');
function shader(fragment, uniforms = {}, options = {}) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: shading + '\n' + fragment + '\n' + output + '\n}',
    uniforms: { sun: { value: sunDirection }, ...uniforms },
    ...options,
  });
}

function nebula() {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      float randCell(vec3 p) {
        p=fract(p*.3183099+vec3(.13,.27,.39));
        p*=17.;
        return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
      }
      float noise(vec3 p) {
        vec3 a=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(mix(randCell(a),randCell(a+vec3(1,0,0)),f.x),
                       mix(randCell(a+vec3(0,1,0)),randCell(a+vec3(1,1,0)),f.x),f.y),
                   mix(mix(randCell(a+vec3(0,0,1)),randCell(a+vec3(1,0,1)),f.x),
                       mix(randCell(a+vec3(0,1,1)),randCell(a+vec3(1,1,1)),f.x),f.y),f.z);
      }
      float fbm(vec3 p) {
        float sum=0., a=.55;
        for(int i=0;i<5;i++) {
          sum+=a*noise(p);
          p=vec3(p.y+7.1,p.z-1.7,p.x+5.1)*2.07;
          a*=.49;
        }
        return sum;
      }
      void main() {
        vec3 dir=normalize(direction);
        vec3 p=dir*5.6;
        float warp=noise(p*.66+vec3(14.1,4.2,9.))*1.8;
        float density=fbm(p+warp);
        float lane=abs(dot(dir,normalize(vec3(.35,.90,-.47)))+.11*(warp-.7));
        float veil=exp(-pow(lane*4.1,2.));
        float amber=pow(max(1e-5,(density-.19)*1.37),2.35)*veil*step(.19,density);
        float dark=1.-.50*smoothstep(.45,.72,noise(p*2.9-4.));
        vec3 base=vec3(.00152,.00091,.00061);
        vec3 dust=mix(vec3(.10,.051,.033),vec3(.17,.092,.052),warp*.52);
        gl_FragColor=vec4(base+amber*dust*dark,1.);
        #include <colorspace_fragment>
      }`,
  });
}
function stellarPoints(scene) {
  const rand = random(400),
    p = [],
    c = [],
    size = [];
  for (let i = 0; i < 12600; i++) {
    const y = rand() * 2 - 1,
      a = rand() * TAU,
      r = Math.sqrt(1 - y * y);
    const brightness = rand() ** 6.4;
    const warm = rand();
    p.push(860 * r * Math.cos(a), 860 * y, 860 * r * Math.sin(a));
    c.push(
      0.072 + brightness * 1.03,
      0.069 + brightness * (0.83 + warm * 0.12),
      0.063 + brightness * (0.82 - warm * 0.25),
    );
    size.push(1.13 + brightness * 1.36);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('tint', new T.Float32BufferAttribute(c, 3));
  g.setAttribute('diameter', new T.Float32BufferAttribute(size, 1));
  const material = new T.ShaderMaterial({
    vertexShader:
      'attribute vec3 tint;attribute float diameter;varying vec3 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=diameter;c=tint;}',
    fragmentShader:
      'varying vec3 c;void main(){float r=1.-length(gl_PointCoord-.5)*2.;float a=r>0.?pow(max(1e-5,r),1.45):0.;gl_FragColor=vec4(c*a,a);\n' +
      output +
      '\n}',
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const points = new T.Points(g, material);
  points.renderOrder = -3;
  scene.add(points);
}

export async function makeSpace(scene) {
  scene.background = new T.Color('#050302');
  const sky = mesh(scene, new T.SphereGeometry(950, 48, 30), nebula());
  sky.renderOrder = -9;
  stellarPoints(scene);
  const loader = new T.TextureLoader();
  const [land, cloud, albedo, elevation] = await Promise.all(
    [earthUrl, cloudsUrl, moonColor, moonHeight].map((url) => loader.loadAsync(url)),
  );
  land.colorSpace = albedo.colorSpace = T.SRGBColorSpace;
  for (const t of [land, cloud, albedo, elevation]) {
    t.wrapS = T.RepeatWrapping;
    t.anisotropy = 4;
  }
  const earthCenter = [5.2, 3.5, 132],
    r = 16.1;
  const offset = { value: 0 },
    engineering = { value: false };
  const surface = mesh(
    scene,
    globe,
    shader(
      [
        'uniform sampler2D land; uniform sampler2D cloud; uniform float slide; uniform bool engineering;',
        'void main(){',
        'vec3 n=normalize(nW), eyes=viewDir();',
        'float raw=dot(n,sun), day=smoothstep(-.11,.37,raw);',
        'float light=.027+.53*day+.76*max(raw,0.);',
        'vec3 map=texture2D(land,st).rgb;',
        'float landMask=smoothstep(.008,.035,max(map.r,max(map.g*.82,map.b*.29)));',
        'float grain=dot(map,vec3(.34,.52,.14));',
        'vec3 water=mix(vec3(.019,.16,.49),vec3(.046,.30,.71),clamp(grain*17.,0.,1.));',
        'vec3 soil=pow(max(map,.0001),vec3(.61))*vec3(1.30,1.13,.95)+vec3(.022,.021,.015);',
        'float normalView=clamp(dot(n,eyes),0.,1.);',
        'float air=pow(max(1e-5,1.-normalView),1.82);',
        'vec3 halfV=normalize(sun+eyes+vec3(1e-5));',
        'float nh=max(1e-5,dot(n,halfV));',
        'float glint=.45*pow(nh,93.)+.13*pow(nh,21.);',
        'vec3 t=tangent(n);vec3 b=normalize(cross(n,t));',
        'vec2 shadowOffset=vec2(-dot(sun,t), dot(sun,b))*.007/(.35+max(raw,0.));',
        'float shadow=smoothstep(.14,.65,texture2D(cloud,st+vec2(slide,0.)+shadowOffset).r);',
        'vec3 color=mix(water+glint*vec3(.70,.89,1.),soil,landMask)*light*(1.-.36*shadow*day);',
        'color+=vec3(.046,.17,.35)*air*day;',
        'gl_FragColor=vec4(engineering?gridColor(color,n,eyes):color,1.);',
      ].join('\n'),
      { land: { value: land }, cloud: { value: cloud }, slide: offset, engineering },
    ),
    earthCenter,
    [r, r, r],
  );
  const clouds = mesh(
    scene,
    globe,
    shader(
      [
        'uniform sampler2D cloud; uniform float slide;',
        'void main(){',
        'vec3 n=normalize(nW); vec3 t=tangent(n); vec3 b=normalize(cross(n,t));',
        'float mu=dot(n,sun), day=smoothstep(-.16,.29,mu);',
        'vec2 st0=st+vec2(slide,0.); float c=texture2D(cloud,st0).r;',
        'vec2 shift=vec2(-dot(sun,t),dot(sun,b))*.0016;',
        'float rim=(c-texture2D(cloud,st0+shift).r);',
        'float density=smoothstep(.055,.60,c);',
        'vec3 color=vec3(.81,.91,1.)*(.022+.76*day+.70*max(0.,mu)+.35*rim*day);',
        'gl_FragColor=vec4(color,min(.98,density*.98));',
      ].join('\n'),
      { cloud: { value: cloud }, slide: offset },
      { transparent: true, depthWrite: false },
    ),
    earthCenter,
    [r * 1.0035, r * 1.0035, r * 1.0035],
  );
  clouds.renderOrder = -2;
  const atmosphere = (scale, strength, exponent) => {
    const m = mesh(
      scene,
      globe,
      shader(
        [
          'uniform float strength; uniform float power;',
          'void main(){',
          'vec3 n=normalize(nW);float f=clamp(dot(n,viewDir()),0.,1.);',
          'float lit=smoothstep(-.28,.22,dot(n,sun));',
          'float rim=pow(max(1e-5,1.-f),power)*lit;',
          'vec3 ice=mix(vec3(.035,.25,.87),vec3(.34,.77,1.46),pow(max(1e-5,1.-f),5.));',
          'gl_FragColor=vec4(ice,rim*strength);',
        ].join('\n'),
        { strength: { value: strength }, power: { value: exponent } },
        { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
      ),
      earthCenter,
      [r * scale, r * scale, r * scale],
    );
    m.renderOrder = -1;
    return m;
  };
  const airLayers = [atmosphere(1.012, 0.87, 10), atmosphere(1.035, 0.105, 14)];

  const moon = mesh(
    scene,
    globe,
    shader(
      [
        'uniform sampler2D albedo; uniform sampler2D height; uniform bool engineering;',
        'void main(){',
        'vec3 n=normalize(nW), t=tangent(n), b=normalize(cross(n,t));',
        'vec2 stepUV=vec2(.0013,.0021);',
        'float h0=texture2D(height,st).r;',
        'float dx=texture2D(height,st+vec2(stepUV.x,0.)).r-texture2D(height,st-vec2(stepUV.x,0.)).r;',
        'float dy=texture2D(height,st+vec2(0.,stepUV.y)).r-texture2D(height,st-vec2(0.,stepUV.y)).r;',
        'vec3 relief=normalize(n - dx*2.8*t - dy*2.7*b);',
        'float facing=dot(n,sun), incidence=max(0.,dot(relief,sun));',
        'float visible=max(0.,dot(n,viewDir()));',
        'float terminator=smoothstep(-.025,.043,facing+(h0-.45)*.065);',
        'float light=.006+terminator*(.43*incidence+.91*incidence/(incidence+visible+.12));',
        'vec3 regolith=pow(max(texture2D(albedo,st).rgb,vec3(1e-5)),vec3(.79))*vec3(1.48,1.39,1.29);',
        'vec3 color=regolith*light;',
        'gl_FragColor=vec4(engineering?gridColor(color,n,viewDir()):color,1.);',
      ].join('\n'),
      {
        albedo: { value: albedo },
        height: { value: elevation },
        engineering,
        sun: { value: v(-0.78, 0.62, 0.19).normalize() },
      },
    ),
    [-104, 2, -125],
    [12.7, 12.7, 12.7],
  );
  moon.rotation.set(0.12, 1.31, -0.28);
  return {
    earth: surface,
    moon,
    setEngineering(on) {
      engineering.value = on;
      clouds.visible = !on;
      for (const layer of airLayers) layer.visible = !on;
    },
    update(time) {
      surface.rotation.set(0.05, 0.62 + time * 0.0017, -0.23);
      clouds.rotation.copy(surface.rotation);
      offset.value = time * 0.00028;
    },
  };
}
