import * as THREE from "three";
import { entorno, acabado } from "./luz.js";
import * as Mod from "./modelos.js";
import { cine } from "./cine.js";
import { vida } from "./vida.js";
import { mundo, pintar, tablero, ponReflejo, pulidos, filo, SITIOS } from "./mundo.js";
import { Font } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { ZONAS, PROYECTOS, REDES } from "./contenido.js";
import { polvareda } from "./humo.js";
import { tr, idioma, ponIdioma, IDIOMAS } from "./idiomas.js";
import { despierta, silencio, FX } from "./audio.js";

const $ = (id) => document.getElementById(id), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const acerca = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------- Escena ----------
let R;
try { R = new THREE.WebGLRenderer({ canvas: $("lienzo"), antialias: true, alpha: true }); }
catch (e) {
  $("abrir").outerHTML = `<p style="position:fixed;left:24px;top:130px;max-width:32em">Tu navegador no puede mostrar el 3D. Aquí me encuentras: ${REDES.map((r) => `<a href="${r.url}">${r.nombre}</a>`).join(", ")}.</p>`;
  throw e;
}
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.shadowMap.autoUpdate = false; // las sombras se rehacen solo cuando algo se mueve
R.toneMapping = THREE.NoToneMapping;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256; const cg = cv.getContext("2d"), gr = cg.createLinearGradient(0, 0, 0, 256);
gr.addColorStop(0, "#7a4fb0"); gr.addColorStop(0.4, "#f0708a"); gr.addColorStop(0.7, "#ffa870"); gr.addColorStop(1, "#ffd59a"); cg.fillStyle = gr; cg.fillRect(0, 0, 4, 256);
const tc = new THREE.CanvasTexture(cv); tc.colorSpace = THREE.SRGBColorSpace; const noche = new THREE.Color("#1c1318"); esc.background = noche; esc.fog = new THREE.Fog("#ffd98a", 4.4, 1);
const luz = (t, r, g, b) => { const l = new t(); l.color.setRGB(r, g, b); esc.add(l); return l; };
const amb = luz(THREE.AmbientLight, 0.7, 0.43, 1.22);
const sol = luz(THREE.DirectionalLight, 3.3, 2.5, 1.35), haciaSol = V(9, 12, 8); sol.castShadow = true; esc.add(sol.target);
sol.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) < 600 ? 2048 : 4096); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.04; sol.shadow.radius = 3;
Object.assign(sol.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 70 }); sol.position.copy(haciaSol).multiplyScalar(2);
const brillo = new THREE.PointLight("#ffc24a", 0, 9, 1.6); brillo.position.set(0, 2, 0.3); esc.add(brillo);
ponReflejo(entorno(R)); const IMAGEN = acabado(R, esc, cam);
const paisaje = mundo(), rejilla = tablero(), fauna = vida(SITIOS), POLVO = polvareda(); esc.add(paisaje, rejilla, fauna, POLVO);

