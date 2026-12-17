import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const hero = document.querySelector<HTMLElement>(".hero")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const red = () => document.documentElement.classList.contains("red");
const clock = hero.querySelector("output")!;
let x = 0,
  y = 0;
hero.addEventListener("pointermove", (e) => {
  x = e.clientX / innerWidth - 0.5;
  y = e.clientY / innerHeight - 0.5;
});
function optics() {
  const canvas = hero.querySelector("canvas")!;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 70);
  camera.position.z = 11;
  scene.environmentIntensity = 0.44;
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  room.dispose();
  pm.dispose();
  const rig = new T.Group();
  scene.add(rig);
  function metal(color: number, roughness = 0.32) {
    return new T.MeshStandardMaterial({ color, metalness: 0.87, roughness });
  }
  const black = metal(0x101015),
    edge = metal(0x88888d, 0.21),
    rubber = metal(0x141416, 0.56),
    gold = metal(0xffba48);
  const neon = new T.MeshBasicMaterial({ color: 0xcaff14 });
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    mat: T.Material,
    z = 0,
  ) {
    const obj = new T.Mesh(geo, mat);
    obj.position.z = z;
    parent.add(obj);
    return obj;
  }
  function ring(
    parent: T.Group,
    r: number,
    inner: number,
    d: number,
    m: T.Material,
    z = 0,
  ) {
    const h = d / 2,
      b = Math.min(h * 0.4, 0.016);
    const profile = [
      [inner, -h],
      [r - b, -h],
      [r, -h + b],
      [r, h - b],
      [r - b, h],
      [inner, h],
      [inner, -h],
    ];
    const obj = mesh(
      parent,
      new T.LatheGeometry(
        profile.map(([a, b]) => new T.Vector2(a, b)),
        96,
      ),
      m,
      z,
    );
    obj.rotation.x = Math.PI / 2;
  }
  function marks(
    parent: T.Group,
    r: number,
    n: number,
    d: number,
    z: number,
    m: T.Material,
    arc = 2 * Math.PI,
  ) {
    const inst = new T.InstancedMesh(new T.BoxGeometry(0.026, 0.032, d), m, n);
    const tmp = new T.Object3D();
    for (let j = 0; j < n; j++) {
      const a = (j * arc) / n;
      tmp.position.set(r * Math.cos(a), r * Math.sin(a), z);
      tmp.rotation.z = a;
      tmp.updateMatrix();
      inst.setMatrixAt(j, tmp.matrix);
    }
    parent.add(inst);
  }
  const widths = [0.56, 0.16, 0.18, 0.17, 0.34, 0.47, 0.24];
  let offset = 1.06;
  const pieces = widths.map((d, i) => {
    const part = new T.Group();
    rig.add(part);
    const end = offset - d / 2;
    offset -= d;
    if (i >= 1 && i <= 3) {
      const r = [0, 0.78, 0.95, 0.8][i];
      const glass = new T.MeshPhysicalMaterial({
        color: 0x849fae,
        roughness: 0.08,
        metalness: 0.3,
        transparent: true,
        opacity: 0.19,
        depthWrite: false,
        iridescence: 1,
      });
      mesh(part, new T.SphereGeometry(r, 64, 32), glass).scale.z = 0.13;
      ring(part, r, r - 0.023, 0.05, edge);
    } else {
      const r = i === 6 ? 0.83 : 1;
      ring(part, r, 0.7, d, black);
      ring(part, r + 0.006, 0.94, 0.024, edge, d / 2 - 0.02);
      ring(part, r + 0.01, 0.95, 0.035, rubber, -d / 2 + 0.03);
      if (i !== 6) marks(part, 1, 136, d * 0.56, 0, rubber);
      if (i === 0) {
        for (let j = 0; j < 7; j++)
          ring(
            part,
            0.91 - j * 0.033,
            0.86 - j * 0.033,
            0.025,
            j === 1 ? edge : black,
            0.285 - j * 0.025,
          );
        const pane = mesh(
          part,
          new T.SphereGeometry(0.705, 64, 32),
          new T.MeshPhysicalMaterial({
            color: 0x192134,
            metalness: 0.52,
            roughness: 0.12,
            iridescence: 1,
            clearcoat: 1,
          }),
          0.06,
        );
        pane.scale.z = 0.2;
        const coating = new T.ShaderMaterial({
          vertexShader:
            "varying vec3 pos; void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec3 pos;
void main(){
vec2 uv=pos.xy/.705;
float r=length(uv);
float glint=pow(max(0.,1.-length((uv-vec2(-.28,.4))*vec2(.7,2.))),6.);
vec3 c=vec3(.016,.024,.039)+vec3(.04,.11,.13)*smoothstep(.2,.9,r);
c+=vec3(.3,.4,.55)*glint;
c+=vec3(.12,.17,.07)*pow(max(0.,cos(r*48.)),12.)*r;
c+=vec3(.45,.7,.03)*(.012/(.012+abs(uv.y)))*exp(-3.*r);
c+=vec3(.73,1.,.2)*exp(-24.*r);
gl_FragColor=vec4(c,1.);
}`,
        });
        pane.material.dispose();
        pane.material = coating;
        ring(part, 1.014, 1, 0.022, neon, -0.19);
        marks(part, 1.017, 52, 0.075, 0.19, edge);
      } else if (i === 4) {
        for (let j = 0; j < 9; j++) {
          const a = (j * Math.PI * 2) / 9;
          const blade = mesh(
            part,
            new T.BoxGeometry(0.44, 0.48, 0.015),
            metal(0x353537 + j * 0x020202),
            j * 0.009,
          );
          blade.position.set(0.55 * Math.cos(a), 0.55 * Math.sin(a), j * 0.009);
          blade.rotation.z = a + 0.52;
        }
      } else if (i === 6) marks(part, 0.84, 10, 0.13, 0, gold, 1.45);
      else ring(part, 1.02, 0.98, 0.03, neon, 0.16);
    }
    return { part, end };
  });
  const key = new T.DirectionalLight(0xffffff, 3);
  key.position.set(2, 5, 2);
  scene.add(key);
  const rim = new T.PointLight(0xbfff00, 24);
  scene.add(rim);
  const ray = mesh(rig, new T.CylinderGeometry(0.006, 0.006, 32, 12), neon);
  ray.rotation.x = Math.PI / 2;
  let w = 0,
    h = 0;
  return (p: number, t: number) => {
    if (w !== hero.clientWidth || h !== hero.clientHeight) {
      w = hero.clientWidth;
      h = hero.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const mobile = w <= h;
    const size = Math.min(1.32, (w / h) * (mobile ? 0.82 : 0.635));
    rig.scale.setScalar(size * (1 + 0.28 * p));
    rig.position.set(
      mobile ? 0 : (w / h) * 1.08,
      mobile ? -0.73 : 0.44 + 0.05 * Math.sin(t),
      0,
    );
    rig.rotation.order = "ZXY";
    rig.rotation.set(
      0.02 + y * 0.14,
      -1.06 + 0.45 * p + x * 0.2,
      0.35 + 0.05 * Math.sin(t * 0.6),
    );
    pieces.forEach(({ part, end }, i) => {
      part.position.z = T.MathUtils.lerp(2.7 - i * 0.9, end, p);
      part.rotation.z = (i % 2 ? 1 : -1) * (p * 2 + 0.07 * Math.sin(t + i));
    });
    rim.position.set(rig.position.x + Math.sin(t) * 2, -1, 2);
    ray.visible = p < 0.92;
    renderer.render(scene, camera);
  };
}
let draw: ReturnType<typeof optics> | undefined;
let attempted = false;
let previous = -1;
const note = hero.querySelector(".opticNote span")!;
let last = -100;
function tick(now: number) {
  requestAnimationFrame(tick);
  if (document.documentElement.classList.contains("grid") || now - last < 30)
    return;
  if (!red() && !attempted) {
    attempted = true;
    try {
      draw = optics();
      hero.classList.add("live");
    } catch {
      hero.classList.add("fallback");
    }
  }
  last = now;
  const height = hero.parentElement!.offsetHeight - hero.offsetHeight;
  if (scrollY > height + hero.offsetHeight) return;
  const p = Math.max(0, Math.min(1, scrollY / Math.max(1, height)));
  if (p === previous && red()) return;
  previous = p;
  hero.style.setProperty("--p", String(p));
  const frames = Math.floor(p * 1440);
  clock.textContent = [
    Math.floor(frames / 1440),
    Math.floor(frames / 24) % 60,
    frames % 24,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  note.textContent =
    ["RACK FOCUS", "OPTICAL FLOW", "IRIS CONTROL", "LENS LOCK"][
      Math.min(3, Math.floor(p * 4))
    ] +
    " / " +
    Math.round(p * 100) +
    "%";
  if (!red())
    draw?.(
      T.MathUtils.smoothstep(p, 0, 0.95),
      reduced.matches ? 0 : now * 0.001,
    );
}
requestAnimationFrame(tick);
