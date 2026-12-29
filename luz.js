// Acabado de la imagen: reflejos del atardecer para los metales, resplandor de lo que brilla y ajuste final del color.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

// Sombras como las del sol: nítidas donde algo toca el suelo y cada vez más suaves al alejarse
{
  const C = THREE.ShaderChunk, a = "float getShadow(", b = "#if defined( SHADOWMAP_TYPE_PCF )";
  if (C.shadowmap_pars_fragment.includes(a) && C.shadowmap_pars_fragment.includes(b)) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(a, `
  vec2 disco(int i, int n, float g){ float r = sqrt((float(i) + 0.5) / float(n)), k = float(i) * 2.39996 + g; return vec2(cos(k), sin(k)) * r; }
  float sombraSol(sampler2D m, vec3 c){
    float g = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0, n = 0.0;
    for (int i = 0; i < 8; i++) { float z = unpackRGBAToDepth(texture2D(m, c.xy + disco(i, 8, g) * 0.0036)); if (z < c.z - 0.0026) { s += z; n += 1.0; } }
    float r = clamp(n > 0.0 ? (c.z - s / n) * 0.07 : 0.0, 0.0004, 0.0052), v = 0.0;
    for (int i = 0; i < 14; i++) v += texture2DCompare(m, c.xy + disco(i, 14, g) * r, c.z - r * 0.7);
    return v / 14.0;
  }
  ` + a).replace(b, "#if defined( SHADOWMAP_TYPE_PCF_SOFT )\n shadow = sombraSol( shadowMap, shadowCoord.xyz );\n #elif defined( SHADOWMAP_TYPE_PCF )");
}

// Oclusión: los huecos y las juntas reciben menos luz. Se calcula a media resolución y se suaviza respetando los bordes
class Rincones extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); const vs = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", P = "uniform sampler2D tZ; uniform mat4 iP; varying vec2 u; vec3 vp(vec2 q){ vec4 p = iP * vec4(vec3(q, texture2D(tZ, q).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }\n";
    const m = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: { tZ: { value: null }, iP: { value: cam.projectionMatrixInverse }, ...uniforms }, vertexShader: vs, fragmentShader: P + fragmentShader, depthTest: false, depthWrite: false });
    this.calc = m({ esc: { value: 1 }, asp: { value: 1 } }, `uniform float esc, asp;
    void main(){
      if (texture2D(tZ, u).x > 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = vp(u), n = normalize(cross(dFdx(p), dFdy(p))); float R = clamp(-p.z * 0.035, 0.22, 1.0), rs = R * esc / -p.z, s = 0.0;
      vec2 c = mod(floor(gl_FragCoord.xy), 4.0); float g = 6.2832 * fract((c.x * 4.0 + c.y) * 0.618);
      for (int i = 0; i < 14; i++) { float k = (float(i) + 0.5) / 14.0, a = g + float(i) * 2.39996; vec3 v = vp(u + vec2(cos(a) / asp, sin(a)) * rs * k) - p; float d = dot(v, v); s += max(0.0, dot(v, n) - 0.012 - 0.0016 * -p.z) / (d + 0.01) * max(0.0, 1.0 - d / (R * R)) * R; }
      gl_FragColor = vec4(vec3(clamp(1.0 - s * 0.3, 0.0, 1.0)), 1.0);
    }`);
    this.une = m({ tC: { value: null }, tA: { value: this.rt.texture }, px: { value: new THREE.Vector2() } }, `uniform sampler2D tC, tA; uniform vec2 px;
    void main(){
      float z = vp(u).z, s = 0.0, w = 0.0; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec2 q = u + (vec2(x, y) - 1.5) * px; float k = 1.0 / (0.02 + abs(vp(q).z - z)); s += texture2D(tA, q).r * k; w += k; }
      vec4 c = texture2D(tC, u); float a = mix(s / w, 1.0, smoothstep(0.85, 1.3, dot(c.rgb, vec3(0.3, 0.6, 0.1)))); gl_FragColor = vec4(c.rgb * mix(vec3(0.34, 0.2, 0.32), vec3(1.0), a), c.a);
    }`);
    this.q = new FullScreenQuad(this.calc);
  }
  setSize(w, h) { this.rt.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.une.uniforms.px.value.set(1 / Math.ceil(w / 2), 1 / Math.ceil(h / 2)); this.calc.uniforms.asp.value = w / h; }
  render(R, escribe, lee) {
    this.calc.uniforms.tZ.value = this.une.uniforms.tZ.value = lee.depthTexture; this.une.uniforms.tC.value = lee.texture; this.calc.uniforms.esc.value = this.cam.projectionMatrix.elements[5] / 2;
    this.q.material = this.calc; R.setRenderTarget(this.rt); this.q.render(R); this.q.material = this.une; R.setRenderTarget(this.renderToScreen ? null : escribe); this.q.render(R);
  }
}

// Cielo con sol y nubes que solo se ve reflejado
export function entorno(R) {
  const s = new THREE.Scene(), cielo = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 v; void main(){ float h = v.y; vec3 c = mix(vec3(1.0,0.55,0.28), vec3(0.75,0.3,0.45), smoothstep(0.0,0.45,h)); c = mix(c, vec3(0.3,0.22,0.6), smoothstep(0.35,1.0,h)); c = mix(vec3(0.42,0.2,0.16), c, smoothstep(-0.12,0.04,h)); float s = max(0.0, dot(v, normalize(vec3(9.0,12.0,8.0)))); c += vec3(1.0,0.78,0.45) * (pow(s, 60.0) * 14.0 + pow(s, 6.0) * 0.9); gl_FragColor = vec4(c, 1.0); }" })); s.add(cielo);
  for (const [x, y, z, w, h] of [[-9, 6, 6, 5, 9], [2, 9, 9, 9, 3]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 2.4), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); }
  const g = new THREE.PMREMGenerator(R), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}

const FINAL = {
  uniforms: { tDiffuse: { value: null }, uNoche: { value: 0 } },
  vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uNoche; varying vec2 u;
  void main(){
    vec3 c = max(texture2D(tDiffuse, u).rgb, 0.0);
    c = mix(c, 1.0 - 0.28 * exp(-(c - 0.72) / 0.28), step(0.72, c));       // las luces altas se doblan en vez de cortarse
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.1), 0.0);
    c = mix(c, c * vec3(0.93, 0.95, 1.14), (1.0 - smoothstep(0.0, 0.35, l)) * 0.55);   // sombras un poco moradas
    vec2 d = u - 0.5; c *= 1.0 - smoothstep(0.22, 0.95, dot(d, d) * 2.0) * (0.42 + 0.2 * uNoche);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`
};
export function acabado(R, esc, cam) {
  const t = new THREE.Vector2(), v = new THREE.Vector2(), movil = Math.min(innerWidth, innerHeight) < 600;
  const C = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: movil ? 2 : 4, ...(movil ? {} : { depthTexture: new THREE.DepthTexture(4, 4) }) })); C.setPixelRatio(1);
  const brillo = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.55, 1.12), fin = new ShaderPass(FINAL);
  C.addPass(new RenderPass(esc, cam)); if (!movil) C.addPass(new Rincones(cam)); C.addPass(brillo); C.addPass(fin); let directo = false;
  return {
    directo() { directo = true; },
    pinta(noche) { if (directo) return R.render(esc, cam); R.getDrawingBufferSize(t); if (!t.equals(v)) { v.copy(t); C.setSize(t.x, t.y); } fin.uniforms.uNoche.value = noche; brillo.strength = 0.38 + noche * 0.35; brillo.threshold = 1.12 - noche * 0.35; C.render(); }
  };
}
