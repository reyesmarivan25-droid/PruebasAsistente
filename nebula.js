/* AURA · nebulosa de partículas. Solo cambia la apariencia. */
(() => {
  const area = document.getElementById("orbArea");
  const app = document.getElementById("app");
  if (!area || !app) return;

  const css = document.createElement("style");
  css.textContent = `
    body{background:radial-gradient(ellipse at 50% 32%,#1b0a2c 0,transparent 55%),#05060c}
    #orbArea>.orb,#orbArea>.orb-glow,#orbArea>.orbit{display:none}
    #orbArea{width:min(340px,92vw,35svh);height:auto;aspect-ratio:1;flex:none}
    #orbArea canvas{width:100%;height:100%;display:block}`;
  document.head.append(css);

  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  area.append(cv);
  const g = cv.getContext("2d");
  const S = 680, C = S / 2, R = 230, TAU = Math.PI * 2;
  cv.width = cv.height = S;

  // Membrana punteada (latitud / longitud)
  const dots = [];
  for (let i = 1; i < 60; i++) {
    const a = Math.PI * i / 60;
    const n = Math.max(8, Math.round(100 * Math.sin(a)));
    for (let j = 0; j < n; j++) {
      const b = TAU * j / n;
      dots.push([Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]);
    }
  }

  // Red cian: nodos repartidos y sus vecinos
  const nodes = Array.from({length: 70}, (_, i) => {
    const y = 1 - 2 * (i + .5) / 70, r = Math.sqrt(1 - y * y), b = i * 2.39996;
    return [r * Math.cos(b), y, r * Math.sin(b)];
  });
  const links = [];
  nodes.forEach((p, i) => nodes.forEach((q, j) => {
    if (j > i && Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]) < .55) links.push([i, j]);
  }));

  // Núcleo luminoso
  const core = Array.from({length: 650}, () => {
    const b = Math.random() * TAU, r = Math.pow(Math.random(), 2) * 70;
    return [b, r, Math.random() * TAU];
  });

  // Colores de arriba (naranja, magenta) hacia abajo (violeta, azul)
  const palette = ["#ffbd8a","#ff4fa8","#d52ccb","#8d3fe8","#5a6cff","#45b4ff"];

  let t = 0, energy = 0, last = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function project(p, scale) {
    const [x, y, z] = p;
    const amp = .09 + energy * .09;
    const k = 1 + amp * (Math.sin(3*x + t*1.3) * Math.cos(2.5*y - t)
            + .7 * Math.sin(4*z + 2*y + t*1.7));
    const c = Math.cos(t * .22), s = Math.sin(t * .22);
    const X = x*c + z*s, Z = z*c - x*s;
    const depth = 1 + Z * .14;
    return [C + X*R*k*scale*depth, C + y*R*k*scale*depth, Z];
  }

  function draw() {
    g.clearRect(0, 0, S, S);
    g.globalCompositeOperation = "lighter";

    const halo = g.createRadialGradient(C, C, 20, C, C, C);
    halo.addColorStop(0, "#1463a055");
    halo.addColorStop(.6, "#5a179040");
    halo.addColorStop(1, "#0000");
    g.globalAlpha = 1;
    g.fillStyle = halo;
    g.fillRect(0, 0, S, S);

    for (const p of dots) {
      const [x, y, z] = project(p, 1);
      const h = Math.min(.999, Math.max(0, (y - C + R) / (2*R)));
      const edge = 1 - Math.abs(z);
      g.globalAlpha = Math.min(1, .2 + edge * .65 + Math.max(0, z) * .25);
      g.fillStyle = palette[Math.floor(h * palette.length)];
      const d = 2 + (z + 1) * .8 + edge;
      g.fillRect(x - d/2, y - d/2, d, d);
    }

    const pts = nodes.map(p => project(p, .76));
    g.strokeStyle = "#19dff5";
    g.lineWidth = 1;
    g.globalAlpha = .22 + energy * .25;
    g.beginPath();
    for (const [i, j] of links) {
      g.moveTo(pts[i][0], pts[i][1]);
      g.lineTo(pts[j][0], pts[j][1]);
    }
    g.stroke();
    g.fillStyle = "#8ffaff";
    g.globalAlpha = .7;
    for (const [x, y] of pts) g.fillRect(x - 2, y - 2, 4, 4);

    g.fillStyle = "#16f4ff";
    const pulse = 1 + Math.sin(t*3) * .07 + energy * .35;
    for (const [b, r, f] of core) {
      const rr = r * pulse * (1 + .18 * Math.sin(t*4 + f));
      g.globalAlpha = 1 - r / 90;
      g.fillRect(C + Math.cos(b + t*.3) * rr, C + Math.sin(b + t*.3) * rr, 2.4, 2.4);
    }
    g.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 32) return; // ~30 fps, ahorra batería
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    // Reacciona al escuchar y al pensar, leyendo lo que AURA ya muestra
    const listening = app.classList.contains("listening");
    const thinking = document.getElementById("state")?.textContent === "Procesando";
    energy += ((listening ? 1 : thinking ? .6 : 0) - energy) * .08;
    t += dt * (1 + energy * 1.8);
    draw();
  }

  if (still) draw(); else requestAnimationFrame(frame);
})();
