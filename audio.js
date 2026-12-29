// Todo el sonido se sintetiza aquí: voz de onomatopeyas, efectos y la música de los auriculares.
let ctx, salida, activo = true, musica = null;
export function despierta() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); salida = ctx.createGain(); salida.gain.value = activo ? 0.5 : 0; salida.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
export function silencio(si) { activo = !si; if (salida) salida.gain.setTargetAtTime(activo ? 0.5 : 0, ctx.currentTime, 0.02); }
const listo = () => ctx && activo && ctx.state === "running";
function nota(f, t, d, tipo = "triangle", v = 0.2, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(salida); o.start(t); o.stop(t + d + 0.02);
}
// Una sílaba por letra: dos formantes según la vocal, así «suena» a hablar sin decir palabras
const VOCAL = { a: [800, 1250], e: [450, 1900], i: [300, 2300], o: [500, 900], u: [330, 750] };
export function silaba(letra) {
  if (!listo()) return;
  const v = VOCAL[letra.normalize("NFD")[0].toLowerCase()] || VOCAL["aeiou"[letra.charCodeAt(0) % 5]], t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain(), base = 185 * (0.9 + Math.random() * 0.35);
  o.type = "sawtooth"; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * (0.88 + Math.random() * 0.25), t + 0.08);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
  for (const f of v) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = 6; o.connect(b).connect(g); }
  g.connect(salida); o.start(t); o.stop(t + 0.11);
}
export const FX = {
  pop() { if (listo()) nota(260 + Math.random() * 200, ctx.currentTime, 0.12, "sine", 0.3, 900); },
  bote() { if (listo()) nota(190, ctx.currentTime, 0.14, "sine", 0.35, 80); },
  salto() { if (listo()) nota(300, ctx.currentTime, 0.2, "triangle", 0.18, 680); },
  moneda() { if (listo()) { const t = ctx.currentTime; nota(1850 + Math.random() * 700, t, 0.16, "sine", 0.06); nota(2900, t + 0.03, 0.12, "sine", 0.04); } },
  abrir() {
    if (!listo()) return; const t = ctx.currentTime;
    nota(90, t, 0.55, "sawtooth", 0.09, 210); [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, t + 0.45 + i * 0.075, 0.4, "triangle", 0.17));
  }
};
// Bucle tranquilo de 4 compases
const BAJO = [110, 110, 87.3, 98], MEL = [440, 0, 523, 659, 0, 587, 523, 0, 440, 0, 523, 587, 0, 523, 392, 0, 349, 0, 440, 523, 0, 659, 587, 0, 392, 494, 0, 587, 494, 0, 392, 0];
export function ponMusica(si) {
  if (musica) { clearInterval(musica); musica = null; }
  if (!si || !ctx) return;
  let paso = 0, t = ctx.currentTime + 0.05; const c = 0.21;
  musica = setInterval(() => {
    if (ctx.state !== "running") return;
    if (t < ctx.currentTime) t = ctx.currentTime + 0.05;
    while (t < ctx.currentTime + 0.35) {
      const b = BAJO[(paso >> 3) % 4], m = MEL[paso % 32];
      if (paso % 4 === 0) { nota(b, t, 0.4, "triangle", 0.2); nota(130, t, 0.13, "sine", 0.32, 45); }
      if (paso % 8 === 6) nota(b * 1.5, t, 0.25, "triangle", 0.14);
      if (paso % 2) nota(5200, t, 0.03, "square", 0.012);
      if (m) nota(m, t, 0.34, "sine", 0.12);
      paso++; t += c * (paso % 2 ? 0.88 : 1.12);
    }
  }, 90);
}
export const hayMusica = () => !!musica;
