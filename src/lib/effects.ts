import { highlight, setHighlightProgress } from "./highlights";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const lab = document.querySelector<HTMLElement>("#effects")!;
const canvas = lab.querySelector("canvas")!,
  c = canvas.getContext("2d")!;
const tabs = [...lab.querySelectorAll<HTMLElement>(".tools .effect")];
const scrub = lab.querySelector("input")!,
  play = lab.querySelector<HTMLButtonElement>(".controls button")!;
const rate = lab.querySelector<HTMLElement>(".rate")!,
  clock = lab.querySelector<HTMLElement>(".readout")!;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let mode = 0,
  time = 0,
  playing = !still,
  visible = false,
  last = 0,
  frame = 0;
const tau = Math.PI * 2;
const layer = (w = 960, h = 540) => {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
};
const backdrop = layer(),
  b = backdrop.getContext("2d")!;
let seed = 87;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const sky = b.createLinearGradient(0, 0, 0, 540);
[
  "#101739",
  "#784998",
  "#ff786e",
  "#ffc486",
  "#fe9474",
  "#46295c",
  "#0c122f",
].forEach((v, i) => sky.addColorStop(i / 6, v));
b.fillStyle = sky;
b.fillRect(0, 0, 960, 540);
for (let i = 0; i < 300; i++) {
  b.fillStyle = "rgba(255,255,255," + random() + ")";
  b.fillRect(random() * 960, random() * 175, 1.5, 1.5);
}
b.fillStyle = "#ffefb7";
b.shadowColor = "#ffb960";
b.shadowBlur = 65;
b.beginPath();
b.arc(665, 245, 80, 0, tau);
b.fill();
b.shadowBlur = 0;
for (let j = 0; j < 5; j++) {
  b.fillStyle = ["#bd526b", "#8d4265", "#553363", "#282746", "#12172d"][j];
  b.beginPath();
  b.moveTo(0, 346);
  for (let x = 0; x <= 962; x += 2) {
    const ridge =
      35 * Math.sin(x / 77 + j * 2) +
      14 * Math.sin(x / 23 + j) +
      6 * Math.sin(x / 9) +
      random() * 6;
    b.lineTo(
      x,
      250 + 25 * j + ridge - Math.pow(Math.abs(x - 530) / 530, 3) * 137,
    );
  }
  b.lineTo(964, 346);
  b.fill();
}
for (let y = 346; y < 540; y++) {
  const dy = y - 346;
  b.globalAlpha = 0.75;
  b.drawImage(backdrop, 0, 345 - dy, 960, 1, random() * dy * 0.08, y, 960, 1);
  b.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    b.fillStyle = i === 0 ? "#ffdd9e99" : "#06082e50";
    b.fillRect(
      i === 0 ? 665 + (random() - 0.5) * 135 : random() * 960,
      y,
      random() * (8 + dy * 0.2),
      1,
    );
  }
}
const object = layer(370, 370);
const bounds = new T.Box2(new T.Vector2(-160, -160), new T.Vector2(160, 160));
function createModel() {
  if (!object.getContext("webgl2")) return;
  const gl = new T.WebGLRenderer({
    canvas: object,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(37, 1, 0.1, 30);
  camera.position.z = 6.1;
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(gl);
  scene.environment = pm.fromScene(room, 0.02).texture;
  room.dispose();
  pm.dispose();
  const knot = new T.Mesh(
    new T.TorusKnotGeometry(0.93, 0.31, 200, 32),
    new T.MeshStandardMaterial({
      color: 0xbecaff,
      roughness: 0.16,
      metalness: 0.95,
    }),
  );
  scene.add(knot);
  for (const [x, color] of [
    [-3, 0x52eeff],
    [3, 0xff7431],
  ]) {
    const light = new T.DirectionalLight(color, 6);
    light.position.set(x, 1, -1);
    scene.add(light);
  }
  return (a: number) => {
    knot.rotation.set(a, 0.7 * Math.sin(a), a);
    gl.render(scene, camera);
    if (mode === 2) {
      const matrix = new T.Matrix4()
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(knot.matrixWorld);
      const pos = knot.geometry.attributes.position;
      const vertex = new T.Vector3(),
        pixel = new T.Vector2();
      bounds.makeEmpty();
      for (let i = 0; i < pos.count; i++) {
        vertex.fromBufferAttribute(pos, i).applyMatrix4(matrix);
        bounds.expandByPoint(pixel.set(vertex.x * 185, -vertex.y * 185));
      }
      bounds.expandByScalar(6);
    }
  };
}
let render: ReturnType<typeof createModel>;
function position(a: number) {
  return [480 + 235 * Math.sin(a), 241 + 57 * Math.sin(2 * a + 0.4)];
}
const mask = layer(370, 370),
  m = mask.getContext("2d")!;
function label(text: string, x: number, y: number) {
  c.fillStyle = "#060918de";
  c.fillRect(x, y, 22 + text.length * 11, 34);
  c.fillStyle = "white";
  c.fillText(text, x + 10, y + 23);
}
function draw() {
  const p = time / 6000;
  const a = mode === 0 ? p * tau + 0.87 * Math.sin(p * tau) : p * tau;
  const speed = mode === 0 ? 1 + 0.87 * Math.cos(p * tau) : 1;
  const [x, y] = position(a);
  const accent = getComputedStyle(lab).getPropertyValue("--accent").trim();
  c.font = "bold 18px monospace";
  c.drawImage(backdrop, 0, 0);
  if (render) render(a);
  m.clearRect(0, 0, 370, 370);
  if (render) m.drawImage(object, 0, 0);
  else {
    const g = m.createLinearGradient(0, 60, 210, 310);
    ["#88ffff", "#172253", "#fefefe", "#70369a", "#ff926b"].forEach((v, i) =>
      g.addColorStop(i / 4, v),
    );
    m.strokeStyle = g;
    m.lineWidth = 40;
    m.beginPath();
    for (let i = 0; i <= 240; i++) {
      const t = (i * tau) / 240,
        r = 98 + 39 * Math.cos(3 * t + a);
      m.lineTo(185 + r * Math.cos(2 * t), 185 + r * Math.sin(2 * t));
    }
    m.stroke();
  }
  if (mode === 1) {
    const amount = Math.sin(p * Math.PI) ** 2;
    c.fillStyle = "rgba(5,8,14," + amount + ")";
    c.fillRect(0, 0, 960, 540);
    c.shadowColor = accent;
    c.shadowBlur = 16;
    c.drawImage(mask, x - 185, y - 185);
    c.shadowBlur = 0;
    m.globalCompositeOperation = "source-atop";
    m.fillStyle = "rgba(255,255,255," + amount + ")";
    m.fillRect(0, 0, 370, 370);
    m.globalCompositeOperation = "source-over";
  }
  c.drawImage(mask, x - 185, y - 185);
  c.strokeStyle = accent;
  c.lineWidth = 3;
  if (mode === 0) {
    c.fillStyle = "#060818ba";
    c.fillRect(0, 450, 960, 90);
    c.beginPath();
    for (let i = 0; i <= 960; i++)
      c.lineTo(i, 496 - 25 * Math.cos((i * tau) / 960));
    c.stroke();
    c.fillStyle = "white";
    c.fillRect(960 * p, 450, 3, 90);
    label(speed.toFixed(2) + "×", 24, 24);
  } else if (mode === 2) {
    c.beginPath();
    for (let i = 0; i <= 75; i++) {
      const [u, v] = position(a - 2 + (i * 2) / 75);
      c.lineTo(u, v);
    }
    c.setLineDash([6, 5]);
    c.stroke();
    c.setLineDash([]);
    const { min, max } = bounds;
    c.strokeRect(x + min.x, y + min.y, max.x - min.x, max.y - min.y);
    c.fillStyle = accent;
    for (const u of [min.x, max.x])
      for (const v of [min.y, max.y]) c.fillRect(x + u - 5, y + v - 5, 10, 10);
    c.fillRect(x - 12, y, 24, 2);
    c.fillRect(x, y - 12, 2, 24);
    label("X " + Math.round(x) + "  Y " + Math.round(y), 24, 482);
  } else if (mode === 3) {
    const edge = Math.round(480 + 355 * Math.sin(a));
    c.filter = "saturate(30%) contrast(65%)";
    c.drawImage(canvas, 0, 0, edge, 540, 0, 0, edge, 540);
    c.filter = "none";
    c.fillStyle = "white";
    c.fillRect(edge, 0, 3, 540);
    label("FLAT", 20, 24);
    label("GRADED", 850, 24);
  } else label("ALPHA MATTE", 24, 24);
  rate.textContent = speed.toFixed(2) + "×";
  clock.textContent =
    "00:0" +
    Math.floor(time / 1000) +
    ":" +
    String(Math.floor((time % 1000) * 0.024)).padStart(2, "0");
  scrub.value = String(time);
}
function select(i: number) {
  mode = i;
  time = playing ? 900 : time;
  tabs.forEach((t, j) =>
    i === j
      ? t.setAttribute("aria-current", "step")
      : t.removeAttribute("aria-current"),
  );
  const description = lab.querySelector("p")!;
  description.textContent = tabs[i].dataset.description!;
  highlight(description);
  draw();
}
function tick(now: number) {
  if (!visible || !playing) return;
  frame = requestAnimationFrame(tick);
  if (now - last < 33) return;
  time += Math.min(80, now - last);
  last = now;
  time %= 6000;
  draw();
}
function sync() {
  cancelAnimationFrame(frame);
  play.textContent = playing ? "Ⅱ" : "▶";
  play.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
  if (playing && visible) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
const panel = lab.querySelector<HTMLElement>(".panel")!;
function scrollEffect() {
  if (!visible) return;
  const progress =
    -lab.getBoundingClientRect().top /
    Math.max(1, lab.offsetHeight - panel.offsetHeight);
  const next = Math.max(
    0,
    Math.min(tabs.length - 1, Math.floor(progress * tabs.length)),
  );
  if (next !== mode) select(next);
  setHighlightProgress(
    lab,
    Math.max(0, Math.min(1, (progress * tabs.length - next) * 1.35)),
  );
}
window.addEventListener("scroll", scrollEffect, { passive: true });
window.addEventListener("resize", scrollEffect);
play.onclick = () => {
  playing = !playing;
  sync();
};
scrub.oninput = () => {
  time = Number(scrub.value);
  playing = false;
  sync();
  draw();
};
let initialized = false;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) {
    if (!initialized) {
      initialized = true;
      try {
        render = createModel();
      } catch {
        /* use canvas fallback */
      }
    }
    scrollEffect();
    draw();
  }
  sync();
}).observe(lab);
