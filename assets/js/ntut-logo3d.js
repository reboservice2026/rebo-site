// Hero: the NTUT (Taipei Tech) logo as a lightly extruded 3D object that turns to follow the pointer.
// Same interface as the old ribbons module: render / pulse / setCharge / setStatic / renderOnce / dispose.
// Look: flat brand colours on the faces, darker side walls, soft matte light. No glow, no bloom, no gloss.
import * as THREE from 'three';
import { NTUT_LOGO } from './ntut-logo-data.js';

// Brand colours sampled from the supplied logo. On the dark hero "TAIPEI" is drawn light and "TECH" a
// lighter gray: the usual reversed-logo treatment. Shapes and proportions are left exactly as traced.
const LAYERS = {
  blue: { color: '#2f3b94', depth: 10, z: 34, bevel: 0 },
  green: { color: '#0c9649', depth: 9, z: 18, bevel: 0 },
  white: { color: '#f2f2ef', depth: 14, z: 0, bevel: 1 },
  gray: { color: '#9a9b9f', depth: 14, z: 0, bevel: 1 },
};
const CAM_D = 1800; // camera distance in CSS pixels (1 world unit = 1 CSS px at z = 0)

const toV2 = (arr) => {
  const v = [];
  for (let i = 0; i < arr.length; i += 2) v.push(new THREE.Vector2(arr[i], arr[i + 1]));
  return v;
};
function toShape(part) {
  const s = new THREE.Shape(toV2(part.o));
  part.h.forEach((h) => s.holes.push(new THREE.Path(toV2(h))));
  return s;
}
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ textTop?: () => number | null }} [opts] textTop: y (CSS px, from the hero's top) where the
 *   hero text block starts. On narrow screens the logo is fitted into the space above it.
 */
export function createLogoHero(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping; // keep the brand colours as they are
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr());

  // Matte (Lambert) light, balanced so a face pointing at the camera shows exactly its brand colour:
  // (ambient 0.76 + key 0.3 × cos 37.5°) ≈ 1.0, times π because three.js lights are physically based
  // (Lambert divides by π). Tilting brightens or darkens the faces a little.
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 0.76 * Math.PI));
  const key = new THREE.DirectionalLight(0xffffff, 0.3 * Math.PI);
  key.position.set(-0.6, 0.9, 1.4);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(30, 1, 10, CAM_D * 3);
  camera.position.set(0, 0, CAM_D);

  const group = new THREE.Group();
  scene.add(group);

  const disposables = [];
  const layerGroups = {};
  const stripes = [];

  for (const [name, cfg] of Object.entries(LAYERS)) {
    const layer = new THREE.Group();
    layer.position.z = cfg.z;
    group.add(layer);
    layerGroups[name] = layer;

    const face = new THREE.Color(cfg.color);
    const faceMat = new THREE.MeshLambertMaterial({ color: face });
    const sideMat = new THREE.MeshLambertMaterial({ color: face.clone().multiplyScalar(0.42) });
    disposables.push(faceMat, sideMat);

    const opts = {
      depth: cfg.depth,
      curveSegments: 1,
      bevelEnabled: cfg.bevel > 0,
      bevelThickness: cfg.bevel,
      bevelSize: cfg.bevel * 0.8,
      bevelSegments: 2,
    };
    const parts = NTUT_LOGO.groups[name];
    const build = (shapes) => {
      const geo = new THREE.ExtrudeGeometry(shapes, opts);
      geo.translate(0, 0, -(cfg.depth + cfg.bevel)); // front face sits at the layer's z
      disposables.push(geo);
      const mesh = new THREE.Mesh(geo, [faceMat, sideMat]);
      layer.add(mesh);
      return mesh;
    };
    if (name === 'green') {
      // one mesh per stripe so they can ripple one after another
      parts
        .map((p) => ({ p, cy: p.o.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) / (p.o.length / 2) }))
        .sort((a, b) => b.cy - a.cy)
        .forEach(({ p }) => stripes.push(build([toShape(p)])));
    } else {
      build(parts.map(toShape));
    }
  }

  // state
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let charge = 0;
  let chargeTarget = 0;
  let vel = 0;
  let spinStart = -1;
  let lastT = 0;
  let isStatic = false;
  let W = 1;
  let H = 1;
  let scale = 1;
  let anchor = { x: 0, y: 0 };

  function layout() {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr());
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 2 / CAM_D) * 180) / Math.PI;
    const narrow = W < 900;
    const aspect = NTUT_LOGO.width / NTUT_LOGO.height;
    if (narrow) {
      // fit between the nav bar and the top of the hero text, never wider than 80% of the screen
      const navH = 76;
      const tt = opts.textTop?.();
      const bottom = tt && tt > navH + 80 ? tt - 18 : H * 0.48;
      const band = Math.max(60, bottom - navH);
      const height = Math.min(band * 0.86, (W * 0.8) / aspect);
      scale = (height * aspect) / NTUT_LOGO.width;
      anchor = { x: W * 0.5, y: navH + band / 2 };
    } else {
      scale = Math.min(W * 0.39, H * 0.86) / NTUT_LOGO.width;
      anchor = { x: W * 0.665, y: H * 0.37 };
    }
    // Perspective makes nearer layers look bigger; shrink each one so that, at rest, all layers line up
    // exactly like the flat logo. Tilting then reveals the depth.
    for (const [name, cfg] of Object.entries(LAYERS)) {
      const c = (CAM_D - cfg.z * scale) / CAM_D;
      layerGroups[name].scale.set(c, c, 1);
    }
    if (isStatic) render(2.0, { scrollP: 0, velocity: 0, visible: true }); // resizing clears the canvas
  }
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);

  const onMove = (e) => {
    // follow the mouse (and pen) only: on phones a scroll swipe also sends pointermove, and nothing
    // like mouseleave would ever reset it, so the logo would stay stuck tilted toward the last touch
    if (e.pointerType === 'touch') return;
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onLeave = () => {
    pointer.tx = 0;
    pointer.ty = 0;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);

  function render(timeSec, { scrollP = 0, velocity = 0, visible = true } = {}) {
    if (!visible) return;
    lastT = timeSec;
    charge += (chargeTarget - charge) * 0.06;
    chargeTarget *= 0.985;
    vel += (Math.min(Math.abs(velocity), 3) - vel) * 0.08;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    // one full turn after a pulse (the Re·Bo logo easter egg)
    let spin = 0;
    let since = Infinity;
    if (spinStart >= 0) {
      since = timeSec - spinStart;
      const p = clamp01(since / 1.6);
      spin = easeInOut(p) * Math.PI * 2;
      if (p >= 1) spinStart = -1;
    }

    // the logo turns to face the pointer, drifts a little, and leans back as the page scrolls
    const idle = isStatic ? 0 : 1;
    group.rotation.set(
      pointer.y * 0.3 + Math.sin(timeSec * 0.27) * 0.025 * idle - scrollP * 0.35 + vel * 0.02,
      pointer.x * 0.42 + Math.sin(timeSec * 0.35) * 0.04 * idle + charge * 0.12 + spin,
      Math.sin(timeSec * 0.2) * 0.008 * idle
    );
    group.scale.setScalar(scale * (1 + charge * 0.03 + scrollP * 0.06));
    group.position.y = Math.sin(timeSec * 0.6) * 4 * idle;

    // green stripes ripple outward one after another after a pulse or while a CTA is hovered
    stripes.forEach((m, i) => {
      const w = since < 2.4 ? Math.sin(Math.PI * clamp01((since - 0.25 - i * 0.05) / 0.55)) : 0;
      m.position.x = w * 26 + charge * Math.sin(timeSec * 3 - i * 0.5) * 3;
    });

    const lx = anchor.x + pointer.x * 14;
    const ly = anchor.y + pointer.y * 8 - scrollP * 0.22 * H;
    camera.setViewOffset(W, H, W / 2 - lx, H / 2 - ly, W, H); // look straight at the logo wherever it sits
    renderer.render(scene, camera);
  }

  layout();

  return {
    render,
    /** re-measure (e.g. after web fonts change the height of the hero text) */
    relayout: layout,
    /** brief burst: the logo does one turn and the stripes ripple; used by the Re·Bo logo easter egg */
    pulse(amount = 1) {
      chargeTarget = Math.max(chargeTarget, amount * 0.6);
      if (!isStatic && spinStart < 0) spinStart = lastT;
    },
    setCharge(v) {
      chargeTarget = Math.max(chargeTarget, v);
    },
    /** reduced-motion mode: draw a single still frame and keep it on resize */
    setStatic(value = true) {
      isStatic = value;
      if (value) render(2.0, { scrollP: 0, velocity: 0, visible: true });
    },
    renderOnce(timeSec = 0) {
      render(timeSec, { scrollP: 0, velocity: 0, visible: true });
    },
    dispose() {
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
