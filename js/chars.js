// Personajes: carga de GLB, materiales y animación.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lit } from './luz.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const TX = 'assets/tex/';
const tl = new THREE.TextureLoader(), gl = new GLTFLoader();
const texCache = {};
export function tex(name, srgb = true, wrap = false) {
  const k = name + srgb + wrap;
  if (!texCache[k]) {
    const t = tl.load(TX + name);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4; t.flipY = wrap; texCache[k] = t;
  }
  return texCache[k];
}
export const CAST = {
  vera: { name: 'Vera', full: 'Vera Montalbán', age: 34, job: 'Periodista', perk: 'Sangre fría: el miedo le sube más despacio.', voice: 'vera', step: 1 },
  tomas: { name: 'Tomás', full: 'Tomás Rey', age: 56, job: 'Bombero retirado', perk: 'Fondo: aguanta más tiempo corriendo y rescata antes.', voice: 'tomas', step: .92 },
  ines: { name: 'Inés', full: 'Inés Duarte', age: 27, job: 'Enfermera', perk: 'Pulso firme: contiene la respiración casi el doble.', voice: 'ines', step: 1.04 },
  oscar: { name: 'Óscar', full: 'Óscar Leal', age: 41, job: 'Electricista', perk: 'Manitas: su linterna dura más y falla menos.', voice: 'oscar', step: .96 },
};
export const ORDER = Object.keys(CAST);

