// Modelos 3D hechos por código. Cada función devuelve un THREE.Group apoyado en y = 0 y mirando a +z.
import * as THREE from "three";
import { vapor } from "./humo.js";
import { traduceLienzo } from "./idiomas.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GEO } from "./geo.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, roughness = 0.6, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const caja = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const bola = (r, a = 32) => new THREE.SphereGeometry(r, a, Math.round(a * 0.75));
function pon(padre, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  padre.add(m);
  return m;
}
const grupo = (padre, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group(); g.position.set(x, y, z); if (padre) padre.add(g); return g;
};
function lienzo(w, h, pinta) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  traduceLienzo(x, () => { x.clearRect(0, 0, w, h); pinta(x, w, h); t.needsUpdate = true; }); pinta(x, w, h);
  return t;
}
export function bandera(w, h) {
  return lienzo(w, h, (c) => {
    c.fillStyle = "#74acdf"; c.fillRect(0, 0, w, h / 3 + 1);
    c.fillStyle = "#ffffff"; c.fillRect(0, h / 3, w, h / 3 + 1);
    c.fillStyle = "#74acdf"; c.fillRect(0, (2 * h) / 3, w, h / 3 + 1);
    const cx = w / 2, cy = h / 2, r = h / 9;
    c.fillStyle = "#f6b40e"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    c.strokeStyle = "#f6b40e"; c.lineWidth = r * 0.2;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); c.lineTo(cx + Math.cos(a) * r * 1.8, cy + Math.sin(a) * r * 1.8); c.stroke(); }
  });
}

// Azar con semilla: la escena sale igual en cada visita
let semilla = 7;
export const azar = (a = 0, b = 1) => { semilla = (semilla * 16807) % 2147483647; return a + (semilla / 2147483647) * (b - a); };
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function ruido(x, y) {
  let v = 0, amp = 0.5;
  for (let o = 0; o < 4; o++) {
    const i = Math.floor(x), j = Math.floor(y), u = suave(0, 1, x - i), w = suave(0, 1, y - j);
    v += amp * ((hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w);
    x *= 2.1; y *= 2.1; amp *= 0.5;
  }
  return v;
}

const ORO = mat("#f0b63c", 0.28, 0.85);
const HIERRO = mat("#d9a441", 0.38, 0.75);
const PLATA = mat("#dfe3e6", 0.22, 0.9);

export function geoMoneda() {
  const p = [[0, 0.03], [0.13, 0.03], [0.145, 0.045], [0.18, 0.045], [0.19, 0.03], [0.19, -0.03], [0.18, -0.045], [0.145, -0.045], [0.13, -0.03], [0, -0.03]];
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, -y)), 28);
}
export const matMoneda = ORO;

