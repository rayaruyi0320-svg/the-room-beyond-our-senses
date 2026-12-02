import * as THREE from 'three';
import { SCENT_SOURCES } from './settings.js';

// Per-particle alpha lets the doorway trail fade while each source moves differently.
// Each mark is an instanced world-sized quad, not a screen-space point icon.
const vertexShader = `
  attribute vec3 aCenter;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aAngle;
  attribute float aVariant;
  uniform float uShape;
  uniform float uSlope;
  varying vec2 vMark;
  varying float vAlpha;
  varying float vVariant;
  void main() {
    vMark = position.xy;
    vAlpha = aAlpha;
    vVariant = aVariant;
    float c = cos(aAngle), s = sin(aAngle);
    vec2 offset = mat2(c,-s,s,c) * position.xy * aSize * 0.5;
    vec4 center = modelViewMatrix * vec4(aCenter,1.0);
    if (uShape < 0.5 || (uShape < 1.5 && aVariant > 0.25)) {
      // Deposits lie along the anchor plane and follow an edited trail's slope.
      center = modelViewMatrix * vec4(aCenter + vec3(offset.x,offset.y*uSlope,offset.y),1.0);
    } else {
      // Released marks have a stable, rotated silhouette with perspective scaling.
      center.xy += offset;
    }
    gl_Position = projectionMatrix * center;
  }
`;
const fragmentShader = `
  uniform vec3 uColor;
  uniform float uShape;
  varying vec2 vMark;
  varying float vAlpha;
  varying float vVariant;
  void main() {
    vec2 p=vMark;
    float field;
    float edge;
    if(uShape<0.5) {
      // Broken, asymmetric patch; no literal footprint or molecule claim.
      float r=length(p*vec2(1.0,1.3));
      float boundary=0.68+0.12*sin(atan(p.y,p.x)*5.0+vVariant*8.0);
      field=r-boundary;
      edge=0.055;
    } else if(uShape<1.5) {
      // A retained/released strand, not an airborne spherical cloud.
      float curve=0.22*sin(p.x*3.8+vVariant*5.0);
      field=max(abs(p.y-curve)-0.11,abs(p.x)-0.87);
      edge=0.035;
    } else if(uShape<2.5) {
      // Small mixture clumps alternate with open arcs, never complete rings.
      if(vVariant<0.45) {
        field=min(length(p-vec2(-0.24,0.1))-0.25,
          min(length(p-vec2(0.2,0.22))-0.22,length(p-vec2(0.12,-0.25))-0.23));
      } else {
        field=max(abs(length(p)-0.6)-0.09,-p.x-0.3);
      }
      edge=0.03;
    } else {
      // Narrow, uneven leaf-like marks for a local plant cue.
      field=length(vec2(p.x*1.8,p.y*0.72))-0.55+0.05*sin(p.y*5.0+vVariant*6.0);
      edge=0.04;
    }
    float mask=1.0-smoothstep(-edge,edge,field);
    if(mask*vAlpha<0.005) discard;
    float rim=smoothstep(-0.11,-0.025,field);
    vec3 ink=mix(uColor,uColor*0.35,rim*0.75);
    gl_FragColor=vec4(ink,mask*vAlpha);
    #include <colorspace_fragment>
  }
`;