// Dispersión subsuperficial barata: la piel deja pasar luz rojiza en la penumbra.
function skinify(m, k = 1) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Direct_Skin( const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 cN, const in PhysicalMaterial M, inout ReflectedLight R ){
        RE_Direct_Physical(L,P,N,V,cN,M,R);
        float nl=dot(N,L.direction); vec3 w=vec3(.42,.16,.09)*${k.toFixed(2)};
        vec3 wrap=max(vec3(0.),(vec3(nl)+w)/((1.+w)*(1.+w)))-max(0.,nl);
        R.directDiffuse+=max(wrap,vec3(0.))*L.color*BRDF_Lambert(M.diffuseColor)*vec3(1.,.55,.4);
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Skin`);
  };
  m.customProgramCacheKey = () => 'skin' + k; return m;
}
function matFor(n) {
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ metalness: 0 }, o));
  if (/_skin$/.test(n)) return skinify(std({ map: tex(n + '.jpg'), normalMap: tex(n + '_n.jpg', false), normalScale: new THREE.Vector2(.9, .9), roughness: n[0] == 'a' ? .62 : .5, color: n.startsWith('amparo') || n.startsWith('manitas') ? 0x9a948e : 0xd8d2cc }), n.startsWith('amparo') ? .35 : 1);
  if (n == 'escayola') return std({ color: 0xb9b4a6, roughness: .85, map: tex('toca.jpg', true, true), side: THREE.DoubleSide });
  if (n == 'eyes_black') return std({ color: 0x050304, roughness: .12 });
  if (n.startsWith('eyes')) return std({ map: tex(n + '.jpg'), roughness: .08 });
  if (n.startsWith('teeth')) return std({ map: tex(n + '.jpg'), roughness: .3 });
  if (n == 'lashes' || /_brow$/.test(n)) return std({ map: tex(n + '.webp'), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 });
  if (/_hair$/.test(n)) return std({ map: tex(n + '.webp'), alphaTest: .42, side: THREE.DoubleSide, roughness: .55 });
  if (/^(habito|velo|toca|camison)$/.test(n)) return std({ color: n == 'toca' ? 0x7d7a70 : 0xffffff, map: tex(n + '.jpg', true, true), normalMap: tex(n + '_n.jpg', false, true), roughness: .96, side: THREE.DoubleSide, normalScale: new THREE.Vector2(1.2, 1.2) });
  const nn = NORMALS.has(n); const o = { map: tex(n + '.jpg'), roughness: /shoes/.test(n) ? .6 : .9 };
  if (nn) { o.normalMap = tex(n + '_n.jpg', false); o.normalScale = new THREE.Vector2(.8, .8); }
  return std(o);
}
export const NORMALS = new Set(['habito', 'velo', 'camison', 'toca', 'vera_male_casualsuit05', 'vera_shoes01', 'tomas_male_casualsuit01', 'ines_male_casualsuit03', 'oscar_male_worksuit01', 'oscar_shoes04']);
const mats = {}; export const mat = n => mats[n] ||= lit(matFor(n), { k: 'c' });
const cache = {};
// Los modelos viajan como texto (trozos en base64, ver tools/glb_a_json.py) para que se sirvan a cualquier visitante.
async function model(id) {
  const r = await fetch(`assets/chars/${id}.json`); if (!r.ok) throw new Error('modelo ' + id);
  const parts = (await r.json()).map(t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; });
  return gl.parseAsync(await new Blob(parts).arrayBuffer(), '');
}
export function loadChar(id) { return cache[id] ||= model(id); }
// Las manos pequeñas que tapan los ojos de Amparo. open: 0 tapados, 1 abiertas.
export async function attachHands(C) {
  const g = await loadChar('manos'); const o = {};
  for (const k of ['mano_l', 'mano_r']) { const m = g.scene.getObjectByName(k).clone(); m.material = mat('manitas_skin'); m.castShadow = true; m.frustumCulled = false; C.bones.Head.add(m); o[k] = m; }
  const gz = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0x090203 })); gz.scale.set(.034, .085, .02); gz.position.set(0, -.035, .058); C.bones.Head.add(gz); // fondo de la garganta: sin él se veía la toca a través de la boca
  const base = { l: o.mano_l.position.clone(), r: o.mano_r.position.clone() };
  C.hands = v => { o.mano_l.rotation.set(0, v * 1.15, v * .25); o.mano_r.rotation.set(0, -v * 1.15, -v * .25); o.mano_l.position.set(base.l.x + v * .012, base.l.y - v * .01, base.l.z - v * .015); o.mano_r.position.set(base.r.x - v * .012, base.r.y - v * .01, base.r.z - v * .015); };
  C.hands(0); return C;
}
export async function makeChar(id) {
  const g = await loadChar(id); const root = skClone(g.scene); const bones = {}, morph = [];
  root.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) {
      const n = o.material.name || o.userData.mat; o.userData.mat = n; o.material = mat(n); o.frustumCulled = false;
      o.castShadow = !/brow|lashes|eyes|teeth/.test(n); o.receiveShadow = true;
      if (o.morphTargetDictionary) { o.morphTargetInfluences = o.morphTargetInfluences.slice(); morph.push(o); }
    }
  });
  const mixer = new THREE.AnimationMixer(root), acts = {};
  g.animations.forEach(c => { const a = mixer.clipAction(c); a.setEffectiveWeight(0); a.play(); acts[c.name] = a; });
  const C = { id, root, bones, mixer, acts, cur: null, want: {}, 
    play(n, speed = 1, fade = .22) { if (!acts[n]) return; C.cur = n; C.fade = fade; acts[n].timeScale = speed; },
    setMorph(k, v) { for (const m of morph) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = v; } },
    update(dt) {
      for (const n in acts) { const a = acts[n], t = n == C.cur ? 1 : 0, w = a.getEffectiveWeight(), d = dt / (C.fade || .2); const nw = w < t ? Math.min(t, w + d) : Math.max(t, w - d); a.setEffectiveWeight(nw); a.enabled = nw > 0 || n == C.cur; }
      mixer.update(dt);
    } };
  C.play('idle'); acts.idle && acts.idle.setEffectiveWeight(1);
  return C;
}

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
/** Gira un hueso para que apunte (hueso→hijo) en una dirección del mundo. k: mezcla con la animación. */
export function aimBone(bone, child, dir, k = 1) {
  if (!bone || !child || k <= 0) return; bone.updateWorldMatrix(true, false); child.updateWorldMatrix(false, false); va.setFromMatrixPosition(bone.matrixWorld); vb.setFromMatrixPosition(child.matrixWorld).sub(va).normalize();
  qa.setFromUnitVectors(vb, va.copy(dir).normalize()); if (k < 1) qa.slerp(qb.identity(), 1 - k); bone.getWorldQuaternion(qb); qb.premultiply(qa); bone.parent.getWorldQuaternion(qa).invert(); bone.quaternion.copy(qa.multiply(qb)); bone.updateWorldMatrix(false, true);
}
/** Suma un giro local a un hueso después de la animación. */
export function twist(bone, x, y, z) { if (bone) bone.quaternion.multiply(qa.setFromEuler(new THREE.Euler(x, y, z))); }
/** La linterna que llevan los compañeros en la mano. */
export function torch() { const g = new THREE.Group(), m = lit(new THREE.MeshStandardMaterial({ color: 0x1c1d1e, metalness: .7, roughness: .45 }), { k: 't' }), l = new THREE.MeshBasicMaterial({ color: 0xfff2d8 }); const a = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .15, 12), m), b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .019, .05, 14), m), c = new THREE.Mesh(new THREE.CircleGeometry(.026, 16), l); a.rotation.x = b.rotation.x = Math.PI / 2; b.position.z = .095; c.position.z = .121; g.add(a, b, c); g.userData.lens = c; a.castShadow = b.castShadow = true; return g; }
