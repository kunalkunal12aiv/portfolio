const cover = document.querySelector<HTMLElement>(".cover")!;
const face = cover.querySelector("canvas")!;
const ctx = face.getContext("2d")!;
const visor = document.querySelector<HTMLButtonElement>("#visor")!;
const path = document.querySelector<SVGPathElement>("#speed")!;
const dot = document.querySelector("#needle")!;
const graph = document.querySelector("#workflow")!;
const reduce = matchMedia("(prefers-reduced-motion:reduce)");
const img = new Image();
let start = 0,
  locked = false,
  frame = 0;
let points: { x: number; y: number; time: number }[] = [];
function paint(now: number) {
  frame = 0;
  if (!img.naturalWidth || !face.offsetWidth) return;
  ctx.clearRect(0, 0, 768, 1024);
  const intro = reduce.matches ? 1 : Math.min(1, (now - start) / 1600);
  if (locked || intro < 1) {
    const top = locked ? 0 : Math.max(0, (intro - 0.25) / 0.75) * 1024;
    ctx.fillStyle = "white";
    ctx.fillRect(0, top, 768, 1024);
    if (top > 0) {
      ctx.fillStyle = "#02d2e3";
      ctx.fillRect(0, top, 768, 5);
    }
  }
  points = points.filter((p) => now - p.time < 750);
  for (const p of points) {
    const r = 155 * (1 - Math.pow((now - p.time) / 750, 2));
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0.8, "white");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(img, 768, 0, 768, 1024, 0, 0, 768, 1024);
  ctx.globalCompositeOperation = "source-over";
  if (intro < 1 || points.length) request();
}
function request() {
  if (!frame) frame = requestAnimationFrame(paint);
}
img.onload = () => {
  start = performance.now();
  request();
};
img.src = "/grid.webp";
cover.addEventListener("pointermove", (e) => {
  if (reduce.matches || locked) return;
  const b = face.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width;
  const y = (e.clientY - b.top) / b.height;
  face.parentElement!.style.translate = (x - 0.5) * 10 + "px 0";
  points.push({ x: x * 768, y: y * 1024, time: performance.now() });
  points = points.slice(-36);
  request();
});
visor.onclick = () => {
  locked = !locked;
  points = [];
  start = -2000;
  visor.setAttribute("aria-pressed", String(locked));
  visor.textContent = locked ? "Hide mask −" : "Reveal mask +";
  request();
};
const length = path.getTotalLength();
function scrollGrid() {
  if (!cover.offsetWidth) return;
  const progress = Math.min(
    1,
    Math.max(
      0,
      -graph.getBoundingClientRect().top /
        Math.max(1, graph.clientHeight - innerHeight),
    ),
  );
  const p = reduce.matches ? 1 : progress;
  path.style.strokeDasharray = p + " 1";
  const pt = path.getPointAtLength(length * p);
  dot.setAttribute("cx", String(pt.x));
  dot.setAttribute("cy", String(pt.y));
  cover.style.setProperty(
    "--recede",
    String(
      reduce.matches ? 0 : Math.min(1, Math.max(0, scrollY / innerHeight)),
    ),
  );
}
window.addEventListener("scroll", scrollGrid, { passive: true });
window.addEventListener("resize", () => {
  scrollGrid();
  request();
});
scrollGrid();
