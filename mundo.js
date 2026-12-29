// Mundo al atardecer: isla con caminos, hierba, árboles de hojitas, farolillos y mar. La luz es naranja y la sombra, morada.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { nubeSuave, RELOJ, NOCHE01 } from "./humo.js";

// Dónde está cada zona en la isla [x, z]
export const SITIOS = { trayectoria: [-5.8, -9.6], catalunya: [5.8, -9.6], argentina: [-11.6, -1.4], proyectos: [11.4, -1.4], estudios: [-8.8, 7.8], telefono: [8.8, 7.8], mate: [0, 11.6] };

// Círculo de luz que descubre el mundo: reutiliza la «niebla» de three (near = radio, far = fuerza del borde)
THREE.ShaderChunk.fog_pars_vertex = "#ifdef USE_FOG\n varying vec2 vMundo;\n#endif";
THREE.ShaderChunk.fog_vertex = "#ifdef USE_FOG\n vec4 pm = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n pm = instanceMatrix * pm;\n #endif\n vMundo = (modelMatrix * pm).xz;\n#endif";
THREE.ShaderChunk.fog_pars_fragment = "#ifdef USE_FOG\n uniform vec3 fogColor; varying vec2 vMundo; uniform float fogNear; uniform float fogFar;\n#endif";
THREE.ShaderChunk.fog_fragment = "#ifdef USE_FOG\n float dBorde = length(vMundo) - fogNear; if (dBorde > 0.0) discard;\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(-0.16, -0.02, dBorde) * fogFar) + fogColor * 0.5 * smoothstep(-1.3, 0.0, dBorde) * fogFar;\n#endif";

let s = 41;
const azar = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); };
// Filo de luz cálida en los contornos, para que cada pieza se despegue del fondo
export const filo = { value: 1 };
export const pulidos = []; let reflejo = null; export const ponReflejo = (t) => (reflejo = t);
const contorno = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.filo = filo; sh.fragmentShader = "uniform float filo;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "float bq = 1.0 - saturate(dot(normalize(vViewPosition), normal)); outgoingLight += (diffuseColor.rgb * 0.75 + 0.06) * vec3(1.0, 0.6, 0.5) * bq * bq * bq * 0.55 * filo;\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "contorno"; return m; };
const blando = (color, extra = {}) => contorno(new THREE.MeshLambertMaterial({ color, ...extra }));
// Material físico: recoge algo de brillo y del color del cielo según lo pulido que esté
const mate = (color, extra = {}) => { const m = contorno(new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...extra })); if (reflejo) { m.envMap = reflejo; m.userData.env = m.envMapIntensity = 0.34; pulidos.push(m); } return m; };
const cj = (a, b, c) => new RoundedBoxGeometry(a, b, c, 2, Math.min(a, b, c) * 0.2);

// Casi todo es mate, como de maqueta; los metales y lo pulido reflejan el cielo
const cache = new Map();
export function pintar(raiz) {
  const pasa = (m) => {
    if (!m.isMeshStandardMaterial) return m;
    if (reflejo && !m.transparent && (m.metalness >= 0.3 || m.roughness <= 0.32)) { if (!m.envMap) { m.envMap = reflejo; m.userData.env = m.metalness >= 0.3 ? 1.15 : 0.4; m.envMapIntensity = m.userData.env; m.roughness = Math.max(0.2, m.roughness); pulidos.push(m); } return m; }
    if (!cache.has(m)) cache.set(m, mate(m.color, { roughness: Math.max(0.42, m.roughness), map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, flatShading: m.flatShading }));
    return cache.get(m);
  };
  raiz.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(pasa) : pasa(o.material); });
}

