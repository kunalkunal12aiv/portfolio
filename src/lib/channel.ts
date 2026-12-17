import { cue } from "./sound";
type Metric = { label: string; total: string; max: number; values: number[] };
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const format = new Intl.NumberFormat("en-US");
for (const report of document.querySelectorAll<HTMLElement>(".report")) {
  const metrics: Metric[] = JSON.parse(report.dataset.metrics!);
  const pin = report.querySelector<HTMLElement>(".pin")!;
  const range = report.querySelector("input")!;
  const output = report.querySelector("output")!;
  const rows = report.querySelectorAll<HTMLElement>(".metric");
  const lines = report.querySelectorAll("g");
  let active = -1,
    frame = 0;
  function point() {
    const j = Number(range.value);
    const { label, values, max } = metrics[active];
    const month =
      report.id === "newzflix"
        ? j + 1 + " Nov 2026"
        : new Date(2026, j, 1).toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          });
    const views = report.id === "screen-explain" && active === 0;
    const exact =
      j === 4 && (views || (report.id === "prime-flix" && active === 2));
    const value =
      views && j === 7
        ? "Unavailable"
        : (exact ? "" : "≈ ") + format.format(values[j]);
    report.style.setProperty("--x", (j / Number(range.max)) * 100 + "%");
    report.style.setProperty(
      "--y",
      (230 - (values[j] / max) * 220) / 2.4 + "%",
    );
    output.textContent = month + " · " + value;
    range.setAttribute("aria-valuetext", month + " " + label + " " + value);
  }
  function finish() {
    cancelAnimationFrame(frame);
    report.classList.remove("drawing");
    report.style.setProperty("--hidden", "0%");
    rows.forEach(
      (row, i) => (row.querySelector("b span")!.textContent = metrics[i].total),
    );
  }
  function select(next: number) {
    finish();
    active = next;
    rows.forEach((row, i) =>
      i === next
        ? row.setAttribute("aria-current", "step")
        : row.removeAttribute("aria-current"),
    );
    lines.forEach((line, i) => line.classList.toggle("chosen", i === next));
    point();
    if (reduced.matches) return;
    const number = rows[next].querySelector("b span")!;
    const total = Number(metrics[next].total.replaceAll(",", ""));
    report.classList.add("drawing");
    cue("open", 0.9 + next * 0.1);
    const start = performance.now();
    function draw() {
      const t = Math.min(1, (performance.now() - start) / 1350);
      const progress = 1 - (1 - t) ** 2;
      number.textContent = format.format(Math.round(total * progress));
      report.style.setProperty("--hidden", 100 * (1 - progress) + "%");
      if (t < 1) {
        cue("tick", 0.78 + progress * 0.65, 105);
        frame = requestAnimationFrame(draw);
      } else {
        finish();
        cue("lock", 1.14);
      }
    }
    draw();
  }
  function update() {
    const rect = report.getBoundingClientRect();
    if (rect.top > innerHeight * 0.37 || rect.bottom < innerHeight * 0.55) {
      if (active !== -1) {
        finish();
        active = -1;
      }
      return;
    }
    const progress = -rect.top / Math.max(1, rect.height - pin.offsetHeight);
    const next = Math.max(
      0,
      Math.min(metrics.length - 1, Math.floor(progress * metrics.length)),
    );
    if (next !== active) select(next);
  }
  range.oninput = () => {
    update();
    if (active >= 0) {
      finish();
      point();
    }
  };
  range.onpointermove = (e) => {
    if (
      active < 0 ||
      report.classList.contains("drawing") ||
      e.pointerType !== "mouse"
    )
      return;
    range.value = String(
      Math.round((e.offsetX / range.clientWidth) * Number(range.max)),
    );
    point();
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("pageshow", update);
  update();
}
