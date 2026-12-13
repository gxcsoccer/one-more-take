import * as THREE from 'three';
import type { Get } from './iceKitchen';
import { meshes } from '../assets';
import { group, glow, put, plaque } from './workshop';
import { glowTexture } from './track';
import type { Slot } from './iceRails';
import { cells, spoon, span, type Material } from '../../sim/ice';

// A smooth bowl and a single tapered handle share a temperature field.
// The material stays on the spoon when it is picked up or turned round.
function shape(model: THREE.Group, metal: boolean) {
  const coat = new THREE.MeshStandardMaterial({
    color: metal ? 0xc7e3f7 : 0xbf6e2e,
    roughness: metal ? 0.23 : 0.51,
    metalness: metal ? 0.72 : 0,
  });
  const bowl = new THREE.LatheGeometry(
    [
      [0, -1.44],
      [1.7, -1.28],
      [2.74, -0.8],
      [3.43, 0.13],
      [3.44, 0.47],
      [3.16, 0.6],
      [2.51, -0.34],
      [1.7, -0.75],
      [0, -0.93],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    48
  );
  const scoop = put(model, new THREE.Mesh(bowl, coat), -5.22, 0.58, 0);
  scoop.scale.set(1.035, 1, 1.03);
  scoop.rotation.x = 0.17;
  model.rotation.x = 0.25;
  const edge = new THREE.Shape();
  edge.moveTo(-2.24, 1);
  edge.bezierCurveTo(0.85, 0.62, 4.7, 1.77, 6.75, 1.73);
  edge.bezierCurveTo(9.14, 1.73, 9.14, -1.73, 6.75, -1.73);
  edge.bezierCurveTo(4.7, -1.77, 0.85, -0.62, -2.24, -1);
  edge.closePath();
  const hole = new THREE.Path();
  hole.absarc(6.84, 0, 0.75, 0, Math.PI * 2, false);
  edge.holes.push(hole);
  const handle = new THREE.ExtrudeGeometry(edge, {
    depth: 0.69,
    bevelSegments: 3,
    bevelSize: 0.19,
    bevelThickness: 0.22,
  });
  put(model, new THREE.Mesh(handle, coat), 0, 0.47, 0).rotation.x = -Math.PI / 2;
}

let soft: THREE.Texture | undefined;
function contact(root: THREE.Group) {
  const foot = group(root);
  for (const [x, z, w, d, a] of [
    [-4.72, 0.43, 11.72, 8.34, 0.99],
    [3.59, 0.42, 14.8, 4.96, 0.956],
  ]) {
    const mesh = plaque(foot, x, 0, z, w, d, (soft ??= glowTexture()));
    mesh.rotation.x = -Math.PI / 2;
    mesh.material.color.setHex(0x1a1008);
    mesh.material.opacity = a;
  }
  foot.visible = false;
  return (seat?: Slot) => {
    foot.visible = !!seat;
    if (!seat) return;
    foot.position.set(seat.x, seat.shadowY, seat.z);
    foot.scale.x = seat.scale;
  };
}

/** The flying spoon starts exactly where the one baked into the ice
 * ends. Its body shares the same parent as the rails and both trays. */
export function release(body: THREE.Group, stand: THREE.Group, scale: number, tray: Slot, t: number) {
  const u = t * t * (3 - 2 * t);
  const { x, z } = stand.position;
  const arc = Math.sin(t * Math.PI);
  const mix = THREE.MathUtils.lerp;
  body.position.set(
    mix(x, tray.x, u) - 8.6 * arc,
    mix(4.86 + 18.438 * scale, tray.y, t) + 44 * t * (1 - t),
    mix(z - 2.016 * scale, tray.z, u)
  );
  body.rotation.set(0.332 * (1 - u), 0, 0.38 * arc);
  body.scale.setScalar(mix(0.899 * scale, tray.scale, u));
}

export function utensil(root: THREE.Group, get: Get, material: Material) {
  const state = spoon(material),
    body = group(root),
    model = get(material === 'steel' ? 'spoon-steel' : 'spoon-wood');
  body.add(model);
  const metal = material === 'steel',
    width = span;
  if (!model.children.length) shape(model, metal);
  const data = new Uint8Array(cells * 4);
  const map = new THREE.DataTexture(data, cells, 1);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const gleam = { value: -1 };
  // Map each mesh to the spoon's own X axis once. A baked, centred spoon
  // simply samples .5 + position.x / width. A flipped or scaled camera
  // insert must still heat the end that touches its burner.
  body.updateWorldMatrix(true, true);
  const inverse = body.matrixWorld.clone().invert();
  for (const part of meshes(body)) {
    part.castShadow = part.receiveShadow = true;
    const e = inverse.clone().multiply(part.matrixWorld).elements;
    const axis = new THREE.Vector4(e[0], e[4], e[8], e[12]).divideScalar(width);
    const paint = (src: THREE.Material) => {
      const m = src.clone();
      m.customProgramCacheKey = () => (metal ? 'heated-steel' : 'heated-maple');
      m.onBeforeCompile = (shader) => {
        shader.uniforms.spoonAxis = { value: axis };
        shader.uniforms.gleam = gleam;
        shader.uniforms.temperatures = { value: map };
        shader.uniforms.wooden = { value: !metal };
        shader.vertexShader =
          'uniform vec4 spoonAxis; varying float along;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n along=.5+dot(spoonAxis,vec4(transformed,1.));'
          );
        shader.fragmentShader =
          'uniform float gleam; uniform sampler2D temperatures; uniform bool wooden; varying float along;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          float q = texture2D(temperatures, vec2(along,.5)).r;
          if (wooden) {
            float trace=smoothstep(.077,.089,q)*(1.-smoothstep(.094,.103,q));
            float soak=smoothstep(.095,.27,q);
            vec3 grain=outgoingLight*vec3(.178,.074,.062)+vec3(.016,.004,.003);
            outgoingLight=mix(outgoingLight,grain,soak)*(1.-.55*smoothstep(.31,.64,q));
            outgoingLight=mix(outgoingLight,vec3(.44,.006,.001),trace);
          } else {
            float rim=smoothstep(.48,1.39,dot(outgoingLight,vec3(.24,.66,.1)));
            #ifdef USE_COLOR
              rim=max(rim,.87*smoothstep(.76,.96,vColor.r));
            #endif
            vec3 orange=mix(vec3(.49,.007,.001),vec3(1.18,.096,.0041),smoothstep(.24,.72,q));
            vec3 fire=orange*(.45+.45*smoothstep(.08,.52,outgoingLight.g))
                      +outgoingLight*vec3(.43,.055,.0015)+rim*vec3(1.01,.432,.122);
            outgoingLight=mix(outgoingLight,fire,smoothstep(.045,.235,q));
          }
          vec3 sparkle = wooden ? vec3(.46,.26,.087) : vec3(.52,.69,.82);
          outgoingLight += vec3(.06,.19,.15)*max(0.,gleam);
          outgoingLight += sparkle * (1.0 - smoothstep(.0,.13,abs(along - gleam)));
          #include <opaque_fragment>
        `
          );
      };
      return m;
    };
    part.material = Array.isArray(part.material) ? part.material.map(paint) : paint(part.material);
  }
  const halos = Array.from({ length: metal ? 4 : 0 }, (_, i) => glow(model, 0xff6908, (i - 1.5) * 4.42, 1, 3, 10.8));
  const cue = glow(body, 0x51ffef, 0, -0.68, -0.6, 25);
  cue.scale.set(25, 14, 1);
  cue.visible = false;
  function colour(shine = -1) {
    cue.visible = shine > 0;
    cue.material.opacity = Math.max(0, shine) * 0.53;
    gleam.value = shine;
    let dirty = false;
    state.surface.forEach((v, i) => {
      const value = Math.min(255, Math.round(255 * v));
      if (data[i * 4] !== value) {
        data[i * 4] = value;
        dirty = true;
      }
    });
    if (dirty) map.needsUpdate = true;
    halos.forEach((o, i) => {
      o.material.opacity = 0.15 * Math.max(0, state.surface[Math.floor((cells * (i + 0.5)) / 4)] - 0.1);
    });
  }
  return Object.assign(state, { body, colour, contact: contact(root) });
}