const borde = (a) => 18.3 + 0.8 * Math.sin(3 * a + 1) + 0.45 * Math.sin(7 * a) + 0.2 * Math.sin(13 * a);
const seg = (x, z, bx, bz) => { const t = Math.min(1, Math.max(0, (x * bx + z * bz) / (bx * bx + bz * bz))); return Math.hypot(x - bx * t, z - bz * t); };
// Distancia al camino: negativa dentro, positiva en la hierba
function camino(x, z) {
  let d = Math.hypot(x, z) - 4.7;
  d = Math.min(d, Math.max(Math.abs(x) - 6.6, Math.abs(z - 5.6) - 1.1));
  for (const id in SITIOS) { const [a, b] = SITIOS[id]; d = Math.min(d, Math.hypot(x - a, (z - b) * 1.05) - (id === "proyectos" ? 4.5 : 3.2), seg(x, z, a, b) - 1.05); }
  return d + 0.16 * Math.sin(x * 2.3 + z) + 0.13 * Math.sin(z * 2.9 - x * 1.3);
}
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function mundo() {
  const g = new THREE.Group(), viento = { value: 0 }, choques = [], LADO = 40;
  const malla = (geo, m, x = 0, y = 0, z = 0, padre = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const sopla = (m, f) => { m.onBeforeCompile = (sh) => { sh.uniforms.viento = viento; sh.vertexShader = "uniform float viento;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + f); }; m.customProgramCacheKey = () => f; return m; };

  // Suelo pintado: baldosas en el camino, tierra bajo la hierba y arena en la orilla
  const N = 1536, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const cx = cv.getContext("2d"), img = cx.createImageData(N, N), D = img.data, PISO = [255, 186, 128], PISO2 = [255, 172, 112], LIN = [236, 146, 96], TIERRA = [150, 112, 52], ARENA = [255, 206, 150];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * LADO, z = (j / N - 0.5) * LADO, u = (x * 0.96 + z * 0.28) / 1.15, v = (z * 0.96 - x * 0.28) / 1.15, fu = Math.floor(u), fv = Math.floor(v);
    const grano = (Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1) * 0.5 + 0.25 + 0.25 * Math.sin(x * 1.7 + Math.sin(z * 2.1)) * Math.sin(z * 1.3); const r = Math.abs(Math.sin(fu * 12.9898 + fv * 78.233) * 43758.5453) % 1, linea = 1 - suave(0.012, 0.05, Math.min(u - fu, v - fv, 1 - u + fu, 1 - v + fv)), h = suave(-0.1, 0.35, camino(x, z)), a = suave(-1.5, -0.7, Math.hypot(x, z) - borde(Math.atan2(z, x)));
    for (let c = 0; c < 3; c++) { let k = PISO[c] + (PISO2[c] - PISO[c]) * r; if (r > 0.12) k += (LIN[c] - k) * linea; const bv = (1 - suave(0.03, 0.12, u - fu)) * 0.06 + (1 - suave(0.03, 0.12, v - fv)) * 0.05 - (1 - suave(0.02, 0.1, 1 - u + fu)) * 0.09 - (1 - suave(0.02, 0.1, 1 - v + fv)) * 0.09; if (r > 0.12) k *= 1 + bv * (1 - linea); k *= 0.965 + 0.07 * grano; k += (TIERRA[c] * (0.8 + 0.4 * grano) - k) * h; k += (ARENA[c] - k) * a; D[(j * N + i) * 4 + c] = k; }
    D[(j * N + i) * 4 + 3] = 255;
  }
  cx.putImageData(img, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const isla = new THREE.CircleGeometry(1, 160).rotateX(-Math.PI / 2), P = isla.attributes.position, U = isla.attributes.uv;
  for (let i = 0; i < P.count; i++) { if (i) { const a = Math.atan2(P.getZ(i), P.getX(i)), r = borde(a); P.setX(i, Math.cos(a) * r); P.setZ(i, Math.sin(a) * r); } U.setXY(i, P.getX(i) / LADO + 0.5, 0.5 - P.getZ(i) / LADO); }
  malla(isla, mate("#ffffff", { map: tex })).castShadow = false;
  // Orilla y mar con espuma
  const tira = (de, a, y1, y2) => { const p = [], ix = [], n = 200; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, r = borde(t); p.push(Math.cos(t) * (r + de), y1, Math.sin(t) * (r + de), Math.cos(t) * (r + a), y2, Math.sin(t) * (r + a)); if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  malla(tira(0, 0.7, 0, -0.75), mate("#c9764f", { side: THREE.DoubleSide }));
  // Agua: relieve de olas, reflejo del cielo según el ángulo, destellos de sol, fondo claro en la orilla y espuma
  const hora = { value: 0 }, agua = new THREE.ShaderMaterial({
    fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), hora, uN: NOCHE01 },
    vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW;
    void main(){
      vec3 transformed = position; vW = (modelMatrix * vec4(transformed, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform float hora, uN; varying vec3 vW;
    #include <fog_pars_fragment>
    float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float rd(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float alto(vec2 p){
      float h = 0.0, a = 0.16, f = 0.55; vec2 d = vec2(0.8, 0.6);
      for (int i = 0; i < 6; i++) { float x = dot(d, p) * f + hora * (0.7 + 0.35 * sqrt(f) * 2.0) + rd(p * f * 0.6) * 2.4; h += a * exp(sin(x) - 1.0); a *= 0.66; f *= 1.62; d = mat2(0.36, 0.93, -0.93, 0.36) * d; }
      return h + 0.035 * rd(p * 4.5 + hora * 0.7);
    }
    vec3 cielo(vec3 r){ float h = clamp(r.y, 0.0, 1.0); vec3 c = mix(vec3(1.0, 0.5, 0.3), vec3(0.62, 0.28, 0.5), smoothstep(0.0, 0.3, h)); c = mix(c, vec3(0.12, 0.16, 0.45), smoothstep(0.25, 0.85, h)); return mix(c, vec3(0.015, 0.025, 0.09) + 0.05 * (1.0 - h), uN); }
    void main(){
      vec2 p = vW.xz; float e = 0.07, h0 = alto(p);
      float lejos = smoothstep(25.0, 80.0, distance(cameraPosition, vW));
      vec3 n = normalize(vec3(-(alto(p + vec2(e, 0.0)) - h0) / e, 1.0 + 2.5 * lejos, -(alto(p + vec2(0.0, e)) - h0) / e)), v = normalize(cameraPosition - vW);
      float an = atan(p.y, p.x), d = length(p) - (18.3 + 0.8 * sin(3.0 * an + 1.0) + 0.45 * sin(7.0 * an) + 0.2 * sin(13.0 * an));
      vec3 fondo = mix(vec3(0.20, 0.55, 0.47), vec3(0.015, 0.20, 0.27), smoothstep(0.1, 3.8, d)); fondo = mix(fondo, vec3(0.006, 0.065, 0.14), smoothstep(3.0, 22.0, d));
      vec2 q = p + n.xz * 0.9; float red = abs(rd(q * 1.3 + hora * 0.22) - rd(q * 1.3 + 7.7 - hora * 0.19)); fondo += vec3(0.20, 0.34, 0.24) * (1.0 - smoothstep(0.0, 0.1, red)) * (1.0 - smoothstep(0.3, 4.0, d));
      fondo *= (0.75 + 0.5 * max(0.0, dot(n, normalize(vec3(-0.35, 0.6, -0.72))))) * (1.0 - 0.78 * uN);
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
      vec3 c = mix(fondo, cielo(reflect(-v, n)), clamp(fr * 1.5 + 0.08, 0.0, 0.85));
      vec3 sol = normalize(mix(vec3(-0.35, 0.55, -0.76), vec3(-0.27, 0.5, -0.82), uN)), m = normalize(sol + v); float b = max(dot(n, m), 0.0);
      c += mix(vec3(1.0, 0.68, 0.38), vec3(0.45, 0.55, 0.85), uN) * (pow(b, 420.0) * 1.5 + pow(b, 60.0) * 0.05);
      float n2 = rd(p * 2.6 - hora * vec2(0.3, 0.18)), n4 = rd(p * 7.0 + hora * 0.4), borde = d - 0.62 - 0.18 * sin(hora * 0.9 + an * 5.0);
      float ola = sin(d * 3.0 - hora * 1.4 + rd(p * 0.6) * 3.0), espuma = smoothstep(0.86, 0.99, ola) * (1.0 - smoothstep(0.9, 3.0, d)) * smoothstep(0.3, 0.75, n2);
      espuma = max(espuma, (1.0 - smoothstep(0.0, 0.55, borde)) * smoothstep(0.2, 0.55, n2 * 0.6 + n4 * 0.4 + 0.25 * (1.0 - smoothstep(0.0, 0.2, borde))));
      c = mix(c, vec3(0.95, 0.88, 0.85) * (1.0 - 0.7 * uN), espuma * 0.9);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
  });
  const mar = malla(new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2), agua, 0, -0.55, 0); mar.castShadow = false;
  const M4 = new THREE.Object3D(), CO = new THREE.Color(), siembra = (geo, m, L, sombra = true) => { const im = new THREE.InstancedMesh(geo, m, L.length); L.forEach(([x, y, z, e, ry, c, ey = 1, rx = 0], i) => { M4.position.set(x, y, z); M4.rotation.set(rx, ry, 0); M4.scale.set(e, e * ey, e); M4.updateMatrix(); im.setMatrixAt(i, M4.matrix); im.setColorAt(i, CO.set(c)); }); im.castShadow = sombra; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  // Rocas en la orilla y bordillo de piedras junto al camino
  const roca = new THREE.IcosahedronGeometry(1, 1), rp = roca.attributes.position; for (let i = 0; i < rp.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(rp.getX(i) * 5.1 + rp.getY(i) * 3.7 + rp.getZ(i) * 4.3)); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k); } roca.computeVertexNormals();
  const orilla = []; for (let i = 0; i < 190; i++) { const a = (i / 190) * 6.2832 + azar(-0.012, 0.012), r = borde(a) + azar(0.05, 0.6); if (Math.abs(Math.cos(a) * r) < 1.3 && Math.sin(a) > 0) continue; orilla.push([Math.cos(a) * r, azar(-0.55, -0.22), Math.sin(a) * r, azar(0.18, 0.52), azar(0, 6), ["#c98a72", "#b0735f", "#d9a084", "#9a6a68"][Math.floor(azar(0, 4)) % 4], 0.8]); }
  siembra(roca, mate("#ffffff", { flatShading: true }), orilla);
  const bordillo = []; for (let i = 0; i < 26000; i++) { const x = azar(-17, 17), z = azar(-17, 17), d = camino(x, z); if (d < 0.02 || d > 0.17 || Math.hypot(x, z) > borde(Math.atan2(z, x)) - 1.2) continue; if (bordillo.every((b) => Math.hypot(b[0] - x, b[2] - z) > 0.36)) bordillo.push([x, 0.04, z, azar(0.11, 0.185), azar(0, 6), ["#f0d6cf", "#dcbcc0", "#f7e4d6", "#c9aab4"][i % 4], 0.62]); }
  siembra(roca, mate("#ffffff"), bordillo);

  // Hierba: miles de briznas de raíz oscura y punta dorada
  const br = new THREE.BufferGeometry(); br.setAttribute("position", new THREE.Float32BufferAttribute([-0.065, 0, 0, 0.065, 0, 0, 0.03, 0.55, 0.05], 3)); br.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const cb = (h) => new THREE.Color(h).toArray(); br.setAttribute("color", new THREE.Float32BufferAttribute([...cb("#a37a3a"), ...cb("#a37a3a"), ...cb("#fff6b4")], 3));
  const puntos = []; for (let i = 0; i < 60000 && puntos.length < 26000; i++) { const a = azar(0, 6.2832), r = Math.sqrt(azar()) * 18.5, x = Math.cos(a) * r, z = Math.sin(a) * r, d = camino(x, z); if (d > 0.12 && r < borde(a) - 1.15) puntos.push([x, z, suave(0, 1.3, d)]); }
  const hierba = new THREE.InstancedMesh(br, sopla(blando("#ffffff", { vertexColors: true, side: THREE.DoubleSide }), "transformed.x += sin(viento * 1.7 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5) * position.y * 0.16; float raf = sin(viento * 0.75 - instanceMatrix[3].x * 0.32 - instanceMatrix[3].z * 0.2); transformed.xz += vec2(0.34, 0.2) * smoothstep(0.35, 1.0, raf) * position.y; transformed.y -= 0.12 * smoothstep(0.35, 1.0, raf) * position.y;"), puntos.length), o = new THREE.Object3D(), col = new THREE.Color();
  puntos.forEach(([x, z, h], i) => { o.position.set(x, 0, z); o.rotation.set(0, azar(-0.9, 0.9), azar(-0.25, 0.25)); o.scale.set(azar(0.8, 1.3), azar(0.7, 1.25) * (0.5 + 0.5 * h), 1); o.updateMatrix(); hierba.setMatrixAt(i, o.matrix); hierba.setColorAt(i, col.set(["#c9a13c", "#b8953a", "#d9ad45", "#a98a35"][Math.floor(azar(0, 4)) % 4]).lerp(CO.set(Math.sin(x * 0.55 + 1.3) * Math.sin(z * 0.48) > 0 ? "#a9bf4e" : "#f0a052"), Math.min(0.62, Math.abs(Math.sin(x * 0.55 + 1.3) * Math.sin(z * 0.48)) * 0.8))); });
  hierba.receiveShadow = true; hierba.frustumCulled = false; g.add(hierba);
  // Florecillas blancas
  const flor = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), mate("#fff4f0"), 260); for (let i = 0; i < 260; i++) { const [x, z] = puntos[Math.floor(azar(0, puntos.length))]; o.position.set(x, azar(0.35, 0.6), z); o.rotation.set(0, 0, 0); o.scale.setScalar(azar(0.7, 1.3)); o.updateMatrix(); flor.setMatrixAt(i, o.matrix); } flor.frustumCulled = false; g.add(flor);
  // Flores con tallo, en corros
  const pet = mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.SphereGeometry(0.075, 7, 5).scale(1, 0.35, 0.72).translate(0.085, 0, 0).rotateY(k * 1.257))), corros = [], tallos = [], centros = [];
  for (let i = 0; i < 34; i++) { const [x0, z0] = puntos[Math.floor(azar(0, puntos.length))], c = ["#ff6f91", "#ffd23f", "#ffffff", "#8f7bff", "#ff8f4a"][i % 5]; for (let k = 0; k < 6; k++) { const x = x0 + azar(-0.5, 0.5), z = z0 + azar(-0.5, 0.5), y = azar(0.5, 0.75); if (camino(x, z) < 0.2 || Math.hypot(x, z) > borde(Math.atan2(z, x)) - 1.2) continue; corros.push([x, y, z, azar(0.85, 1.3), azar(0, 6), c, 1, 0.3]); centros.push([x, y + 0.025, z, 0.05, 0, c === "#ffd23f" ? "#b5651d" : "#ffc93c"]); tallos.push([x, y / 2, z, y, 0, "#6f8f3f"]); } }
  siembra(pet, mate("#ffffff"), corros, false); siembra(new THREE.IcosahedronGeometry(1, 1), mate("#ffffff"), centros, false); siembra(new THREE.CylinderGeometry(0.018, 0.022, 1, 5), mate("#ffffff"), tallos, false);

  // Árboles y arbustos: nubes de hojitas cuya luz sigue el volumen de la copa
  const hojas = {}, tronco = mate("#8a5648");
  const copa = (color, x, y, z, r, cy, denso = 260) => {
    const h = (hojas[color] ||= { p: [], n: [], c: [] }), base = new THREE.Color(color), bajo = base.clone().lerp(CO.set("#5b2a7a"), 0.42), alto = base.clone().lerp(CO.set("#fff0b8"), 0.42), tinte = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Vector3(x, y, z);
    for (let i = 0; i < denso * r * r; i++) {
      n.set(azar(-1, 1), azar(-1, 1), azar(-1, 1)).normalize(); q.copy(c).addScaledVector(n, r * azar(0.72, 1.06));
      a.set(azar(-1, 1), azar(-1, 1), azar(-1, 1)).cross(n).normalize(); b.crossVectors(n, a).addScaledVector(n, azar(-0.7, 0.7)).normalize(); const t = azar(0.1, 0.17); n.y += (q.y - cy) * 0.35; n.normalize(); const alt = suave(-1, 1, (q.y - cy) / (r * 1.6)) * 0.75 + azar(0, 0.25); tinte.copy(bajo).lerp(alt < 0.5 ? base : alto, alt < 0.5 ? alt * 2 : 1); if (alt >= 0.5) tinte.copy(base).lerp(alto, (alt - 0.5) * 2);
      const e = [0, 1, 2, 3, 4].map((k) => q.clone().addScaledVector(a, Math.cos(k * 1.257) * t).addScaledVector(b, Math.sin(k * 1.257) * t));
      for (const [i1, i2, i3] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) for (const w of [i1, i2, i3]) { h.p.push(e[w].x, e[w].y, e[w].z); h.n.push(n.x, n.y, n.z); h.c.push(tinte.r, tinte.g, tinte.b); }
    }
    malla(new THREE.IcosahedronGeometry(r * 0.74, 1), mate(bajo), x, y, z);
  };
  const caidas = [];
  const arbol = (x, z, e, color) => {
    // Tronco torcido con raíces, y ramas que se abren
    const giro = azar(0, 6.283), cur = new THREE.CatmullRomCurve3([[0, -0.1, 0], [0.1, 0.8, 0.04], [-0.06, 1.7, 0.05], [0.04, 3.1, 0]].map(([a, b, c]) => new THREE.Vector3(a * e, b * e, c * e)));
    const tubo = (cu, r0, r1, n = 14) => { const q = new THREE.TubeGeometry(cu, n, 1, 8), P2 = q.attributes.position, c0 = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { cu.getPointAt(i / n, c0); const k = i / n, r = r1 + (r0 - r1) * (1 - k) ** 1.7; for (let j = 0; j <= 8; j++) { const w = i * 9 + j; v.fromBufferAttribute(P2, w).sub(c0).multiplyScalar(r).add(c0); P2.setXYZ(w, v.x, v.y, v.z); } } q.computeVertexNormals(); return q; };
    const piezas = [tubo(cur, 0.34 * e, 0.12 * e)]; for (let k = 0; k < 5; k++) { const a = giro + k * 1.257; piezas.push(tubo(new THREE.CatmullRomCurve3([[0.05, 0.42], [0.26, 0.14], [0.62, -0.05]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r * e, y * e, Math.sin(a) * r * e))), 0.15 * e, 0.03 * e, 7)); }
    for (const [a, y, l, h] of [[0.1, 1.6, 1.05, 1.35], [3.1, 1.5, 0.95, 1.35], [1.6, 1.8, 0.75, 1.15], [4.6, 1.75, 0.75, 1.3]]) piezas.push(tubo(new THREE.CatmullRomCurve3([[0, y], [l * 0.45, y + h * 0.35], [l, y + h]].map(([r, yy]) => new THREE.Vector3(Math.cos(a) * r * e, yy * e, Math.sin(a) * r * e))), 0.13 * e, 0.045 * e, 8));
    malla(mergeGeometries(piezas), tronco, x, 0, z);
    for (let k = 0; k < 26; k++) { const a = azar(0, 6.283), r = Math.sqrt(azar()) * 2.3 * e, cx2 = x + Math.cos(a) * r, cz2 = z + Math.sin(a) * r; if (Math.hypot(cx2, cz2) < borde(Math.atan2(cz2, cx2)) - 0.4) caidas.push([cx2, camino(cx2, cz2) > 0 ? azar(0.25, 0.5) : 0.03, cz2, azar(0.8, 1.5), azar(0, 6), color, 1, azar(-0.35, 0.35)]); }
    [[0, 3.7, 0, 1.05], [-1, 3.05, 0.2, 0.8], [1.05, 3.15, 0.1, 0.85], [0.2, 3.0, 0.8, 0.75], [-0.3, 3.2, -0.8, 0.75]].forEach(([a, b, c, r]) => copa(color, x + a * e, b * e, z + c * e, r * e, 3.2 * e)); choques.push([x, z, 0.55]);
  };
  const ROSA = "#ff8a9c", NAR = "#ffa94d", ROJO = "#e2504f", LILA = "#b58cf0", ORO = "#f4c247";
  [[-9.6, -12.8, 1.15, ROSA], [-1.6, -14.6, 1.0, NAR], [2.2, -13.6, 0.8, ROJO], [10, -12.6, 1.15, ORO], [-15.3, -5.6, 1.25, LILA], [-16, 1.8, 0.95, LILA], [15.6, -6.6, 1.05, ROJO], [16.9, 2.6, 0.9, NAR], [-16.6, 4.9, 0.85, ORO], [-3.8, 15.4, 0.8, ROSA]].forEach((a) => arbol(...a));
  [[-5.6, 13.4, 0.75, NAR], [5.4, 13.8, 0.8, ORO], [6.9, 2.6, 0.6, ROSA], [-7.2, 2.9, 0.65, ROJO], [-1.6, -6.9, 0.6, ORO], [1.7, -7.3, 0.7, ROSA], [-12.6, 11.2, 0.8, ROJO], [-15.2, 8.6, 0.7, LILA], [3.4, 9, 0.5, ROJO]].forEach(([x, z, r, c]) => { copa(c, x, r * 0.7, z, r, 0.2, 330); copa(c, x + r * 0.8, r * 0.5, z + 0.2, r * 0.66, 0.2, 330); choques.push([x + 0.2, z, r + 0.2]); });
  siembra(new THREE.CircleGeometry(0.085, 5).rotateX(-Math.PI / 2), mate("#ffffff", { side: THREE.DoubleSide }), caidas, false);
  const mh = () => sopla(blando("#ffffff", { side: THREE.DoubleSide, vertexColors: true }), "transformed += vec3(0.05, 0.02, 0.03) * sin(viento * 1.9 + position.x * 1.7 + position.y * 2.3); transformed.xz += vec2(0.022, 0.012) * position.y * (sin(viento * 0.75 - position.x * 0.32 - position.z * 0.2) + 0.4 * sin(viento * 1.6 + position.x));");
  for (const c in hojas) { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(hojas[c].p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(hojas[c].n, 3)); q.setAttribute("color", new THREE.Float32BufferAttribute(hojas[c].c, 3)); const m = mh(); m.shadowSide = THREE.DoubleSide; malla(q, m); }
  // Pétalos que caen
  const PE = 70, petalos = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 5), mate("#ffb0b8", { side: THREE.DoubleSide }), PE), pp = Array.from({ length: PE }, () => [azar(-16, 16), azar(0, 6), azar(-14, 14), azar(0, 6)]); petalos.frustumCulled = false; g.add(petalos);

  // Piedras, farolillos, bancos y cajas
  const piedra = mate("#e9d3dc", { flatShading: true }), madera = mate("#d9824a"), madera2 = mate("#b86a44"), gris = mate("#6f688c"), luz = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.8) }), dorado = mate("#f0b63c");
  for (let i = 0; i < 46; i++) { const a = azar(0, 6.283), r = azar(5.5, 17), m = malla(new THREE.DodecahedronGeometry(azar(0.1, 0.32), 0), piedra, Math.cos(a) * r, 0.05, Math.sin(a) * r); m.scale.y = 0.65; m.rotation.y = azar(0, 6); }
  const ch = document.createElement("canvas"); ch.width = ch.height = 128; const hc = ch.getContext("2d"), hg = hc.createRadialGradient(64, 64, 4, 64, 64, 64); hg.addColorStop(0, "rgba(255,214,140,.75)"); hg.addColorStop(1, "rgba(255,170,90,0)"); hc.fillStyle = hg; hc.fillRect(0, 0, 128, 128);
  const th = new THREE.CanvasTexture(ch); th.colorSpace = THREE.SRGBColorSpace; const halo = new THREE.SpriteMaterial({ map: th, color: "#ffa552", blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0 });
  [[-5.1, -3.3], [5.1, -3.3], [-11.8, 5.3], [13.4, 11.2], [-2.4, 9], [4.7, 12.4], [-8.7, -4.4], [10.2, -8], [-1.9, -11], [1.9, -11]].forEach(([x, z]) => {
    malla(cj(0.42, 0.4, 0.42), gris, x, 0.2, z); malla(cj(0.2, 1.3, 0.2), madera, x, 1.0, z); malla(cj(0.4, 0.1, 0.4), gris, x, 1.68, z);
    malla(cj(0.3, 0.42, 0.3), luz, x, 1.94, z).castShadow = false; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) malla(cj(0.04, 0.44, 0.04), gris, x + a * 0.17, 1.94, z + b * 0.17);
    malla(new THREE.LatheGeometry([[0.44, 0], [0.42, 0.05], [0.24, 0.17], [0.12, 0.34], [0.05, 0.38], [0, 0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 4, Math.PI / 4), gris, x, 2.16, z); malla(new THREE.SphereGeometry(0.06, 10, 8), dorado, x, 2.6, z); malla(cj(0.54, 0.12, 0.54), gris, x, 0.06, z); malla(cj(0.27, 0.07, 0.27), dorado, x, 0.45, z); for (const k of [-1, 1]) { const tn = malla(cj(0.07, 0.42, 0.07), madera2, x + k * 0.15, 1.5, z); tn.rotation.z = -k * 0.65; } const h = new THREE.Sprite(halo); h.position.set(x, 1.95, z); h.scale.setScalar(2.4); g.add(h); choques.push([x, z, 0.4]);
  });
  const banco = (x, z, ry) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); for (const k of [-0.75, 0.75]) { malla(cj(0.14, 0.45, 0.5), gris, k, 0.22, 0, b); malla(cj(0.14, 0.95, 0.12), gris, k, 0.55, -0.24, b); } for (const y of [0, 1]) malla(cj(1.8, 0.2, 0.07), madera, 0, 0.7 + y * 0.26, -0.17, b); for (const k of [-0.12, 0.13]) malla(cj(1.8, 0.07, 0.22), madera, 0, 0.47, k, b); choques.push([x, z, 0.85]); };
  banco(-3.4, -4.4, 0.3); banco(3.6, -4.5, -0.3); banco(-4.4, 10.6, 0.5); banco(12.6, 9.2, -0.7);
  const cajon = (x, y, z, t, ry) => { const b = new THREE.Group(); b.position.set(x, y + t / 2, z); b.rotation.y = ry; g.add(b); malla(cj(t * 0.92, t * 0.92, t * 0.92), mate("#e0573f"), 0, 0, 0, b); for (const a of [-1, 1]) for (const c of [-1, 1]) { malla(cj(t, t * 0.14, t * 0.14), madera2, 0, a * t * 0.43, c * t * 0.43, b); malla(cj(t * 0.14, t, t * 0.14), madera2, a * t * 0.43, 0, c * t * 0.43, b); malla(cj(t * 0.14, t * 0.14, t), madera2, a * t * 0.43, c * t * 0.43, 0, b); } };
  cajon(-7.6, 0, -4.6, 0.75, 0.3); cajon(-7.0, 0, -5.5, 0.75, -0.2); cajon(-7.35, 0.75, -5, 0.7, 0.6); choques.push([-7.3, -5, 0.9]);
  // Muelle de madera
  for (let i = 0; i < 9; i++) malla(cj(1.7, 0.1, 0.42), i % 2 ? madera : madera2, 0, 0.06, 16.6 + i * 0.48); for (const x of [-0.85, 0.85]) for (const z of [17.8, 20.4]) malla(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 7), madera2, x, -0.1, z);

  // Nubes de algodón: unas en el horizonte y otras que rodean la isla
  const nubes = [], nube = (x, y, z, e, v) => { const b = nubeSuave(nubes.length * 0.37 + 0.2); b.position.set(x, y, z); b.scale.setScalar(e); b.userData = { x, v, y, a: Math.atan2(z, x), r: Math.hypot(x, z) }; g.add(b); nubes.push(b); };
  for (let i = 0; i < 11; i++) nube(-62 + i * 12.4 + azar(-3, 3), azar(3, 13), azar(-66, -50), azar(1.3, 2.6), azar(0.15, 0.4));
  for (const a of [0.35, 2.75, 3.7, 5.65]) nube(Math.cos(a) * 28, 1.6, Math.sin(a) * 28, 1.1, 0);
  // De noche: estrellas, luna, charcos de luz bajo los farolillos y luciérnagas
  const punto = document.createElement("canvas"); punto.width = punto.height = 64; const pc = punto.getContext("2d"), pg = pc.createRadialGradient(32, 32, 1, 32, 32, 31); pg.addColorStop(0, "#fff"); pg.addColorStop(0.25, "#ffffffb0"); pg.addColorStop(1, "#ffffff00"); pc.fillStyle = pg; pc.fillRect(0, 0, 64, 64); const tp = new THREE.CanvasTexture(punto); tp.colorSpace = THREE.SRGBColorSpace;
  const puntitos = (L, size, color) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(L.flat(), 3)); const m = new THREE.Points(q, new THREE.PointsMaterial({ map: tp, size, color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; g.add(m); return m; };
  const estrellas = puntitos(Array.from({ length: 420 }, () => { const a = azar(3.3, 6.1), h = azar(0.02, 0.75); return [Math.cos(a) * 120 * Math.cos(h), Math.sin(h) * 120, Math.sin(a) * 120 * Math.cos(h)]; }), 1.1, new THREE.Color(1.6, 1.6, 2));
  const LU = Array.from({ length: 80 }, () => { const [x, z] = puntos[Math.floor(azar(0, puntos.length))]; return [x, azar(0.6, 1.8), z, azar(0, 6.28)]; }), bichos = puntitos(LU.map(([x, y, z]) => [x, y, z]), 0.34, new THREE.Color(2.2, 2.4, 0.7));
  const luna = new THREE.Group(), ml = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.2), fog: false, transparent: true, opacity: 0 }), mc = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.05, 0.95), fog: false, transparent: true, opacity: 0 }); luna.position.set(-24, 19, -88); luna.visible = false; g.add(luna);
  luna.add(new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), ml)); for (const [x, y, r] of [[-1.2, 1.3, 0.9], [1.4, 0.3, 0.6], [-0.4, -1.6, 0.75], [1.5, -1.9, 0.4], [0.6, 2.4, 0.4]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mc); m.position.set(x, y, 0.05); luna.add(m); }
  const mch = new THREE.MeshBasicMaterial({ map: tp, color: "#ff9440", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), charcos = choques.filter((c) => c[2] === 0.4).map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), mch); m.position.set(x, 0.045, z); m.visible = false; g.add(m); return m; });
  let oscuro = 0;

  g.userData = {
    choques, borde, halo,
    noche(n) { oscuro = n; const si = n > 0.02; for (const m of [estrellas, bichos, luna, ...charcos]) m.visible = si; estrellas.material.opacity = ml.opacity = mc.opacity = n; bichos.material.opacity = n; mch.opacity = n * 0.5; NOCHE01.value = n; },
    anima(t) {
      viento.value = hora.value = RELOJ.value = t;
      for (const b of nubes) { const u = b.userData; if (u.v) b.position.x = ((((u.x + t * u.v + 70) % 140) + 140) % 140) - 70; else { const a = u.a + t * 0.012; b.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.5 + u.a) * 0.2, Math.sin(a) * u.r); } }
      if (oscuro > 0.02) { const B = bichos.geometry.attributes.position; LU.forEach(([x, y, z, f], i) => B.setXYZ(i, x + Math.sin(t * 0.7 + f) * 0.7, y + Math.sin(t * 1.3 + f * 2) * 0.35, z + Math.cos(t * 0.6 + f) * 0.7)); B.needsUpdate = true; }
      pp.forEach(([x, y, z, f], i) => { const c = (((y - t * 0.45) % 6) + 6) % 6; o.position.set(x + Math.sin(t * 0.7 + f) * 0.8 + (6 - c) * 0.35, c, z + Math.cos(t * 0.6 + f) * 0.5); o.rotation.set(t + f, t * 0.8 + f, 0); o.scale.setScalar(1); o.updateMatrix(); petalos.setMatrixAt(i, o.matrix); }); petalos.instanceMatrix.needsUpdate = true;
    }
  };
  g.userData.anima(0);
  // Sombra de contacto pintada bajo cada cosa
  const mancha = (x, z, r, f) => { const i = (x / LADO + 0.5) * N, j = (z / LADO + 0.5) * N, q = (r / LADO) * N, d = cx.createRadialGradient(i, j, q * 0.2, i, j, q); d.addColorStop(0, `rgba(96,38,72,${f})`); d.addColorStop(1, "rgba(96,38,72,0)"); cx.fillStyle = d; cx.beginPath(); cx.arc(i, j, q, 0, 7); cx.fill(); };
  choques.forEach(([x, z, r]) => mancha(x, z, r * 1.9 + 0.3, 0.5)); mancha(0, 0, 2.7, 0.55); for (const id in SITIOS) mancha(...SITIOS[id], 2.3, 0.28); tex.needsUpdate = true;
  return g;
}

// Tablero oscuro que se ve antes de abrir el cofre
export function tablero() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const k = c.getContext("2d"); k.fillStyle = "#1c1318"; k.fillRect(0, 0, 512, 512);
  k.strokeStyle = "#6d4a2c"; k.lineWidth = 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 64 + i * 128, y = 64 + j * 128; k.beginPath(); k.moveTo(x - 9, y); k.lineTo(x + 9, y); k.moveTo(x, y - 9); k.lineTo(x, y + 9); k.stroke(); }
  k.strokeStyle = "#3a2622"; k.lineWidth = 3; k.strokeRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.position.y = -1.3; return m;
}
