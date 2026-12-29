// Cine de verano con mis proyectos: telón, marquesina de bombillas, pantalla animada y un objeto 3D por película.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { pokeball } from "./modelos.js";
import { tr } from "./idiomas.js";

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, ...extra });
const plano = (color) => new THREE.MeshBasicMaterial({ color });
const pon = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const caja = (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(0.07, Math.min(w, h, d) * 0.28)), bola = (r, n = 24) => new THREE.SphereGeometry(r, n, n), cil = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), sale = (t) => { t = lim(t, 0, 1); return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; }, acerca = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------- Un objeto animado por proyecto (caben en 1,8 de alto) ----------
const OBJETO = {
  pokedex() {
    const g = new THREE.Group(), r = mat("#e2352f"), osc = mat("#a81f22"), d = new THREE.Group(); d.position.y = 0.95; g.add(d);
    pon(d, caja(1.05, 1.5, 0.22), r); pon(d, caja(1.05, 0.06, 0.24), osc, 0, 0.32); pon(d, cil(0.17, 0.17, 0.08), mat("#ffffff"), -0.3, 0.53, 0.12, Math.PI / 2); const ojo = pon(d, bola(0.13), mat("#48b9f2", { emissive: "#48b9f2", emissiveIntensity: 0.6 }), -0.3, 0.53, 0.15);
    ["#ffd23f", "#5fd068", "#ff8a5c"].forEach((c, i) => pon(d, bola(0.045, 12), plano(c), -0.02 + i * 0.14, 0.63, 0.12)); pon(d, caja(0.82, 0.62, 0.04), mat("#f6efe2"), 0, -0.08, 0.12);
    const pan = pon(d, new THREE.PlaneGeometry(0.68, 0.48), plano("#9be37a"), 0, -0.08, 0.145); pon(d, cil(0.09, 0.09, 0.05), mat("#26262c"), 0.33, -0.55, 0.12, Math.PI / 2); pon(d, caja(0.3, 0.09, 0.05), mat("#26262c"), -0.26, -0.55, 0.12); pon(d, caja(0.09, 0.3, 0.05), mat("#26262c"), -0.26, -0.55, 0.12);
    const b = pokeball(); b.scale.setScalar(0.3); g.add(b);
    g.userData.anima = (t) => { d.rotation.y = Math.sin(t * 1.3) * 0.45; d.position.y = 0.95 + Math.sin(t * 2) * 0.05; b.position.set(Math.cos(t * 1.8) * 1.05, 0.75 + Math.sin(t * 3.6) * 0.18, Math.sin(t * 1.8) * 1.05); b.rotation.y = t * 2; ojo.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6); pan.material.color.setHSL(0.27 + 0.05 * Math.sin(t * 2), 0.7, 0.66); }; return g;
  },
  netflix() {
    const g = new THREE.Group(), barras = [0.7, 1.15, 0.85, 1.5, 1.25].map((h, i) => { const m = pon(g, caja(0.24, 1, 0.24).translate(0, 0.5, 0), mat(i === 3 ? "#ff3b3f" : ["#b3151b", "#e02a30"][i % 2]), -0.62 + i * 0.31, 0.06, 0); m.userData.h = h; return m; }); pon(g, caja(1.75, 0.07, 0.5), mat("#26222c"), 0, 0.035);
    const ptos = barras.map(() => pon(g, bola(0.07, 14), plano("#ffd98a"))), aro = pon(g, new THREE.TorusGeometry(0.26, 0.1, 12, 32, 4.4), mat("#ffb03b"), 0.75, 1.55, -0.1), aro2 = pon(g, new THREE.TorusGeometry(0.26, 0.1, 12, 32, 1.6), mat("#4fb7e8"), 0.75, 1.55, -0.1);
    g.userData.anima = (t, q) => { barras.forEach((m, i) => { const h = m.userData.h * sale((q - i * 0.12) / 0.7) * (1 + 0.12 * Math.sin(t * 2.4 + i * 1.3)); m.scale.y = Math.max(0.01, h); ptos[i].position.set(m.position.x, 0.2 + m.scale.y, 0); }); aro.rotation.z = t * 1.2; aro2.rotation.z = t * 1.2 + 4.5; g.rotation.y = Math.sin(t * 0.9) * 0.4; }; return g;
  },
  blau() {
    const g = new THREE.Group(), az = mat("#2f63d8"), bl = mat("#ffffff"), t0 = new THREE.Group(); t0.position.y = 0.12; g.add(t0); pon(g, cil(0.75, 0.55, 0.09, 40), bl, 0, 0.06);
    pon(t0, new THREE.LatheGeometry([[0, 0], [0.32, 0], [0.42, 0.08], [0.56, 0.45], [0.6, 0.85], [0.54, 0.85], [0.5, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 44), new THREE.MeshStandardMaterial({ color: "#2f63d8", side: THREE.DoubleSide })); pon(t0, new THREE.TorusGeometry(0.21, 0.065, 12, 30), az, 0.62, 0.48, 0); const cafe = pon(t0, cil(0.54, 0.54, 0.03, 40), mat("#6b3a22"), 0, 0.72); pon(t0, new THREE.TorusGeometry(0.24, 0.035, 8, 30), mat("#f1d5ad"), 0, 0.74, 0, Math.PI / 2);
    const humo = Array.from({ length: 9 }, () => { const m = pon(g, bola(0.12, 12), new THREE.MeshBasicMaterial({ color: "#fff4ea", transparent: true, depthWrite: false })); m.castShadow = false; return m; }), granos = Array.from({ length: 6 }, () => { const m = pon(g, bola(0.1, 14), mat("#7a4326")); m.scale.set(0.75, 1, 0.6); return m; });
    g.userData.anima = (t) => { t0.rotation.y = Math.sin(t) * 0.6; cafe.position.y = 0.72 + Math.sin(t * 3) * 0.012; humo.forEach((m, i) => { const k = (t * 0.45 + i / 9) % 1; m.position.set(Math.sin(k * 7 + i) * 0.14, 0.95 + k * 1.1, 0); m.scale.setScalar(0.5 + k * 1.1); m.material.opacity = 0.55 * Math.sin(k * Math.PI); }); granos.forEach((m, i) => { const a = t * 1.1 + (i * Math.PI) / 3; m.position.set(Math.cos(a) * 1, 0.55 + Math.sin(a * 2 + i) * 0.22, Math.sin(a) * 1); m.rotation.set(t + i, t * 1.3, 0); }); }; return g;
  },
  rabbit() {
    const g = new THREE.Group(), p = mat("#4b3a63"), ro = plano("#ff3131"), c = new THREE.Group(); g.add(c); pon(c, bola(0.42), p, 0, 0.4).scale.set(1, 1, 0.85); const cab = new THREE.Group(); cab.position.y = 0.98; c.add(cab); pon(cab, bola(0.4), p).scale.set(1, 0.9, 0.9);
    const or = [-1, 1].map((s) => { const o = new THREE.Group(); o.position.set(s * 0.17, 0.27, 0); cab.add(o); pon(o, new THREE.CapsuleGeometry(0.095, 0.48, 8, 16), p, 0, 0.3); pon(o, new THREE.CapsuleGeometry(0.045, 0.36, 6, 12), mat("#c96f8f"), 0, 0.3, 0.065); return o; }), oj = [-1, 1].map((s) => pon(cab, bola(0.075, 16), ro, s * 0.15, 0.04, 0.33));
    pon(cab, bola(0.045, 12), mat("#c96f8f"), 0, -0.09, 0.36); for (const s of [-1, 1]) { pon(cab, new THREE.ConeGeometry(0.035, 0.12, 8), mat("#ffffff"), s * 0.045, -0.21, 0.33, Math.PI); pon(c, bola(0.14, 16), p, s * 0.24, 0.08, 0.25).scale.set(1, 0.6, 1.4); pon(c, new THREE.CapsuleGeometry(0.075, 0.2, 6, 12), p, s * 0.36, 0.52, 0.2, -0.9); }
    const l = new THREE.PointLight("#ff3030", 3, 3, 1.5); l.position.set(0, 1.1, 0.9); g.add(l);
    g.userData.anima = (t) => { or.forEach((o, i) => (o.rotation.z = (i ? -1 : 1) * (0.14 + 0.1 * Math.sin(t * 3 + i)) + (t % 2.3 < 0.18 ? 0.3 : 0))); cab.rotation.y = Math.sin(t * 0.9) * 0.7; const b = t % 3.1 < 0.12 ? 0.05 : 1; oj.forEach((o) => o.scale.set(1, b, 1)); c.position.y = Math.abs(Math.sin(t * 2.4)) * 0.16; c.scale.y = 1 - 0.07 * Math.cos(t * 4.8); l.intensity = 2 + 2 * Math.sin(t * 9); }; return g;
  },
  circulos() {
    const g = new THREE.Group(), bs = [["#e6392f", 0.34], ["#2b8fd0", 0.24], ["#f2b21b", 0.17], ["#5fbf6a", 0.13], ["#b06be0", 0.21]].map(([c, r]) => { const m = pon(g, bola(r, 30), mat(c)); m.userData.r = r; return m; }), on = bs.map(() => { const m = pon(g, new THREE.TorusGeometry(1, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: "#fff3d6", transparent: true }), 0, 0.02, 0, Math.PI / 2); m.castShadow = false; return m; });
    g.userData.anima = (t) => bs.forEach((m, i) => { const v = 1.05 + i * 0.13, k = (t * v + i * 0.37) % 1, r = m.userData.r, a = i * 1.2566 + t * 0.4, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62, ap = 1 - 0.28 * Math.max(0, 1 - Math.min(k, 1 - k) * 12); m.position.set(x, r * ap + 4 * k * (1 - k) * (1.45 - i * 0.12), z); m.scale.set(2 - ap, ap, 2 - ap); on[i].position.set(x, 0.02, z); on[i].scale.setScalar(r * (0.6 + k * 1.6)); on[i].material.opacity = Math.max(0, 0.8 - k * 1.8); }); return g;
  },
  retro() {
    const g = new THREE.Group(), be = mat("#efe0c4"), m = new THREE.Group(); m.position.y = 0.95; g.add(m); pon(m, caja(1.35, 1.1, 0.8), be); pon(m, caja(1.08, 0.82, 0.05), mat("#2a2430"), 0, 0.06, 0.4); pon(g, caja(0.6, 0.3, 0.5), be, 0, 0.28); pon(g, caja(1.3, 0.1, 0.45), mat("#dccaa8"), 0, 0.06, 0.75, 0.08); for (let i = 0; i < 24; i++) pon(g, caja(0.1, 0.05, 0.08), mat(i % 7 === 3 ? "#e0573f" : "#fff8ea"), -0.5 + (i % 8) * 0.143, 0.13 - Math.floor(i / 8) * 0.008, 0.63 + Math.floor(i / 8) * 0.12);
    const c = document.createElement("canvas"); c.width = 32; c.height = 24; const k = c.getContext("2d"), tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; pon(m, new THREE.PlaneGeometry(0.96, 0.7), new THREE.MeshBasicMaterial({ map: tx }), 0, 0.06, 0.43); let u = -1;
    g.userData.anima = (t) => { m.rotation.y = Math.sin(t * 0.9) * 0.3; const f = Math.floor(t * 8); if (f === u) return; u = f; k.fillStyle = "#16324a"; k.fillRect(0, 0, 32, 24); k.fillStyle = "#7de07a"; k.fillRect(0, 20, 32, 4); const x = f % 40 - 5, y = 14 - Math.round(Math.abs(Math.sin(f * 0.45)) * 5); k.fillStyle = "#f9c552"; k.fillRect(x, y, 5, 2); k.fillStyle = "#f8ae6a"; k.fillRect(x, y + 2, 5, 2); k.fillStyle = "#35302f"; k.fillRect(x, y + 4, 5, 1); k.fillStyle = "#4b86b8"; k.fillRect(x + (f % 2), y + 5, 1, 1); k.fillRect(x + 3 + (f % 2), y + 5, 1, 1); k.fillStyle = "#ffd98a"; for (let i = 0; i < 4; i++) if (i * 8 + 3 > x + 3) k.fillRect(i * 8 + 3, 9 + (f + i) % 2, 2, 2); tx.needsUpdate = true; }; return g;
  }
};

