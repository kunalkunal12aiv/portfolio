const button = document.querySelector<HTMLButtonElement>("#sound")!;
const levels = {
  open: 0.24,
  tap: 0.18,
  hover: 0.08,
  tick: 0.11,
  lock: 0.19,
  impact: 0.25,
  rise: 0.17,
  slide: 0.18,
  wipe: 0.19,
  glitch: 0.14,
  speed: 0.19,
  track: 0.13,
  grade: 0.18,
  mask: 0.16,
  paper: 0.14,
  end: 0.14,
};
type Cue = keyof typeof levels;
const clips = new Map<Cue, AudioBuffer>();
let ctx: AudioContext,
  mix: GainNode,
  enabled = false,
  quiet = false;
const playing = new Set<AudioBufferSourceNode>();
const last = new Map<Cue, number>();
export function cue(name: Cue, pitch = 1, gap = 250) {
  const buffer = clips.get(name);
  if (
    !enabled ||
    quiet ||
    document.hidden ||
    !buffer ||
    ctx.state !== "running"
  )
    return;
  const now = performance.now();
  if (now - (last.get(name) ?? -Infinity) < gap || playing.size >= 4) return;
  last.set(name, now);
  const src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = buffer;
  src.playbackRate.value = pitch;
  gain.gain.value = levels[name];
  src.connect(gain).connect(mix);
  playing.add(src);
  src.onended = () => playing.delete(src);
  src.start();
}
async function load(name: Cue) {
  try {
    const data = await fetch("/sfx/" + name + ".mp3");
    const audio = await ctx.decodeAudioData(await data.arrayBuffer());
    const samples = audio.getChannelData(0);
    let peak = 0.05;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    for (let i = 0; i < samples.length; i++) samples[i] /= peak;
    clips.set(name, audio);
  } catch {
    console.warn("Sound unavailable", name);
  }
}
// One filtered air sound follows the moving edge, even across overlapping paragraphs.
let sweep:
  | { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode }
  | undefined;
let noise: AudioBuffer | undefined;
let releaseTimer = 0;
function releaseSweep() {
  window.clearTimeout(releaseTimer);
  if (!sweep) return;
  const now = ctx.currentTime;
  sweep.gain.gain.setTargetAtTime(0, now, 0.025);
  sweep.source.stop(now + 0.13);
  sweep = undefined;
}
export function soundSweep(progress: number) {
  if (!enabled || quiet || document.hidden || ctx.state !== "running") return;
  const now = ctx.currentTime;
  if (!sweep) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 1.3;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(mix);
    source.start();
    sweep = { source, filter, gain };
  }
  sweep.filter.frequency.setTargetAtTime(480 + 1900 * progress, now, 0.035);
  sweep.gain.gain.setTargetAtTime(0.13 - 0.05 * progress, now, 0.018);
  window.clearTimeout(releaseTimer);
  releaseTimer = window.setTimeout(releaseSweep, 75);
}
function updateMix() {
  if (!enabled) releaseSweep();
  quiet =
    document.hidden ||
    [...document.querySelectorAll("video")].some(
      (v) => !v.paused && !v.muted && v.volume > 0,
    );
  if (!mix) return;
  if (quiet) releaseSweep();
  mix.gain.setTargetAtTime(
    enabled && !quiet ? 0.72 : 0,
    ctx.currentTime,
    0.012,
  );
  if (!enabled || quiet)
    for (const src of playing) src.stop(ctx.currentTime + 0.05);
}
for (const event of ["play", "pause", "volumechange", "visibilitychange"])
  document.addEventListener(event, updateMix, true);
button.onclick = async () => {
  enabled = !enabled;
  button.setAttribute("aria-pressed", String(enabled));
  button.querySelector("span")!.textContent = enabled
    ? "Sound on"
    : "Sound off";
  if (!ctx) {
    ctx = new AudioContext();
    mix = ctx.createGain();
    mix.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  }
  updateMix();
  if (!enabled) return;
  await ctx.resume();
  if (!clips.size) {
    await load("open");
    for (const name of Object.keys(levels) as Cue[])
      if (name !== "open") void load(name);
  }
  cue("open");
};
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest("a,button,video");
  if (!el || el === button) return;
  if (el.matches("[data-view]"))
    cue(el.getAttribute("data-view") === "grid" ? "glitch" : "wipe");
  else if (el.id === "visor") cue("mask");
  else if (el.id === "print") cue("paper");
  else if (el.matches("a[href^='#']")) cue("slide");
  else cue("tap");
});
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse") return;
  const el = (e.target as Element).closest(
    "a,button,.portrait,.screen,.wheel,video",
  );
  if (!el || el.contains(e.relatedTarget as Node)) return;
  cue(
    el.matches(".portrait")
      ? "mask"
      : el.matches(".screen")
        ? "glitch"
        : "hover",
    1,
    180,
  );
});
const hero = document.querySelector<HTMLElement>(".hero")!;
const grid = document.querySelector<HTMLElement>("#workflow")!;
let step = 0;
function follow() {
  const isGrid = document.documentElement.classList.contains("grid");
  const progress = isGrid
    ? -grid.getBoundingClientRect().top /
      Math.max(1, grid.offsetHeight - innerHeight)
    : scrollY /
      Math.max(1, hero.parentElement!.offsetHeight - hero.offsetHeight);
  const next = Math.floor(Math.min(1, Math.max(0, progress)) * 12);
  if (next === step) return;
  const forward = next > step;
  step = next;
  if (!enabled) return;
  if (next === 12) {
    cue("lock");
    cue("impact");
  } else if (next === 1 && forward)
    cue(document.documentElement.classList.contains("red") ? "wipe" : "rise");
  else if (next % 3 === 0)
    cue(isGrid ? "track" : "slide", forward ? 1.1 : 0.83, 350);
  else cue("tick", 0.8 + step * 0.04, 110);
}
window.addEventListener("scroll", follow, { passive: true });
follow();
const effectSounds: Cue[] = ["speed", "mask", "track", "grade"];
const effects = [...document.querySelectorAll(".effect")];
const observer = new MutationObserver((entries) => {
  for (const entry of entries) {
    const el = entry.target as HTMLElement;
    if (el.matches(".effect[aria-current=step]"))
      cue(effectSounds[effects.indexOf(el)]);
    if (el.matches(".clips .active")) cue("wipe", 1.08, 300);
    if (el.matches("#c2 article"))
      cue("tick", el.matches(".passed") ? 1.25 : 0.9);
  }
});
for (const el of document.querySelectorAll(
  ".effect,.clips article,#c2 article",
))
  observer.observe(el, {
    attributes: true,
    attributeFilter: ["aria-current", "class"],
  });
const reveals = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        const el = entry.target;
        cue(
          el.matches("#c3 h2")
            ? "end"
            : el.matches(".grading")
              ? "grade"
              : el.matches("#c2 h2")
                ? "paper"
                : el.matches(".viewer")
                  ? "speed"
                  : "open",
          1,
          550,
        );
      }
  },
  { threshold: 0.35 },
);
for (const el of document.querySelectorAll(
  "#reels h2,.sequence .screen,.grading,#c2 h2,#c3 h2,.viewer",
))
  reveals.observe(el);
document
  .querySelector(".roll")
  ?.addEventListener("scroll", () => cue("slide", 1.2, 650));
document
  .querySelector(".lab input")
  ?.addEventListener("input", () => cue("tick", 1.2, 125));
export {};