// ---------- Objetos: sitio en pantalla ancha, sitio en móvil, caja de clic y altura de la etiqueta ----------
const DEF = {
  cofre: { a: [0, 0], c: [3.4, 2.5, 2.4], et: null },
  trayectoria: { a: SITIOS.trayectoria, c: [3.3, 2.3, 2.2], et: 2.75, arriba: 1, g: 0.2 },
  catalunya: { a: SITIOS.catalunya, c: [3.4, 3.2, 1.7], v: [3.6, 3.2, 3], et: 3.55, arriba: 1, g: -0.18 },
  argentina: { a: SITIOS.argentina, c: [2.5, 4, 1.7], v: [2.6, 4, 2.3], et: 4.3, arriba: 1, g: 0.22 },
  proyectos: { a: [SITIOS.proyectos[0] - 2.3, SITIOS.proyectos[1] + 0.3], c: [2.9, 2.7, 2.5], et: 2.95, arriba: 1, g: -0.2 },
  estudios: { a: SITIOS.estudios, c: [3.6, 1.6, 2.6], v: [3.2, 2.15, 2.4], et: 1.95, g: 0.35 },
  mate: { a: SITIOS.mate, c: [3.7, 2.5, 2.1], et: 2.7, g: 0.2 },
  telefono: { a: SITIOS.telefono, c: [1.5, 1.8, 1.4], v: [2.3, 2.75, 1.5], et: 1.95 }
};
const MODELO = { trayectoria: Mod.computadora, cofre: Mod.cofre, argentina: Mod.argentina, catalunya: Mod.catalunya, estudios: Mod.libros, proyectos: Mod.palomitas, mate: () => Mod.mate(), telefono: Mod.telefono };
const obj = {}, cajas = [];
let CINE = null, letras = [];
// Orden del recorrido: el de mi historia
const ORDEN = ["argentina", "estudios", "catalunya", "trayectoria", "proyectos", "mate", "telefono"];
// Centro de cada zona (en el cine, las palomitas quedan a un lado)
const base = (id) => (id && id !== "cofre" ? V(SITIOS[id][0], 0, SITIOS[id][1]) : V(0, 0, 0));
let monedas, abierto = false, zona = null, alto = false, fraseN = 0, frases = [], proy = null;
function faviconCofre(abierto) {
  const svg = abierto
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#1c1318"/><path d="M10 29l4-19h36l4 19H10z" fill="#8f4e38"/><path d="M14 10h36l-5 19H19z" fill="#d58a48"/><path d="M8 30h48v25H8z" fill="#7a3f32"/><path d="M8 30h48v8H8z" fill="#a85d3d"/><path d="M26 33h12v22H26z" fill="#c98a43"/><rect x="27" y="36" width="10" height="8" rx="2" fill="#ffd98a"/><circle cx="32" cy="40" r="2" fill="#1c1318"/><path d="M15 50h34" stroke="#4d2927" stroke-width="3"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#1c1318"/><path d="M10 27c0-9 7-16 16-16h12c9 0 16 7 16 16v7H10z" fill="#8f4e38"/><path d="M10 27h44v6H10z" fill="#d58a48"/><path d="M8 30h48v25H8z" fill="#7a3f32"/><path d="M8 30h48v8H8z" fill="#a85d3d"/><path d="M26 33h12v22H26z" fill="#c98a43"/><rect x="27" y="36" width="10" height="8" rx="2" fill="#ffd98a"/><circle cx="32" cy="40" r="2" fill="#1c1318"/><path d="M15 50h34" stroke="#4d2927" stroke-width="3"/></svg>`;
  $("favicon").href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
faviconCofre(false);

function monta() {
  CINE = cine(PROYECTOS); CINE.visible = false; CINE.position.copy(base("proyectos")); esc.add(CINE);
  for (const id in DEF) {
    const d = DEF[id], g = new THREE.Group(), m = MODELO[id](); m.rotation.y = d.g || 0; if (id === "mate") m.scale.setScalar(0.8); g.add(m);
    const h = new THREE.Mesh(new THREE.BoxGeometry(...d.c)); h.position.set(d.cx || 0, d.c[1] / 2, 0); h.visible = false; h.userData.id = id; g.add(h); cajas.push(h);
    esc.add(g); obj[id] = { g, m, d, k: id === "cofre" ? 1 : -1, esp: 0, vis: id === "cofre" ? 1 : 0, quiere: 1, over: 0, sitio: V(0, 0, 0) };
    if (d.et != null) {
      const b = document.createElement("button"); b.dataset.es = ZONAS[id].titulo; b.dataset.id = id;
      b.onclick = () => entra(id); b.onpointerenter = () => (obj[id].sobre = true); b.onpointerleave = () => (obj[id].sobre = false);
      $("etiquetas").append(b); obj[id].et = b;
    }
  }
  for (const id of ORDEN) {
    const b = document.createElement("button"); b.dataset.es = ZONAS[id].titulo; b.onclick = () => entra(id);
    b.onpointerenter = () => (obj[id].sobre = true); b.onpointerleave = () => (obj[id].sobre = false); $("zonas").append(b);
  }
  for (const r of REDES) { const a = document.createElement("a"); Object.assign(a, { href: r.url, target: "_blank", rel: "noopener" }); a.dataset.red = r.nombre; a.dataset.id = r.id; a.hidden = true; $("apps").append(a); }
  const N = 90; monedas = { N, m: new THREE.InstancedMesh(Mod.geoMoneda(), Mod.matMoneda, N), p: [], n: 0 };
  monedas.m.castShadow = monedas.m.receiveShadow = true; monedas.m.frustumCulled = false; monedas.m.count = 0; esc.add(monedas.m);
  pintar(esc);
  $("cine").innerHTML = PROYECTOS.map((p) => `<a href="${p.repo}" target="_blank" rel="noopener" data-id="${p.id}"><img src="${p.img}" alt=""><span data-es="${p.nombre}"></span></a>`).join("");
}

// ---------- Monedas con física sencilla ----------
function tiraMonedas(n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = 1.6 + Math.random() * 3.3;
    const q = { x: Math.cos(a) * 0.5, y: 2 + Math.random() * 0.5, z: Math.sin(a) * 0.4, vx: Math.cos(a) * v, vy: 5 + Math.random() * 4, vz: Math.sin(a) * v + 0.5, rx: Math.random() * 6, ry: Math.random() * 6, wx: 6 + Math.random() * 10, fin: false, esp: quieto ? 0 : Math.random() * 0.7 };
    monedas.p[monedas.n++ % monedas.N] = q;
  }
  monedas.m.count = monedas.p.length;
}
const O3 = new THREE.Object3D();
function mueveMonedas(dt) {
  let cambia = false;
  monedas.p.forEach((q, i) => {
    if (q.fin) return; cambia = true;
    if ((q.esp -= dt) < 0) {
      q.vy -= 16 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.wx * dt;
      if (q.y < 1.6 && Math.abs(q.x) < 1.85 && Math.abs(q.z) < 1.35) { const s = Math.abs(q.z) / 1.35 > Math.abs(q.x) / 1.85; if (s) { q.z = Math.sign(q.z || 1) * 1.35; q.vz = Math.sign(q.z) * 1.6; } else { q.x = Math.sign(q.x) * 1.85; q.vx = Math.sign(q.x) * 1.6; } }
      if (q.y < 0.05) {
        if (Math.hypot(q.x, q.z) > 9.3) { q.y = -9; q.fin = true; }
        else if (q.vy < -1.6) { q.y = 0.05; q.vy *= -0.38; q.vx *= 0.6; q.vz *= 0.6; q.wx *= 0.5; if (Math.random() < 0.3) FX.moneda(); }
        else { q.y = 0.05; q.vy = 0; q.vx *= 0.82; q.vz *= 0.82; q.wx = 0; const d = Math.round(q.rx / Math.PI) * Math.PI; q.rx = acerca(q.rx, d, 12, dt); if (Math.abs(q.rx - d) < 0.01 && Math.abs(q.vx) + Math.abs(q.vz) < 0.02) q.fin = true; }
      }
    }
    O3.position.set(q.x, q.y, q.z); O3.rotation.set(q.rx, q.ry, 0); O3.scale.setScalar(q.esp > 0 ? 0.001 : 1); O3.updateMatrix(); monedas.m.setMatrixAt(i, O3.matrix);
  });
  if (cambia) monedas.m.instanceMatrix.needsUpdate = true;
}