export function cine(proys) {
  const g = new THREE.Group(), AN = 6.4, AL = 3.6, CY = 3.75, Z = -2.9, rojo = mat("#c22335", { side: THREE.DoubleSide }), mad = mat("#6a3b52");
  // Pantalla
  const c = document.createElement("canvas"); c.width = 1024; c.height = 576; const k = c.getContext("2d"), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const imgs = {}; for (const p of proys) { const i = new Image(); i.onload = () => (imgs[p.id] = i); i.src = p.img; }
  pon(g, caja(AN + 0.7, AL + 0.7, 0.2), mad, 0, CY, Z - 0.12); pon(g, new THREE.PlaneGeometry(AN, AL), new THREE.MeshBasicMaterial({ map: tex }), 0, CY, Z + 0.02).castShadow = false;
  for (const x of [-AN / 2 - 0.1, AN / 2 + 0.1]) pon(g, caja(0.36, 2.1, 0.36), mad, x, 1.0, Z - 0.1); pon(g, caja(AN + 0.2, 1.5, 0.12), mat("#8d4a5c"), 0, 1.0, Z - 0.1); pon(g, caja(AN + 1, 0.22, 0.9), mad, 0, 1.78, Z + 0.25);
  // Telón con pliegues y bambalina de ondas
  const tela = [-1, 1].map((s) => { const q = new THREE.PlaneGeometry(AN / 2 + 0.15, AL + 0.15, 60, 1).translate(-s * (AN / 4 + 0.075), 0, 0), P = q.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 13) * 0.07); q.computeVertexNormals(); return pon(g, q, rojo, s * (AN / 2 + 0.1), CY, Z + 0.24); });
  for (let i = 0; i < 9; i++) pon(g, new THREE.SphereGeometry(0.41, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rojo, -3.2 + i * 0.8, CY + AL / 2 + 0.12, Z + 0.3).scale.set(1, 0.95, 0.45); pon(g, caja(AN + 0.9, 0.2, 0.6), mat("#f0b544"), 0, CY + AL / 2 + 0.2, Z + 0.15);
  // Rótulo y bombillas que corren
  const lc = document.createElement("canvas"); lc.width = 1024; lc.height = 200; const l = lc.getContext("2d"), lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; l.fillStyle = "#2a1626"; l.fillRect(0, 0, 1024, 200); l.fillStyle = "#ffe2a0"; l.shadowColor = "#ff9d3c"; l.shadowBlur = 34; l.font = "400 128px 'Lilita One', sans-serif"; l.textAlign = "center"; l.fillText("CINE LAUTARO", 512, 145, 950);
  pon(g, caja(4.5, 0.95, 0.24), mat("#f0b544"), 0, CY + AL / 2 + 0.85, Z + 0.1); pon(g, new THREE.PlaneGeometry(4.25, 0.76), new THREE.MeshBasicMaterial({ map: lt }), 0, CY + AL / 2 + 0.85, Z + 0.23);
  const sitios = [], w = AN / 2 + 0.24, h = AL / 2 + 0.24; for (let x = -w; x <= w + 0.01; x += (2 * w) / 18) sitios.push([x, CY - h]); for (let y = -h; y <= h + 0.01; y += (2 * h) / 10) { sitios.push([w, CY + y]); sitios.push([-w, CY + y]); } for (let x = -2.15; x <= 2.16; x += 4.3 / 12) sitios.push([x, CY + AL / 2 + 1.36]);
  const bomb = new THREE.InstancedMesh(bola(0.075, 10), plano("#ffffff"), sitios.length), O = new THREE.Object3D(), C = new THREE.Color(); sitios.forEach(([x, y], i) => { O.position.set(x, y, Z + 0.14); O.updateMatrix(); bomb.setMatrixAt(i, O.matrix); bomb.setColorAt(i, C.set("#ffd98a")); }); bomb.frustumCulled = false; g.add(bomb);
  // Butacas
  const but = mat("#d1303d"), but2 = mat("#96202f"); for (const x of [-0.8, 0.45, 1.7]) { pon(g, caja(1.0, 0.2, 0.8), but, x, 0.48, -1.25); pon(g, caja(1.0, 0.85, 0.18), but, x, 0.95, -1.72); for (const s of [-1, 1]) pon(g, caja(0.12, 0.62, 0.8), but2, x + s * 0.56, 0.45, -1.3); }
  // Proyector antiguo con dos bobinas, haz hacia la pantalla y claqueta
  const pr = new THREE.Group(); pr.position.set(0.45, 0, 0.75); pr.scale.setScalar(1.12); g.add(pr);
  const hierro = mat("#2e2a3a"), crom = mat("#d5d2de", { metalness: 0.8, roughness: 0.28 }), oro = mat("#f0b544", { metalness: 0.75, roughness: 0.32 });
  for (const [x, z] of [[-0.38, 0.45], [0.38, 0.45], [0, -0.3]]) pon(pr, cil(0.05, 0.06, 1.0, 10), mad, x * 0.7, 0.48, z * 0.7, z * 0.3, 0, x * 0.35);
  pon(pr, caja(0.7, 0.1, 0.9), mad, 0, 0.98); pon(pr, caja(0.55, 0.62, 0.82), hierro, 0, 1.34); pon(pr, caja(0.57, 0.08, 0.84), oro, 0, 1.5);
  pon(pr, cil(0.17, 0.2, 0.34), crom, 0, 1.36, -0.55, Math.PI / 2); pon(pr, cil(0.12, 0.12, 0.05), plano("#fff6cf"), 0, 1.36, -0.73, Math.PI / 2); pon(pr, cil(0.09, 0.09, 0.14), hierro, 0.33, 1.3, 0.15, 0, 0, Math.PI / 2);
  const bobinas = [[1.98, -0.22, 0.4], [2.12, 0.5, 0.33]].map(([y, z, r]) => {
    pon(pr, caja(0.08, y - 1.55, 0.08), hierro, 0, (y + 1.6) / 2, z); const b = new THREE.Group(); b.position.set(0, y, z); pr.add(b);
    for (const s of [-0.07, 0.07]) { pon(b, new THREE.TorusGeometry(r, 0.035, 8, 36), crom, s, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) pon(b, caja(0.03, r * 2, 0.07), crom, s, 0, 0, (i * Math.PI) / 3); pon(b, cil(0.09, 0.09, 0.04, 16), oro, s, 0, 0, 0, 0, Math.PI / 2); }
    pon(b, cil(r * 0.62, r * 0.62, 0.1), mat("#4a2f28"), 0, 0, 0, 0, 0, Math.PI / 2); return b;
  });
  const desde = new THREE.Vector3(0.45, 1.52, -0.1), hasta = new THREE.Vector3(0, CY, Z + 0.3), dir = desde.clone().sub(hasta), largo = dir.length();
  const haz = pon(g, new THREE.CylinderGeometry(0.11, 1.5, largo, 4, 1, true).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: "#fff0c2", transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  haz.position.copy(hasta).addScaledVector(dir, 0.5); haz.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); haz.scale.x = 1.4; haz.castShadow = haz.receiveShadow = false;
  const ND = 70, polvo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 0), plano("#ffeeb8"), ND), motas = Array.from({ length: ND }, () => [Math.random(), Math.random() * 6.28, Math.random()]); polvo.frustumCulled = false; g.add(polvo);
  const cla = new THREE.Group(); cla.position.set(-0.85, 0, 0.9); cla.rotation.y = 0.25; g.add(cla);
  const raya = (p, y) => { for (let i = 0; i < 5; i++) pon(p, caja(0.09, 0.14, 0.11), mat("#ffffff"), -0.3 + i * 0.17, y, 0, 0, 0, -0.5); };
  pon(cla, caja(0.9, 0.55, 0.08), hierro, 0, 0.3); pon(cla, caja(0.9, 0.14, 0.1), hierro, 0, 0.65); raya(cla, 0.65); for (let i = 0; i < 3; i++) pon(cla, caja(0.68 - i * 0.12, 0.035, 0.02), crom, -i * 0.06, 0.42 - i * 0.13, 0.05);
  const tapa = new THREE.Group(); tapa.position.set(-0.45, 0.73, 0); cla.add(tapa); const palo2 = new THREE.Group(); palo2.position.x = 0.45; tapa.add(palo2); pon(palo2, caja(0.9, 0.14, 0.1), hierro, 0, 0.07); raya(palo2, 0.07);
  // Peana del objeto con foco
  const esca = new THREE.Group(); esca.position.set(3.15, 0, 0.35); g.add(esca); pon(esca, cil(1.0, 1.1, 0.34, 40), mad, 0, 0.17); pon(esca, cil(0.92, 0.92, 0.05, 40), mat("#f0b544"), 0, 0.36); const foco = pon(esca, new THREE.CylinderGeometry(0.5, 1.0, 3.2, 36, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe6ad", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, 1.98); foco.castShadow = foco.receiveShadow = false;
  const objs = {}; for (const p of proys) { const o = OBJETO[p.id]?.(); if (!o) continue; o.position.y = 0.39; o.visible = false; esca.add(o); objs[p.id] = o; }
  const luz = new THREE.PointLight("#ffd9a0", 0, 9, 1.4); luz.position.set(0, 3.4, -0.6); g.add(luz);
  // Palomitas que saltan
  const NP = 50, palo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 1), mat("#fff0c4"), NP), pp = []; palo.frustumCulled = false; palo.count = 0; palo.castShadow = true; g.add(palo);

  let sel = null, sig = null, cierra = 0, ini = 0, abre = 0.12, activo = false, ultimo = -1, T = 0;
  const cubre = (i, x, y, an, al, z = 1, fx = 0) => { const e = Math.max(an / i.width, al / i.height) * z, w = i.width * e, h = i.height * e; k.save(); k.beginPath(); k.rect(x, y, an, al); k.clip(); k.drawImage(i, x + (an - w) / 2 + fx, y + (al - h) * 0.35, w, h); k.restore(); };
  function pinta(t) {
    k.fillStyle = "#1c1318"; k.fillRect(0, 0, 1024, 576); k.textAlign = "center";
    if (!sel) { // cartelera en marcha
      const n = proys.length, paso = 372; for (let i = 0; i <= n; i++) { const p = proys[i % n], x = ((i * paso - ((t * 70) % (n * paso)) + n * paso) % (n * paso)) - paso * 0.9, y = 92 + Math.sin(t * 1.6 + i) * 8; k.fillStyle = "#fff3e6"; k.fillRect(x - 8, y - 8, 346, 266); if (imgs[p.id]) cubre(imgs[p.id], x, y, 330, 210); k.fillStyle = "#1c1318"; k.font = "400 28px 'Lilita One', sans-serif"; k.fillText(tr(p.nombre), x + 165, y + 243, 320); }
      k.fillStyle = "#ffc861"; k.font = "400 62px 'Lilita One', sans-serif"; k.fillText(tr("Elige una película"), 512, 470 + Math.sin(t * 3) * 5); return;
    }
    const q = t - ini;
    if (q < 1.35) { // cuenta atrás de cine antiguo
      const n = 3 - Math.floor(q / 0.45), a = ((q % 0.45) / 0.45) * Math.PI * 2; k.fillStyle = "#e9d9b8"; k.fillRect(0, 0, 1024, 576); k.fillStyle = "#cdb98f"; k.beginPath(); k.moveTo(512, 288); k.arc(512, 288, 700, -Math.PI / 2, a - Math.PI / 2); k.fill(); k.strokeStyle = "#3a2a20"; k.lineWidth = 5; for (const r of [180, 210]) { k.beginPath(); k.arc(512, 288, r, 0, 7); k.stroke(); } k.beginPath(); k.moveTo(0, 288); k.lineTo(1024, 288); k.moveTo(512, 0); k.lineTo(512, 576); k.stroke(); k.fillStyle = "#3a2a20"; k.font = "400 260px 'Lilita One', sans-serif"; k.fillText(n, 512, 380); return;
    }
    const e = q - 1.35, i = imgs[sel.id]; if (i) cubre(i, 0, 0, 1024, 576, 1.06 + 0.05 * Math.sin(e * 0.5), Math.sin(e * 0.35) * 22);
    const y = 576 - 150 * sale((e - 0.25) / 0.6); k.fillStyle = "rgba(28,19,24,.93)"; k.fillRect(0, y, 1024, 200); k.fillStyle = "#ffc861"; k.fillRect(0, y - 6, 1024 * lim((e - 0.4) / 0.8, 0, 1), 6); k.textAlign = "left"; k.font = "400 72px 'Lilita One', sans-serif"; k.fillText(tr(sel.nombre).slice(0, Math.max(0, Math.floor((e - 0.45) * 26))), 40, y + 74, 940);
    let x = 40; k.font = "800 26px Nunito, sans-serif"; sel.tec.split(", ").forEach((s, n) => { const f = sale((e - 0.9 - n * 0.14) / 0.4), an = k.measureText(s).width + 32; if (e < 0.9 + n * 0.14) return; k.fillStyle = ["#e0573f", "#7a56c8", "#2f8f9d", "#c98a1e"][n % 4]; k.beginPath(); k.roundRect(x, y + 94 + (1 - f) * 30, an, 42, 8); k.fill(); k.fillStyle = "#fff"; k.fillText(s, x + 16, y + 124 + (1 - f) * 30); x += an + 12; });
    if (e < 0.25) { k.fillStyle = `rgba(255,255,255,${1 - e / 0.25})`; k.fillRect(0, 0, 1024, 576); }
  }
  pinta(0);
  g.userData = {
    elige(p, sinPausa) {
      if (p === (sig || sel)) return; sig = p; cierra = sinPausa ? 0.01 : 0.55;
      if (p) for (let i = 0; i < NP; i++) { const a = Math.random() * 6.28, v = 0.6 + Math.random() * 1.9; pp[i] = { x: -2.3 + Math.cos(a) * 0.4, y: 2.1, z: 0.3 + Math.sin(a) * 0.4, vx: Math.cos(a) * v, vy: 5 + Math.random() * 4.5, vz: Math.sin(a) * v, r: Math.random() * 6, e: 0.6 + Math.random() * 0.8, esp: Math.random() * 0.35 }; }
    },
    anima(t, dt, dentro, quieto) {
      const gira = quieto ? 0 : dt * (cierra > 0 ? 12 : sel ? 4 : 1.2); bobinas.forEach((b, i) => (b.rotation.x -= gira * (i ? 1.3 : 1)));
      haz.material.opacity = (sel ? 0.085 : dentro ? 0.05 : 0.02) + (quieto ? 0 : 0.012 * Math.sin(t * 23) * Math.sin(t * 7));
      motas.forEach(([u, a, v], i) => { const k = (u + t * 0.03) % 1, r = (0.08 + k * 1.2) * v; O.position.set(0.45 * (1 - k) + Math.cos(a + t * 0.4) * r, 1.52 + (CY - 1.52) * k + Math.sin(a + t * 0.5) * r * 0.7, -0.1 + (Z + 0.4) * k); O.rotation.set(0, 0, 0); O.scale.setScalar(dentro ? 0.5 + 0.8 * Math.abs(Math.sin(t * 2 + a)) : 0.001); O.updateMatrix(); polvo.setMatrixAt(i, O.matrix); }); polvo.instanceMatrix.needsUpdate = true;
      const golpe = t - ini; tapa.rotation.z = !sel || quieto ? 0.32 : cierra > 0 ? 0.8 : golpe < 0.12 ? 0.8 * (1 - golpe / 0.12) : golpe < 1.6 ? 0 : acerca(tapa.rotation.z, 0.32, 5, dt);
      T = t; if (dentro !== activo) { activo = dentro; if (!dentro) this.elige(null, true); }
      if (cierra > 0 && (cierra -= dt) <= 0) { sel = sig; sig = null; ini = quieto ? t - 9 : t; ultimo = -1; for (const id in objs) objs[id].visible = !!sel && id === sel.id; }
      abre = quieto ? 0.12 : acerca(abre, cierra > 0 ? 1 : dentro ? 0.1 : 0.42, 9, dt); tela.forEach((m) => (m.scale.x = abre));
      const cada = dentro ? 1 / 24 : 1 / 8; if (t - ultimo > cada && !(quieto && ultimo > 0)) { ultimo = t; pinta(t); tex.needsUpdate = true; }
      if (sel && objs[sel.id]) { const o = objs[sel.id], q = t - ini - 0.9; o.scale.setScalar(Math.max(0.001, sale(q / 0.6) * (q > 0 ? 1 : 0))); o.userData.anima(quieto ? 1 : t, Math.max(0, q)); }
      foco.material.opacity = acerca(foco.material.opacity, sel ? 0.16 : 0, 5, dt); luz.intensity = acerca(luz.intensity, dentro ? 9 : 2, 4, dt);
      const f = Math.floor(t * (dentro ? 7 : 3)); if (!quieto) { sitios.forEach((_, i) => bomb.setColorAt(i, (i + f) % 3 ? C.set("#a8622f") : C.setRGB(3, 2.2, 1.1))); bomb.instanceColor.needsUpdate = true; }
      if (pp.length) { palo.count = NP; pp.forEach((q, i) => { if ((q.esp -= dt) < 0) { q.vy -= 15 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += dt * 7; if (q.y < 0.1) { q.y = 0.1; q.vy *= -0.4; q.vx *= 0.6; q.vz *= 0.6; if (Math.abs(q.vy) < 0.6) q.e = Math.max(0, q.e - dt * 1.2); } } O.position.set(q.x, q.y, q.z); O.rotation.set(q.r, q.r * 0.7, 0); O.scale.setScalar(q.esp > 0 || q.e <= 0 ? 0.001 : q.e); O.updateMatrix(); palo.setMatrixAt(i, O.matrix); }); palo.instanceMatrix.needsUpdate = true; if (pp.every((q) => q.e <= 0)) { pp.length = 0; palo.count = 0; } }
    }
  };
  return g;
}