// Texturas del cofre: tablón con veta y nudos, y metal batido con los cantos gastados
const tablon = (tono, n) => lienzo(1024, 160, (c, w, h) => {
  const [a, b, d] = [["#a45c2c", "#7a3d1a", "#c67c43"], ["#935026", "#6b3416", "#b56d39"], ["#b0672f", "#84451d", "#d08a4c"]][tono]; c.fillStyle = a; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const y = (hash(i, n) * 1.1 - 0.05) * h, k = hash(n, i) * 14; c.strokeStyle = i % 3 ? b : d; c.globalAlpha = 0.25 + hash(i, i + n) * 0.5; c.lineWidth = 1 + hash(i + 4, n) * 3.5; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + k, w * 0.6, y - k, w, y + k * 0.5); c.stroke(); }
  c.globalAlpha = 1; for (let i = 0; i < 2; i++) { const x = (0.15 + hash(n, i + 9) * 0.7) * w, y = (0.3 + hash(i, n + 5) * 0.4) * h; for (let r = 26; r > 3; r -= 5) { c.strokeStyle = r % 2 ? b : "#5a2b12"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.75, 0, 0, 7); c.stroke(); } }
  const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#ffd9a066"); s.addColorStop(0.12, "#ffffff00"); s.addColorStop(0.82, "#00000000"); s.addColorStop(1, "#2a0f0499"); c.fillStyle = s; c.fillRect(0, 0, w, h);
});
const metal = (claro, medio, oscuro) => lienzo(256, 256, (c) => {
  const d = c.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, claro); d.addColorStop(0.35, medio); d.addColorStop(1, oscuro); c.fillStyle = d; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? "#ffffff14" : "#0000001c"; c.beginPath(); c.arc(hash(i, 1) * 256, hash(i, 2) * 256, 5 + hash(i, 3) * 15, 0, 7); c.fill(); }
  c.strokeStyle = claro; c.lineWidth = 9; c.globalAlpha = 0.75; c.strokeRect(4, 4, 248, 248);
});
export function cofre() {
  const g = grupo(), W = 3.2, H = 1.65, D = 2.1, conMapa = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...extra });
  const tabla = [0, 1, 2, 0, 1, 2].map((t, i) => conMapa(tablon(t, i + 3))), dentro = mat("#3a1c0e", 0.9), hierro = conMapa(metal("#7d7890", "#4d4960", "#2c2938")), oro = conMapa(metal("#fff0a8", "#f0b63c", "#a8691a")), clavo = mat("#ffd566", 0.3, 0.8), tercio = mat("#a01230", 0.9, 0, { side: THREE.DoubleSide });
  const roblones = [], roblon = (x, y, z, r = 0.042) => roblones.push([x, y, z, r]);
  // Caja: cuatro tablones por lado, forrada de terciopelo
  pon(g, caja(W, 0.14, D, 0.03), dentro, 0, 0.16, 0);
  for (let i = 0; i < 4; i++) {
    const y = 0.32 + i * 0.385;
    for (const s of [-1, 1]) { pon(g, caja(W - 0.1, 0.375, 0.13, 0.035), tabla[(i + (s > 0 ? 0 : 3)) % 6], 0, y, s * (D / 2 - 0.09)); pon(g, caja(D - 0.1, 0.375, 0.13, 0.035), tabla[(i * 2 + 1) % 6], s * (W / 2 - 0.09), y, 0, 0, Math.PI / 2); }
  }
  for (const s of [-1, 1]) { pon(g, new THREE.PlaneGeometry(W - 0.3, 1.3), tercio, 0, 0.95, s * (D / 2 - 0.165)); pon(g, new THREE.PlaneGeometry(D - 0.3, 1.3), tercio, s * (W / 2 - 0.165), 0.95, 0, 0, Math.PI / 2, 0); }
  // Rombos en relieve entre los flejes, cada uno con su tachuela
  const rombo = new THREE.ConeGeometry(0.235, 0.13, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).toNonIndexed(), marco = new THREE.ConeGeometry(0.27, 0.05, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).toNonIndexed(); rombo.computeVertexNormals(); marco.computeVertexNormals();
  const mr = mat("#c9803f", 0.45), mo = mat("#6b3416", 0.6);
  for (const x of [-1.09, -0.69, 0.69, 1.09]) for (let j = 0; j < 3; j++) { pon(g, marco, mo, x, 0.46 + j * 0.375, D / 2 + 0.002); pon(g, rombo, mr, x, 0.46 + j * 0.375, D / 2 + 0.03); roblon(x, 0.46 + j * 0.375, D / 2 + 0.09, 0.036); }
  // Flejes de hierro ribeteados en oro
  const flejes = [-0.42, 0.42];
  for (const x of flejes) for (const s of [-1, 1]) { pon(g, caja(0.2, H - 0.1, 0.07, 0.02), hierro, x, H / 2 + 0.08, s * (D / 2 - 0.005)); for (const k of [-0.1, 0.1]) pon(g, caja(0.025, H - 0.1, 0.085, 0.01), oro, x + k, H / 2 + 0.08, s * (D / 2 - 0.005)); for (let j = 0; j < 5; j++) roblon(x, 0.36 + j * 0.28, s * (D / 2 + 0.035)); }
  for (const y of [0.17, H]) for (const s of [-1, 1]) { pon(g, caja(W + 0.02, 0.19, 0.16, 0.035), hierro, 0, y, s * (D / 2 - 0.03)); pon(g, caja(D, 0.19, 0.16, 0.035), hierro, s * (W / 2 - 0.03), y, 0, 0, Math.PI / 2); pon(g, caja(W + 0.04, 0.035, 0.18, 0.012), oro, 0, y + (y > 1 ? -0.1 : 0.1), s * (D / 2 - 0.03)); pon(g, caja(D + 0.02, 0.035, 0.18, 0.012), oro, s * (W / 2 - 0.03), y + (y > 1 ? -0.1 : 0.1), 0, 0, Math.PI / 2); for (let i = -3; i <= 3; i++) if (Math.abs(i) !== 0 || y < 1) roblon(i * 0.42, y, s * (D / 2 + 0.055), 0.036); }
  // Cantoneras con flor de lis y patas de garra
  const lis = new THREE.Shape(); lis.moveTo(0, 0.2); lis.bezierCurveTo(0.09, 0.1, 0.05, 0.02, 0.03, 0); lis.bezierCurveTo(0.12, 0.08, 0.17, 0, 0.1, -0.06); lis.lineTo(0.035, -0.05); lis.lineTo(0.05, -0.15); lis.lineTo(-0.05, -0.15); lis.lineTo(-0.035, -0.05); lis.lineTo(-0.1, -0.06); lis.bezierCurveTo(-0.17, 0, -0.12, 0.08, -0.03, 0); lis.bezierCurveTo(-0.05, 0.02, -0.09, 0.1, 0, 0.2);
  const gl = new THREE.ExtrudeGeometry(lis, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pon(g, caja(0.32, H + 0.06, 0.32, 0.06), hierro, sx * (W / 2 - 0.1), H / 2 + 0.09, sz * (D / 2 - 0.1)); for (const y of [0.52, 1.3]) pon(g, gl, oro, sx * (W / 2 - 0.1), y, sz * (D / 2 + 0.06) - (sz < 0 ? 0.03 : 0));
    const x = sx * (W / 2 - 0.1), z = sz * (D / 2 - 0.08); pon(g, bola(0.17, 22), oro, x, 0.1, z).scale.set(1.1, 0.75, 1.1); for (const k of [-0.1, 0, 0.1]) pon(g, bola(0.065, 14), oro, x + k, 0.05, z + sz * 0.15).scale.set(0.85, 0.75, 1.3);
  }
  // Asas de hierro forjado
  for (const s of [-1, 1]) { pon(g, caja(0.62, 0.3, 0.05, 0.04), hierro, s * (W / 2 + 0.02), 1.02, 0, 0, Math.PI / 2); pon(g, new THREE.TorusGeometry(0.27, 0.05, 12, 30, Math.PI), oro, s * (W / 2 + 0.1), 1.02, 0, Math.PI, s * Math.PI / 2, 0); for (const z of [-0.27, 0.27]) pon(g, bola(0.085, 16), oro, s * (W / 2 + 0.07), 1.03, z); }
  // Tapa abombada con bisagra detrás
  const tapa = grupo(g, 0, H + 0.1, -D / 2 + 0.04), t = grupo(tapa, 0, 0, D / 2 - 0.04), R = D / 2 - 0.02, n = 10, largo = (Math.PI * R) / n;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI; pon(t, caja(W - 0.12, largo + 0.005, 0.13, 0.035), tabla[(i * 2 + (i > 4 ? 1 : 0)) % 6], 0, Math.sin(a) * (R - 0.05), Math.cos(a) * (R - 0.05), -a); }
  const arco = (ro, ri, ancho) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI, false); if (ri) s.absarc(0, 0, ri, Math.PI, 0, true); else s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 34 }).translate(0, 0, -ancho / 2).rotateY(Math.PI / 2); };
  const ferro = mat("#57526c", 0.4, 0.5), orillo = mat("#f0b63c", 0.3, 0.8), remT = [];
  for (const x of [-(W / 2 - 0.1), ...flejes, W / 2 - 0.1]) { const an = Math.abs(x) > 1 ? 0.28 : 0.2; pon(t, arco(R + 0.07, R - 0.12, an), ferro, x, 0, 0); for (const k of [-1, 1]) pon(t, arco(R + 0.085, R + 0.03, 0.022), orillo, x + (k * an) / 2, 0, 0); for (let i = 1; i < 9; i++) { const a = (i / 9) * Math.PI; remT.push([x, Math.sin(a) * (R + 0.09), Math.cos(a) * (R + 0.09), 0.042]); } }
  for (const s of [-1, 1]) { pon(t, arco(R - 0.06, 0, 0.08), mat("#7a3d1a", 0.7), s * (W / 2 - 0.1), 0, 0); pon(t, caja(W + 0.02, 0.17, 0.15, 0.035), hierro, 0, 0.03, s * (R - 0.01)); pon(t, caja(W + 0.04, 0.03, 0.17, 0.01), oro, 0, 0.125, s * (R - 0.01)); }
  // Forro acolchado de la tapa
  const acol = lienzo(1024, 512, (c, w, h) => { c.fillStyle = "#a3142f"; c.fillRect(0, 0, w, h); c.strokeStyle = "#65081c"; c.lineWidth = 7; for (let i = -8; i < 24; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 512, 512); c.moveTo(i * 64 + 512, 0); c.lineTo(i * 64, 512); c.stroke(); } c.fillStyle = "#ffcf5c"; for (let y = 0; y <= 8; y++) for (let x = 0; x <= 16; x++) { c.beginPath(); c.arc(x * 64 + (y % 2 ? 32 : 0) * 0, y * 64, (x + y) % 2 ? 0 : 7, 0, 7); c.fill(); } });
  pon(t, new THREE.CylinderGeometry(R - 0.13, R - 0.13, W - 0.3, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ map: acol, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0, 0);
  // Cerradura con escudo, rubí y anilla: cae con la tapa
  const esc = new THREE.Shape(); esc.moveTo(-0.27, 0.27); esc.quadraticCurveTo(-0.13, 0.36, 0, 0.29); esc.quadraticCurveTo(0.13, 0.36, 0.27, 0.27); esc.bezierCurveTo(0.33, -0.05, 0.2, -0.27, 0, -0.38); esc.bezierCurveTo(-0.2, -0.27, -0.33, -0.05, -0.27, 0.27);
  const cer = grupo(t, 0, -0.12, R + 0.07); pon(cer, new THREE.ExtrudeGeometry(esc, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4 }), orillo); const e2 = pon(cer, new THREE.ExtrudeGeometry(esc, { depth: 0.03, bevelEnabled: false }), ferro, 0, 0, 0.08); e2.scale.set(0.8, 0.8, 1);
  pon(cer, new THREE.OctahedronGeometry(0.075, 0), mat("#ff2f55", 0.2, 0, { emissive: "#c0002a", emissiveIntensity: 0.6 }), 0, 0.15, 0.125).scale.set(1, 1, 0.55); pon(cer, new THREE.TorusGeometry(0.078, 0.014, 8, 26), orillo, 0, 0.15, 0.115);
  const negro = mat("#0f0a14", 1); pon(cer, new THREE.TorusGeometry(0.065, 0.016, 8, 26), orillo, 0, -0.04, 0.113); pon(cer, new THREE.CylinderGeometry(0.052, 0.052, 0.02, 22), negro, 0, -0.04, 0.112, Math.PI / 2); pon(cer, caja(0.045, 0.14, 0.02, 0.008), negro, 0, -0.13, 0.112);
  // Tachuelas, todas en dos mallas
  const tach = (padre, L) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), clavo, L.length), o = new THREE.Object3D(); L.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; padre.add(im); }; tach(g, roblones); tach(t, remT);
  // El tesoro: monedas, joyas, copa, corona y collar de perlas
  const cima = (x, z) => 1.18 + 0.42 * (1 - (x / 1.5) ** 2) * (1 - z * z), o = new THREE.Object3D(), N = 230, monton = new THREE.InstancedMesh(geoMoneda(), ORO, N), tonos = ["#ffffff", "#ffe7a8", "#ffd27a", "#fff3cf"];
  for (let i = 0; i < N; i++) { const x = azar(-1.32, 1.32), z = azar(-0.8, 0.8); o.position.set(x, cima(x, z) + azar(-0.06, 0.04), z); o.rotation.set(azar(-0.55, 0.55), azar(0, 6), azar(-0.55, 0.55)); o.scale.setScalar(azar(0.8, 1.05)); o.updateMatrix(); monton.setMatrixAt(i, o.matrix); monton.setColorAt(i, new THREE.Color(tonos[i % 4])); }
  monton.receiveShadow = true; g.add(monton); pon(g, caja(W - 0.36, 0.9, D - 0.36, 0.05), mat("#b57a1e", 0.6, 0.4), 0, 0.68, 0);
  const joya = (color, brillo, geo, x, z, r, ry = 0) => { const j = pon(g, geo.toNonIndexed ? geo : geo, mat(color, 0.15, 0, { emissive: brillo, emissiveIntensity: 0.45, flatShading: true }), x, cima(x, z) + r * 0.55, z, 0.4, ry, 0.3); j.scale.setScalar(r); };
  const talla = new THREE.CylinderGeometry(0.62, 1, 0.45, 8).translate(0, 0.35, 0), pab = new THREE.ConeGeometry(1, 1, 8).rotateX(Math.PI).translate(0, -0.37, 0), brillante = mergeGeometries([talla, pab]).toNonIndexed(); brillante.computeVertexNormals(); const oct = new THREE.OctahedronGeometry(1, 0), ico = new THREE.IcosahedronGeometry(1, 0);
  joya("#ff3355", "#a00020", brillante, -0.55, 0.66, 0.17, 0.4); joya("#2fd08a", "#007a45", oct, 0.35, 0.72, 0.16, 0.8); joya("#3f8cff", "#0a3fae", brillante, 1.02, 0.5, 0.16, 1.2); joya("#b06bff", "#5a1ab0", ico, -1.1, 0.35, 0.14); joya("#58e6ff", "#0f86a8", brillante, 0.02, 0.3, 0.14, 2); joya("#ff8a3c", "#a84300", oct, -0.25, -0.1, 0.13); joya("#2fd08a", "#007a45", brillante, -0.95, 0.72, 0.1, 1);
  const cor = grupo(g, -0.5, cima(-0.5, 0.12) + 0.1, 0.12); cor.rotation.set(0.24, 0.3, 0.16); const cg = new THREE.CylinderGeometry(0.33, 0.28, 0.26, 40, 1, true), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) if (cp.getY(i) > 0) { const a = (i % 41) / 40; cp.setY(i, 0.09 + 0.17 * Math.abs(Math.cos(a * Math.PI * 5))); } cg.computeVertexNormals(); pon(cor, cg, mat("#ffc94a", 0.25, 0.9, { side: THREE.DoubleSide })); pon(cor, new THREE.TorusGeometry(0.285, 0.026, 10, 44), orillo, 0, -0.12, 0, Math.PI / 2); pon(cor, bola(0.25, 22), mat("#8c1236", 0.9), 0, -0.05, 0).scale.set(1, 0.75, 1);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pon(cor, bola(0.034, 12), mat("#fff7ea", 0.2), Math.sin(a) * 0.335, 0.285, Math.cos(a) * 0.335); if (i % 2) pon(cor, bola(0.035, 12), mat(i % 4 === 1 ? "#ff3355" : "#3f8cff", 0.2, 0, { emissive: i % 4 === 1 ? "#a00020" : "#0a3fae", emissiveIntensity: 0.5 }), Math.sin(a) * 0.3, -0.02, Math.cos(a) * 0.3); }
  const copa = grupo(g, 0.68, cima(0.68, 0.05) - 0.06, 0.05); copa.rotation.set(0.1, 0, -0.3); pon(copa, new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.16, 0.035], [0.04, 0.08], [0.035, 0.2], [0.065, 0.23], [0.035, 0.26], [0.16, 0.36], [0.2, 0.52], [0.205, 0.62], [0.185, 0.62], [0.17, 0.5], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 34), mat("#ffc94a", 0.25, 0.9, { side: THREE.DoubleSide })); for (let i = 0; i < 6; i++) pon(copa, bola(0.028, 10), mat("#ff3355", 0.2, 0, { emissive: "#a00020", emissiveIntensity: 0.5 }), Math.sin(i * 1.047) * 0.2, 0.5, Math.cos(i * 1.047) * 0.2);
  const hiloP = new THREE.CatmullRomCurve3([V(0.12, 1.62, 0.5), V(0.35, 1.52, 0.82), V(0.55, 1.68, 0.99), V(0.72, 1.45, 1.18), V(0.86, 1.2, 1.2), V(1.0, 1.42, 1.18), V(1.08, 1.7, 0.98), V(1.2, 1.4, 0.6)]), per = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 14, 10), mat("#fff4e8", 0.2), 34); for (let i = 0; i < 34; i++) { o.position.copy(hiloP.getPointAt(i / 33)); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); per.setMatrixAt(i, o.matrix); } per.castShadow = true; g.add(per);
  // Destellos y resplandor al abrirse
  const estrella = lienzo(64, 64, (c) => { c.translate(32, 32); const d = c.createRadialGradient(0, 0, 0, 0, 0, 30); d.addColorStop(0, "#ffffff"); d.addColorStop(0.3, "#fff0b0"); d.addColorStop(1, "#ffd23f00"); c.fillStyle = d; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 31, a = (i / 8) * Math.PI * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
  const chispas = Array.from({ length: 16 }, (_, i) => { const x = (hash(i, 4) - 0.5) * 2.5, z = (hash(i, 8) - 0.5) * 1.5, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrella, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.position.set(x, cima(x, z) + 0.12, z); s.userData = { f: hash(i, 2), y: s.position.y, sube: i % 3 === 0 }; s.visible = false; g.add(s); return s; });
  g.userData = { tapa, anima: (tt) => { const ab = tapa.rotation.x < -1; chispas.forEach((s) => { const { f, y, sube } = s.userData, k = (tt * (sube ? 0.3 : 0.55) + f) % 1; s.visible = ab; s.scale.setScalar(0.02 + 0.42 * Math.max(0, Math.sin(k * Math.PI)) ** 3); s.material.rotation = k * 1.6; if (sube) s.position.y = y + k * 1.3; }); } };
  return g;
}

export function pokeball() {
  const g = grupo(), una = (r) => {
    const b = grupo(), neg = mat("#17191c", 0.35);
    const esf = (a, l) => new THREE.SphereGeometry(r, 56, 32, 0, Math.PI * 2, a, l);
    pon(b, esf(0, Math.PI / 2 - 0.07), mat("#e2231f", 0.22));
    pon(b, esf(Math.PI / 2 + 0.07, Math.PI / 2 - 0.07), mat("#f7f4ef", 0.25));
    pon(b, bola(r * 0.975, 48), neg);
    const disco = (rad, alto, m, z) => pon(b, new THREE.CylinderGeometry(rad, rad, alto, 40), m, 0, 0, z, Math.PI / 2);
    disco(r * 0.33, r * 0.12, neg, r * 0.96);
    disco(r * 0.25, r * 0.12, mat("#bff6ff", 0.3, 0, { emissive: "#35d6f0", emissiveIntensity: 1.6 }), r * 0.985);
    disco(r * 0.17, r * 0.14, mat("#ffffff", 0.3), r * 1.0);
    return b;
  };
  const a = una(0.72); a.position.y = 0.72; a.rotation.set(-0.12, -0.22, 0.1); g.add(a);
  const b = una(0.27); b.position.set(0.95, 0.27, 0.35); b.rotation.set(-0.3, 0.5, 0.3); g.add(b);
  g.userData.gira = a;
  return g;
}

// ---- Mapas ----
const dentroDe = (P, x, y) => P.some((r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
});
const alBorde = (P, x, y) => {
  let m = 9;
  for (const r of P) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const dx = r[i][0] - r[j][0], dy = r[i][1] - r[j][1];
    const t = Math.min(1, Math.max(0, ((x - r[j][0]) * dx + (y - r[j][1]) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - r[j][0] - t * dx, y - r[j][1] - t * dy));
  }
  return m;
};
function extruido(P, S, fondo, mats) {
  const formas = P.map((r) => new THREE.Shape(r.map(([x, y]) => new THREE.Vector2(x * S, y * S))));
  const geo = new THREE.ExtrudeGeometry(formas, { depth: fondo, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 2 });
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / S + 0.5, p.getY(i) / S + 0.5);
  return new THREE.Mesh(geo, mats);
}
function peana(g, r) {
  pon(g, new THREE.CylinderGeometry(r, r + 0.1, 0.2, 56), mat("#fff6e2", 0.55), 0, 0.1, 0);
  pon(g, new THREE.CylinderGeometry(r - 0.08, r - 0.08, 0.05, 56), mat("#ffc93c", 0.5), 0, 0.21, 0);
}
function banderin(padre, x, y, z, tex) {
  const b = grupo(padre, x, y, z);
  pon(b, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 10), PLATA, 0, 0, 0.3, Math.PI / 2);
  const geo = new THREE.PlaneGeometry(0.5, 0.32, 14, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.25) * 11) * 0.03);
  geo.computeVertexNormals();
  pon(b, geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }), 0.26, 0.02, 0.5).castShadow = false;
  pon(b, bola(0.045, 14), ORO, 0, 0, 0.62);
}

