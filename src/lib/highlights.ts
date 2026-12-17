import { soundSweep } from "./sound";
const phrases = [
  "Screen Explain TV",
  "Prime Flix TV",
  "US audiences",
  "two editing interns",
  "reviewed performance",
  "edited videos",
  "Business Idea Channel",
  "Chai Rave",
  "Diipa Büller-Khosla",
  "ad campaigns",
  "freelancer",
  "visual identity",
  "motion graphics",
  "AI-assisted storytelling",
  "marketing assets",
  "sustainable fashion",
  "creative pipeline",
  "website visuals",
  "Winner of the Day",
  "over 3 lakh people",
  "one month",
  "free outfit",
  "Bloom Exhibition",
  "Toni & Guy",
  "Sky Touch",
  "₹6,000 photoshoot",
  "video content",
  "paid channel strategy",
  "web and content system",
  "wedding-tech",
  "social media launch",
  "freelance video editor",
  "web developer",
  "YouTube upload",
  "Astro and React",
  "After Effects",
  "paid ads",
  "influencer campaigns",
  "design and content teams",
  "performance tracking",
  "content calendars",
  "brand engagement",
  "campaign insights",
  "content-led marketing",
  "fintech startup",
  "social media research",
  "Video Editing",
  "Self-directed study",
  "2020 – Present",
  "speed ramp",
  "accelerate",
  "outline",
  "matte",
  "target",
  "plots its path",
  "flat original",
  "sunset grade",
  "first idea",
  "audience retention",
  "LinkedIn",
  "GitHub",
];
const pattern = new RegExp(
  "\\b(" + phrases.join("|").replaceAll(" ", "\\s+") + ")\\b",
  "gi",
);
const paragraphs = new Set<HTMLElement>();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function setHighlightProgress(el: HTMLElement, progress: number) {
  const previous = el.style.getPropertyValue("--read");
  if (
    previous &&
    Number(previous) !== progress &&
    progress > 0 &&
    progress < 1 &&
    !reduced.matches
  )
    soundSweep(progress);
  el.style.setProperty("--read", String(reduced.matches ? 1 : progress));
}
let pending = false;
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    const h = innerHeight;
    const remaining = Math.max(
      0,
      document.documentElement.scrollHeight - h - scrollY,
    );
    for (const p of paragraphs) {
      const rect = p.getBoundingClientRect();
      if (!rect.height || rect.top > h || rect.bottom < 0) continue;
      const start = 0.87 * h;
      const distance = Math.min(h * 0.45, h * 0.22 + rect.height * 0.55);
      let progress = clamp((start - rect.top) / distance);
      if (p.closest("#c3"))
        progress = Math.max(progress, 1 - remaining / distance);
      // The graph stays pinned, so use its scroll track instead of the text position.
      const graph = p.closest("#workflow");
      if (graph)
        progress = clamp(
          (-graph.getBoundingClientRect().top /
            Math.max(1, graph.clientHeight - h)) *
            1.6,
        );
      setHighlightProgress(p, progress);
    }
  });
}
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", schedule);
reduced.addEventListener("change", schedule);
document.fonts.ready.then(schedule);
export function highlight(paragraph: HTMLElement) {
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let index = 0;
  for (const node of nodes) {
    const parts = node.textContent!.split(pattern);
    if (parts.length === 1) continue;
    const fragment = document.createDocumentFragment();
    parts.forEach((text, i) => {
      if (i % 2 === 0) {
        fragment.append(text);
        return;
      }
      const mark = document.createElement("mark");
      mark.textContent = text;
      mark.style.setProperty("--order", String(index++));
      fragment.append(mark);
    });
    node.parentNode!.replaceChild(fragment, node);
  }
  paragraph.style.setProperty("--count", String(index));
  if (!paragraph.closest("#effects")) paragraphs.add(paragraph);
  schedule();
}
document.querySelectorAll<HTMLElement>("main p:not(.paper)").forEach(highlight);
