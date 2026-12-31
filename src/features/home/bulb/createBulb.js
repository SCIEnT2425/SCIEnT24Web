// The landing page's light bulb, modelled and lit in Three.js. No React in here:
// ScrollStage feeds it scroll progress (0..1) and asks it to draw.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

// How far each part slides along the bulb's axis, and when (0..1 of the explode phase)
const PARTS = {
  contact: { shift: -2.75, from: 0.0, to: 0.7 },
  cap: { shift: -2.3, from: 0.05, to: 0.75 },
  ring: { shift: -1.8, from: 0.1, to: 0.8 },
  stem: { shift: -1.3, from: 0.18, to: 0.9 },
  wires: { shift: -0.45, from: 0.26, to: 0.95 },
  filament: { shift: 0.35, from: 0.3, to: 1.0 },
  glass: { shift: 2.2, from: 0.05, to: 1.0 },
};

// Soft-edged light panel, so reflections in the glass fade out instead of ending in corners
function softbox() {
  const n = 64, data = new Uint8Array(n * n * 4);
  const edge = (t) => { const v = Math.min(1, Math.min(t, 1 - t) / 0.14); return v * v * (3 - 2 * v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 255 * edge((x + 0.5) / n) * edge((y + 0.5) / n), i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function studioEnvironment(renderer) {
  const s = new THREE.Scene();
  const map = softbox();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.045, 0.04, 0.036), side: THREE.BackSide })));
  const panel = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide, map, transparent: true, blending: THREE.AdditiveBlending })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  // Main window: a wide panel with a thin companion strip, like a studio softbox with a gap
  panel(3.0, 13, -6, 1.5, 3, '#ffffff', 4.6);
  panel(0.7, 12, -3.9, 1.5, 5.4, '#ffffff', 2.2);
  panel(2.0, 12, 6, 1, 3.2, '#fff4e4', 3.8);
  panel(0.5, 10, 4.4, 1, 5.2, '#fff4e4', 1.6);
  panel(7, 1.8, 0, 7, 1.5, '#ffffff', 2.4);
  panel(1.6, 11, -4.5, 0, -6, '#ffe2b8', 3);
  panel(1.6, 11, 5, 0, -6, '#ffe2b8', 3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.015).texture;
  pmrem.dispose();
  map.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

const lathe = (pts, mat, seg = 96) =>
  new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
const wire = (pts, r, mat, seg = 40) =>
  new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8), mat);

