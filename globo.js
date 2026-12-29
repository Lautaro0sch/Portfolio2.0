// Globo aerostático: vela en forma de gota con gajos abombados, cenefa con mis iniciales, banderines, quemador y cesta de mimbre.
import * as THREE from "three";

const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const pon = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
const lienzo = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), GAJOS = 16;

export function globo() {
  const g = new THREE.Group(), doble = { side: THREE.DoubleSide };
  // Tela: gajos crema y coral, costuras, ondas arriba y abajo y cenefa azul (v = 0 abajo, en el lienzo queda al pie)
  const tela = lienzo(2048, 1024, (c, w, h) => {
    const a = w / GAJOS;
    for (let i = 0; i < GAJOS; i++) { c.fillStyle = i % 2 ? "#fff3dc" : i % 4 ? "#2f8f9d" : "#e2504f"; c.fillRect(i * a, 0, a + 1, h); }
    for (let i = 0; i < GAJOS; i++) { const d = c.createLinearGradient(i * a, 0, (i + 1) * a, 0); d.addColorStop(0, "#3a105030"); d.addColorStop(0.5, "#ffffff26"); d.addColorStop(1, "#3a105030"); c.fillStyle = d; c.fillRect(i * a, 0, a, h); }
    const ondas = (y, s, color) => { c.fillStyle = color; c.fillRect(0, s > 0 ? 0 : y, w, s > 0 ? y : h - y); for (let i = 0; i < GAJOS; i++) { c.beginPath(); c.arc(i * a + a / 2, y, a / 2, 0, Math.PI, s < 0); c.fill(); } };
    ondas(h * 0.13, 1, "#ffc24a"); ondas(h * 0.89, -1, "#ffc24a");
    const y = h * 0.54, al = h * 0.13; c.fillStyle = "#27345c"; c.fillRect(0, y, w, al); c.fillStyle = "#ffc24a"; c.fillRect(0, y - 14, w, 9); c.fillRect(0, y + al + 5, w, 9);
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = "400 92px 'Lilita One', sans-serif";
    for (let i = 0; i < 8; i++) { const x = (i + 0.5) * (w / 8); if (i % 2) { c.fillStyle = "#ffc24a"; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 20 : 46, q = (k * Math.PI) / 5 - Math.PI / 2; c.lineTo(x + Math.cos(q) * r, y + al / 2 + Math.sin(q) * r); } c.fill(); } else { c.fillStyle = "#fff3dc"; c.fillText("LS", x, y + al / 2 + 4); } }
    c.strokeStyle = "#5a1f4a55"; c.lineWidth = 4; for (let i = 0; i <= GAJOS; i++) { c.beginPath(); c.moveTo(i * a, 0); c.lineTo(i * a, h); c.stroke(); }
  });
  const perfil = [[0.34, 0.5], [0.52, 0.72], [0.86, 1.1], [1.16, 1.55], [1.32, 2.05], [1.34, 2.5], [1.2, 2.98], [0.9, 3.34], [0.48, 3.56], [0.001, 3.63]];
  const vela = new THREE.LatheGeometry(new THREE.SplineCurve(perfil.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48), GAJOS * 8), P = vela.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), k = 0.94 + 0.075 * Math.sqrt(Math.abs(Math.sin((Math.atan2(x, z) * GAJOS) / 2))); P.setX(i, x * k); P.setZ(i, z * k); }
  vela.computeVertexNormals();
  pon(g, vela, new THREE.MeshLambertMaterial({ map: tela, emissive: "#ffffff", emissiveMap: tela, emissiveIntensity: 0.14, side: THREE.DoubleSide }));
  pon(g, new THREE.SphereGeometry(0.1, 16, 12), mat("#ffc24a"), 0, 3.64, 0);
  pon(g, new THREE.TorusGeometry(0.335, 0.035, 8, 48), mat("#27345c"), 0, 0.5, 0, Math.PI / 2);
  // Guirnalda de banderines bajo la tripa
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0, -0.2, 0], 3)); tri.computeVertexNormals();
  const N = 28, R = 1.13, flags = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, y = 1.5 - 0.09 * Math.abs(Math.sin(a * 4)); flags.push(pon(g, tri, mat(["#e2504f", "#ffc24a", "#fff3dc", "#2f8f9d"][i % 4], doble), Math.sin(a) * R, y, Math.cos(a) * R, 0, a, 0)); }
  const vuelta = (r, y, onda = 0) => new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return V(Math.sin(a) * r, y - onda * Math.abs(Math.sin(a * 4)), Math.cos(a) * r); }), true);
  const cuerda = mat("#6a4a3a"); pon(g, new THREE.TubeGeometry(vuelta(R, 1.5, 0.09), 128, 0.012, 6, true), cuerda);
  // Cuerdas, quemador y llama
  const hilo = (a, b) => { const d = b.clone().sub(a), m = pon(g, new THREE.CylinderGeometry(0.014, 0.014, d.length(), 6), cuerda); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; hilo(V(Math.sin(a) * 0.33, 0.5, Math.cos(a) * 0.33), V(Math.sin(a) * 0.33, -0.22, Math.cos(a) * 0.33)); }
  pon(g, new THREE.CylinderGeometry(0.1, 0.13, 0.14, 16), mat("#c9c3d6"), 0, 0.1, 0); for (const s of [-1, 1]) pon(g, new THREE.BoxGeometry(0.5, 0.025, 0.025), cuerda, 0, 0.05, 0, 0, (s * Math.PI) / 4, 0);
  const llama = [[0.11, 0.42, new THREE.Color(2.6, 1.1, 0.3)], [0.06, 0.26, new THREE.Color(3, 2.4, 1)]].map(([r, h, color]) => { const m = pon(g, new THREE.ConeGeometry(r, h, 14).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), 0, 0.17, 0); m.castShadow = false; return m; });
  // Cesta de mimbre trenzado con borde de cuero y sacos de lastre
  const mimbre = lienzo(512, 256, (c, w, h) => { c.fillStyle = "#8a5228"; c.fillRect(0, 0, w, h); for (let y = 0; y < 10; y++) for (let x = 0; x < 24; x++) { c.fillStyle = (x + y) % 2 ? "#c98a4a" : "#a86c35"; c.beginPath(); c.roundRect((x * w) / 24 + 1, (y * h) / 10 + 3, w / 24 - 2, h / 10 - 5, 7); c.fill(); } });
  pon(g, new THREE.CylinderGeometry(0.42, 0.34, 0.5, 28), new THREE.MeshLambertMaterial({ map: mimbre }), 0, -0.48, 0);
  for (const [r, y, gr] of [[0.425, -0.23, 0.045], [0.345, -0.72, 0.035]]) pon(g, new THREE.TorusGeometry(r, gr, 10, 40), mat("#5a3420"), 0, y, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.8, x = Math.sin(a) * 0.45, z = Math.cos(a) * 0.45; hilo(V(x * 0.94, -0.23, z * 0.94), V(x, -0.45, z)); pon(g, new THREE.SphereGeometry(0.095, 12, 10), mat("#e8cf9c"), x, -0.53, z).scale.set(1, 1.25, 1); }
  g.userData.anima = (t) => { llama.forEach((m, i) => m.scale.set(1, 0.75 + 0.35 * Math.abs(Math.sin(t * 11 + i * 2) * Math.sin(t * 3.1)), 1)); flags.forEach((f, i) => (f.rotation.x = -0.25 + Math.sin(t * 4 + i) * 0.22)); };
  return g;
}
