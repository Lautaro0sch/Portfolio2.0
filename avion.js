// Avión de línea: fuselaje con ventanillas, alas en flecha, motores que giran, luces de posición, estela doble y sombra en el suelo.
import * as THREE from "three";

const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const pon = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
const lienzo = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const forma = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
// Perfil plano (x, z) con un poco de grosor
const plancha = (pts, grosor) => new THREE.ExtrudeGeometry(forma(pts), { depth: grosor, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(Math.PI / 2);

export function avion() {
  const g = new THREE.Group(), doble = { side: THREE.DoubleSide }, gris = mat("#c7cfdb", doble), celeste = mat("#4fa3e0", doble), osc = mat("#2a3040");
  // Fuselaje: u rodea el tubo (0,5 = arriba) y v va de la cola al morro
  const N = 60, pts = Array.from({ length: N + 1 }, (_, i) => { const k = i / N, r = k < 0.3 ? 0.2 * Math.pow(k / 0.3, 0.62) : k > 0.86 ? 0.2 * Math.sqrt(Math.max(0, 1 - ((k - 0.86) / 0.14) ** 2)) : 0.2; return new THREE.Vector2(Math.max(0.0005, r), k * 2.7 - 1.35); });
  const piel = lienzo(1024, 2048, (c, w, h) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = "#c3cddb"; c.fillRect(0, 0, w * 0.13, h); c.fillRect(w * 0.87, 0, w * 0.13, h);
    c.fillStyle = "#4fa3e0"; c.fillRect(w * 0.19, 0, w * 0.035, h); c.fillRect(w * 0.775, 0, w * 0.035, h); c.fillStyle = "#ffc93c"; c.fillRect(w * 0.23, 0, w * 0.01, h); c.fillRect(w * 0.76, 0, w * 0.01, h);
    c.fillStyle = "#4fa3e0"; c.beginPath(); c.moveTo(0, h); c.lineTo(w, h); c.lineTo(w, h * 0.86); c.lineTo(w / 2, h * 0.7); c.lineTo(0, h * 0.86); c.fill();
    c.fillStyle = "#26334d"; for (const x of [0.285, 0.715]) for (let y = 0.2; y < 0.74; y += 0.0195) { c.beginPath(); c.roundRect(w * x - 13, h * y, 26, 19, 8); c.fill(); }
    c.strokeStyle = "#8c98ab"; c.lineWidth = 4; for (const x of [0.255, 0.68]) for (const y of [0.165, 0.72]) c.strokeRect(w * x, h * y, w * 0.065, 34);
    c.fillStyle = "#1d2740"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w * 0.5 + s * 6, h * 0.052); c.lineTo(w * 0.5 + s * 110, h * 0.056); c.lineTo(w * 0.5 + s * 150, h * 0.078); c.lineTo(w * 0.5 + s * 6, h * 0.074); c.fill(); }
    c.fillStyle = "#1f4f86"; c.font = "400 74px 'Lilita One', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    for (const [x, a] of [[0.36, 1], [0.64, -1]]) { c.save(); c.translate(w * x, h * 0.36); c.rotate((a * Math.PI) / 2); c.fillText("LAUTARO AIR", 0, 0); c.restore(); }
  });
  pon(g, new THREE.LatheGeometry(pts, 36).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ map: piel, emissive: "#ffffff", emissiveMap: piel, emissiveIntensity: 0.12 }));
  const helices = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(0, -0.09, 0.05); a.scale.x = s; a.rotation.z = s * 0.09; g.add(a);
    pon(a, plancha([[0.05, 0.42], [0.45, 0.16], [1.5, -0.42], [1.5, -0.58], [0.5, -0.24], [0.05, -0.24]], 0.03), gris);
    pon(a, plancha([[0.08, -0.25], [0.5, -0.25], [1.1, -0.44], [1.1, -0.48], [0.5, -0.31], [0.08, -0.31]], 0.012), mat("#9aa6b8", doble), 0, 0.004, 0);
    pon(a, new THREE.ExtrudeGeometry(forma([[0.42, 0], [0.58, 0], [0.66, 0.2], [0.6, 0.2]]), { depth: 0.018, bevelEnabled: false }).rotateY(Math.PI / 2), celeste, 1.5, 0, 0);
    // Motor
    const m = new THREE.Group(); m.position.set(0.56, -0.13, 0.16); a.add(m);
    pon(m, new THREE.LatheGeometry([[0.055, -0.2], [0.085, -0.12], [0.108, 0.05], [0.112, 0.16], [0.1, 0.19], [0.088, 0.17], [0.085, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 26).rotateX(Math.PI / 2), mat("#ffffff", doble));
    pon(m, new THREE.TorusGeometry(0.1, 0.013, 10, 28), mat("#dfe5ee"), 0, 0, 0.18); pon(m, new THREE.CircleGeometry(0.09, 24), osc, 0, 0, 0.11);
    const h = new THREE.Group(); h.position.z = 0.125; m.add(h); for (let i = 0; i < 10; i++) { const p = pon(h, new THREE.PlaneGeometry(0.016, 0.075), mat("#8b96a8", doble), Math.sin(i * 0.628) * 0.045, Math.cos(i * 0.628) * 0.045, 0, 0, 0.5, 0); p.rotation.z = -i * 0.628; } pon(h, new THREE.ConeGeometry(0.022, 0.05, 14), mat("#ffffff"), 0, 0, 0.02, Math.PI / 2); helices.push(h);
    pon(m, new THREE.BoxGeometry(0.025, 0.09, 0.22), gris, 0, 0.12, -0.03);
    const c = new THREE.Group(); c.position.set(0, 0.06, -1.05); c.scale.x = s; c.rotation.z = s * 0.1; g.add(c); pon(c, plancha([[0.03, 0.16], [0.52, -0.14], [0.52, -0.24], [0.03, -0.12]], 0.02), gris);
  }
  // Deriva con el sol
  pon(g, new THREE.ExtrudeGeometry(forma([[0.68, 0.14], [0.98, 0.3], [1.22, 0.72], [1.4, 0.72], [1.26, 0.1]]), { depth: 0.028, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }).translate(0, 0, -0.014).rotateY(Math.PI / 2), celeste);
  for (const s of [-1, 1]) pon(g, new THREE.CircleGeometry(0.095, 26), new THREE.MeshBasicMaterial({ color: "#ffc93c", side: THREE.DoubleSide }), s * 0.027, 0.42, -1.14, 0, Math.PI / 2, 0);
  const luz = (color, x, y, z) => pon(g, new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color }), x, y, z);
  luz("#ff3b3b", 1.5, 0.05, -0.42); luz("#3bff7a", -1.5, 0.05, -0.42); const faro = luz("#ff5a4a", 0, 0.215, 0.1), flash = luz("#ffffff", 0, 0.03, -1.37);
  g.userData.anima = (t) => { helices.forEach((h) => (h.rotation.z = t * 26)); faro.visible = t % 1.2 < 0.12; flash.visible = t % 1.2 > 0.6 && t % 1.2 < 0.7; };
  return g;
}