// Placa con el nombre, apoyada en el borde de la peana
function placa(g, r, texto) {
  const t = lienzo(512, 128, (c) => { c.fillStyle = "#3a2a55"; c.fillRect(0, 0, 512, 128); c.strokeStyle = "#ffc93c"; c.lineWidth = 8; c.strokeRect(12, 12, 488, 104); c.fillStyle = "#fff6e2"; c.font = "400 62px 'Lilita One', sans-serif"; c.textAlign = "center"; c.fillText(texto, 256, 86, 440); });
  const p = grupo(g, 0, 0.13, r + 0.14); p.rotation.x = -0.35;
  pon(p, caja(0.98, 0.27, 0.06, 0.03), ORO); pon(p, new THREE.PlaneGeometry(0.92, 0.22), new THREE.MeshStandardMaterial({ map: t }), 0, 0, 0.032);
}
// Relieve: malla de alturas que nace por debajo de la cara plana, así el borde queda limpio
function relieve(P, S, F, ancho, nx, ny, alto, material) {
  const pos = [], uvs = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const y = j / ny - 0.5, x = (i / nx - 0.5) * ancho, d = dentroDe(P, x, y) ? alBorde(P, x, y) : 0;
    pos.push(x * S, y * S, F + 0.005 + (d ? suave(0, 0.03, d) * alto(x, y) : 0)); uvs.push(x + 0.5, y + 0.5);
    if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  }
  const rel = new THREE.BufferGeometry();
  rel.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rel.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  rel.setIndex(idx.filter((_, i) => { const t = i - (i % 3); return [0, 1, 2].some((q) => pos[idx[t + q] * 3 + 2] > F + 0.006); })); rel.computeVertexNormals();
  return new THREE.Mesh(rel, material);
}
// Nieve pintada sobre la bandera allí donde la montaña es alta
function nieva(c, W, H, cuanta) {
  const im = c.getImageData(0, 0, W, H), D = im.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = cuanta(i / W - 0.5, 0.5 - j / H); if (k <= 0) continue; const q = (j * W + i) * 4; for (let e = 0; e < 3; e++) D[q + e] += (255 - D[q + e]) * Math.min(1, k); }
  c.putImageData(im, 0, 0);
}
// Sol de Mayo en oro: 16 rayos rectos, 16 ondulados y la cara
function solDeMayo() {
  const g = grupo(), rayos = grupo(g), oro = mat("#ffb81f", 0.35, 0.4, { emissive: "#c77d00", emissiveIntensity: 0.55 }), ext = { depth: 0.035, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.012, bevelSegments: 2 };
  const recto = new THREE.Shape(); recto.moveTo(-0.04, 0.17); recto.lineTo(0, 0.43); recto.lineTo(0.04, 0.17);
  const onda = new THREE.Shape(); onda.moveTo(-0.035, 0.17); onda.bezierCurveTo(-0.085, 0.24, 0.02, 0.28, -0.012, 0.37); onda.bezierCurveTo(0.07, 0.3, -0.01, 0.24, 0.035, 0.17);
  const gr = new THREE.ExtrudeGeometry(recto, ext), go = new THREE.ExtrudeGeometry(onda, ext);
  for (let i = 0; i < 16; i++) pon(rayos, gr, oro, 0, 0, 0, 0, 0, (i / 16) * Math.PI * 2).castShadow = false;
  pon(g, new THREE.CylinderGeometry(0.19, 0.2, 0.08, 48), oro, 0, 0, 0.04, Math.PI / 2);
  pon(g, new THREE.CircleGeometry(0.175, 48), mat("#ffd24a", 0.3, 0.5, { emissive: "#ffb000", emissiveIntensity: 0.5 }), 0, 0, 0.083);
  pon(g, new THREE.CircleGeometry(0.06, 32), mat("#fff3b0", 0.3, 0, { emissive: "#ffe27a", emissiveIntensity: 0.6 }), 0, 0, 0.09);
  g.userData.rayos = rayos; return g;
}
// Insignia fija de Lautaro sobre la zona donde vivo
function latido(padre, x, y, z) {
  const logo = lienzo(128, 128, (c, w, h) => {
    c.fillStyle = "#1c1318"; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 24); c.fill();
    c.strokeStyle = "#ffc24a"; c.lineWidth = 8; c.stroke();
    c.fillStyle = "#fff8e8"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "400 82px 'Lilita One', sans-serif"; c.fillText("L", w / 2, h / 2 + 4);
  });
  pon(padre, new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: 0.5 }), x, y, z);
  return () => {};
}
function pelota(r) {
  const g = grupo(), b = grupo(g), neg = mat("#1d2030", 0.5); pon(b, bola(r, 40), mat("#ffffff", 0.4));
  const v = new THREE.IcosahedronGeometry(1, 0).attributes.position, P = [];
  for (let i = 0; i < v.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(v, i); if (!P.some((q) => q.distanceTo(p) < 0.1)) P.push(p); }
  for (const p of P) pon(b, new THREE.SphereGeometry(r * 1.012, 5, 3, 0, Math.PI * 2, 0, 0.36), neg).quaternion.setFromUnitVectors(V(0, 1, 0), p);
  const costuras = [];
  P.forEach((p, i) => P.slice(i + 1).forEach((q) => { if (p.distanceTo(q) < 1.1) costuras.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => p.clone().lerp(q, t).normalize().multiplyScalar(r * 1.002))), 10, r * 0.022, 5)); }));
  pon(b, mergeGeometries(costuras), neg); g.userData.b = b; return g;
}
export function argentina() {
  const g = grupo(), P = GEO.ar, S = 3.7, F = 0.34, m = grupo(g, 0, S / 2 + 0.16, -0.17);
  peana(g, 0.72); placa(g, 0.72, "ARGENTINA");
  const cortes = (y) => { const xs = [], r = P[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y) xs.push(((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]); return xs; };
  const oeste = (y) => { const xs = cortes(y); return xs.length ? Math.min(...xs) : -0.1; }; // los Andes van pegados al borde oeste
  const andes = (x, y) => Math.exp(-Math.max(0, x - oeste(y)) / 0.032) * suave(-0.56, -0.4, y);
  const centro = cortes(0.001), cx = (Math.min(...centro) + Math.max(...centro)) / 2;
  const tex = lienzo(1024, 1024, (c, W, H) => {
    c.fillStyle = "#62b0ea"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.fillRect(0, H / 3, W, H / 3);
    nieva(c, W, H, (x, y) => (Math.abs(x) > 0.26 ? 0 : suave(0.42, 0.6, andes(x, y) * (0.5 + ruido(x * 34, y * 34)))));
  });
  const arriba = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.16 }), canto = mat("#f3b63a", 0.6);
  for (const Q of [P, GEO.mv]) { const c = extruido(Q, S, F, [arriba, Q === P ? canto : mat("#62b0ea", 0.6)]); c.castShadow = c.receiveShadow = true; m.add(c); }
  m.add(relieve(P, S, F, 0.54, 100, 184, (x, y) => { return 0.02 + 0.46 * andes(x, y) * (0.3 + ruido(x * 34, y * 34)) + 0.045 * ruido(x * 22, y * 22); }, arriba));
  m.rotation.x = -0.08;
  // La pelota
  const pel = pelota(0.27); pel.position.set(0.98, 0.27, 0.8); g.add(pel);
  g.userData.anima = (t, on) => {
    pel.position.y = 0.27 + (on ? Math.abs(Math.sin(t * 3.2)) * 0.55 : 0); pel.userData.b.rotation.set(t * (on ? 1.6 : 0), t * 0.4, 0);
  };
  return g;
}

const senyera = (w, h) => lienzo(w, h, (c) => {
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#e0151f" : "#ffd21a"; c.fillRect(0, (i * h) / 9, w, h / 9 + 1); }
});
// Basílica en miniatura, con sus torres de panal
function basilica() {
  const g = grupo(), p = mat("#e3bd86", 0.8), osc = mat("#8a5a3c", 0.9), oro = ORO;
  const torre = (x, z, h, r) => {
    const t = grupo(g, x, 0, z), pts = []; for (let i = 0; i <= 18; i++) { const k = i / 18; pts.push(new THREE.Vector2(r * Math.pow(Math.max(0, 1 - k ** 2.6), 0.62) + 0.012, k * h)); }
    pon(t, new THREE.LatheGeometry(pts, 22), p);
    const v = new THREE.InstancedMesh(new THREE.BoxGeometry(r * 0.2, h * 0.045, 0.03), osc, 48), o = new THREE.Object3D(); let n = 0;
    for (let f = 0; f < 6; f++) for (let i = 0; i < 8; i++) { const k = 0.4 + f * 0.075, a = (i / 8) * Math.PI * 2, q = r * Math.pow(1 - k ** 2.6, 0.62); o.position.set(Math.sin(a) * q, k * h, Math.cos(a) * q); o.rotation.y = a; o.updateMatrix(); v.setMatrixAt(n++, o.matrix); }
    t.add(v); pon(t, new THREE.OctahedronGeometry(r * 0.42), oro, 0, h + 0.05, 0);
  };
  torre(-0.3, 0, 1.05, 0.115); torre(-0.1, 0, 1.3, 0.12); torre(0.1, 0, 1.3, 0.12); torre(0.3, 0, 1.05, 0.115); torre(0, -0.32, 1.62, 0.17);
  pon(g, caja(0.86, 0.42, 0.5, 0.03), p, 0, 0.21, -0.1);
  for (const [x, w, h] of [[-0.27, 0.15, 0.24], [0, 0.2, 0.34], [0.27, 0.15, 0.24]]) { const f = new THREE.Shape(); f.moveTo(-w / 2, 0); f.quadraticCurveTo(-w / 2, h * 0.9, 0, h); f.quadraticCurveTo(w / 2, h * 0.9, w / 2, 0); pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }), osc, x, 0.01, 0.135); const c = new THREE.Shape(); c.moveTo(-w * 0.75, h * 0.9); c.lineTo(0, h * 1.55); c.lineTo(w * 0.75, h * 0.9); pon(g, new THREE.ExtrudeGeometry(c, { depth: 0.05, bevelEnabled: false }), p, x, 0, 0.13); }
  pon(g, caja(1.05, 0.06, 0.85, 0.02), mat("#c99a68", 0.8), 0, 0.03, -0.06);
  return g;
}
// Sant Jordi: el libro y la rosa
// Pétalo curvo: ancho arriba, en forma de cuenco y con el borde rizado hacia fuera
function petalo(largo, ancho, rizo) {
  const q = new THREE.PlaneGeometry(1, 1, 12, 14), p = q.attributes.position, col = [], c = new THREE.Color(), base = new THREE.Color("#7a0410"), punta = new THREE.Color("#ff2a3c");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = ancho * Math.pow(Math.sin(Math.PI * Math.min(0.86, 0.1 + v * 0.76)), 0.7);
    const y = largo * v * (1 - 0.12 * u * u * v), z = largo * (0.42 * Math.sin(v * 1.9) - rizo * Math.max(0, v - 0.62) ** 2 * 4) + w * u * u * 0.55 - rizo * 0.5 * largo * v * u ** 4;
    p.setXYZ(i, u * w, y, -z); c.copy(base).lerp(punta, Math.min(1, v * 1.05 + Math.abs(u) * 0.12)); col.push(c.r, c.g, c.b);
  }
  q.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); return q;
}
function rosa() {
  const g = grupo(), ver = mat("#2f7a3a", 0.6), hojaM = mat("#3d9447", 0.55, 0, { side: THREE.DoubleSide }), rojo = mat("#ffffff", 0.5, 0, { side: THREE.DoubleSide, vertexColors: true, emissive: "#3a0008", emissiveIntensity: 0.5 });
  const tallo = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.05, 0.3, 0), V(-0.02, 0.62, 0), V(0.02, 0.92, 0)]);
  pon(g, new THREE.TubeGeometry(tallo, 30, 0.028, 10), ver);
  for (let i = 0; i < 4; i++) { const k = 0.18 + i * 0.17, p = tallo.getPoint(k), a = i * 2.5; pon(g, new THREE.ConeGeometry(0.018, 0.075, 6), ver, p.x + Math.cos(a) * 0.045, p.y, p.z + Math.sin(a) * 0.045, Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); }
  const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.bezierCurveTo(0.17, 0.05, 0.17, 0.25, 0, 0.36); forma.bezierCurveTo(-0.17, 0.25, -0.17, 0.05, 0, 0);
  for (const [y, a, s] of [[0.34, 0.5, 1], [0.55, 3.5, 0.82]]) { const h = grupo(g, 0.02, y, 0); h.rotation.set(0, a, -0.25); const o = grupo(h); o.rotation.z = -1.05; o.scale.setScalar(s); pon(o, new THREE.ShapeGeometry(forma, 20), hojaM, 0, 0.09, 0); pon(o, new THREE.CylinderGeometry(0.006, 0.012, 0.36, 6), ver, 0, 0.18, 0.004); }
  const flor = grupo(g, 0.02, 0.92, 0); flor.rotation.x = 0.42;
  pon(flor, bola(0.075, 16), mat("#2f7a3a", 0.6), 0, 0.02, 0).scale.set(1, 0.85, 1);
  for (let i = 0; i < 5; i++) { const s = grupo(flor, 0, 0.03, 0); s.rotation.y = i * 1.257; const o = pon(s, new THREE.ConeGeometry(0.035, 0.22, 5), ver, 0, 0.02, 0.14); o.rotation.x = 2.1; }
  // Corazón apretado y tres coronas que se van abriendo
  const coronas = [[3, 0.2, 0.11, 0.02, -0.02, 0.05], [4, 0.23, 0.14, 0.035, 0.12, 0.1], [5, 0.25, 0.17, 0.055, 0.34, 0.2], [7, 0.27, 0.19, 0.075, 0.66, 0.3], [8, 0.28, 0.21, 0.085, 1.0, 0.36]];
  coronas.forEach(([n, largo, ancho, rad, abre, rizo], c) => { const geo = petalo(largo, ancho, rizo); for (let i = 0; i < n; i++) { const h = grupo(flor, 0, 0.05 - c * 0.004, 0); h.rotation.y = (i / n) * Math.PI * 2 + c * 0.73; const o = pon(h, geo, rojo, 0, 0, rad); o.rotation.x = abre + (i % 2) * 0.07; } });
  return g;
}
function santJordi() {
  const g = grupo(), l = grupo(g, 0, 0.1, 0); l.rotation.y = -0.35;
  for (const s of [-1, 1]) pon(l, caja(0.72, 0.035, 0.95, 0.012), mat("#2456c4", 0.5), 0, s * 0.082, 0);
  pon(l, caja(0.66, 0.14, 0.89, 0.02), mat("#fff7e3", 0.9), 0.015, 0, 0); pon(l, caja(0.05, 0.2, 0.95, 0.02), mat("#2456c4", 0.5), -0.35, 0, 0);
  // La rosa, de pie, con su lazo de la senyera
  const f = rosa(); f.position.set(0.05, 0.19, 0.05); f.scale.setScalar(1.12); g.add(f);
  const lazo = new THREE.MeshStandardMaterial({ map: senyera(64, 90), side: THREE.DoubleSide });
  pon(f, new THREE.CylinderGeometry(0.043, 0.043, 0.09, 18, 1, true), lazo, 0.035, 0.22, 0);
  for (const s of [-1, 1]) { pon(f, new THREE.TorusGeometry(0.055, 0.02, 8, 20), lazo, 0.035 + s * 0.075, 0.24, 0.035, 0, 0, s * 0.5).scale.set(1.3, 0.75, 1); pon(f, new THREE.PlaneGeometry(0.05, 0.19), lazo, 0.035 + s * 0.05, 0.12, 0.05, 0, 0, s * 0.35); }
  g.userData.flor = f; return g;
}
export function catalunya() {
  const g = grupo(), P = GEO.ca, S = 2.9, F = 0.4, m = grupo(g, 0.1, S / 2 + 0.14, -0.18);
  peana(g, 0.85); placa(g, 0.85, "CATALUNYA");
  const norte = (x) => { let y = -9; const r = P[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][0] > x !== r[j][0] > x) y = Math.max(y, ((r[j][1] - r[i][1]) * (x - r[i][0])) / (r[j][0] - r[i][0]) + r[i][1]); return y; };
  const pir = (x, y) => Math.exp(-Math.max(0, norte(x) - y) / 0.05) * suave(-0.46, -0.36, x);
  const tex = senyera(576, 576); nieva(tex.image.getContext("2d"), 576, 576, (x, y) => suave(0.36, 0.55, pir(x, y) * (0.5 + ruido(x * 26 + 3, y * 26))));
  const M = new THREE.MeshStandardMaterial({ roughness: 0.42, emissive: "#fff", emissiveIntensity: 0.2 }); M.map = M.emissiveMap = tex;
  pon(g, new THREE.CylinderGeometry(0.07, 0.07, 1.1, 20), PLATA, 0.1, 0.72, 0);
  const c = extruido(P, S, F, M); c.castShadow = c.receiveShadow = true; m.add(c);
  m.add(relieve(P, S, F, 1.02, 130, 130, (x, y) => 0.012 + 0.34 * pir(x, y) * (0.25 + ruido(x * 26 + 3, y * 26)) + 0.02 * ruido(x * 14, y * 14), M));
  m.rotation.x = -0.06;
  const bas = basilica(), sj = santJordi(); bas.position.set(-1.4, 0, 1.0); bas.rotation.y = 0.3; bas.scale.setScalar(0.82); sj.position.set(1.22, 0, 0.8); g.add(bas, sj);
  // Destellos de colores que salen de las torres
  const luces = ["#ffd23f", "#ff6b6b", "#5fd0e8", "#8be07a"].flatMap((k, i) => [0, 1].map((j) => { const s = pon(bas, bola(0.03, 10), new THREE.MeshBasicMaterial({ color: k })); s.castShadow = false; s.userData.f = i / 4 + j / 8; return s; }));
  latido(m, 0.1356 * S, -0.13 * S, F + 0.53);
  g.userData.anima = (t, on) => (sj.userData.flor.rotation.set(0, Math.sin(t * 0.8) * 0.5, Math.sin(t * 1.4) * 0.035), 0) || luces.forEach((s, i) => { const k = (t * 0.22 + s.userData.f) % 1; s.visible = on; s.position.set(Math.sin(k * 5 + i * 1.7) * (0.25 + k * 0.4), 0.9 + k * 1.1, Math.cos(k * 5 + i * 1.7) * 0.4); s.scale.setScalar(Math.sin(k * Math.PI) + 0.01); });
  return g;
}