// ---------- Cámara: se aleja lo justo para que quepa todo en el hueco libre ----------
const vista = { ojo: V(0, 3.4, 9), mira: V(0, 1.2, 0), off: 0, ojo2: V(0, 3.4, 9), mira2: V(0, 1.2, 0), off2: 0 };
const giro = { y: 0, x: 0, ty: 0, tx: 0, py: 0, px: 0 };
const prueba = new THREE.PerspectiveCamera();
function encuadra(puntos, dir, arriba, abajo, margen = 0.92) {
  const w = innerWidth, h = innerHeight, c = new THREE.Box3().setFromPoints(puntos).getCenter(V(0, 0, 0)), d = dir.clone().normalize();
  prueba.fov = cam.fov; prueba.aspect = w / h; prueba.updateProjectionMatrix();
  const libre = Math.max(0.2, (h - arriba - abajo) / h); let y0, y1;
  for (let t = 4; t < 160; t *= 1.03) {
    prueba.position.copy(c).addScaledVector(d, t); prueba.lookAt(c); prueba.updateMatrixWorld();
    let x = 0; y0 = 9; y1 = -9;
    for (const p of puntos) { const q = p.clone().project(prueba); if (q.z > 1) { x = 9; break; } x = Math.max(x, Math.abs(q.x)); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    if (x < margen && (y1 - y0) / 2 < libre) break;
  }
  vista.ojo2.copy(prueba.position); vista.mira2.copy(c);
  vista.off2 = (h / 2) * (1 - (y0 + y1) / 2) - (arriba + (h - arriba - abajo) / 2);
}
const cubo = (p, [w, h, d], cx = 0) => [-1, 1].flatMap((x) => [0, h].flatMap((y) => [-1, 1].map((z) => V(p.x + cx + (x * w) / 2, p.y + y, p.z + (z * d) / 2))));
const cabecera = () => { const r = document.querySelector("header").getBoundingClientRect(); return r.bottom; };
function coloca() {
  const w = innerWidth, h = innerHeight; alto = w / h < 1.15;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, nitidez)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  for (const id in obj) { const [x, z] = DEF[id].a; obj[id].sitio.set(x, 0, z); }
  total = null; colocaFotos(); enfoca();
}
// Hueco que ocupan las fotos a la izquierda del objeto
const LADO = { argentina: 2.05, catalunya: 2.5, trayectoria: 2.45, estudios: 2.55 };
// Las fotos van centradas: una a cada lado del objeto (en vertical, encima de él)
function sitioFoto(id, i, n) {
  if (alto) return V(n > 1 ? (i ? 0.68 : -0.68) : 0, DEF[id].c[1] + 0.2, -0.3);
  return V((i ? 1 : -1) * LADO[id], Math.max(0, DEF[id].c[1] / 2 - 0.72), 0.3);
}
function colocaFotos() { for (const id in fotos) fotos[id].g.children.forEach((p, i, l) => { p.position.copy(sitioFoto(id, i, l.length)); p.rotation.set(-0.06, (i ? -1 : 1) * (l.length > 1 || !alto ? 0.2 : 0), (i ? -1 : 1) * 0.04); }); }
// Paseo por la isla: cuánto me he movido (foco) y cuánto me he acercado (zoom, 1 = isla entera)
const foco = { x: 0, z: 0 }; let zoom = 1, total = null, nitidez = 1.5;
const zoomInicial = () => (alto ? 0.54 : 1);
function paseo() {
  const r = 3 + (1 - zoom) * 20, d = Math.hypot(foco.x, foco.z); if (d > r) { foco.x *= r / d; foco.z *= r / d; }
  $("mapa").hidden = !abierto || !!zona || (zoom > 0.97 && d < 1); enfoca();
}
function todo() { foco.x = foco.z = 0; zoom = 1; paseo(); }
function enfoca() {
  const h = innerHeight, bajo = $("abajo").hidden ? 24 : $("abajo").offsetHeight + 22;
  if (!abierto) return encuadra(cubo(V(0, 0, 0), [4.2, 3, 2.6]), V(0.28, 0.42, 1), cabecera(), h * 0.2, 0.8);
  if (!zona) {
    if (!total) {
      const p = []; for (const id in obj) p.push(...cubo(obj[id].sitio, [2, DEF[id].et ? DEF[id].et : 3, 1]));
      encuadra(p, V(0, alto ? 1.5 : 0.95, 1), 60, 84, 0.93); total = { c: vista.mira2.clone(), d: vista.ojo2.clone().sub(vista.mira2), off: vista.off2 };
    }
    vista.mira2.copy(total.c); vista.mira2.x += foco.x; vista.mira2.z += foco.z; vista.ojo2.copy(vista.mira2).addScaledVector(total.d, zoom);
    vista.off2 = total.off * zoom + ($("abajo").hidden ? 0 : bajo * 0.35); return;
  }
  const B = base(zona), p = cubo(obj[zona].sitio, DEF[zona].v || DEF[zona].c);
  if (zona === "proyectos") p.push(...cubo(V(0.45, 0, 0.75).add(B), [1.2, 2.5, 1]));
  if (ZONAS[zona].fotos) ZONAS[zona].fotos.forEach((f, i, l) => p.push(...cubo(sitioFoto(zona, i, l.length).add(B), [1.3, 1.5, 0.4])));
  if (zona === "proyectos") p.push(...cubo(V(0, 1.6, -2.8).add(B), [6.6, 5.1, 0.4]), ...cubo(V(3.15, 0, 0.35).add(B), [1.8, 2.5, 1.6]));
  const c = zona === "proyectos"; encuadra(p, V(c ? 0.02 : 0, c ? 0.17 : 0.3, 1), c ? (alto ? 66 : 14) : alto ? 72 : 70, bajo, c ? 0.99 : 0.92);
}