function seededRandom(name) {
  let state = [...name].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 12345) >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createScentLayer(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const sources = new Map();
  let editing = false;

  for (const original of SCENT_SOURCES) {
    const source = { ...original, position: [...original.position], size: 1, density: 1, endHeight: 0 };
    const random = seededRandom(source.id);
    const baseCount = source.type === 'window' ? 110 : source.type === 'trail' ? 42 : source.type === 'cloud' ? 64 : 48;
    const count = baseCount * 3;
    const positions = new Float32Array(count * 3);
    const alphas = new Float32Array(count);
    const sizes = new Float32Array(count);
    const seeds = Array.from({ length: count }, (_, i) => ({
      progress: random(),
      angle: random() * Math.PI * 2,
      distance: Math.sqrt(random()),
      height: random(),
      phase: random() * Math.PI * 2,
      lane: i % 3 - 1,
    }));

    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
    geometry.setAttribute('aCenter', new THREE.InstancedBufferAttribute(positions, 3));
    geometry.setAttribute('aAngle',new THREE.InstancedBufferAttribute(new Float32Array(seeds.map(seed=>seed.angle)),1));
    geometry.setAttribute('aVariant',new THREE.InstancedBufferAttribute(new Float32Array(seeds.map((seed,i)=>source.type==='cloud'?(i%4===0?0:0.6):seed.height)),1));
    geometry.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(alphas, 1));
    geometry.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0.5), 3);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uSlope: { value: 0 },
        uColor: { value: new THREE.Color(source.color) },
        uShape: { value: source.type === 'trail' ? 0 : source.type === 'cloud' ? 1 : ['plant', 'window'].includes(source.type) ? 3 : 2 },
      },
      vertexShader, fragmentShader, transparent: true,
      depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    });
    const points = new THREE.Mesh(geometry, material);
    points.position.set(...source.position);
    if (source.direction) points.rotation.y = Math.atan2(source.direction[0], source.direction[1]);
    group.add(points);
    sources.set(source.id, { source, points, positions, alphas, sizes, seeds, baseCount });
  }

  function update(time, camera) {
    if (!group.visible) return;
    for (const { source, points, positions, alphas, sizes, seeds } of sources.values()) {
      const anchor = points.position;
      const localCamera = camera.position.clone().sub(anchor).applyAxisAngle(new THREE.Vector3(0, 1, 0), -points.rotation.y);
      const segment = source.type === 'window'
        ? new THREE.Vector3(...source.end).sub(anchor)
        : new THREE.Vector3(0, source.endHeight, source.length || 0);
      const progressOnTrail = THREE.MathUtils.clamp(localCamera.dot(segment) / Math.max(segment.lengthSq(), 0.0001), 0, 1);
      const distance = source.type === 'trail' || source.type === 'window'
        ? localCamera.distanceTo(segment.multiplyScalar(progressOnTrail))
        : camera.position.distanceTo(anchor);
      // Approach makes a trace legible; outside the threshold it disappears.
      const proximity = editing ? 1 : 1 - THREE.MathUtils.smoothstep(distance, 0.85, source.revealDistance);
      seeds.forEach((seed, i) => {
        const index = i * 3;
        const { angle, height, phase, progress } = seed;
        if (source.type === 'trail') {
          // Discrete deposited patches. Patch spacing is composition, not measured footsteps.
          const patch = Math.floor(progress * 7);
          const center = (patch + 0.5) / 7;
          const along = THREE.MathUtils.clamp(center + Math.cos(angle) * seed.distance * 0.042, 0, 1);
          const lateral = Math.sin(patch * 2.3) * source.spread * 0.4;
          const released = i % 6 === 0;
          positions[index] = lateral + Math.sin(angle) * source.spread * seed.distance * 0.65
            + (released ? Math.sin(time * 0.35 + phase) * 0.018 : 0);
          positions[index + 1] = 0.012 + height * 0.025 + along * source.endHeight
            + (released ? 0.025 * (1 + Math.sin(time * 0.3 + phase)) : 0);
          positions[index + 2] = along * source.length;
          // Uneven deposits, not an automatic old-to-new or concentration gradient.
          const patchStrength = 0.68 + 0.32 * Math.sin(patch * 1.7 + 0.8) ** 2;
          alphas[i] = source.intensity * proximity * (0.9 + 0.1 * patchStrength)
            * Math.exp(-source.decayRate * seed.distance * 0.3);
          sizes[i] = 0.13 + height * 0.13;
        } else if (source.type === 'window') {
          // Measured sill line; plants near the right end get denser local cues.
          // Marks stay near the window plane instead of floating in front of the wall.
          const along = i < seeds.length * 0.65 ? progress
            : i < seeds.length * 0.84 ? 0.83 + (progress - 0.5) * 0.13
              : 0.97 + (progress - 0.5) * 0.06;
          const t = THREE.MathUtils.clamp(along, 0, 1);
          const dx = source.end[0] - anchor.x, dz = source.end[2] - anchor.z;
          const segmentLength = Math.hypot(dx, dz);
          const normalOffset = (seed.distance - 0.5) * source.spread;
          positions[index] = dx * t - dz / segmentLength * normalOffset;
          positions[index + 1] = (source.end[1] - anchor.y) * t + 0.015
            + height * (t > 0.78 ? 0.11 : 0.055);
          positions[index + 2] = dz * t + dx / segmentLength * normalOffset;
          alphas[i] = source.intensity * proximity * (0.75 + height * 0.2)
            * (0.88 + 0.12 * Math.sin(time * 0.65 + phase));
          sizes[i] = 0.10 + height * 0.055;
        } else if (source.type === 'cloud') {
          // Retained surface marks + a minority of gently released marks.
          // The anchor approximates the surface; this is not mesh-conforming deposition.
          const retained = i % 4 !== 0;
          const age = (time * (0.045 + height * 0.025) + progress) % 1;
          const envelope = Math.sin(Math.PI * age) ** 2;
          const travel = retained ? 0 : age * 0.16;
          positions[index] = Math.cos(angle) * source.spread * seed.distance + Math.sin(phase) * travel;
          positions[index + 1] = 0.012 + height * 0.035 + (retained ? 0 : age * 0.15);
          positions[index + 2] = Math.sin(angle) * source.spread * seed.distance * 0.75 + Math.cos(phase) * travel;
          alphas[i] = source.intensity * proximity * (retained ? 1 : 0.95 * Math.min(1,envelope*2.5))
            * Math.exp(-source.decayRate * (retained ? seed.distance * 0.2 : age));
          sizes[i] = retained ? 0.12 + height * 0.08 : 0.18 + age * 0.12;
        } else {
          // Replenished local mixture. Lateral spreading, no imposed hot-food updraft.
          const age = (time * (0.12 + height * 0.08) + progress) % 1;
          const envelope = Math.sin(Math.PI * age) ** 2;
          const radius = source.spread * (0.25 + age * 0.85) * seed.distance;
          positions[index] = Math.cos(angle) * radius + Math.sin(phase + time * 0.3) * 0.012;
          positions[index + 1] = 0.015 + height * 0.06 + Math.sin(age * Math.PI) * height * 0.045;
          positions[index + 2] = Math.sin(angle) * radius;
          alphas[i] = source.intensity * proximity * Math.min(1,envelope*3) * Math.exp(-source.decayRate * age * 0.5);
          sizes[i] = (height < 0.45 ? 0.11 : 0.19) + height * 0.035;
        }
        sizes[i] *= source.size;
      });
      points.geometry.attributes.aCenter.needsUpdate = true;
      points.geometry.attributes.aAlpha.needsUpdate = true;
      points.geometry.attributes.aSize.needsUpdate = true;
    }
  }

  const ranges = { size: [0.2, 3], density: [0.1, 3], spread: [0.03, 2],
    intensity: [0, 1], revealDistance: [0.9, 6], decayRate: [0, 4], length: [0.1, 8], endHeight: [-4, 4] };

  function configure(id, patch) {
    const item = sources.get(id);
    if (!item || !patch || typeof patch !== 'object') return;
    const { source, points } = item;
    if (Array.isArray(patch.position) && patch.position.length === 3 && patch.position.every(Number.isFinite)) {
      points.position.fromArray(patch.position);
    }
    if (Array.isArray(patch.direction) && patch.direction.length === 2 && patch.direction.every(Number.isFinite)
      && Math.hypot(...patch.direction) > 0.0001) {
      points.rotation.y = Math.atan2(patch.direction[0], patch.direction[1]);
    }
    for (const [key, [min, max]] of Object.entries(ranges)) {
      if (Number.isFinite(patch[key])) source[key] = THREE.MathUtils.clamp(patch[key], min, max);
    }
    points.geometry.instanceCount = Math.round(item.baseCount * source.density);
    points.material.uniforms.uSlope.value = source.type === 'trail' ? source.endHeight / source.length : 0;
    points.geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0, 0), (source.type === 'window' ? new THREE.Vector3(...source.end).distanceTo(points.position) : source.length || 0)
        + source.spread + Math.abs(source.endHeight) + 2);
  }
  function snapshot() {
    return Object.fromEntries([...sources].map(([id, { source, points }]) => [id, {
      position: points.position.toArray(),
      ...Object.fromEntries(Object.keys(ranges).filter(key => Number.isFinite(source[key])).map(key => [key, source[key]])),
      ...(source.type === 'trail' ? {direction: [Math.sin(points.rotation.y), Math.cos(points.rotation.y)]} : {}),
    }]));
  }
  for (const id of sources.keys()) configure(id, {});
  return { group, update, configure, snapshot,
    setEditing(value) { editing = value; },
    setPosition(id, point) { configure(id, {position: point.toArray()}); },
    setTrail(id, direction, length) { configure(id, {direction, length}); },
  };
}