export function mate(suelto) {
  const g = grupo(), M = grupo(g, 0, 0.13, 0);
  // Cuero con grano, costura pintada, guarda pampa y mis iniciales
  const forro = lienzo(2048, 1024, (c, w, h) => {
    const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#8c4520"); d.addColorStop(0.55, "#7a3818"); d.addColorStop(1, "#4f2210"); c.fillStyle = d; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? "#ffffff10" : "#00000016"; c.beginPath(); c.ellipse(azar(0, w), azar(0, h), azar(2, 7), azar(1, 4), azar(0, 6), 0, 7); c.fill(); }
  });
  const cuero = new THREE.MeshStandardMaterial({ map: forro, roughness: 0.45 }), virola = lienzo(1024, 256, (c, w, h) => {
    const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#f6f7f8"); d.addColorStop(0.5, "#b9c0c8"); d.addColorStop(1, "#e8ebee"); c.fillStyle = d; c.fillRect(0, 0, w, h); c.strokeStyle = "#8b939d"; c.lineWidth = 6;
    for (let x = 0; x < w; x += 64) { c.beginPath(); c.arc(x + 32, 128, 30, 0, 7); c.stroke(); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047; c.moveTo(x + 32, 128); c.quadraticCurveTo(x + 32 + Math.cos(a + 0.5) * 24, 128 + Math.sin(a + 0.5) * 24, x + 32 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); } c.stroke(); }
    for (const y of [42, 214]) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin((x / 64) * Math.PI * 2) * 13); c.stroke(); }
  });
  const torno = (pts, material, n = 40) => pon(M, new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n), 72, Math.PI), material);
  torno([[0, 0.17], [0.34, 0.18], [0.58, 0.3], [0.71, 0.55], [0.7, 0.8], [0.6, 1.0], [0.53, 1.12]], cuero);
  const alpaca = new THREE.MeshStandardMaterial({ map: virola, roughness: 0.25, metalness: 0.7, side: THREE.DoubleSide });
  torno([[0.535, 1.1], [0.55, 1.18], [0.585, 1.3], [0.625, 1.37]], alpaca, 16);
  const plata = mat("#e6e9ec", 0.2, 0.9);
  for (const [q, y, gr] of [[0.537, 1.11, 0.026], [0.625, 1.37, 0.03], [0.4, 0.19, 0.035]]) pon(M, new THREE.TorusGeometry(q, gr, 12, 72), plata, 0, y, 0, Math.PI / 2);
  pon(M, new THREE.CylinderGeometry(0.6, 0.55, 0.04, 56, 1, true), mat("#4d2411", 0.8, 0, { side: THREE.DoubleSide }), 0, 1.33, 0);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 1.05, p = grupo(M, Math.sin(a) * 0.36, 0.17, Math.cos(a) * 0.36); p.rotation.y = a; pon(p, new THREE.CylinderGeometry(0.075, 0.045, 0.19, 16), plata, 0, -0.05, 0.03, -0.3); pon(p, bola(0.062, 16), plata, 0, -0.14, 0.06); }
  // Yerba
  const yerba = pon(M, bola(0.52, 40), mat("#8a8a35", 0.95), 0, 1.24, 0), p = yerba.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.45 + (ruido(p.getX(i) * 16 + 5, p.getZ(i) * 16 + 5) - 0.45) * 0.13);
  yerba.geometry.computeVertexNormals();
  const N = 170, palos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.012, 0.016), mat("#ffffff", 0.9), N), o = new THREE.Object3D(); 
  for (let i = 0; i < N; i++) {
    const a = azar(0, 6.28), r = Math.sqrt(azar()) * 0.46;
    o.position.set(Math.cos(a) * r, 1.24 + 0.235 * Math.sqrt(1 - (r / 0.53) ** 2) + 0.03, Math.sin(a) * r);
    o.rotation.set(azar(-0.5, 0.5), azar(0, 6), azar(-0.5, 0.5)); o.updateMatrix(); palos.setMatrixAt(i, o.matrix);
    palos.setColorAt(i, new THREE.Color(["#c9b566", "#7d8a2c", "#a39a44", "#5f6e22"][i % 4]));
  }
  M.add(palos);
  // Bombilla con el pico doblado
  const curva = new THREE.CatmullRomCurve3([V(0.05, 1.1, 0.1), V(0.22, 1.6, 0.1), V(0.4, 2.02, 0.1), V(0.5, 2.18, 0.1), V(0.68, 2.28, 0.1), V(0.92, 2.36, 0.1)]);
  pon(M, new THREE.TubeGeometry(curva, 48, 0.04, 14), PLATA);
  pon(M, new THREE.TorusGeometry(0.055, 0.022, 10, 24), ORO, 0.25, 1.68, 0.1, Math.PI / 2, 0.36, 0);
  pon(M, bola(0.05, 16), ORO, 0.92, 2.36, 0.1).scale.set(1.7, 0.7, 1.1);
  for (let i = 0; i < 6; i++) pon(M, new THREE.TorusGeometry(0.045, 0.012, 8, 20), i % 2 ? ORO : PLATA, 0.27 + i * 0.013, 1.74 + i * 0.032, 0.1, Math.PI / 2, 0.4, 0);
  // Espumita alrededor de la bombilla
  for (let i = 0; i < 26; i++) { const a = azar(0, 6.28), q = azar(0.02, 0.17); pon(M, bola(azar(0.014, 0.034), 8), mat("#e9e2a6", 0.5), 0.12 + Math.cos(a) * q, 1.475, 0.12 + Math.sin(a) * q).castShadow = false; }
  if (suelto) return g;
  // Tabla de madera
  const veta = lienzo(1024, 512, (c, w, h) => { c.fillStyle = "#c98a52"; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.strokeStyle = i % 3 ? "#b67842" : "#dba06a"; c.lineWidth = 2 + (i % 4); const y = (i * 53) % h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 14, w * 0.6, y - 16, w, y + 6); c.stroke(); } c.fillStyle = "#a5683a"; for (const y of [170, 341]) c.fillRect(0, y, w, 5); });
  pon(g, caja(3.7, 0.13, 2.1, 0.06), mat("#b57a4a", 0.7), 0.02, 0.065, 0.05); pon(g, new THREE.PlaneGeometry(3.6, 2.0), new THREE.MeshStandardMaterial({ map: veta }), 0.02, 0.133, 0.05, -Math.PI / 2);
  // Termo de acero esmaltado, con asa y pico cebador
  const T = grupo(g, -1.12, 0.13, -0.3), verde = mat("#2c3338", 0.45, 0.1), osc = mat("#2c3338", 0.5), pl = lienzo(512, 256, (c) => { c.fillStyle = "#f3ead2"; c.beginPath(); c.roundRect(8, 8, 496, 240, 40); c.fill(); c.strokeStyle = "#c97a12"; c.lineWidth = 10; c.stroke(); c.fillStyle = "#3a2a55"; c.textAlign = "center"; c.font = "400 96px 'Lilita One', sans-serif"; c.fillText("Lautaro", 256, 130); c.font = "400 46px 'Lilita One', sans-serif"; c.fillStyle = "#c97a12"; c.fillText("¿unos mates?", 256, 200); }); T.scale.setScalar(1.25);
  pon(T, new THREE.LatheGeometry([[0, 0.05], [0.4, 0.05], [0.42, 0.12], [0.42, 1.5], [0.39, 1.66], [0.29, 1.8], [0.27, 1.86], [0, 1.86]].map(([x, y]) => new THREE.Vector2(x, y)), 48), verde);
  for (const y of [0.1, 0.24, 1.5]) pon(T, new THREE.CylinderGeometry(0.43, 0.43, y === 0.1 ? 0.2 : 0.045, 48), y === 0.1 ? osc : PLATA, 0, y, 0);
  pon(T, new THREE.CylinderGeometry(0.25, 0.28, 0.13, 40), osc, 0, 1.92, 0); pon(T, new THREE.CylinderGeometry(0.21, 0.23, 0.2, 40), PLATA, 0, 2.08, 0); pon(T, new THREE.CylinderGeometry(0.09, 0.12, 0.1, 24), osc, 0, 2.22, 0);
  pon(T, new THREE.CapsuleGeometry(0.05, 0.2, 6, 14), PLATA, 0.24, 2.06, 0.06, 0, 0, -1.1);
  pon(T, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.38, 1.44, 0), V(-0.62, 1.42, 0), V(-0.72, 1.2, 0), V(-0.71, 0.8, 0), V(-0.6, 0.6, 0), V(-0.38, 0.58, 0)]), 36, 0.055, 12), osc);
  // Medialunas
  const pla = grupo(g, 1.12, 0.13, 0.62); pla.scale.setScalar(1.25); pon(pla, new THREE.CylinderGeometry(0.56, 0.4, 0.07, 44), mat("#ffffff", 0.3), 0, 0.04, 0); pon(pla, new THREE.TorusGeometry(0.52, 0.018, 8, 48), mat("#2b8fd0", 0.4), 0, 0.078, 0, Math.PI / 2);
  const media = (x, y, z, ry) => { const q = grupo(pla, x, y, z); q.rotation.y = ry; for (let i = 0; i < 9; i++) { const a = -1.25 + (i / 8) * 2.5, k = 0.05 + 0.085 * Math.cos(a * 0.98) ** 0.8; pon(q, bola(k, 16), mat(i % 2 ? "#d98a34" : "#eba84a", 0.35), Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24 + 0.12).scale.set(0.72, 0.9, 1); } };
  media(-0.2, 0.17, 0.08, 0.4); media(0.2, 0.17, -0.1, -2.2); media(0.03, 0.34, 0.02, 1.4);
  // Vapor
  const va = vapor(1.25, 1.75, 0.6); va.position.set(-0.08, 1.42, 0.02); g.add(va);
  g.userData.anima = (t, on) => { va.material.uniforms.uF.value = on ? 0.62 : 0.4; };
  return g;
}

