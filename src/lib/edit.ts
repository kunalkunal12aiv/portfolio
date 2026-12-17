const clips = [...document.querySelectorAll<HTMLElement>(".clips article")];
const stills = document.querySelectorAll<HTMLElement>(".still");
const monitor = document.querySelector<HTMLElement>(".monitor")!;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const chapters = [...document.querySelectorAll<HTMLElement>("section")];
const links = document.querySelectorAll("nav a");
const jobs = document.querySelectorAll<HTMLElement>("#c2 article");
const clamp = (v: number) => Math.min(1, Math.max(0, v));
function update() {
  const h = innerHeight;
  const target = h * (innerWidth < 801 ? 0.68 : 0.5);
  const start = clips[0].getBoundingClientRect().top;
  const end = clips.at(-1)!.getBoundingClientRect().bottom;
  const progress = clamp((target - start) / (end - start));
  monitor.style.setProperty("--cut", String(progress));
  let active = 0;
  clips.forEach((clip, i) => {
    const bounds = clip.getBoundingClientRect();
    if (bounds.top <= target) active = i;
    stills[i].style.setProperty(
      "--travel",
      String(clamp((target - bounds.top) / bounds.height)),
    );
  });
  stills.forEach((s, i) => {
    s.classList.toggle("active", active === i);
    s.inert = active !== i;
  });
  clips.forEach((c, i) => c.classList.toggle("active", active === i));
  document.documentElement.style.setProperty(
    "--page",
    String(scrollY / Math.max(1, document.documentElement.scrollHeight - h)),
  );
  chapters.forEach((section, i) => {
    const b = section.getBoundingClientRect();
    section.style.setProperty(
      "--scroll",
      String(reduce.matches ? 0 : clamp((h - b.top) / (h + b.height))),
    );
    links[i].classList.toggle("on", b.top < h * 0.55 && b.bottom > h * 0.55);
  });
  jobs.forEach((el) =>
    el.classList.toggle("passed", el.getBoundingClientRect().top < h * 0.68),
  );
}
let pending = false;
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    update();
  });
}
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", schedule);
window.addEventListener("pageshow", schedule);
update();
const screen = monitor.querySelector<HTMLElement>(".screen")!;
screen.addEventListener("pointermove", (event) => {
  const b = screen.getBoundingClientRect();
  screen.style.setProperty(
    "--mx",
    clamp((event.clientX - b.left) / b.width) * 100 + "%",
  );
  screen.style.setProperty(
    "--my",
    clamp((event.clientY - b.top) / b.height) * 100 + "%",
  );
});