// ---------- Polaroids de Argentina y Catalunya ----------
const fotos = {};
function ponFotos(id) {
  for (const k in fotos) fotos[k].quiere = k === id ? 1 : 0;
  if (!id || !ZONAS[id].fotos || fotos[id]) return;
  const g = new THREE.Group(); ZONAS[id].fotos.forEach((f, n) => g.add(Mod.polaroid(f, ZONAS[id].pies[n], ZONAS[id].creditos && ZONAS[id].creditos[n])));
  pintar(g); g.position.copy(base(id)); g.scale.setScalar(1); esc.add(g); fotos[id] = { g, vis: 0, quiere: 1 }; colocaFotos(); g.scale.setScalar(0.001);
}

// ---------- Hablar ----------
let escribe = 0, reloj = 0;
function onoma() {
  if (!zona) return; const l = ZONAS[zona].palabras, s = document.createElement("span"); s.textContent = l[Math.floor(Math.random() * l.length)];
  const h = innerHeight; s.style.left = innerWidth * (0.42 + Math.random() * 0.16) + "px"; s.style.top = Math.max(120, h * 0.24) + "px";
  s.style.setProperty("--g", Math.random() * 24 - 12 + "deg"); s.style.setProperty("--dx", Math.random() * 90 - 45 + "px");
  s.onanimationend = () => s.remove(); $("onomas").append(s);
}
function pinta(n) { const t = frases[fraseN], p = $("texto"); p.textContent = t.slice(0, n); const i = document.createElement("i"); i.textContent = t.slice(n); p.append(i); }
function di(n) {
  if (zona === "trayectoria") obj.trayectoria.m.userData.elige(n);
  if (zona === "estudios") obj.estudios.m.userData.elige(n, quieto);
  fraseN = n; escribe = quieto ? frases[n].length : 0; reloj = 0; pinta(escribe);
  $("puntos").textContent = frases.length > 1 ? `${n + 1} ${tr("de")} ${frases.length}` : proy ? proy.tec : "";
  $("sigue").textContent = tr(n < frases.length - 1 ? "Siguiente" : zona === "proyectos" ? (proy ? "Otro proyecto" : "Primer proyecto") : zona ? "Volver a la isla" : "Explorar");
}
let original = [];
function habla(lista) { original = lista; frases = lista.map(tr); $("sigue").hidden = false; $("abajo").hidden = false; $("repo").hidden = !proy; if (proy) $("repo").href = proy.repo; $("titulo").textContent = tr(proy ? proy.nombre : ZONAS[zona || "yo"].titulo); di(0); }
function dt_habla(dt) {
  const t = frases[fraseN]; if ($("abajo").hidden || !t || escribe >= t.length) return;
  reloj += dt; while (reloj > 0.018 && escribe < t.length) { reloj -= 0.018; escribe++; } pinta(escribe);
}
function sigue() {
  if (escribe < frases[fraseN].length) { escribe = frases[fraseN].length; return pinta(escribe); }
  if (fraseN < frases.length - 1) return di(fraseN + 1);
  if (zona === "proyectos") return eligeProy(PROYECTOS[(PROYECTOS.indexOf(proy) + 1) % PROYECTOS.length].id);
  if (zona) volver(); else sale();
}
function eligeProy(id) {
  proy = PROYECTOS.find((p) => p.id === id); for (const a of $("cine").children) { a.classList.toggle("on", a.dataset.id === id); if (a.dataset.id === id) $("cine").scrollTo({ left: a.offsetLeft - ($("cine").clientWidth - a.clientWidth) / 2, behavior: quieto ? "auto" : "smooth" }); }
  FX.pop(); CINE.userData.elige(proy); habla([proy.texto]); rotulos(); enfoca();
}