export function palomitas() {
  const g = grupo(), RA = 0.98, RB = 0.68, H = 1.75, rayas = 18;
  const tex = lienzo(2048, 512, (c, w, h) => {
    for (let i = 0; i < rayas; i++) { c.fillStyle = i % 2 ? "#fff8ec" : "#d8201f"; c.fillRect((i * w) / rayas, 0, w / rayas + 1, h); }
    for (const cx of [w / 2]) {
      c.fillStyle = "#fff8ec"; c.strokeStyle = "#f0b63c"; c.lineWidth = 12; c.beginPath(); c.ellipse(cx, 290, 235, 100, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#c81a1a"; c.font = "400 92px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("POPCORN", cx, 296, 400);
    }
  });
  const geo = new THREE.CylinderGeometry(RA, RB, H, 216, 12, true), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { // borde ondulado, una onda por raya
    const k = Math.max(0, uv.getY(i) - 0.7) / 0.3;
    p.setY(i, p.getY(i) + k * 0.13 * Math.abs(Math.sin(uv.getX(i) * Math.PI * rayas)));
  }
  geo.computeVertexNormals();
  pon(g, geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.55 }), 0, H / 2 + 0.02, 0, 0, Math.PI, 0);
  pon(g, new THREE.CylinderGeometry(RB, RB, 0.04, 48), mat("#d8201f"), 0, 0.03, 0);
  pon(g, new THREE.CylinderGeometry(RA - 0.06, RA - 0.1, 0.1, 40), mat("#f3d684", 0.9), 0, H - 0.18, 0);
  // Borde enrollado del cartón y aro de la base
  const onda = new THREE.CatmullRomCurve3(Array.from({ length: 180 }, (_, i) => { const u = i / 180, a = u * Math.PI * 2; return V(Math.sin(a) * RA, H + 0.02 + 0.13 * Math.abs(Math.sin(u * Math.PI * rayas)), Math.cos(a) * RA); }), true);
  pon(g, new THREE.TubeGeometry(onda, 360, 0.024, 8, true), mat("#fff8ec", 0.5)); pon(g, new THREE.TorusGeometry(RB + 0.005, 0.028, 10, 60), mat("#fff8ec", 0.5), 0, 0.05, 0, Math.PI / 2);
  // Palomita: varias bolas fundidas
  const trozos = [[0, 0, 0, 0.13], [0.11, 0.05, 0.02, 0.105], [-0.1, 0.06, 0.05, 0.11], [0.02, 0.1, -0.09, 0.1], [0.01, 0.12, 0.09, 0.105], [-0.04, -0.07, 0.05, 0.075]];
  const kernel = mergeGeometries([...trozos, [0.09, -0.03, 0.09, 0.08], [-0.09, -0.02, -0.07, 0.085], [0.07, 0.13, 0.03, 0.07], [0, -0.1, -0.02, 0.06]].map(([x, y, z, r], k) => {
    const s = new THREE.SphereGeometry(r, 12, 9).translate(x, y, z), P2 = s.attributes.position, c = [], bl = new THREE.Color("#ffffff"), man = new THREE.Color("#f7b93e"), cas = new THREE.Color("#a8571c"), q = new THREE.Color();
    for (let i = 0; i < P2.count; i++) { const d = Math.hypot(P2.getX(i), P2.getY(i), P2.getZ(i)); q.copy(k === 9 ? cas : man).lerp(bl, k === 9 ? 0 : suave(0.07, 0.19, d)); c.push(q.r, q.g, q.b); }
    s.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return s;
  }));
  const N = 200, im = new THREE.InstancedMesh(kernel, mat("#ffffff", 0.75, 0, { vertexColors: true }), N), o = new THREE.Object3D(), col = ["#fff6dc", "#ffefc0", "#fde39a", "#fffaf0", "#f8d271"];
  for (let i = 0; i < N; i++) {
    const a = azar(0, 6.283);
    if (i < 176) { const r = Math.sqrt(azar()) * 0.92; o.position.set(Math.cos(a) * r, H - 0.05 + 0.62 * (1 - r * r) + azar(-0.05, 0.05), Math.sin(a) * r); }
    else { const r = azar(1.0, 1.75); o.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r); }
    o.rotation.set(azar(0, 6), azar(0, 6), azar(0, 6)); o.scale.setScalar(azar(0.85, 1.2)); o.updateMatrix();
    im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(col[i % 5]));
  }
  im.castShadow = im.receiveShadow = true; g.add(im);
  // Tira de cine que rodea el cubo
  const film = lienzo(512, 256, (c) => {
    c.fillStyle = "#191a1e"; c.fillRect(0, 0, 512, 256);
    ["#ffc93c", "#48b8c4"].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.roundRect(14 + i * 256, 56, 228, 144, 10); c.fill(); });
    c.fillStyle = "#191a1e"; c.beginPath(); c.moveTo(105, 92); c.lineTo(105, 164); c.lineTo(166, 128); c.fill();
    c.beginPath(); c.arc(384, 128, 40, 0, 7); c.fill(); c.fillStyle = "#48b8c4"; c.beginPath(); c.arc(384, 128, 14, 0, 7); c.fill();
    c.fillStyle = "#f4efe2"; for (let i = 0; i < 8; i++) for (const y of [16, 214]) { c.beginPath(); c.roundRect(18 + i * 64, y, 28, 26, 6); c.fill(); }
  });
  film.wrapS = THREE.RepeatWrapping;
  const pts = []; for (let i = 0; i <= 14; i++) { const a = 2.7 - i * 0.29; pts.push(V(Math.cos(a) * 1.28, 0.32 + i * 0.004, Math.sin(a) * 1.28)); }
  pts.push(V(1.5, 0.34, -0.95), V(2.0, 0.36, -0.55), V(2.35, 0.36, 0.1), V(2.05, 0.34, 0.6));
  const cv = new THREE.CatmullRomCurve3(pts), n = 160, P = [], U = [], I = [];
  for (let i = 0; i <= n; i++) {
    const q = cv.getPointAt(i / n), y = Math.sin(i * 0.12) * 0.015;
    P.push(q.x, 0.02, q.z, q.x, 0.62 + y, q.z); U.push((i / n) * 6, 0, (i / n) * 6, 1);
    if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I); fg.computeVertexNormals();
  pon(g, fg, new THREE.MeshStandardMaterial({ map: film, side: THREE.DoubleSide, roughness: 0.4 }));
  return g;
}

