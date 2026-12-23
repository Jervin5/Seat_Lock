// Original orbital short. The procedural scenery is cached. The ship, meteors and stellar flares move independently.
const TAU = Math.PI * 2;
function surface(w, h) {
  let e = document.createElement("canvas");
  e.width = w;
  e.height = h;
  return e;
}
const sky = surface(1600, 720),
  s = sky.getContext("2d"),
  movie = surface(1200, 540),
  m = movie.getContext("2d");
let seed = 4123;
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
function glow(c, x, y, r, a, b = "transparent") {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function gradient(c, y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((x, i) => g.addColorStop(i / (colors.length - 1), x));
  return g;
}
s.fillStyle = gradient(
  s,
  0,
  720,
  "#020816",
  "#11314d",
  "#367e93",
  "#f69054",
  "#120f24",
);
s.fillRect(0, 0, 1600, 720);
for (let i = 0; i < 1700; i++) {
  let x = rand() * 1600,
    y = 390 - x * 0.19 + (rand() + rand() - 1) * 220;
  glow(s, x, y, rand() * 91, rand() > 0.55 ? "#79deff10" : "#e5d3ff09");
}
for (let i = 0; i < 3300; i++) {
  s.fillStyle = "rgba(230,246,255," + rand() + ")";
  s.fillRect(rand() * 1600, rand() * 560, rand() * 2, 1.6);
}
glow(s, 940, 440, 450, "#ff9045");
function planet(x, y, r) {
  s.save();
  s.translate(x, y);
  s.rotate(-0.32);
  glow(s, 0, 0, r * 1.23, "#ffc8a7");
  s.beginPath();
  s.arc(0, 0, r, 0, TAU);
  s.clip();
  const g = s.createRadialGradient(
    r * 0.27,
    -r * 0.46,
    0,
    r * 0.27,
    -r * 0.46,
    r * 1.49,
  );
  ["#040b1d", "#071329", "#103553", "#82828a", "#ff9554", "#ffe6a0"].forEach(
    (v, i) => g.addColorStop([0, 0.54, 0.78, 0.91, 0.965, 1][i], v),
  );
  s.fillStyle = g;
  s.fillRect(-r, -r, r * 2, r * 2);
  for (let i = 0; i < 680; i++) {
    s.strokeStyle = rand() < 0.5 ? "#9acaff0b" : "#040e230f";
    s.lineWidth = rand() * 4;
    s.beginPath();
    s.ellipse(0, rand() * r * 2 - r, r * 1.5, r * 0.2, 0, 0, Math.PI);
    s.stroke();
  }
  s.restore();
}
planet(447, 268, 84);
planet(1178, 185, 339);
s.save();
s.translate(1178, 185);
s.rotate(-0.39);
for (let i = 0; i < 380; i++) {
  const r = 420 + rand() * 465;
  if (r > 667 && r < 711) continue;
  s.strokeStyle = rand() > 0.42 ? "#ffd5a799" : "#aedafc77";
  s.lineWidth = rand() * 1.9;
  s.beginPath();
  s.ellipse(0, 0, r, r * 0.125, 0, 0, Math.PI);
  s.stroke();
}
s.restore();
glow(s, 931, 421, 210, "#ff9638");
glow(s, 931, 421, 70, "#fffdd2");
s.save();
s.translate(931, 421);
s.scale(1, 0.025);
glow(s, 0, 0, 600, "#ffffff");
s.restore();
for (let i = 0; i < 7; i++) {
  let h = 0;
  s.fillStyle = [
    "#935963",
    "#773e49",
    "#4e3546",
    "#202538",
    "#131829",
    "#090f1a",
    "#040711",
  ][i];
  s.beginPath();
  s.moveTo(0, 720);
  for (let x = 0; x <= 1602; x += 2) {
    h = h * 0.94 + rand() * 12 - 6;
    s.lineTo(
      x,
      560 +
        i * 26 +
        h -
        Math.abs(x - 920) * 0.15 +
        Math.sin(x * 0.017 + i) * 24 +
        Math.cos(x * 0.007 + i) * 42,
    );
  }
  s.lineTo(1600, 720);
  s.fill();
}
function film(t) {
  m.drawImage(sky, 0, 0, 1200, 540);
  for (let i = 0; i < 8; i++) {
    const x = 1400 - ((t * (68 + i * 8) + i * 329) % 1550),
      y = ((i * 71) % 185) + (1400 - x) * 0.1;
    m.strokeStyle = "#fff5de88";
    m.beginPath();
    m.moveTo(x, y);
    m.lineTo(x + 19, y - 2);
    m.stroke();
  }
  let u = (t % 18) / 18;
  m.save();
  m.translate(-90 + 1440 * u, 250 + 56 * Math.sin(u * 6));
  m.rotate(0.16 * Math.cos(u * 6));
  m.scale(
    0.45 + Math.sin(u * Math.PI) * 0.75,
    0.55 + Math.sin(u * Math.PI) * 0.75,
  );
  glow(m, -40, 0, 32, "#51eaff");
  m.fillStyle = "#89ffff";
  m.fillRect(-110, -1, 90, 2);
  m.fillStyle = "#050f1f";
  m.strokeStyle = "#c4daee";
  m.beginPath();
  m.moveTo(52, 0);
  m.lineTo(-44, -23);
  m.lineTo(-30, -2);
  m.lineTo(-54, 14);
  m.lineTo(10, 8);
  m.closePath();
  m.fill();
  m.stroke();
  m.fillStyle = "#fff2ce";
  m.fillRect(8, 0, 20, 2);
  m.restore();
}
export function theater() {
  const el = document.querySelector("#view"),
    c = el.getContext("2d"),
    banner = document.querySelector("#banner"),
    b = banner.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let row = 4,
    col = 5,
    from = [4, 5],
    to = [4, 5],
    start = -2000,
    playing = !reduce,
    clock = 5,
    last = 0,
    dirty = true;
  function draw() {
    // Pinhole camera at seated eye level, pointed at screen center. Metres, with the screen on z=0.
    const W = 1200,
      H = 680,
      X = (col - 5.5) * 0.94 + (col < 2.5 ? -0.66 : col > 8.5 ? 0.66 : 0),
      Y = 1.18 + row * 0.31,
      Z = 7 + row * 1.22;
    const yaw = Math.atan2(-X, Z),
      pitch = Math.atan2(3.65 - Y, Math.hypot(Z, X)),
      sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    function p(x, y, z) {
      let dx = x - X,
        dy = y - Y,
        dz = Z - z,
        d = dx * sy + dz * cy,
        f = 765 / (d * cp + dy * sp);
      return [600 + (dx * cy - dz * sy) * f, 302 - (dy * cp - d * sp) * f];
    }
    function poly(points, color) {
      c.fillStyle = color;
      c.beginPath();
      points.forEach(([x, y]) => c.lineTo(x, y));
      c.closePath();
      c.fill();
    }
    function wall(x1, y1, x2, y2, z1, z2, color) {
      poly([p(x1, y1, z1), p(x2, y1, z2), p(x2, y2, z2), p(x1, y2, z1)], color);
    }
    c.fillStyle = gradient(c, 0, H, "#030611", "#293145", "#0b0c15");
    c.fillRect(0, 0, W, H);
    wall(-8, 0, 8, 9, 0, 0, "#080c18");
    glow(c, 600, 300, 650, "#537a99a6");
    for (const k of [-1, 1]) {
      for (let z = 0; z < Z - 1; z += 1.6) {
        const end = Math.min(z + 1.56, Z - 0.3);
        if ((8 * k - X) * sy + (Z - end) * cy < 1.9) break;
        wall(
          8 * k,
          0,
          8 * k,
          9,
          z,
          end,
          gradient(c, 0, H, "#121525", "#312232", "#070913"),
        );
        wall(7.96 * k, 2, 7.96 * k, 6, z, z + 0.045, "#f8a665");
        wall(7.93 * k, 1, 7.93 * k, 1.07, z, end, "#e89248");
      }
    }
    for (let i = 0; i < 13; i++) {
      let z = i * 0.9;
      if (z > Z - 1) break;
      for (let j = -3; j <= 3; j++) {
        const [x, y] = p(j * 2, 8.5, z);
        glow(c, x, y, 14, "#ffdc9288");
        c.fillStyle = "#ffdcac";
        c.fillRect(x - 5, y - 1, 10, 2);
      }
    }
    wall(-5.76, 1, 5.76, 6.3, 0, 0, "#01030a");
    // Render the movie on the projected plane with perspective-correct vertical strips.
    const strips = 80;
    for (let i = 0; i < strips; i++) {
      const x = -5.5 + (11 * i) / strips,
        x2 = x + 11 / strips;
      for (let j = 0; j < 5; j++) {
        const top = 6.125 - j * 0.99,
          L = p(x, top, 0),
          R = p(x2, top, 0),
          Bot = p(x, top - 0.99, 0);
        c.save();
        c.setTransform(
          (R[0] - L[0]) / 15,
          (R[1] - L[1]) / 15,
          (Bot[0] - L[0]) / 108,
          (Bot[1] - L[1]) / 108,
          L[0],
          L[1],
        );
        c.drawImage(movie, i * 15, j * 108, 19, 112, 0, 0, 19, 112);
        c.restore();
      }
    }
    for (let i = 0; i < Math.ceil(row); i++) {
      const z = 7 + i * 1.22;
      if (Z - z < 0.56) continue;
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * 0.94 + (j < 3 ? -0.66 : j > 8 ? 0.66 : 0);
        let [a, y] = p(x, 1.25 + i * 0.31, z),
          [l] = p(x - 0.43, 1.25 + i * 0.31, z),
          [r] = p(x + 0.43, 1.25 + i * 0.31, z);
        const w = r - l,
          h = w * 1.26;
        if (w <= 0 || w > 1750 || a + w < 0 || a - w > 1200 || y > 680)
          continue;
        c.beginPath();
        c.roundRect(l, y, w, h, w * 0.18);
        c.fillStyle = gradient(
          c,
          y,
          h,
          "#693741",
          "#371c2b",
          "#120e19",
          "#05070c",
        );
        c.fill();
        c.strokeStyle = "#c1766588";
        c.lineWidth = Math.max(1, w * 0.009);
        c.stroke();
        c.beginPath();
        c.roundRect(l + w * 0.055, y + 0.055 * w, w * 0.89, h * 0.36, w * 0.15);
        c.fillStyle = gradient(c, y, h * 0.4, "#713747", "#241421");
        c.fill();
      }
    }
    c.lineWidth = 1;
  }
  function frame(now) {
    const progress = Math.min(1, (now - start) / 720),
      v = reduce ? 1 : progress * progress * (3 - 2 * progress);
    if (
      !document.hidden &&
      (dirty || progress < 1 || (playing && now - last > 42))
    ) {
      if (playing) clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      dirty = false;
      row = from[0] + (to[0] - from[0]) * v;
      col = from[1] + (to[1] - from[1]) * v;
      film(clock);
      draw();
      b.drawImage(movie, 0, 102, 1200, 370, 0, 0, 1200, 370);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const play = document.querySelector("#play");
  function label() {
    play.textContent = playing ? "Ⅱ Pause" : "▶ Play";
    play.setAttribute(
      "aria-label",
      playing ? "Pause animation" : "Play animation",
    );
  }
  label();
  play.onclick = () => {
    playing = !playing;
    label();
  };
  return (id) => {
    from = [row, col];
    to = [id.charCodeAt(0) - 65, Number(id.slice(1)) - 1];
    start = performance.now();
    dirty = true;
    const x =
        Math.abs((to[1] - 5.5) * 0.94) + (to[1] < 3 || to[1] > 8 ? 0.66 : 0),
      z = 7 + to[0] * 1.22;
    document.querySelector("#angle").textContent =
      Math.round((Math.atan2(x, z) * 180) / Math.PI) +
      "° " +
      (to[1] < 6 ? "left" : "right");
    document.querySelector("#distance").textContent =
      Math.hypot(z, x).toFixed(1) + " m";
    document.querySelector("#tilt").textContent =
      Math.round(
        (Math.atan2(2.47 - to[0] * 0.31, Math.hypot(x, z)) * 180) / Math.PI,
      ) + "° up";
  };
}