// ---------- Entrar y salir de las zonas ----------
// Un solo «Volver»: de un proyecto al cine, del cine (o cualquier zona) a la isla. El atrás del navegador hace lo mismo.
let dentro = false;
const ruta = (h, mete) => { try { history[mete ? "pushState" : "replaceState"]({ dentro: mete || dentro }, "", h || location.pathname + location.search); } catch (e) { return false; } return true; };
function volver() {
  if (!zona) return sale();
  if (proy) { proy = null; for (const a of $("cine").children) a.classList.remove("on"); CINE.userData.elige(null); habla(ZONAS.proyectos.frases); rotulos(); return enfoca(); }
  if (dentro && history.state && history.state.dentro) history.back(); else sale();
}
addEventListener("popstate", () => { if (!abierto) return; const id = location.hash.slice(1); dentro = false; if (SITIOS[id]) entra(id); else if (zona) sale(); });
const vecina = (n) => ORDEN[(ORDEN.indexOf(zona) + n + ORDEN.length) % ORDEN.length];
function rotulos() {
  $("volver").textContent = tr(proy ? "‹ Volver al cine" : "‹ Volver a la isla");
  $("antes").hidden = $("luego").hidden = $("volver").hidden = !zona; if (!zona) return;
  for (const [b, n, t] of [["antes", -1, "Anterior"], ["luego", 1, "Siguiente"]]) { const z = tr(ZONAS[vecina(n)].titulo); $(b).querySelector("span").textContent = z; $(b).setAttribute("aria-label", `${tr(t)}: ${z}`); }
}
function entra(id) {
  if (!abierto) return abre();
  despierta();
  if (id === "cofre") { if (zona) return; tiraMonedas(26); FX.abrir(); proy = null; habla(ZONAS.cofre.frases); $("titulo").textContent = tr(ZONAS.cofre.titulo); $("zonas").hidden = true; return enfoca(); }
  if (id === zona) return onoma();
  const ok = ruta("#" + id, !dentro && location.hash !== "#" + id); dentro = ok; zona = id; proy = null; giro.ty = giro.tx = 0; FX.pop();
  $("cine").hidden = id !== "proyectos"; for (const a of $("cine").children) a.classList.remove("on");
  document.body.classList.add("zona"); $("etiquetas").className = "no"; $("zonas").hidden = $("mapa").hidden = true;
  habla(ZONAS[id].frases); luego(quieto ? 0 : 0.6, () => { if (zona === id) onoma(); });
  cambia();
}
function sale() {
  const antes = zona; zona = null; proy = null; dentro = false; giro.ty = giro.tx = 0;
  if (location.hash) ruta("");
  if (antes && zoom < 0.97) { foco.x = base(antes).x; foco.z = base(antes).z; }
  $("abajo").hidden = $("cine").hidden = true; $("zonas").hidden = false; document.body.classList.remove("zona"); $("etiquetas").className = "";
  cambia(); paseo(); if (antes) obj[antes].et.focus({ preventScroll: true });
}
let arco = 9;
function cambia() { if (zona === "trayectoria" && !quieto) obj.trayectoria.m.userData.tapa.rotation.x = 1.45; ponFotos(zona); rotulos(); arco = 0; FX.salto(); coloca(); }
function abre() {
  if (abierto || $("abrir").disabled) return; abierto = true; faviconCofre(true); despierta(); FX.abrir(); $("abrir").hidden = true; document.body.classList.add("abierto"); $("noche").hidden = false; descubre = 0; zoom = zoomInicial(); foco.z = alto ? 1.4 : 0;
  ORDEN.forEach((id, i) => { obj[id].k = 0; obj[id].esp = 0.55 + i * 0.2; });
  luego(quieto ? 0 : 0.48, () => tiraMonedas(64)); coloca();
  luego(quieto ? 0 : 2.9, () => { if (zona) return; $("etiquetas").className = ""; if (SITIOS[inicio]) return entra(inicio); habla(ZONAS.yo.frases); paseo(); });
}

// Esperas medidas en tiempo de la escena: si el equipo va lento, nada se adelanta
const citas = []; const luego = (s, f) => citas.push({ t: T + s, f });

// ---------- Vuelo desde el cofre: arco y dos botes ----------
function vuelo(o, g, dt) {
  if (o.k < 0) { g.visible = false; return 0; }
  if (o.k >= 1) return 1;
  if ((o.esp -= dt) > 0) { g.visible = false; return 0; }
  if (quieto) { o.k = 1; g.visible = true; g.position.copy(o.sitio); return 1; }
  if (!o.k) FX.pop();
  const a = o.k; o.k = Math.min(1, o.k + dt / 1.35); g.visible = true; const k = o.k, f = lim(k / 0.6, 0, 1);
  g.position.lerpVectors(V(0, 1.5, 0), o.sitio, f);
  g.position.y = k < 0.6 ? 1.5 * (1 - f) + 4 * f * (1 - f) * 3.4 : k < 0.84 ? 4 * ((k - 0.6) / 0.24) * (1 - (k - 0.6) / 0.24) * 0.65 : 4 * ((k - 0.84) / 0.16) * (1 - (k - 0.84) / 0.16) * 0.16;
  if (a < 0.6 && k >= 0.6) { FX.bote(); o.golpe = T; POLVO.userData.levanta(o.sitio, 0.9); }
  g.rotation.y = (1 - f) * -5; g.rotation.x = Math.sin(f * Math.PI) * 0.5;
  return 0.15 + 0.85 * Math.min(1, f * 1.5);
}

// La cámara arranca y frena suave, como sobre un raíl
const velO = V(0, 0, 0), velM = V(0, 0, 0);
function amortigua(p, a, v, w, dt) { const e = Math.exp(-w * dt); for (const k of ["x", "y", "z"]) { const j = p[k] - a[k], q = (v[k] + j * w) * dt; v[k] = (v[k] - q * w) * e; p[k] = a[k] + (j + q) * e; } }