// Mando de consola: carcasa con dos empuñaduras, sticks, cruceta, botones y gatillos
function mando() {
  const g = grupo(), s = new THREE.Shape(); s.moveTo(-0.2, 0.25);
  s.bezierCurveTo(-0.08, 0.21, 0.08, 0.21, 0.2, 0.25); s.bezierCurveTo(0.4, 0.33, 0.56, 0.28, 0.61, 0.1); s.bezierCurveTo(0.68, -0.12, 0.72, -0.4, 0.56, -0.43); s.bezierCurveTo(0.42, -0.45, 0.36, -0.2, 0.22, -0.13);
  s.lineTo(-0.22, -0.13); s.bezierCurveTo(-0.36, -0.2, -0.42, -0.45, -0.56, -0.43); s.bezierCurveTo(-0.72, -0.4, -0.68, -0.12, -0.61, 0.1); s.bezierCurveTo(-0.56, 0.28, -0.4, 0.33, -0.2, 0.25);
  const cuerpo = (grosor, color, y) => pon(g, new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 28 }).rotateX(-Math.PI / 2), mat(color, 0.35), 0, y, 0);
  cuerpo(0.06, "#2a2440", -0.09); cuerpo(0.05, "#6d4bc4", 0.02);
  const osc = mat("#1c1a27", 0.5), y = 0.12; // en la carcasa, «arriba» es −z
  const disco = (x, z, r, h, m, yy = y) => pon(g, new THREE.CylinderGeometry(r, r, h, 28), m, x, yy, z);
  const sticks = [[-0.22, 0.02], [0.18, 0.02]].map(([x, z]) => { disco(x, z, 0.105, 0.02, osc); const k = grupo(g, x, y, z); pon(k, new THREE.CylinderGeometry(0.035, 0.05, 0.09, 16), osc, 0, 0.04, 0); pon(k, new THREE.CylinderGeometry(0.078, 0.07, 0.035, 28), mat("#3a3650", 0.6), 0, 0.095, 0); pon(k, new THREE.TorusGeometry(0.06, 0.013, 8, 28), osc, 0, 0.115, 0, Math.PI / 2); return k; });
  disco(-0.42, -0.1, 0.115, 0.016, mat("#4a3a86", 0.5)); for (const r of [0, Math.PI / 2]) pon(g, caja(0.17, 0.045, 0.055, 0.012), osc, -0.42, y + 0.02, -0.1, 0, r, 0);
  disco(0.42, -0.1, 0.125, 0.016, mat("#4a3a86", 0.5));
  const botones = [["A", "#5fd068", 0, 0.072], ["B", "#ff5b5b", 0.072, 0], ["X", "#48b9f2", -0.072, 0], ["Y", "#ffd23f", 0, -0.072]].map(([letra, color, dx, dz]) => {
    const cara = lienzo(64, 64, (c) => { c.fillStyle = color; c.fillRect(0, 0, 64, 64); c.fillStyle = "#1c1a27"; c.font = "400 42px 'Lilita One', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letra, 32, 35); }), lado = mat(color, 0.3);
    return pon(g, new THREE.CylinderGeometry(0.037, 0.037, 0.05, 24), [lado, new THREE.MeshStandardMaterial({ map: cara, emissive: "#ffffff", emissiveMap: cara, emissiveIntensity: 0.15 }), lado], 0.42 + dx, y + 0.02, -0.1 + dz, 0, Math.PI / 2, 0);
  });
  pon(g, caja(0.14, 0.02, 0.07, 0.008), mat("#7ee8ff", 0.3, 0, { emissive: "#35d6f0", emissiveIntensity: 1.2 }), 0, y, -0.14);
  for (const x of [-0.07, 0.07]) pon(g, caja(0.055, 0.025, 0.028, 0.01), osc, x, y, -0.04);
  for (const k of [-1, 1]) { pon(g, caja(0.24, 0.07, 0.09, 0.03), mat("#c9c3e8", 0.35), k * 0.38, 0.03, -0.31, 0, k * -0.16, 0); pon(g, new THREE.CapsuleGeometry(0.04, 0.1, 6, 12), osc, k * 0.38, -0.07, -0.3, 0, 0, Math.PI / 2); }
  g.userData.juega = (t, on) => {
    botones.forEach((b, i) => (b.position.y = y + (on && Math.floor(t * 4) % 6 === i ? -0.005 : 0.02)));
    sticks.forEach((k, i) => k.rotation.set(on ? Math.sin(t * 3 + i * 2) * 0.3 : 0, 0, on ? Math.cos(t * 2.3 + i) * 0.3 : 0));
  };
  return g;
}

export function libros() {
  const g = grupo(), papel = mat("#fff7e3", 0.85);
  const cerrado = (w, h, d, color, x, y, z, ry) => {
    const b = grupo(g, x, y + h / 2, z), t = mat(color, 0.5); b.rotation.y = ry;
    pon(b, caja(w - 0.08, h - 0.1, d - 0.1, 0.02), papel, 0.03, 0, 0);
    for (const s of [-1, 1]) pon(b, caja(w, 0.06, d, 0.025), t, 0, s * (h / 2 - 0.03), 0);
    pon(b, caja(0.09, h, d, 0.04), t, -w / 2 + 0.03, 0, 0);
    pon(b, caja(w * 0.6, h * 0.3, 0.012, 0.005), mat("#ffc93c", 0.5), 0.02, 0, d / 2 - 0.045);
  };
  cerrado(2.1, 0.36, 1.45, "#c8342b", -0.1, 0, -0.55, 0.06);
  cerrado(1.95, 0.32, 1.35, "#1f5fa8", 0, 0.36, -0.55, -0.1);
  cerrado(1.8, 0.3, 1.25, "#2f8a57", -0.05, 0.68, -0.55, 0.14);
  // Birrete
  const b = grupo(g, -0.05, 0.98, -0.6), neg = mat("#22252d", 0.7); b.rotation.set(0.12, 0.5, -0.05);
  pon(b, new THREE.CylinderGeometry(0.42, 0.46, 0.3, 40), neg, 0, 0.15, 0);
  pon(b, caja(1.25, 0.06, 1.25, 0.02), neg, 0, 0.33, 0);
  pon(b, bola(0.06, 16), ORO, 0, 0.37, 0);
  pon(b, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.38, 0), V(0.35, 0.39, 0.35), V(0.6, 0.36, 0.6), V(0.64, 0.1, 0.64)]), 30, 0.018, 8), ORO);
  pon(b, new THREE.ConeGeometry(0.07, 0.24, 16), ORO, 0.64, 0, 0.64);
  // Libro abierto apoyado delante
  const a = grupo(g, 0.1, 0.12, 0.72); a.rotation.x = 0.5;
  pon(a, caja(2.3, 0.05, 1.5, 0.02), mat("#8a3f1f", 0.55), 0, 0, 0);
  const alto = (x) => 0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, 0.12 + x * 0.82)) * (1 - x * 0.35);
  // Una doble página por cada cosa que cuento: índice, bachillerato, bootcamp, DAM y la UOC
  const dibujaHoja = (n) => (c) => {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 1024, 700); c.textAlign = "left";
    const g2 = c.createLinearGradient(432, 0, 592, 0); g2.addColorStop(0, "#00000000"); g2.addColorStop(0.5, "#0000001f"); g2.addColorStop(1, "#00000000"); c.fillStyle = g2; c.fillRect(432, 0, 160, 700);
    const txt = (t, x, y, px, color = "#3b3a44", max = 400, peso = "800") => { c.fillStyle = color; c.font = px >= 60 ? `400 ${px}px 'Lilita One', sans-serif` : `${peso} ${px}px Nunito, sans-serif`; c.fillText(t, x, y, max); };
    const linea = (x, y, color = "#ffc93c") => { c.fillStyle = color; c.fillRect(x, y, 130, 9); };
    const etapa = (fecha, titulo, sub, donde, color) => { txt(fecha, 60, 130, fecha.length > 9 ? 50 : 76, color); linea(62, 160, color); txt(titulo, 60, 270, 66, "#1d2b30"); txt(sub, 60, 350, 50); txt(donde, 60, 570, 40, "#55505f"); };
    const trazo = (color, an = 9) => { c.strokeStyle = color; c.lineWidth = an; c.lineCap = "round"; };
    if (n === 0) {
      txt("Mis estudios", 60, 150, 68, "#1d4f8c"); linea(62, 180); txt("Pasa la página", 60, 570, 40, "#55505f");
      [["2020", "Bachillerato", "#2f8a57"], ["2023", "Videojuegos", "#c8342b"], ["2024", "DAM", "#1d4f8c"], ["2027 · Actualidad", "Informática", "#7a3fb0"]].forEach(([a, t, k], i) => { const y = 170 + i * 120; c.fillStyle = k; c.beginPath(); c.arc(610, y - 14, 17, 0, 7); c.fill(); if (i < 3) c.fillRect(606, y, 8, 90); txt(a, 650, y - 24, 34, k, 320); txt(t, 650, y + 22, 40, "#1d2b30", 320); });
    } else if (n === 1) {
      etapa("2020–2022", "Bachillerato", "Ciencias Naturales", "Jesús de Nazareth · Buenos Aires", "#2f8a57");
      trazo("#2f8a57"); for (const a of [0, 1.05, 2.1]) { c.beginPath(); c.ellipse(768, 320, 190, 66, a, 0, 7); c.stroke(); } c.fillStyle = "#ffc93c"; c.beginPath(); c.arc(768, 320, 34, 0, 7); c.fill();
    } else if (n === 2) {
      etapa("2023–2024", "Bootcamp", "Videojuegos · 6 meses", "Educación IT · Buenos Aires", "#c8342b");
      c.fillStyle = "#5b3fa0"; c.beginPath(); c.roundRect(600, 230, 340, 190, 90); c.fill(); c.fillStyle = "#fff"; c.fillRect(656, 310, 84, 26); c.fillRect(685, 281, 26, 84);
      [["#ffc93c", 846, 290], ["#e0573f", 886, 325], ["#5fd0e8", 846, 360], ["#8be07a", 806, 325]].forEach(([k, x, y]) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); });
    } else if (n === 3) {
      etapa("2024–2026", "DAM", "Desarrollo de aplicaciones", "Institut l'Estatut · Barcelona", "#1d4f8c");
      ["Java y Kotlin", "Bases de datos", "Apps Android", "Interfaces", "Videojuegos"].forEach((t, i) => { const y = 170 + i * 96; trazo("#2f8a57", 7); c.strokeRect(590, y - 34, 38, 38); c.beginPath(); c.moveTo(596, y - 16); c.lineTo(608, y - 2); c.lineTo(634, y - 40); c.stroke(); txt(t, 656, y, 40, "#3b3a44", 320); });
    } else {
      etapa("2027 · Actualidad", "Ingeniería", "Informática", "UOC · Universitat Oberta de Catalunya", "#7a3fb0");
      c.font = "700 36px Consolas, monospace"; [["class Lautaro {", 0, "#7a3fb0"], ['origen = "Argentina";', 1, "#1f5fa8"], ['casa = "Catalunya";', 1, "#1f5fa8"], ['ahora = "UOC";', 1, "#1f5fa8"], ["while (curioso)", 1, "#c8342b"], ["aprender();", 2, "#2f8a57"], ["}", 0, "#3b3a44"]].forEach(([t, s, k], i) => { c.fillStyle = k; c.fillText(t, 575 + s * 34, 180 + i * 62, 410 - s * 34); });
    }
  };
  const hojas = [0, 1, 2, 3, 4].map((n) => lienzo(1024, 700, dibujaHoja(n)));
  const papelImpreso = (extra = {}) => new THREE.MeshBasicMaterial({ map: hojas[0], color: "#e2dbd0", ...extra }), lados = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Shape(); f.moveTo(0, 0); for (let i = 0; i <= 24; i++) f.lineTo(s * (i / 24) * 1.08, alto(i / 24)); f.lineTo(s * 1.08, 0);
    pon(a, new THREE.ExtrudeGeometry(f, { depth: 1.36, bevelEnabled: false }), papel, 0, 0.02, -0.68);
    const q = new THREE.PlaneGeometry(1.08, 1.36, 24, 1).rotateX(-Math.PI / 2).translate(s * 0.54, 0, 0), p = q.attributes.position, uv = q.attributes.uv;
    for (let i = 0; i < p.count; i++) { p.setY(i, alto(Math.abs(p.getX(i)) / 1.08) + 0.026); uv.setX(i, 0.5 + p.getX(i) / 2.16); }
    q.computeVertexNormals(); lados.push(pon(a, q, papelImpreso()));
  }
  pon(a, caja(0.09, 0.012, 1.62, 0.005), mat("#e0151f", 0.6), 0.03, 0.14, 0.08);
  // La hoja que se pasa: se curva al girar, por delante lleva la página derecha y por detrás la izquierda siguiente
  const vuela = [1, -1].map((cara) => {
    const q = new THREE.PlaneGeometry(1.08, 1.36, 24, 1).rotateX(-Math.PI / 2).translate(0.54, 0, 0), p = q.attributes.position, uv = q.attributes.uv, r = [];
    for (let i = 0; i < p.count; i++) { r.push(p.getX(i)); uv.setX(i, 0.5 + (cara * p.getX(i)) / 2.16); }
    const h = pon(a, q, papelImpreso({ side: cara > 0 ? THREE.FrontSide : THREE.BackSide })); h.userData.r = r; h.visible = false; h.frustumCulled = false; h.castShadow = false; return h;
  });
  const dobla = (th) => vuela.forEach((h) => { const p = h.geometry.attributes.position; h.userData.r.forEach((r, i) => { const u = r / 1.08, an = th + Math.sin(th) * 0.55 * (0.5 - u); p.setXYZ(i, r * Math.cos(an), r * Math.sin(an) + alto(u) + 0.034, p.getZ(i)); }); p.needsUpdate = true; h.geometry.computeVertexNormals(); h.visible = true; });
  let pag = 0, antes = 0, paso = 1, t0 = 0;
  const imprime = (izq, der, cara, dorso) => { lados[0].material.map = hojas[izq]; lados[1].material.map = hojas[der]; vuela[0].material.map = hojas[cara]; vuela[1].material.map = hojas[dorso]; };
  g.userData.elige = (n, yaMismo) => {
    n = Math.min(n, hojas.length - 1); if (n === pag) return; antes = pag; pag = n; paso = yaMismo ? 1 : 0; t0 = 0;
    if (yaMismo) { imprime(pag, pag, pag, pag); vuela.forEach((h) => (h.visible = false)); } else if (pag > antes) { imprime(antes, pag, antes, pag); dobla(0); } else { imprime(pag, antes, pag, antes); dobla(Math.PI); }
  };
  // Matraz: el bachillerato en Ciencias Naturales
  const vid = new THREE.MeshStandardMaterial({ color: "#dff6ff", transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), F = grupo(g, 1.58, 0, -0.5), liq = mat("#46c98b", 0.3, 0, { emissive: "#2fae72", emissiveIntensity: 0.35 });
  const lat = (pts, mt) => pon(F, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40), mt);
  lat([[0, 0.05], [0.36, 0.05], [0.28, 0.32], [0.23, 0.42], [0, 0.42]], liq); lat([[0, 0.02], [0.4, 0.02], [0.42, 0.08], [0.14, 0.72], [0.13, 1.0], [0.18, 1.03]], vid).castShadow = false;
  const burb = Array.from({ length: 7 }, (_, i) => { const s = pon(F, bola(0.035, 10), mat("#a9f0cd", 0.3)); s.castShadow = false; s.userData.f = i / 7; return s; });
  // Mando: el bootcamp de videojuegos
  const C = grupo(g, 1.9, 0, 0.85); C.rotation.y = -0.3; const D = mando(); D.position.y = 0.34; D.rotation.x = 0.62; C.add(D);
  // Bote de lápices y diploma
  const nn = mat("#23212f", 0.5);
  const L = grupo(g, -1.42, 0, 0.42); pon(L, new THREE.CylinderGeometry(0.22, 0.19, 0.46, 32, 1, true), mat("#2b8fd0", 0.5, 0, { side: THREE.DoubleSide }), 0, 0.23, 0); pon(L, new THREE.CylinderGeometry(0.2, 0.19, 0.04, 32), nn, 0, 0.03, 0); pon(L, new THREE.TorusGeometry(0.22, 0.016, 8, 32), mat("#ffc93c"), 0, 0.46, 0, Math.PI / 2);
  [["#ffc93c", 0.08, 0.05, 0.2], ["#e0151f", -0.09, 0.04, -0.25], ["#2f8a57", 0.02, -0.09, 0.06], ["#ff8a3c", -0.03, 0.1, -0.08]].forEach(([k, x, z, rz], i) => { const q = grupo(L, x, 0.42 + i * 0.03, z); q.rotation.set(z * 1.6, 0, -rz); pon(q, new THREE.CylinderGeometry(0.03, 0.03, 0.56, 6), mat(k, 0.5)); pon(q, new THREE.ConeGeometry(0.03, 0.09, 6), mat("#f3d3a0", 0.7), 0, 0.325, 0); pon(q, new THREE.ConeGeometry(0.012, 0.035, 6), nn, 0, 0.355, 0); });
  const R2 = grupo(g, -1.35, 0.1, 1.05); R2.rotation.y = 0.5; pon(R2, new THREE.CylinderGeometry(0.1, 0.1, 0.8, 28), mat("#fff3d2", 0.8), 0, 0, 0, 0, 0, Math.PI / 2); pon(R2, new THREE.CylinderGeometry(0.108, 0.108, 0.09, 28), mat("#e0151f", 0.5), 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) pon(R2, bola(0.07, 14), mat("#e0151f", 0.5), s * 0.07, 0.12, 0.02).scale.set(1, 0.6, 0.5);
  // Cada etapa se levanta cuando la cuento: 1 ciencias, 2 videojuegos, 3 DAM, 4 la universidad (salta el birrete)
  const etapas = [[F, 1, 0], [D, 2, 0.2], [b, 4, 1.75]];
  g.userData.anima = (t, on, n) => {
    // Al entrar, el libro se levanta, crece y se pone de cara para leerlo
    const va = (v, m) => v + (m - v) * 0.1; a.position.y = va(a.position.y, on ? 0.98 : 0.12); a.position.z = va(a.position.z, on ? 1.15 : 0.72); a.position.x = va(a.position.x, on ? 0 : 0.1); a.rotation.x = va(a.rotation.x, on ? 1.12 : 0.5); a.scale.setScalar(va(a.scale.x, on ? 1.3 : 1));
    etapas.forEach(([o, i, y]) => { const s = on && n === i; o.scale.setScalar(o.scale.x + ((s ? 1.18 : 1) - o.scale.x) * 0.12); o.position.y += (y + (s ? 0.12 + Math.sin(t * 3) * 0.04 : 0) - o.position.y) * 0.12; });
    D.userData.juega(t, on);
    burb.forEach((s, i) => { const k = (t * 0.45 + s.userData.f) % 1; s.position.set(Math.sin(i * 2.4) * 0.13 * (1 - k * 0.6), 0.12 + k * 0.72, Math.cos(i * 2.4) * 0.13 * (1 - k * 0.6)); s.scale.setScalar(0.5 + 0.6 * Math.sin(k * Math.PI)); });
    if (!on && pag) g.userData.elige(0);
    if (paso < 1) { if (!t0) t0 = t; paso = Math.min(1, (t - t0) / 0.95); const k = suave(0, 1, paso); dobla(Math.PI * (pag > antes ? k : 1 - k)); if (paso === 1) { imprime(pag, pag, pag, pag); vuela.forEach((h) => (h.visible = false)); } }
    else if (!on) { const k = (t % 5) / 1.3; if (k < 1) { imprime(pag, pag, pag, pag); dobla(Math.PI * suave(0, 1, k)); } else vuela.forEach((h) => (h.visible = false)); }
    else vuela.forEach((h) => (h.visible = false));
  };
  return g;
}