// Fine turning marks around the cap, plus faint wear, so the metal is not perfectly uniform
function machinedMetal() {
  const n = 256, data = new Uint8Array(n * n * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rows = Array.from({ length: n }, rnd);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * Math.PI * 2;
    const wear = 0.5 + 0.25 * Math.sin(a * 3 + y * 0.05) + 0.25 * Math.sin(a * 7 - y * 0.09);
    const v = 255 * clamp01(0.62 + rows[y] * 0.22 + wear * 0.14 + rnd() * 0.06), i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function glassProfile() {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI / 2 - (i / 10) * (Math.PI / 2 + Math.PI / 6);
    pts.push(V(Math.max(0, Math.cos(a)), Math.sin(a)));
  }
  [[0.64, -0.86], [0.495, -1.12], [0.432, -1.36], [0.412, -1.6]].forEach(([x, y]) => pts.push(V(x, y)));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(110).map((p) => [Math.max(0, p.x), p.y]);
}

export function createBulb(canvas, { reduceMotion = false, onLost } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const handleLost = () => onLost?.();
  canvas.addEventListener('webglcontextlost', handleLost);
  renderer.setClearColor(0x000000, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer);
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  const rig = new THREE.Group(); // tilt + pointer parallax
  const axis = new THREE.Group(); // spin around the bulb's own axis
  rig.add(axis);
  scene.add(rig);
  const g = {};
  for (const k of Object.keys(PARTS)) axis.add((g[k] = new THREE.Group()));

  /* materials */
  const grain = machinedMetal();
  const nickel = new THREE.MeshStandardMaterial({ color: '#d2c6ba', metalness: 1, roughness: 0.42, roughnessMap: grain, bumpMap: grain, bumpScale: 0.35, envMapIntensity: 1.25 });
  const lead = new THREE.MeshStandardMaterial({ color: '#d8ccbc', metalness: 1, roughness: 0.22, emissive: '#ff5a12', emissiveIntensity: 0 });
  // Wires pick up heat towards the filament end
  lead.onBeforeCompile = (sh) => {
    sh.vertexShader = ('varying float vH;\n' + sh.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = ('varying float vH;\n' + sh.fragmentShader).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= smoothstep(-.75,.12,vH);');
  };
  const solder = new THREE.MeshStandardMaterial({ color: '#d9d2c6', metalness: 1, roughness: 0.38 });
  const vitrite = new THREE.MeshPhysicalMaterial({ color: '#191614', metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 2.2 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c08a4a', metalness: 1, roughness: 0.35 });
  // Glass on black is almost only reflections, so add the reflections and skip costly refraction.
  // The filament's lamp is ignored here: it would leave hot dots on every curve.
  const noLamps = THREE.ShaderChunk.lights_fragment_begin.replaceAll('NUM_POINT_LIGHTS', '0');
  // Instead each glass surface traces its own mirror image of the glowing wire.
  const wireEnds = { fa: { value: V(0, 0) }, fb: { value: V(0, 0) }, glow: { value: 0 } };
  const wireGLSL = `uniform vec3 fa; uniform vec3 fb; uniform float glow;
    float wireDist(vec3 P, vec3 R){ vec3 u = fb-fa, w = P-fa; float b = dot(R,u), c = dot(u,u), d = dot(R,w), e = dot(u,w);
      float t = clamp((e-b*d)/max(c-b*b,1e-4),0.,1.); vec3 q = fa+t*u; float s = max(dot(q-P,R),0.); return length(P+s*R-q); }
    `;
  const glassMat = (side, strength) =>
    Object.assign(new THREE.MeshPhysicalMaterial({
      color: '#000000', roughness: 0.03, ior: 1.5, envMapIntensity: strength,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side,
    }), {
      onBeforeCompile(sh) {
        Object.assign(sh.uniforms, wireEnds);
        sh.vertexShader = ('varying vec3 vObj;\n' + sh.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
        sh.fragmentShader = ('varying vec3 vObj;\n' + wireGLSL + sh.fragmentShader)
          // Blown glass is never optically perfect: bend the reflections very slightly
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            normal = normalize(normal + 0.011*vec3(sin(vObj.y*7.+vObj.x*3.), sin(vObj.x*6.-vObj.z*5.), sin(vObj.z*8.+vObj.y*4.)));`)
          .replace('#include <lights_fragment_begin>', noLamps)
          .replace('#include <opaque_fragment>', `{
            vec3 P = -vViewPosition, I = normalize(P); float c = abs(dot(normal,I));
            float F = 0.05+0.95*pow(1.-c,5.); float d = wireDist(P, reflect(I,normal));
            outgoingLight *= mix(vec3(1.), vec3(1.05,.6,.36), glow); // room reflections warm up once it is lit
            outgoingLight += glow*F*(vec3(1.,.5,.14)*16.*exp(-d*d/.0012) + vec3(1.,.3,.04)*.7*exp(-d/.09));
          }
          #include <opaque_fragment>`);
      },
    });
  const rimMat = (strength, power) =>
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { lit: { value: 0 }, strength: { value: strength }, power: { value: power }, ...wireEnds },
      vertexShader: `varying vec3 n; varying vec3 P; varying vec3 o;
        void main(){ vec4 m = modelViewMatrix*vec4(position,1.); o = position; n = normalize(normalMatrix*normal); P = m.xyz; gl_Position = projectionMatrix*m; }`,
      // A crisp edge line with a faint falloff; brighter where the glass is nearer the filament
      fragmentShader: `uniform float lit; uniform float strength; uniform float power; varying vec3 n; varying vec3 P; varying vec3 o;
        ${wireGLSL}
        void main(){ float f = 1.-abs(dot(normalize(n),normalize(P)));
          float d = length(P-clamp(dot(P-fa,fb-fa)/dot(fb-fa,fb-fa),0.,1.)*(fb-fa)-fa);
          float near = 1./(1.+0.55*d*d);
          float vary = .72+.28*sin(o.y*2.3+1.)*sin(atan(o.z,o.x)*2.+.6);
          float edge = pow(f,power*2.6)*2.4 + pow(f,power)*.13;
          vec3 hot = mix(vec3(1.,.27,.03), vec3(1.,.5,.14), pow(f,power*3.));
          vec3 c = mix(vec3(.5,.55,.62)*.5, hot*5.0*near, lit);
          gl_FragColor = vec4(min(c*edge*vary*strength, vec3(1.45)),1.); }`,
    });
  const rims = [];
  const addGlass = (group, pts, env1, rimStrength, power) => {
    const back = lathe(pts, glassMat(THREE.BackSide, env1 * 0.45), 128);
    const front = lathe(pts, glassMat(THREE.FrontSide, env1), 128);
    const rim = lathe(pts, rimMat(rimStrength, power), 128);
    rims.push(rim.material);
    back.renderOrder = 1; front.renderOrder = 3; rim.renderOrder = 4;
    group.add(back, front, rim);
  };

  /* glass envelope */
  // Lathe normals face outward only when the profile runs bottom to top
  addGlass(g.glass, glassProfile().reverse(), 1.25, 1.0, 3.4);
  // Inner wall of the glass: a second, fainter edge line gives it thickness
  const inner = lathe(glassProfile().reverse().map(([x, y]) => [x * 0.972, y * 0.978]), rimMat(0.42, 3.4), 128);
  inner.renderOrder = 2;
  rims.push(inner.material);
  g.glass.add(inner);

  // Smooth glow just outside the glass. The invisible depth copy keeps it from fogging the inside.
  const depthOnly = lathe(glassProfile().reverse(), new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide }), 128);
  depthOnly.renderOrder = 8;
  const prof = glassProfile().reverse();
  const shellPts = prof.map(([x, y], i) => {
    const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    return [Math.max(0, x + (dy / l) * 0.32), y - (dx / l) * 0.32];
  });
  const glowMat = rimMat(1, 1);
  glowMat.side = THREE.BackSide;
  glowMat.fragmentShader = `uniform float lit; varying vec3 n; varying vec3 P; varying vec3 o; ${wireGLSL}
    void main(){ float t = clamp(abs(dot(normalize(n),normalize(P)))/.65,0.,1.);
      float d = length(P-clamp(dot(P-fa,fb-fa)/dot(fb-fa,fb-fa),0.,1.)*(fb-fa)-fa);
      gl_FragColor = vec4(vec3(1.,.3,.045)*lit*.24*pow(t,4.5)/(1.+.5*d*d)*smoothstep(-1.6,-.9,o.y),1.); }`;
  const shell = lathe(shellPts, glowMat, 128);
  shell.renderOrder = 9;
  rims.push(glowMat);
  g.glass.add(depthOnly, shell);

  /* stem: flared foot, tube, flattened press, rod and button */
  addGlass(g.stem, [[0.36, -1.58], [0.34, -1.5], [0.25, -1.38], [0.17, -1.24], [0.135, -1.08], [0.13, -0.92], [0.15, -0.84], [0.12, -0.76], [0.05, -0.7], [0.045, -0.6], [0.045, -0.36], [0.09, -0.33], [0.1, -0.29], [0.07, -0.25], [0, -0.24]], 1.8, 0.55, 2);
  addGlass(g.stem, [[0.05, -1.75], [0.05, -0.95]], 1.4, 0.4, 2);

  /* lead-in and support wires */
  const half = 0.45;
  for (const s of [-1, 1]) {
    g.wires.add(wire([V(s * 0.07, -1.3), V(s * 0.08, -0.84), V(s * 0.17, -0.6), V(s * 0.36, -0.12), V(s * half, 0.08)], 0.012, lead));
    const hook = [V(s * 0.05, -0.29), V(s * 0.12, -0.14), V(s * 0.17, 0.09), V(s * 0.2, 0.135), V(s * 0.17, 0.155), V(s * 0.145, 0.12)];
    g.wires.add(wire(hook, 0.007, lead));
    const clip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), lead);
    clip.position.set(s * half, 0.08, 0);
    g.wires.add(clip);
  }

  /* coiled tungsten filament */
  class Coil extends THREE.Curve {
    getPoint(t, out = new THREE.Vector3()) {
      const a = t * Math.PI * 2 * 84;
      const r = 0.02 * Math.min(1, Math.min(t, 1 - t) * 40);
      const x = lerp(-half, half, t);
      const sag = 0.08 + 0.045 * Math.sin(Math.PI * t) + 0.012 * Math.cos(t * Math.PI * 6);
      return out.set(x, sag + Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  const tungsten = new THREE.MeshStandardMaterial({ color: '#8d8780', metalness: 1, roughness: 0.35, emissive: '#ff8a2a', emissiveIntensity: 0 });
  // White-hot in the middle, cooling to orange where the wires carry the heat away
  tungsten.defines = { ...tungsten.defines, USE_UV: '' };
  tungsten.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `
      float heat = smoothstep(0.,.16,vUv.x)*smoothstep(0.,.16,1.-vUv.x);
      totalEmissiveRadiance *= mix(vec3(.3,.13,.05), vec3(1.,1.15,1.5), heat);`);
  };
  g.filament.add(new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 1700, 0.0062, 5), tungsten));

  const light = new THREE.PointLight('#ff9a3c', 0, 0, 1.6);
  light.position.y = 0.1;
  g.filament.add(light);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 256;
  const hc = haloCanvas.getContext('2d');
  const grad = hc.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    grad.addColorStop(t, `rgba(255,112,22,${(Math.pow(1 - t, 3.4)).toFixed(4)})`);
  }
  hc.fillStyle = grad;
  hc.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  halo.position.y = 0.05;
  halo.renderOrder = 0;
  g.filament.add(halo);

  /* insulating ring between glass and cap */
  g.ring.add(lathe([[0.3, -1.6], [0.4, -1.6], [0.415, -1.585], [0.415, -1.54], [0.4, -1.525], [0.3, -1.525], [0.3, -1.6]], vitrite));
  g.ring.add(lathe([[0.27, -1.59], [0.302, -1.59], [0.302, -1.52], [0.27, -1.52], [0.27, -1.59]], brass));

  /* B22 bayonet cap, the type used in India, kept the same all the way through */
  const capMat = nickel.clone();
  capMat.side = THREE.DoubleSide;
  g.cap.add(lathe([[0.3, -2.4], [0.335, -2.395], [0.35, -2.375], [0.352, -2.34], [0.352, -1.93], [0.36, -1.9], [0.385, -1.875], [0.415, -1.855], [0.425, -1.83], [0.427, -1.6], [0.437, -1.575], [0.437, -1.545], [0.427, -1.525], [0.412, -1.525], [0.412, -1.6]], capMat));
  for (const s of [-1, 1]) {
    const pin = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.075, 6, 20), nickel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(s * 0.385, -2.2, 0);
    g.cap.add(pin);
  }

  /* black vitrite base with its two contacts */
  const basePts = [[0, -2.5], [0.2, -2.5], [0.23, -2.485], [0.245, -2.45], [0.3, -2.43], [0.315, -2.4], [0.315, -2.36], [0, -2.36]];
  g.contact.add(lathe(basePts, vitrite));
  // Black on black: a faint edge light keeps it readable, most of all on phones
  const baseEdge = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 n; varying vec3 v;
      void main(){ vec4 m = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }`,
    fragmentShader: `varying vec3 n; varying vec3 v;
      void main(){ gl_FragColor = vec4(vec3(.42,.34,.26)*(.12+pow(1.-abs(dot(normalize(n),normalize(v))),2.)),1.); }`,
  });
  g.contact.add(lathe(basePts, baseEdge));
  for (const s of [-1, 1]) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 16), solder);
    dot.scale.y = 0.55;
    dot.position.set(s * 0.11, -2.5, 0);
    g.contact.add(dot);
  }

  /* post */
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0, 1.6);
  // Mostly tight glow with a little wide spill; a wide bloom fogs the clear glass
  bloom.compositeMaterial.uniforms.bloomFactors.value = [1, 0.85, 0.5, 0.16, 0.07];
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // A trace of grain hides the banding that dark gradients show on most screens
  const dither = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 v;
      void main(){ vec4 c = texture2D(tDiffuse,v); float n = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor = vec4(max(c.rgb+(n-.5)*(1.6/255.),0.),1.); }`,
  });
  composer.addPass(dither);

  let w = 1, h = 1, p = 0, portrait = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function pose() {
    const back = ease(range(p, 0.85, 0.965)); // reassembly
    const lit = ease(range(p, 0.012, 0.055));
    const tilt = ease(range(p, 0.05, 0.36)) * (1 - back);
    const ex = range(p, 0.3, 0.68) * (1 - back);

    for (const [k, c] of Object.entries(PARTS)) g[k].position.y = c.shift * ease(range(ex, c.from, c.to));

    // Wide screens lay the bulb on its side; tall screens leave it upright so the parts still fit
    rig.rotation.z = -tilt * (portrait ? 0 : Math.PI / 2);
    rig.rotation.x = 0.06 + pointer.y * 0.09 + tilt * (portrait ? 0.12 : 0);
    rig.rotation.y = pointer.x * 0.16 - tilt * 0.22;
    axis.rotation.y = 0.12 + tilt * 0.5;

    // Frame from the real extent of the parts, so nothing is ever cropped
    const top = 1 + g.glass.position.y;
    const bottom = -2.53 + g.contact.position.y;
    axis.position.y = -(top + bottom) / 2;
    const length = top - bottom;
    const c = Math.abs(Math.cos(rig.rotation.z)), s = Math.abs(Math.sin(rig.rotation.z));
    const needH = Math.max(length * c + 2 * s, 3.53) * 1.14; // same scale while it turns
    const needW = (length * s + 2 * c) * 1.12;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, Math.max(needH, needW / camera.aspect) / (2 * tan) + 1);
    camera.lookAt(0, 0, 0);

    const power = lit * (1 + 0.15 * back);
    tungsten.emissive.setRGB(1, lerp(0.1, 0.33, lit), lerp(0.01, 0.045, lit));
    tungsten.emissiveIntensity = power * 9;
    // The wires are hot only while they still hold the filament
    lead.emissiveIntensity = power * 2.4 * (1 - 0.85 * ease(range(ex, 0.3, 0.9)));
    light.intensity = power * 7;
    halo.material.opacity = power * 0.1;
    halo.scale.setScalar(4.2);
    bloom.strength = power * 0.8;
    camera.updateMatrixWorld();
    rig.updateMatrixWorld(true);
    for (const [u, x] of [[wireEnds.fa, -half], [wireEnds.fb, half]])
      u.value.set(x, 0.11, 0).applyMatrix4(g.filament.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    wireEnds.glow.value = power;
    rims.forEach((m) => { m.uniforms.lit.value = lit; });
    scene.environmentIntensity = lerp(1, 0.72, lit);
  }

  return {
    // Compiles the shaders without blocking the page, for the same target the composer draws to
    prepare() {
      renderer.setRenderTarget(composer.renderTarget1);
      const compiled = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      return compiled;
    },
    setProgress(v) { p = clamp01(v); },
    setPointer(x, y) { if (!reduceMotion) { pointer.tx = x; pointer.ty = y; } },
    // Returns true while the pointer easing still needs more frames
    render(dt = 0.016) {
      const k = 1 - Math.exp(-dt * 5);
      pointer.x += (pointer.tx - pointer.x) * k;
      pointer.y += (pointer.ty - pointer.y) * k;
      pose();
      composer.render();
      return Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.002;
    },
    resize(width, height) {
      w = width; h = height; portrait = w / h < 0.85;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', handleLost);
      scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); });
      env.dispose(); haloTex.dispose(); grain.dispose(); dither.dispose(); bloom.dispose(); target.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
