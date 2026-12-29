// Lo que se mueve sobre la isla: un avión de Argentina a Catalunya, pájaros, mariposas, un globo, veleros y peces.
import * as THREE from "three";
import { vuelo } from "./avion.js";
import { globo } from "./globo.js";

const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const pon = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const grupo = (p) => { const g = new THREE.Group(); p.add(g); return g; };
// Ala triangular que nace en el cuerpo y se abre hacia +x o −x
const ala = (s, largo, ancho) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, ancho / 2, 0, 0, -ancho / 2, s * largo, 0, -ancho * 0.35], 3)); q.computeVertexNormals(); return q; };

export function vida(SITIOS) {
  const g = new THREE.Group(), blanco = mat("#fff6ee"), rojo = mat("#e2504f"), doble = { side: THREE.DoubleSide };

  // Avión: de donde nací a donde vivo, cruzando la isla por delante
  const [ax, az] = SITIOS.argentina, [cx, cz] = SITIOS.catalunya, p = (x, y, z) => new THREE.Vector3(x, y, z);
  const viaje = vuelo(new THREE.CatmullRomCurve3([p(ax, 4.8, az), p(-9, 6, 3.6), p(-3, 7.2, 6), p(4, 7.6, 4.6), p(8.6, 7.2, -1.5), p(cx + 1, 5.2, cz)], false, "centripetal")); g.add(viaje);

  // Bandada
  // Aviones de papel: dos alas en V plegadas, con su pliegue y un giro suave
  const papel = mat("#fbfbff", { side: THREE.DoubleSide }), pliegue = mat("#c9d3e6", { side: THREE.DoubleSide });
  const aves = Array.from({ length: 7 }, (_, i) => {
    const a = grupo(g), ap = grupo(a);
    for (const s of [-1, 1]) { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.5, s * 0.42, 0.1, -0.3, 0, 0.02, -0.12], 3)); q.computeVertexNormals(); pon(ap, q, papel, 0, 0, 0, 0, 0, s * 0.08); }
    pon(ap, new THREE.BoxGeometry(0.02, 0.01, 0.62), pliegue, 0, 0.004, 0);
    a.userData = { i };
    return a;
  });

  // Mariposas sobre la hierba
  const maris = [[-9, -5], [-5, 3], [6, 4], [9, -4], [-3, 9], [4, -7], [-12, 4], [12, 6], [2, 8], [-7, -7]].map(([x, z], i) => {
    const m = grupo(g), c = mat(["#ffd23f", "#5fd0e8", "#ff8ac0", "#b58cf0", "#ffffff"][i % 5], doble);
    const alas = [-1, 1].map((s) => { const h = grupo(m); pon(h, new THREE.CircleGeometry(0.15, 10), c, s * 0.14, 0, 0.04, -Math.PI / 2); pon(h, new THREE.CircleGeometry(0.1, 10), c, s * 0.1, 0, -0.14, -Math.PI / 2); h.userData.s = s; return h; });
    pon(m, new THREE.CapsuleGeometry(0.022, 0.2, 4, 8), mat("#3a2a3a"), 0, 0, -0.03, Math.PI / 2); m.userData = { x, z, i, alas }; return m;
  });

  // Globo aerostático dando la vuelta a la isla
  const aire = globo(); aire.scale.setScalar(1.05); g.add(aire);

  // Peces en el mar
  const peces = [[-21, 6], [20, 11], [-8, 22], [17, -15]].map(([x, z], i) => { const p = grupo(g), c = mat("#ffb03b"); pon(p, new THREE.SphereGeometry(0.28, 14, 10), c).scale.set(0.55, 0.8, 1.5); pon(p, new THREE.ConeGeometry(0.22, 0.36, 3), c, 0, 0, -0.52, Math.PI / 2); p.userData = { x, z, i }; return p; });

  g.userData.anima = (t, enZona) => {
    viaje.userData.anima(t, enZona);
    aves.forEach((a) => { const { i } = a.userData, q = t * 0.22 - i * 0.07 - (i % 2) * 0.03, r = 12 + (i % 3) * 0.9; a.position.set(Math.cos(q) * r, 6.4 + Math.sin(t * 0.6 + i * 0.9) * 0.7, Math.sin(q) * r * 0.8); a.rotation.set(-Math.cos(t * 0.6 + i * 0.9) * 0.24, Math.atan2(-Math.sin(q), Math.cos(q) * 0.8), 0.34 + Math.sin(t * 0.9 + i * 1.7) * 0.16, "YXZ"); });
    maris.forEach((m) => { const { x, z, i, alas } = m.userData, q = t * 0.6 + i * 1.9; m.position.set(x + Math.sin(q) * 1.3 + Math.sin(q * 2.7) * 0.4, 1 + Math.sin(t * 2.2 + i) * 0.35, z + Math.cos(q * 0.8) * 1.3); m.rotation.y = q; alas.forEach((h) => (h.rotation.z = h.userData.s * (0.25 + Math.sin(t * 13 + i) * 0.85))); });
    const q = t * 0.045 + 2.6; aire.position.set(Math.cos(q) * 17, 5 + Math.sin(t * 0.7) * 0.45, Math.sin(q) * 13.5); aire.rotation.set(Math.sin(t * 0.6) * 0.035, t * 0.1, Math.sin(t * 0.8) * 0.035); aire.userData.anima(t);
    peces.forEach((p) => { const { x, z, i } = p.userData, f = ((t + i * 1.7) % 4.5) / 1.1; p.visible = f < 1; p.position.set(x, -0.7 + Math.sin(f * Math.PI) * 1.5, z + (f - 0.5) * 2); p.rotation.x = (f - 0.5) * 2.2; });
  };
  return g;
}
