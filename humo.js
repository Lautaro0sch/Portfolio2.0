// Humo, nubes y polvo: volutas de ruido que suben, se retuercen y se deshacen, en vez de bolas.
import * as THREE from "three";

export const RELOJ = { value: 0 }, NOCHE01 = { value: 0 };
const RUIDO = `
float az(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ru(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }`;

// Columna de vapor: siempre mira a la cámara, pero se mantiene de pie
export function vapor(ancho = 1.1, alto = 1.7, fuerza = 0.6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: RELOJ, uF: { value: fuerza }, uT: { value: new THREE.Vector2(ancho, alto) } },
    vertexShader: "uniform vec2 uT; varying vec2 u; void main(){ u = uv; float e = length(modelMatrix[1].xyz); vec4 p = modelViewMatrix * vec4(0.0, position.y * uT.y, 0.0, 1.0); p.x += position.x * uT.x * e; gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform float t, uF; varying vec2 u; ${RUIDO}
    void main(){
      float y = u.y, x = (u.x - 0.5) * 2.0;
      vec2 q = vec2(x * 1.3, y * 2.2 - t * 0.42);
      float w = fbm(q * 1.4 + 3.0) - 0.48; x += w * 1.5 * y + sin(y * 5.0 - t * 1.1) * 0.13 * y;    // cuanto más alto, más se retuerce
      float an = mix(0.2, 0.72, pow(y, 0.8)), cuerpo = 1.0 - smoothstep(an * 0.15, an, abs(x));
      float hilos = 1.0 - abs(fbm(vec2(x * 2.6, y * 1.7 - t * 0.5) + w * 2.2) * 2.0 - 0.95) * 2.4, masa = fbm(vec2(x * 1.8 + 9.0, y * 2.6 - t * 0.6));
      float d = cuerpo * (max(hilos, 0.0) * 0.65 + smoothstep(0.32, 0.75, masa) * 0.6) * smoothstep(0.0, 0.12, y) * pow(1.0 - y, 1.25);
      gl_FragColor = vec4(mix(vec3(0.80, 0.68, 0.80), vec3(1.0, 0.95, 0.9), clamp(d * 1.6, 0.0, 1.0)), clamp(d * uF * 1.7, 0.0, 0.85));
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}

// Nube con volumen: el sol le da por arriba y la panza queda en sombra
export function nubeSuave(semilla) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.8), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: RELOJ, uN: NOCHE01, uS: { value: semilla } },
    vertexShader: "varying vec2 u; void main(){ u = position.xy; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform float t, uN, uS; varying vec2 u; ${RUIDO}
    float forma(vec2 p){
      float d = 0.0; for (int i = 0; i < 5; i++) { float k = float(i) - 2.0, r = 1.25 - 0.17 * k * k + 0.35 * (az(vec2(uS, k)) - 0.5); d += exp(-dot(p - vec2(k * 1.15, r * 0.35 - 0.55), p - vec2(k * 1.15, r * 0.35 - 0.55)) / (r * r * 0.55)); }
      return d + (fbm(p * 1.15 + uS * 13.0 + t * 0.018) - 0.5) * 1.7 + (fbm(p * 3.4 - uS * 5.0 - t * 0.03) - 0.5) * 0.55 - smoothstep(-0.45, -1.35, p.y) * 1.3;
    }
    void main(){
      float d = forma(u), a = smoothstep(0.42, 1.05, d) * (1.0 - smoothstep(3.3, 4.1, abs(u.x))) * (1.0 - smoothstep(1.7, 2.3, abs(u.y))); if (a < 0.004) discard;
      float luz = clamp(0.5 + (d - forma(u + vec2(0.28, 0.42))) * 0.75 + u.y * 0.16, 0.0, 1.0);
      vec3 c = mix(vec3(0.42, 0.22, 0.52), vec3(0.98, 0.55, 0.5), smoothstep(0.05, 0.55, luz)); c = mix(c, vec3(1.0, 0.86, 0.72), smoothstep(0.5, 1.0, luz));
      c = mix(c, vec3(0.05, 0.06, 0.15) + luz * vec3(0.10, 0.12, 0.2), uN); gl_FragColor = vec4(c, a * 0.93);
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; return m;
}

// Polvareda que levanta algo pesado al caer
export function polvareda() {
  const g = new THREE.Group(), N = 48, c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 34, q = 10 + Math.random() * 18, X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, d = x.createRadialGradient(X, Y, 0, X, Y, q); d.addColorStop(0, "rgba(255,255,255,.16)"); d.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = d; x.fillRect(0, 0, 128, 128); }
  const map = new THREE.CanvasTexture(c), L = Array.from({ length: N }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: "#e9b48c", transparent: true, depthWrite: false, fog: false, opacity: 0 })); s.visible = false; s.userData = { k: 1 }; g.add(s); return s; }); let n = 0;
  g.userData.levanta = (p, r) => { for (let i = 0; i < 9; i++) { const s = L[n++ % N], a = (i / 9) * 6.28 + Math.random() * 0.6; Object.assign(s.userData, { k: 0, x: p.x, z: p.z, a, r, v: 0.8 + Math.random() * 0.8, e: 0.7 + Math.random() * 0.6 }); s.material.rotation = a; s.visible = true; } };
  g.userData.anima = (dt) => { for (const s of L) { const u = s.userData; if (u.k >= 1) { s.visible = false; continue; } u.k += dt / 1.3; const f = 1 - (1 - u.k) ** 3, r = u.r + f * u.v; s.position.set(u.x + Math.cos(u.a) * r, 0.18 + f * 0.4, u.z + Math.sin(u.a) * r); s.scale.setScalar(u.e * (0.4 + f * 1.3)); s.material.rotation += dt * 0.5; s.material.opacity = Math.max(0, 0.5 * (1 - u.k) ** 1.5); } };
  return g;
}