// ---------- Bucle ----------
const PV = V(0, 0, 0), aPant = (v) => { PV.copy(v).project(cam); return [((PV.x + 1) / 2) * innerWidth, ((1 - PV.y) / 2) * innerHeight]; };
let noche01 = 0, cuadros = 0, lento = 0.016, tapa = 0, tapaV = 0, tp = performance.now(), T = 0;
function cuadro(ahora) {
  const dt = Math.min(0.05, (ahora - tp) / 1000); tp = ahora; T += dt;
  for (let i = citas.length - 1; i >= 0; i--) if (T >= citas[i].t) citas.splice(i, 1)[0].f();
  // Tapa con muelle; cerrada, el cofre tiembla de ganas
  const meta = abierto ? -1.95 : 0;
  if (quieto) tapa = meta; else { tapaV += ((meta - tapa) * 60 - tapaV * 8) * dt; tapa += tapaV * dt; }
  const c = obj.cofre, tiembla = !abierto && !quieto && T % 2.6 < 0.55 ? Math.sin(T * 48) : 0;
  c.m.userData.tapa.rotation.x = Math.min(0, tapa - Math.abs(tiembla) * 0.07); c.m.rotation.z = tiembla * 0.018; brillo.intensity = c.g.visible ? Math.abs(tapa) * (1.3 + (quieto ? 0 : 0.14 * Math.sin(T * 7.3) * Math.sin(T * 3.1))) + Math.abs(tiembla) * 3 : 0;
  for (const id in obj) {
    const o = obj[id]; let s = vuelo(o, o.g, dt);
    if (id === "cofre" || o.k >= 1) {
      s = 1; o.vis = quieto ? o.quiere : acerca(o.vis || 0.001, o.quiere, 9, dt); if (o.k >= 1 && !o.ya) { o.ya = true; o.vis = 1; o.g.position.copy(o.sitio); }
      o.g.position.lerp(o.sitio, quieto ? 1 : 1 - Math.exp(-8 * dt)); o.g.position.y = 0; o.g.rotation.set(0, 0, 0); o.g.visible = o.vis > 0.02; s = o.vis;
      if (zona === id && !quieto && (id === "argentina" || id === "catalunya")) o.g.rotation.y = Math.sin(T * 0.8) * 0.14;
    }
    o.g.scale.setScalar(Math.max(0.001, s));
    // Al caer se aplasta un poco y recupera la forma
    if (o.golpe && T - o.golpe < 1.2) { const h = T - o.golpe, q = 0.22 * Math.exp(-5 * h) * Math.cos(h * 17); o.g.scale.y *= 1 - q; o.g.scale.x *= 1 + q * 0.5; o.g.scale.z *= 1 + q * 0.5; }
  }
  const tp2 = obj.trayectoria.m.userData.tapa; tp2.rotation.x = acerca(tp2.rotation.x, -0.22, quieto ? 99 : 3.2, dt);
  if (fotos.trayectoria) fotos.trayectoria.g.children.forEach((p, i) => p.scale.setScalar(acerca(p.scale.x, zona === "trayectoria" && fraseN && (fraseN > 1 ? 1 : 0) === i ? 1.14 : 1, 8, dt)));
  for (const id in obj) if (DEF[id].g) obj[id].m.rotation.y = acerca(obj[id].m.rotation.y, zona === id ? 0 : DEF[id].g, 6, dt);
  if (!quieto) for (const id in obj) { const u = obj[id].m.userData; if (u.anima && obj[id].g.visible && (!zona || zona === id)) u.anima(T, zona === id, zona === id ? fraseN : 0); }
  const inc = obj.telefono.m.userData.inc; inc.rotation.x = acerca(inc.rotation.x, zona === "telefono" ? -0.12 : -0.72, quieto ? 99 : 7, dt);
  for (const k in fotos) { const f = fotos[k]; f.vis = quieto ? f.quiere : acerca(f.vis, f.quiere, 8, dt); f.g.visible = f.vis > 0.02; f.g.scale.setScalar(Math.max(0.001, f.vis)); }
  if (!quieto) paisaje.userData.anima(T);
  fauna.visible = abierto && descubre < 0; if (fauna.visible) fauna.userData.anima(quieto ? 3 : T, !!zona);
  // Círculo de luz que va descubriendo la isla
  if (descubre >= 0) { descubre += dt; const k = quieto ? 9 : Math.max(0, descubre - 0.35); esc.fog.near = 4.4 + k * k * 5.5; paisaje.userData.halo.opacity = Math.max(0, Math.min(1, (esc.fog.near - 12) / 8)); if (esc.fog.near > 95) { descubre = -1; esc.fog.near = 1e4; esc.fog.far = 0; esc.background = tc; rejilla.visible = false; paisaje.userData.halo.opacity = 1; } }
  if (!CINE.visible && obj.proyectos.k >= 1) { CINE.visible = true; CINE.scale.setScalar(0.01); } if (CINE.visible) CINE.scale.setScalar(quieto ? 1 : acerca(CINE.scale.x, 1, 6, dt));
  CINE.userData.anima(T, dt, zona === "proyectos", quieto);
  const nt = modoNoche ? 1 : 0; sol.intensity = acerca(sol.intensity, (zona === "proyectos" ? 0.42 : 1) * (1 - 0.82 * nt), 3, dt); amb.intensity = acerca(amb.intensity, (zona === "proyectos" ? 0.8 : 1) * (1 - 0.45 * nt), 3, dt);
  if (descubre < 0) { esc.background = modoNoche ? NOCHE : tc; paisaje.userData.halo.opacity = modoNoche ? 1 : 0.75; }
  POLVO.userData.anima(dt); pasea(dt); mueveLetras(dt); dt_habla(dt); mueveMonedas(dt);
  // Cámara
  const kc = quieto ? 99 : pul && pul.m ? 16 : 4.2; arco += dt; giro.y = acerca(giro.y, giro.ty + (quieto ? 0 : giro.py * 0.07), 7, dt); giro.x = acerca(giro.x, giro.tx + (quieto ? 0 : giro.px * -0.03), 7, dt);
  amortigua(vista.ojo, vista.ojo2, velO, kc * 1.5, dt); amortigua(vista.mira, vista.mira2, velM, kc * 1.5, dt); vista.off = acerca(vista.off, vista.off2, kc, dt);
  const e = new THREE.Spherical().setFromVector3(PV.copy(vista.ojo).sub(vista.mira)); e.theta += giro.y + (quieto ? 0 : Math.sin(T * 0.23) * 0.012); e.phi = lim(e.phi + giro.x, 0.25, 1.42);
  cam.position.setFromSpherical(e).add(vista.mira); if (!quieto && arco < 1.1) cam.position.y += Math.sin((arco / 1.1) * Math.PI) * 2.2; cam.lookAt(vista.mira);
  // Subimos o bajamos la imagen para dejar sitio al diálogo
  cam.setViewOffset(innerWidth, innerHeight, 0, vista.off, innerWidth, innerHeight); cam.updateMatrixWorld();
  cuadros++; R.shadowMap.needsUpdate = cuadros % (descubre >= 0 || zona || T < 3 || monedas.p.some((q) => !q.fin) ? (zona && arco > 2 ? 4 : 2) : 4) === 0;
  // Si el equipo va justo, baja la nitidez en vez de ir a tirones
  lento = acerca(lento, dt, 1, dt); if (nitidez > 1 && cuadros > 240 && lento > 0.03) { nitidez = 1; R.setPixelRatio(1); }
  if (nitidez === 1 && lento > 0.034 && cuadros > 600) IMAGEN.directo();
  noche01 = acerca(noche01, nt, 3, dt); filo.value = 1 - 0.75 * noche01; paisaje.userData.noche(noche01); for (const m of pulidos) m.envMapIntensity = m.userData.env * (1 - 0.7 * noche01);
  IMAGEN.pinta(noche01);
  if (abierto && !zona) for (const id in obj) { const o = obj[id]; if (!o.et) continue; const D = DEF[id], pie = !D.arriba; const [x, y] = aPant(V(o.g.position.x + (D.ex || 0), pie ? 0 : o.g.position.y + D.et, o.g.position.z + (pie ? D.c[2] / 2 + 0.2 : 0))); const m = o.et.offsetWidth / 2, fuera = x < m || x > innerWidth - m || y < 20 || y > innerHeight - 80; o.et.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; o.et.classList.toggle("on", !!o.sobre); o.et.style.visibility = o.k >= 1 && !fuera ? "" : "hidden"; }
  for (const a of $("apps").children) {
    a.hidden = zona !== "telefono"; if (a.hidden) continue;
    const [ix, iy] = Mod.ICONO[a.dataset.id], P = Mod.PANTALLA, q = (dx, dy) => aPant(inc.localToWorld(V(ix * P.w + dx, P.y + iy * P.h + dy, P.z))), [x0, y0] = q(-0.19, 0.22), [x1, y1] = q(0.19, -0.27);
    Object.assign(a.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
  }
  requestAnimationFrame(cuadro);
}

// ---------- Pasear por la isla ----------
const teclas = {}, FLECHA = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
var descubre = -1;
const porPixel = () => (total ? (2 * total.d.length() * zoom * Math.tan((cam.fov * Math.PI) / 360)) / innerHeight : 0), inclina = () => (total ? total.d.y / total.d.length() : 1);
function pasea(dt) {
  if (!abierto || zona) return; const x = (teclas.r ? 1 : 0) - (teclas.l ? 1 : 0), z = (teclas.d ? 1 : 0) - (teclas.u ? 1 : 0); if (!x && !z) return;
  if (zoom > 0.75) zoom = acerca(zoom, 0.7, 3, dt); foco.x += x * 13 * dt; foco.z += z * 13 * dt; cierraSaludo(); paseo();
}
function cierraSaludo() { if (!zona && !$("abajo").hidden) { $("abajo").hidden = true; $("zonas").hidden = false; } }
function acercaA(f, cx, cy) {
  if (!abierto || zona) return; const z = lim(zoom * f, 0.36, 1), k = porPixel() * (1 - z / zoom); foco.x += (cx - innerWidth / 2) * k; foco.z += ((cy - innerHeight / 2) * k) / inclina(); zoom = z; cierraSaludo(); paseo();
}
function mueveLetras(dt) {
  for (const l of letras) { const u = l.userData; u.q = Math.max(0, (u.q || 0) - dt); const m = u.q > 0 ? Math.sign(u.v || u.a || 1) * 1.45 : 0; u.a = acerca(u.a || 0, m, u.q > 0 ? 9 : 4, dt); l.rotation.x = u.a; if (!u.q) u.v = 0; }
}
async function ponNombre() {
  const f = new Font(await (await fetch("fuente.json")).json()), m = new THREE.MeshLambertMaterial({ color: "#fff0ea" }), hechas = []; let x = 0;
  for (const c of "LAUTARO SCHMITT") {
    if (c === " ") { x += 0.55; continue; }
    const g = new TextGeometry(c, { font: f, size: 0.92, height: 0.36, curveSegments: 6, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x; g.translate(-b.min.x - w / 2, 0.03, -0.18);
    const l = new THREE.Mesh(g, m); l.castShadow = l.receiveShadow = true; l.position.set(x + w / 2, 0, 5.7); x += w + 0.12; hechas.push(l); esc.add(l);
  }
  for (const l of hechas) l.position.x -= x / 2; letras = hechas;
}

// ---------- Ratón, dedo y teclado ----------
const ray = new THREE.Raycaster(), L = $("lienzo"); let pul = null;
function bajo(e) {
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam);
  const r = ray.intersectObjects(cajas, false).find((i) => i.object.parent.visible); return r ? r.object.userData.id : null;
}
const dedos = new Map(); let pinza = 0;
const separa = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
L.addEventListener("pointerdown", (e) => {
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); L.setPointerCapture(e.pointerId);
  pul = { x: e.clientX, y: e.clientY, gy: giro.ty, gx: giro.tx, fx: foco.x, fz: foco.z, m: dedos.size > 1 }; if (dedos.size === 2) pinza = separa();
});
L.addEventListener("pointermove", (e) => {
  giro.py = (e.clientX / innerWidth) * 2 - 1; giro.px = (e.clientY / innerHeight) * 2 - 1;
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 2) { const d = separa(), [a, b] = [...dedos.values()]; if (d > 10 && pinza) acercaA(pinza / d, (a.x + b.x) / 2, (a.y + b.y) / 2); pinza = d; return; }
  if (pul) {
    const dx = e.clientX - pul.x, dy = e.clientY - pul.y; if (Math.hypot(dx, dy) > 7) pul.m = true; if (!pul.m) return; L.className = "lleva";
    if (zona || !abierto) { giro.ty = lim(pul.gy - dx * 0.005, -1.1, 1.1); giro.tx = lim(pul.gx - dy * 0.003, -0.5, 0.35); }
    else { const k = porPixel(); foco.x = pul.fx - dx * k; foco.z = pul.fz - (dy * k) / inclina(); cierraSaludo(); paseo(); }
    return;
  }
  const id = bajo(e); for (const k in obj) obj[k].sobre = k === id;
  // Las letras de mi nombre se tumban al pasar por encima
  if (abierto && !zona) { const l = ray.intersectObjects(letras, false)[0]; if (l) { l.object.userData.v = -7; l.object.userData.q = 1.2; } }
});
const suelta = (e) => { dedos.delete(e.pointerId); pinza = 0; const p = pul; pul = null; L.className = ""; if (dedos.size) { const [d] = dedos.values(); pul = { x: d.x, y: d.y, gy: giro.ty, gx: giro.tx, fx: foco.x, fz: foco.z, m: true }; } return p; };
L.addEventListener("pointerup", (e) => { const p = suelta(e); if (!p || p.m) return; const id = bajo(e); if (id) entra(id); });
L.addEventListener("pointercancel", suelta);
L.addEventListener("wheel", (e) => { e.preventDefault(); acercaA(Math.exp(lim(e.deltaY, -120, 120) * 0.0016), e.clientX, e.clientY); }, { passive: false });
$("abrir").onclick = abre; $("volver").onclick = volver; $("antes").onclick = () => entra(vecina(-1)); $("luego").onclick = () => entra(vecina(1)); $("sigue").onclick = sigue;
let modoNoche = false; const NOCHE = new THREE.Color("#161a3a");
$("noche").onclick = () => { modoNoche = !modoNoche; $("noche").textContent = tr(modoNoche ? "Día" : "Noche"); };
$("mapa").onclick = todo;
$("sonido").onclick = () => { const si = $("sonido").getAttribute("aria-pressed") !== "true"; $("sonido").setAttribute("aria-pressed", si); $("sonido").textContent = tr(si ? "Sonido: sí" : "Sonido: no"); silencio(!si); };
// Primer toque: lo cuenta. Segundo toque en el mismo: el enlace sigue su curso y abre GitHub.
$("cine").addEventListener("click", (e) => { const a = e.target.closest("a"); if (a && !(proy && proy.id === a.dataset.id)) { e.preventDefault(); eligeProy(a.dataset.id); } });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") return zona || !$("abajo").hidden ? volver() : todo();
  const f = FLECHA[e.code]; if (!f || e.ctrlKey || e.metaKey || e.altKey || !abierto) return; e.preventDefault();
  if (zona) { if (!e.repeat && (f === "l" || f === "r")) entra(vecina(f === "l" ? -1 : 1)); } else teclas[f] = 1;
});
addEventListener("keyup", (e) => { const f = FLECHA[e.code]; if (f) teclas[f] = 0; }); addEventListener("blur", () => { for (const k in teclas) teclas[k] = 0; });
addEventListener("resize", coloca);