export const ICONO = { // dónde cae cada app en la pantalla (coordenadas de la pantalla, −0,5 a 0,5)
  github: [-0.28, 0.12], linkedin: [0.28, 0.12], instagram: [-0.28, -0.2], correo: [0.28, -0.2]
};
export const PANTALLA = { w: 1.18, h: 1.86, y: 1.33, z: 0.098 };
export function telefono() {
  const g = grupo(), inc = grupo(g, 0, 0.06, 0), W = 1.36, H = 2.62;
  pon(inc, caja(W, H, 0.17, 0.085), mat("#f7f7f5", 0.3), 0, H / 2, 0);
  pon(inc, caja(W + 0.02, H - 0.2, 0.07, 0.034), mat("#a9aeb3", 0.25, 0.9), 0, H / 2, 0);
  const tex = lienzo(590, 930, (c, w, h) => {
    const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#12566b"); f.addColorStop(1, "#3bb0a5"); c.fillStyle = f; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, 0, w, 46); c.fillStyle = "#fff"; c.font = "700 28px sans-serif"; c.textAlign = "center"; c.fillText("20:04", w / 2, 33);
    c.fillRect(w - 66, 14, 40, 18); c.fillRect(w - 24, 19, 5, 8); for (let i = 0; i < 4; i++) c.fillRect(18 + i * 11, 30 - i * 5, 7, 4 + i * 5);
    c.font = "400 60px 'Lilita One', sans-serif"; c.fillText("Mis redes", w / 2, 150);
    const app = (id, color, nombre, pinta) => {
      const x = w / 2 + ICONO[id][0] * w, y = h / 2 - ICONO[id][1] * h - 14;
      c.save(); c.translate(x, y); c.fillStyle = color; c.beginPath(); c.roundRect(-88, -88, 176, 176, 40); c.fill();
      c.fillStyle = "rgba(255,255,255,.16)"; c.beginPath(); c.roundRect(-88, -88, 176, 88, [40, 40, 0, 0]); c.fill();
      c.fillStyle = c.strokeStyle = "#fff"; c.lineWidth = 13; c.lineCap = "round"; pinta(); c.restore();
      c.fillStyle = "#fff"; c.font = "700 32px sans-serif"; c.fillText(nombre, x, y + 128);
    };
    app("github", "#22262c", "GitHub", () => {
      c.beginPath(); c.ellipse(0, -8, 48, 42, 0, 0, 7); c.fill();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 45, -58); c.lineTo(s * 14, -44); c.lineTo(s * 45, -18); c.fill(); }
      c.fillRect(-22, 26, 44, 34); c.beginPath(); c.moveTo(-24, 50); c.quadraticCurveTo(-46, 54, -56, 34); c.stroke();
    });
    app("linkedin", "#0a66c2", "LinkedIn", () => {
      c.beginPath(); c.arc(-40, -42, 13, 0, 7); c.fill(); c.fillRect(-51, -20, 22, 70); c.fillRect(-12, -20, 22, 70);
      c.lineWidth = 22; c.lineCap = "butt"; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(2, -10, 24, -10); c.quadraticCurveTo(43, -10, 43, 14); c.lineTo(43, 50); c.stroke();
    });
    const ig = c.createLinearGradient(0, h, w / 2, h / 2); ig.addColorStop(0, "#fdb44b"); ig.addColorStop(0.5, "#e1306c"); ig.addColorStop(1, "#7b2fbe");
    app("correo", "#e0553f", "Correo", () => {
      c.lineWidth = 11; c.beginPath(); c.roundRect(-56, -40, 112, 80, 12); c.stroke(); c.beginPath(); c.moveTo(-56, -36); c.lineTo(0, 8); c.lineTo(56, -36); c.stroke();
    });
    app("instagram", ig, "Instagram", () => {
      c.beginPath(); c.roundRect(-52, -52, 104, 104, 30); c.stroke(); c.beginPath(); c.arc(0, 0, 25, 0, 7); c.stroke(); c.beginPath(); c.arc(30, -30, 7, 0, 7); c.fill();
    });
  });
  pon(inc, caja(PANTALLA.w + 0.05, PANTALLA.h + 0.05, 0.02, 0.01), mat("#0d0f12", 0.2), 0, PANTALLA.y, 0.082);
  const s = pon(inc, new THREE.PlaneGeometry(PANTALLA.w, PANTALLA.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, PANTALLA.y, PANTALLA.z);
  s.castShadow = false;
  pon(inc, new THREE.CylinderGeometry(0.13, 0.13, 0.02, 36), mat("#e4e4e0", 0.35), 0, 0.2, 0.085, Math.PI / 2);
  pon(inc, caja(0.09, 0.09, 0.012, 0.005), mat("#b9bcbe", 0.4), 0, 0.2, 0.096);
  pon(inc, caja(0.3, 0.035, 0.02, 0.009), mat("#33373b", 0.5), 0, 2.45, 0.084);
  // Cámara, altavoz, botones laterales y reflejo del cristal
  pon(inc, new THREE.CylinderGeometry(0.035, 0.035, 0.014, 20), mat("#1b2430", 0.2), -0.28, 2.45, 0.086, Math.PI / 2); pon(inc, bola(0.014, 10), mat("#4a7bd0", 0.2), -0.28, 2.45, 0.095); pon(inc, new THREE.TorusGeometry(0.128, 0.009, 8, 40), mat("#c3c6c9", 0.25, 0.9), 0, 0.2, 0.097);
  for (const [x, y, l] of [[-1, 2.05, 0.17], [-1, 1.8, 0.17], [-1, 2.27, 0.09], [1, 2.0, 0.24]]) pon(inc, caja(0.035, l, 0.07, 0.014), mat("#b9bec3", 0.25, 0.9), x * (W / 2 + 0.012), y, 0);
  const cristal = lienzo(256, 512, (c) => { c.clearRect(0, 0, 256, 512); const d = c.createLinearGradient(0, 0, 256, 300); d.addColorStop(0, "#ffffff4d"); d.addColorStop(1, "#ffffff08"); c.fillStyle = d; c.beginPath(); c.moveTo(90, 0); c.lineTo(256, 0); c.lineTo(256, 210); c.lineTo(0, 420); c.lineTo(0, 190); c.fill(); });
  pon(inc, new THREE.PlaneGeometry(PANTALLA.w, PANTALLA.h), new THREE.MeshBasicMaterial({ map: cristal, transparent: true, depthWrite: false }), 0, PANTALLA.y, PANTALLA.z + 0.004).castShadow = false;
  // Auriculares de cable enrollados delante
  const blanco = mat("#ffffff", 0.3), cable = (p, r = 0.018) => pon(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => V(x, y, z))), 90, r, 8), blanco);
  const aros = []; for (let i = 0; i <= 26; i++) { const a = i * 0.62; aros.push([0.88 + Math.cos(a) * (0.27 + 0.02 * Math.sin(i)), 0.03 + i * 0.0035, 0.62 + Math.sin(a) * 0.2]); } cable([[0.2, 0.05, 0.1], [0.42, 0.03, 0.34], [0.62, 0.03, 0.42], ...aros, [0.62, 0.08, 0.86], [0.3, 0.03, 0.95]]);
  cable([[0.3, 0.03, 0.95], [0.02, 0.03, 0.86], [-0.25, 0.03, 1.0], [-0.5, 0.06, 0.86]], 0.014); cable([[0.3, 0.03, 0.95], [0.05, 0.03, 1.12], [-0.2, 0.03, 1.22], [-0.42, 0.06, 1.15]], 0.014); pon(g, new THREE.CapsuleGeometry(0.034, 0.07, 6, 12), blanco, 0.3, 0.04, 0.95, 0, 0, Math.PI / 2);
  for (const [x, z, ry] of [[-0.58, 0.82, 0.5], [-0.5, 1.13, -0.2]]) { const e = grupo(g, x, 0.09, z); e.rotation.y = ry; pon(e, bola(0.085, 20), blanco).scale.set(0.85, 1, 1); pon(e, new THREE.CylinderGeometry(0.05, 0.062, 0.03, 20), mat("#3a3f46", 0.6), -0.075, 0.01, 0, 0, 0, Math.PI / 2); pon(e, new THREE.CapsuleGeometry(0.03, 0.13, 6, 12), blanco, 0.09, -0.04, 0, 0, 0, Math.PI / 2); }
  // Cable de los auriculares: sale de la base del teléfono y se reparte a los dos
  cable([[0, 0.08, 0.12], [-0.1, 0.04, 0.42], [-0.36, 0.03, 0.66], [-0.56, 0.07, 0.8]], 0.016);
  cable([[-0.36, 0.03, 0.66], [-0.44, 0.04, 0.9], [-0.5, 0.06, 1.1]], 0.016);
  g.userData.inc = inc;
  return g;
}

export function auriculares() {
  const g = grupo(), blanco = mat("#fbfaf6", 0.35), goma = mat("#dcd9d0", 0.6), y = 0.05;
  const tubo = (pts, r = 0.034) => pon(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b, c]) => V(a, b, c))), 120, r, 10), blanco);
  pon(g, new THREE.CylinderGeometry(0.06, 0.06, 0.26, 18), blanco, 0.38, 0.09, 0.2, Math.PI / 2);
  tubo([[0.38, 0.09, 0.3], [0.4, y, 0.62], [0.85, y, 0.95], [1.45, y, 0.7], [1.5, y, 0.1], [1.1, y, -0.05], [1.0, y + 0.06, 0.45], [1.5, y + 0.05, 1.0], [2.05, y, 0.75], [2.2, y, 0.3]]);
  pon(g, new THREE.CapsuleGeometry(0.055, 0.12, 6, 14), blanco, 2.21, y + 0.01, 0.24, Math.PI / 2);
  tubo([[2.2, y, 0.2], [2.25, y, -0.2], [2.05, y, -0.55], [2.3, 0.12, -0.85]], 0.026);
  tubo([[2.22, y, 0.2], [2.5, y, 0.05], [2.85, y, 0.25], [2.95, 0.12, 0.6]], 0.026);
  for (const [x, z, r] of [[2.36, -0.98, 2.3], [2.93, 0.75, -0.5]]) {
    const b = grupo(g, x, 0.17, z); b.rotation.y = r;
    pon(b, bola(0.17, 28), blanco).scale.set(1, 1, 0.82);
    pon(b, new THREE.CylinderGeometry(0.105, 0.13, 0.05, 26), PLATA, 0, 0, 0.13, Math.PI / 2);
    pon(b, bola(0.115, 24), goma, 0, 0.02, 0.2).scale.set(1, 1, 0.75);
    pon(b, new THREE.CapsuleGeometry(0.05, 0.2, 6, 14), blanco, 0, -0.06, -0.16, 1.2);
  }
  return g;
}