// Vuelo completo por la ruta dada
export function vuelo(ruta) {
  const g = new THREE.Group(), nave = avion(); g.add(nave);
  const nube = lienzo(64, 64, (c) => { const d = c.createRadialGradient(32, 32, 1, 32, 32, 31); d.addColorStop(0, "#fffffff0"); d.addColorStop(0.5, "#ffffff80"); d.addColorStop(1, "#ffffff00"); c.fillStyle = d; c.fillRect(0, 0, 64, 64); });
  const N = 64, estela = Array.from({ length: N * 2 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nube, color: "#fff3e8", transparent: true, depthWrite: false, fog: false })); s.userData = { k: Math.floor(i / 2) + 1, s: i % 2 ? 1 : -1 }; g.add(s); return s; });
  const negro = new THREE.MeshBasicMaterial({ color: "#3a1f4a", transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), sombra = new THREE.Mesh(new THREE.ShapeGeometry(forma([[0, 1.35], [0.17, 1.05], [0.19, 0.45], [1.5, -0.35], [1.5, -0.52], [0.19, -0.2], [0.12, -0.9], [0.5, -1.15], [0.5, -1.28], [0, -1.2], [-0.5, -1.28], [-0.5, -1.15], [-0.12, -0.9], [-0.19, -0.2], [-1.5, -0.52], [-1.5, -0.35], [-0.19, 0.45], [-0.17, 1.05]])).rotateX(Math.PI / 2), negro); g.add(sombra);
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), L = new THREE.Vector3(); let vira = 0;
  // ciclo: 1 vuelta de vuelo + un rato para que la estela se deshaga
  g.userData.anima = (t, tapado) => {
    g.visible = !tapado; if (tapado) return; const k = (t * 0.055) % 1.35, u = Math.min(1, k), e = Math.min(1, u * 9, (1 - u) * 9);
    nave.visible = sombra.visible = k < 1; ruta.getPointAt(u, P); ruta.getTangentAt(Math.min(0.999, u), T1); ruta.getTangentAt(Math.min(0.999, u + 0.04), T2);
    nave.position.copy(P); nave.position.y += Math.sin(t * 1.7) * 0.05; Q.copy(P).add(T1); nave.up.set(0, 1, 0); nave.lookAt(Q); let giro = Math.atan2(T2.x, T2.z) - Math.atan2(T1.x, T1.z); giro = Math.atan2(Math.sin(giro), Math.cos(giro)); vira += (Math.max(-0.75, Math.min(0.75, giro * 2.6)) - vira) * 0.04; nave.rotateZ(-vira); nave.scale.setScalar(Math.max(0.01, e) * 0.95); nave.userData.anima(t);
    // La sombra cae hacia el lado contrario al sol
    sombra.position.set(P.x - P.y * 0.75, 0.1, P.z - P.y * 0.67); sombra.rotation.y = Math.atan2(T1.x, T1.z); sombra.scale.setScalar(Math.max(0.01, e) * 0.95);
    estela.forEach((s) => { const { k: n, s: lado } = s.userData, v = k - n * 0.0062 - 0.035; s.visible = v > 0.02 && v < 0.98; if (!s.visible) return; ruta.getPointAt(v, s.position); ruta.getTangentAt(v, L); const edad = n / N, a = 0.5 + edad * 0.12; s.position.x += L.z * lado * a; s.position.z -= L.x * lado * a; s.position.y += -0.16 + Math.sin(n * 0.6) * 0.03 * edad; s.scale.setScalar(0.16 + edad * 0.62); s.material.opacity = 0.62 * (1 - edad) ** 1.3 * (k > 1.05 ? Math.max(0, 1 - (k - 1.05) * 4) : 1); });
  };
  return g;
}