// ---------- Idiomas: español, inglés y catalán ----------
for (const [id, t] of [["mapa", "Ver toda la isla"], ["repo", "Ver repositorio"], ["abrir", "Cargando el cofre…"]]) $(id).dataset.es = t;
document.querySelector("header p").dataset.es = "Desarrollador de aplicaciones y videojuegos";
for (const [q, t] of [["#arriba", "Controles"], ["#zonas", "Zonas de la isla"], ["#idiomas", "Idioma"], ["#cine", "Proyectos"]]) document.querySelector(q).dataset.aria = t;
const NOMBRE = { es: "Español", en: "English", ca: "Català" };
for (const i of IDIOMAS) { const b = document.createElement("button"); b.textContent = i.toUpperCase(); b.lang = i; b.dataset.i = i; b.setAttribute("aria-label", NOMBRE[i]); b.onclick = () => { // en el móvil solo se ve el activo y al tocarlo pasa al siguiente
    ponIdioma(i === idioma() && innerWidth <= 600 ? IDIOMAS[(IDIOMAS.indexOf(i) + 1) % 3] : i); traduce(); }; $("idiomas").append(b); }
function traduce() {
  document.title = tr("El cofre de Lautaro"); for (const e of document.querySelectorAll("[data-es]")) e.textContent = tr(e.dataset.es); for (const e of document.querySelectorAll("[data-aria]")) e.setAttribute("aria-label", tr(e.dataset.aria)); for (const a of $("apps").children) a.setAttribute("aria-label", `${tr("Abrir mi")} ${tr(a.dataset.red)}`);
  $("noche").textContent = tr(modoNoche ? "Día" : "Noche"); $("sonido").textContent = tr($("sonido").getAttribute("aria-pressed") === "true" ? "Sonido: sí" : "Sonido: no");
  for (const b of $("idiomas").children) b.setAttribute("aria-pressed", b.dataset.i === idioma()); rotulos();
  if (!$("abajo").hidden && original.length) { const n = fraseN, t = $("titulo"); frases = original.map(tr); di(n); escribe = frases[n].length; pinta(escribe); t.textContent = tr(proy ? proy.nombre : original === ZONAS.cofre.frases ? ZONAS.cofre.titulo : ZONAS[zona || "yo"].titulo); }
}
ponIdioma(idioma()); traduce();

// Si la dirección trae una zona (#proyectos), se entra en ella al abrir el cofre
const inicio = location.hash.slice(1); ruta("");
await Promise.race([document.fonts.load("40px 'Lilita One'").catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
await ponNombre().catch(() => {}); monta();
coloca(); vista.ojo.copy(vista.ojo2); vista.mira.copy(vista.mira2); vista.off = vista.off2;
$("abrir").disabled = false; $("abrir").dataset.es = "Toca el cofre"; traduce();
requestAnimationFrame(cuadro);