// Foto tipo polaroid: "obelisco" y "barcelona" son dibujos; lo demás, la ruta de una imagen
export function polaroid(que, pie, credito) {
  const g = grupo(), dib = (c, img) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, 512, 600);
    c.save(); c.beginPath(); c.rect(28, 28, 456, 456); c.clip();
    const cielo = c.createLinearGradient(0, 28, 0, 484);
    const [a, b] = que === "obelisco" ? ["#5db4e8", "#ffd9a0"] : que === "barcelona" ? ["#ff9d5c", "#ffe3a3"] : que.includes("/") && !que.includes("pixel") ? ["#ffffff", "#eef0f4"] : ["#ffd98a", "#f7a653"];
    cielo.addColorStop(0, a); cielo.addColorStop(1, b); c.fillStyle = cielo; c.fillRect(28, 28, 456, 456);
    if (que === "obelisco") {
      c.fillStyle = "#fff3cf"; c.beginPath(); c.arc(380, 150, 44, 0, 7); c.fill();
      c.fillStyle = "#c98f6a"; [[28, 300, 90], [118, 260, 70], [330, 280, 80], [410, 240, 80]].forEach(([x, y, w]) => { c.fillRect(x, y, w, 200); });
      c.fillStyle = "#ffe9b8"; for (let i = 0; i < 36; i++) c.fillRect([40, 70, 128, 158, 342, 374, 422, 456][i % 8], 320 + Math.floor(i / 8) * 26, 12, 14);
      c.fillStyle = "#4d8a3f"; c.beginPath(); c.ellipse(256, 480, 260, 62, 0, 0, 7); c.fill();
      c.fillStyle = "#fbf6ea"; c.beginPath(); c.moveTo(218, 446); c.lineTo(234, 108); c.lineTo(256, 70); c.lineTo(278, 108); c.lineTo(294, 446); c.fill();
      c.fillStyle = "#d8cdb8"; c.beginPath(); c.moveTo(256, 70); c.lineTo(278, 108); c.lineTo(294, 446); c.lineTo(262, 446); c.fill();
    } else if (que === "barcelona") {
      c.fillStyle = "#fff0c4"; c.beginPath(); c.arc(130, 170, 50, 0, 7); c.fill();
      c.fillStyle = "#c9764a"; c.beginPath(); c.moveTo(28, 330); c.quadraticCurveTo(180, 230, 484, 320); c.lineTo(484, 420); c.lineTo(28, 420); c.fill();
      c.fillStyle = "#8f4a34"; [[250, 120, 26], [292, 84, 30], [336, 84, 30], [380, 124, 26]].forEach(([x, y, w]) => {
        c.beginPath(); c.moveTo(x - w / 2, 400); c.quadraticCurveTo(x - w / 2, y + 60, x, y); c.quadraticCurveTo(x + w / 2, y + 60, x + w / 2, 400); c.fill();
        c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
      });
      c.fillRect(226, 330, 180, 80); c.fillStyle = "#1f7f9c"; c.fillRect(28, 400, 456, 90); c.fillStyle = "#8fdbe0";
      for (let i = 0; i < 9; i++) c.fillRect(50 + ((i * 97) % 380), 418 + (i % 3) * 22, 54, 5);
    } else if (img && credito) { const k = Math.max(456 / img.width, 456 / img.height); c.drawImage(img, 256 - (img.width * k) / 2, 256 - (img.height * k) / 2, img.width * k, img.height * k); c.fillStyle = "#0009"; c.fillRect(28, 452, 456, 32); c.fillStyle = "#fff"; c.font = "600 19px sans-serif"; c.textAlign = "right"; c.fillText(credito, 474, 475, 440); }
    else if (img) { const k = Math.min(410 / img.width, 420 / img.height); c.imageSmoothingEnabled = !que.includes("pixel"); c.drawImage(img, 256 - (img.width * k) / 2, que.includes("pixel") ? 484 - img.height * k : 256 - (img.height * k) / 2, img.width * k, img.height * k); }
    c.restore();
    c.fillStyle = "#3b3430"; c.font = "400 40px 'Lilita One', sans-serif"; c.textAlign = "center"; c.fillText(pie, 256, 552, 450);
  };
  const tex = lienzo(512, 600, (c) => dib(c));
  if (que.includes("/")) { const i = new Image(); i.onload = () => { dib(tex.image.getContext("2d"), i); tex.needsUpdate = true; }; i.src = que; }
  pon(g, caja(1.24, 1.45, 0.05, 0.02), mat("#fffdf6", 0.7), 0, 0.73, 0);
  pon(g, new THREE.PlaneGeometry(1.2, 1.406), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 0, 0.73, 0.027);
  return g;
}

// Mechón de pelo: cinta curva y afilada que sigue la cabeza. Puntos = [giro, altura, radio] (giro 0 = frente)
function mechon(puntos, ancho, grueso) {
  const cur = new THREE.CatmullRomCurve3(puntos.map(([a, e, r]) => V(r * Math.sin(a) * Math.cos(e), r * Math.sin(e), r * Math.cos(a) * Math.cos(e))));
  const N = 22, M = 10, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = cur.getPoint(t), T = cur.getTangent(t), n = p.clone().normalize(), B = T.clone().cross(n).normalize(), U = B.clone().cross(T).normalize();
    const f = Math.max(0.02, Math.pow(Math.sin(Math.PI * (0.22 + 0.78 * t)), 0.75));
    for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, q = p.clone().addScaledVector(B, Math.cos(a) * ancho * f).addScaledVector(U, Math.sin(a) * grueso * f); pos.push(q.x, q.y, q.z); }
  }
  const fin = pos.length / 3; for (const t of [0, 1]) { const p = cur.getPoint(t); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  for (let j = 0; j < M; j++) { idx.push(fin, j, (j + 1) % M); idx.push(fin + 1, N * M + ((j + 1) % M), N * M + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Ordenador con mi trayectoria en la pantalla
// Portátil: la tapa se abre al entrar y la pantalla acompaña lo que cuento (userData.elige(n))
export function computadora() {
  const g = grupo(), alu = mat("#c9ced8", 0.35, 0.5), osc = mat("#23262f", 0.55), logos = {};
  let n = 0;
  const caja2 = (c, x, y, w, h, color, r = 18) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const letra = (c, t, x, y, px, color = "#14252c", peso = 800, max) => { c.fillStyle = color; c.font = `${peso} ${px}px Nunito, sans-serif`; c.fillText(t, x, y, max); };
  const logo = (c, id, x, y, w, h) => { const i = logos[id]; if (!i) return; const e = Math.min(w / i.width, h / i.height); c.drawImage(i, x + (w - i.width * e) / 2, y + (h - i.height * e) / 2, i.width * e, i.height * e); };
  const fichas = (c, lista, y, color) => { c.font = "800 30px Nunito, sans-serif"; const an = lista.map((t) => c.measureText(t).width + 44); let x = 512 - (an.reduce((a, b) => a + b, 0) + 16 * (lista.length - 1)) / 2; lista.forEach((t, i) => { caja2(c, x, y, an[i], 60, color, 30); letra(c, t, x + 22, y + 41, 30, "#fff"); x += an[i] + 16; }); };
  const pinta = (c) => {
    const f = c.createLinearGradient(0, 0, 0, 640); f.addColorStop(0, "#1b2338"); f.addColorStop(1, "#3a2a55"); c.fillStyle = f; c.fillRect(0, 0, 1024, 640); c.textAlign = "left";
    ["#ff6159", "#ffbd2e", "#28c941"].forEach((col, i) => caja2(c, 30 + i * 34, 26, 22, 22, col, 11)); letra(c, "Mi trayectoria", 150, 48, 30, "#cfd6ee");
    if (n === 0) {
      c.fillStyle = "#ffc24a"; c.fillRect(96, 110, 6, 470);
      [["unnox", "UNNOX Group", "Aquí sigo creciendo", 100], ["ppg", "PPG Refinish Iberia", "Trainee · Business Data Analytics", 262]].forEach(([id, t, s, y]) => {
        caja2(c, 84, y + 56, 30, 30, "#ffc24a", 15); caja2(c, 144, y, 832, 142, "#ffffff"); logo(c, id, 164, y + 18, 230, 106); letra(c, t, 420, y + 66, 38, "#14252c", 800, 530); letra(c, s, 420, y + 108, 27, "#5a6a6e", 600, 530);
      });
      [["Informática · UOC", "2027"], ["DAM · Barcelona", "2024–2026"], ["Videojuegos · Buenos Aires", "2023–2024"], ["Bachillerato · Buenos Aires", "2020–2022"]].forEach(([t, a], i) => { const y = 432 + i * 48; caja2(c, 89, y - 16, 20, 20, "#ffc24a", 10); letra(c, a, 144, y, 28, "#ffc24a"); letra(c, t, 340, y, 28, "#e8ecfa", 600); });
      return;
    }
    const unnox = n === 1; c.textAlign = "left";
    caja2(c, 262, 92, 500, 230, "#ffffff", 28); logo(c, unnox ? "unnox" : "ppg", 292, 112, 440, 190);
    const centro = (t, y, px, color, peso) => { c.textAlign = "center"; letra(c, t, 512, y, px, color, peso, 960); c.textAlign = "left"; };
    centro(unnox ? "UNNOX Group" : "PPG Refinish Iberia", 396, 54, "#ffffff", 800);
    if (unnox) centro("Parte de mi camino: aquí sigo creciendo", 456, 32, "#cfd6ee", 600);
    else centro("Trainee · Business Data Analytics", 446, 34, "#ffc24a", 800);
    if (n === 2) { centro("Webs en SharePoint y paneles de ventas globales", 496, 30, "#cfd6ee", 600); fichas(c, ["SharePoint", "Power BI"], 530, "#2456c4"); }
    if (n === 3) { centro("Tratar datos y ahorrar trabajo repetido", 496, 30, "#cfd6ee", 600); fichas(c, ["Databricks", "Power Automate", "Power Apps"], 530, "#7a4bc0"); }
  };
  const tex = lienzo(1024, 640, pinta), repinta = () => { pinta(tex.image.getContext("2d")); tex.needsUpdate = true; };
  for (const id of ["unnox", "ppg"]) { const i = new Image(); i.onload = () => { logos[id] = i; repinta(); }; i.src = "img/" + id + ".png"; }
  document.fonts.load("800 30px Nunito").then(repinta, () => {});
  const teclado = lienzo(768, 480, (c) => {
    c.fillStyle = "#c9ced8"; c.fillRect(0, 0, 768, 480); caja2(c, 26, 22, 716, 270, "#aab0bd", 16);
    for (let f = 0; f < 5; f++) for (let k = 0; k < 14; k++) caja2(c, 38 + k * 49.8, 34 + f * 50, 43, 42, "#2b2f3a", 7);
    caja2(c, 232, 234, 290, 42, "#3a3f4c", 7); caja2(c, 249, 314, 270, 148, "#b6bcc8", 14);
  });
  pon(g, caja(3.3, 0.14, 2.2, 0.06), mat("#b57a4a", 0.7), 0, 0.2, 0.15);
  for (const [x, z] of [[-1.45, -0.75], [1.45, -0.75], [-1.45, 1.05], [1.45, 1.05]]) pon(g, caja(0.14, 0.2, 0.14), mat("#8a5a34", 0.7), x, 0.07, z);
  pon(g, caja(2.7, 0.13, 1.75, 0.06), alu, 0, 0.335, 0.2);
  pon(g, new THREE.PlaneGeometry(2.6, 1.65), new THREE.MeshStandardMaterial({ map: teclado, roughness: 0.5 }), 0, 0.403, 0.2, -Math.PI / 2);
  const tapa = grupo(g, 0, 0.42, -0.64); tapa.rotation.x = -0.22;
  pon(tapa, caja(2.7, 1.76, 0.07, 0.03), alu, 0, 0.88, -0.035);
  pon(tapa, caja(2.62, 1.68, 0.02, 0.01), osc, 0, 0.88, 0.004);
  pon(tapa, new THREE.PlaneGeometry(2.5, 1.56), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0.89, 0.016).castShadow = false;
  g.userData = { tapa, elige: (i) => { if (i !== n) { n = i; repinta(); } } };
  return g;
}
