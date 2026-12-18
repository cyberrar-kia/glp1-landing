/* Real 3D for v4: the bedside at midnight (and at 7 AM), the city the message crosses, phones, and the
   space where Selmo's interface panels float. One WebGL renderer; every call is a pure function of the
   parameters film.js passes (which come from t), and composites straight onto the 2D stage context.
   Palette: navy and lime only (plus the neutral greys and whites of the existing film). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920;
const NAVY = 0x0B1437, NAVY2 = 0x16225A, LIME = 0xC6F24E, LIMES = 0xF1FCCF, ST = 0xF6F7FB, S7 = 0xAEB6D0;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
const GL = renderer.domElement;

// ---------------------------------------------------------------- small helpers
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
const lerp = (a, b, u) => a + (b - a) * u;
const v3 = (a) => new THREE.Vector3(...a);
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8; if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  return t;
}
const texCache = new Map();
function liveTex(canvas) {            // a 2D canvas film.js redraws every frame
  let t = texCache.get(canvas);
  if (!t) { t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; texCache.set(canvas, t); }
  t.needsUpdate = true; return t;
}
function setCam(cam, o) {
  cam.fov = o.fov || cam.fov; cam.position.set(...o.pos); cam.up.set(...(o.up || [0, 1, 0])); cam.lookAt(...o.look);
  if (o.roll) cam.rotateZ(o.roll); cam.updateProjectionMatrix();
}
// draw the WebGL canvas (region) onto the stage
function blit(ctx, view, blur = 0, alpha = 1, ox = 0) {
  const [x, y, w, h] = view;
  ctx.save(); ctx.globalAlpha *= (alpha === undefined ? 1 : alpha); if (blur > .3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  ctx.drawImage(GL, x, y, w, h, x + (ox || 0), y, w, h); ctx.restore();
}
function renderView(scene, cam, view, clear = true) {
  const [x, y, w, h] = view;
  cam.aspect = w / h; cam.updateProjectionMatrix();
  renderer.setScissorTest(true);
  renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h);
  if (clear) renderer.clear(true, true, true);
  renderer.render(scene, cam);
}

// ---------------------------------------------------------------- the phone (one model, real size: 7.5 x 16 cm)
function makePhone(scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.16, 0.008, 4, 0.0095),
    new THREE.MeshPhysicalMaterial({ color: 0x121318, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }));
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.0695, 0.1545), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }));
  scr.position.z = 0.0041; g.add(scr);
  // glass: a faint sheen across the screen
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.0695, 0.1545), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, roughness: 0.05, metalness: 0, clearcoat: 1 }));
  glass.position.z = 0.0043; g.add(glass);
  g.scale.setScalar(scale); g.userData = { scr, body };
  return g;
}
function setScreen(phone, canvas, on = 1) {
  const m = phone.userData.scr.material;
  if (canvas) { m.map = liveTex(canvas); m.needsUpdate = true; }
  m.color.setScalar(on); m.opacity = 1;
}

// ---------------------------------------------------------------- BEDROOM
const BR = (() => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.02, 30);
  const NEAR = 1, FAR = 2;
  const mat = (c, r = 0.85, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, extra));
  const add = (m, layer, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; m.layers.set(layer); scene.add(m); return m; };
  // room
  add(new THREE.Mesh(new THREE.PlaneGeometry(12, 6), mat(0x0d1840, 0.95)), FAR, false).position.set(0, 3, -1.12);           // back wall
  const side = add(new THREE.Mesh(new THREE.PlaneGeometry(6, 6), mat(0x0d1840, 0.95)), FAR, false); side.rotation.y = Math.PI / 2; side.position.set(-0.9, 3, 1);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mat(0x0a1233, 0.9)), FAR, false); floor.rotation.x = -Math.PI / 2;
  // window with blinds on the back wall, right of the bed: the city glows through it
  const cityGlow = canvasTex(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16225A'); g.addColorStop(1, '#2b3a78'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) { const x = rnd() * w, y = h * (.45 + rnd() * .55), r = 2 + rnd() * 6; c.fillStyle = rnd() < .25 ? 'rgba(198,242,78,.85)' : 'rgba(241,252,207,.8)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  });
  const win = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ map: cityGlow, toneMapped: false })), FAR, false, false);
  win.position.set(2.15, 1.55, -1.11);
  const slats = new THREE.Group(); scene.add(slats);
  for (let i = 0; i < 18; i++) { const s = add(new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.035, 0.02), mat(0x1c2a66, 0.6)), FAR, false, false); s.position.set(2.15, 0.93 + i * 0.072, -1.09); s.rotation.x = 0.5; }
  // bed
  add(new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.9, 0.08, 3, 0.03), mat(0x1a2760, 0.7)), FAR).position.set(1.25, 0.85, -1.06);   // headboard
  add(new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.32, 2.05, 4, 0.06), mat(0x14205a, 0.9)), FAR).position.set(1.25, 0.24, 0.0);     // base+mattress
  const pil = add(new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.16, 0.42, 6, 0.075), mat(0xc9cfe2, 0.95)), FAR); pil.position.set(0.86, 0.47, -0.77); pil.rotation.z = 0.06;
  const pil2 = add(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.15, 0.4, 6, 0.07), mat(0xb9c0d8, 0.95)), FAR); pil2.position.set(1.66, 0.46, -0.8);
  // duvet: displaced sheet over the sleeper (on her side, back to camera, head on the left pillow)
  const dg = new THREE.PlaneGeometry(1.98, 1.6, 120, 100); dg.rotateX(-Math.PI / 2);
  const P = dg.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i);
    const bx = x - (-0.38), bz = z - 0.05;                          // body axis along z at x≈0.87 (local -0.38)
    const body = Math.exp(-(bx * bx) / 0.05) * (z < 0.8 ? 0.2 : 0.2 * Math.exp(-((z - .8) ** 2) / .05)) * (z < -0.62 ? Math.exp(-((z + .62) ** 2) / .004) : 1);
    const shoulder = 0.09 * Math.exp(-((bx + .02) ** 2) / .02 - ((z + .55) ** 2) / .03);
    const hip = 0.07 * Math.exp(-((bx + .05) ** 2) / .03 - ((z - .05) ** 2) / .05);
    const fold = 0.012 * Math.sin(x * 9 + z * 4) + 0.008 * Math.sin(z * 13 - x * 3);
    const edge = x > 0.92 || x < -0.92 ? -0.12 * Math.min(1, (Math.abs(x) - .92) / .07) : 0;
    P.setY(i, body + shoulder + hip + fold + edge);
  }
  dg.computeVertexNormals();
  const duvet = add(new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x223172, roughness: 0.92, side: THREE.DoubleSide })), FAR);
  duvet.position.set(1.25, 0.42, 0.25);
  // her: on her side, back to the camera, head on the near pillow under a satin bonnet; one arm out over the duvet
  const skin = new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: 0.55 });
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xd9ef9a, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color(LIMES), sheenRoughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const head = add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skin), FAR); head.scale.set(0.085, 0.1, 0.095); head.position.set(0.86, 0.62, -0.7);
  const bonnet = add(new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), satin), FAR);
  bonnet.scale.set(0.1, 0.1, 0.118); bonnet.position.set(0.85, 0.645, -0.735); bonnet.rotation.set(-0.2, 0, 0.35);
  const brim = add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 14, 48), satin), FAR);
  brim.scale.set(0.088, 0.088, 0.092); brim.position.set(0.875, 0.615, -0.655); brim.rotation.set(0.35, -0.95, 0.1);
  const neck = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 8, 20), skin), FAR); neck.position.set(0.84, 0.565, -0.58); neck.rotation.set(1.35, 0, 0.25);
  const arm = new THREE.CatmullRomCurve3([v3([0.72, 0.66, -0.47]), v3([0.69, 0.68, -0.28]), v3([0.73, 0.66, -0.08]), v3([0.85, 0.63, 0.04]), v3([0.98, 0.62, 0.0])]);
  add(new THREE.Mesh(new THREE.TubeGeometry(arm, 40, 0.036, 14, false), skin), FAR);
  const hand = add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin), FAR); hand.scale.set(0.05, 0.022, 0.035); hand.position.set(1.0, 0.615, -0.005);
  const sh = add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin), FAR); sh.scale.set(0.05, 0.045, 0.06); sh.position.set(0.72, 0.655, -0.47);
  // nightstand (near layer) with a lamp (off) and her phone
  add(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.52, 0.4, 4, 0.025), mat(0x1b2965, 0.55)), NEAR).position.set(0.0, 0.26, -0.78);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.008, 0.005), mat(0x2a3a80, 0.4)), NEAR, false).position.set(0, 0.36, -0.578);  // drawer line
  const lamp = new THREE.Group(); scene.add(lamp);
  const lb = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 24), mat(0x2a3a80, 0.4)), NEAR); lb.position.set(-0.12, 0.62, -0.88);
  const ls = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.13, 32, 1, true), mat(0xdfe3ef, 0.9, { side: THREE.DoubleSide })), NEAR); ls.position.set(-0.12, 0.77, -0.88);
  const phone = makePhone(1); phone.rotation.set(-Math.PI / 2, 0, 0.32); phone.position.set(0.05, 0.525, -0.72);
  phone.traverse(o => o.layers.set(NEAR)); scene.add(phone);
  // light
  const hemi = new THREE.HemisphereLight(0x3a4a9a, 0x0b1437, 0.55); hemi.layers.enableAll(); scene.add(hemi);
  const blinds = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.filter = 'blur(3px)'; for (let i = 0; i < 22; i++) c.fillRect(0, i * h / 22 + 3, w, h / 22 - 5); }, { linear: true });
  const moon = new THREE.SpotLight(0xc8d2f2, 22, 9, 0.42, 0.5, 1.2); moon.position.set(2.4, 1.9, -0.9); moon.target.position.set(0.9, 0.5, -0.2);
  moon.map = blinds; moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0008; moon.shadow.radius = 4;
  moon.layers.enableAll(); moon.shadow.camera.layers.enableAll(); scene.add(moon); scene.add(moon.target);
  const glow = new THREE.PointLight(0xeef6d8, 0, 1.1, 2); glow.position.set(0.05, 0.6, -0.72); glow.layers.enableAll(); scene.add(glow);
  const fill = new THREE.DirectionalLight(0xffffff, 0); fill.position.set(2, 3, 2); fill.layers.enableAll(); scene.add(fill);
  return { scene, cam, phone, moon, glow, hemi, fill, NEAR, FAR, win };
})();

/* o: cam {pos, look, fov}, screen (canvas), on (screen brightness 0..1), buzz (seconds since buzz start or -1),
   dawn 0..1, focus 0 = phone sharp, 1 = bed sharp, view [x,y,w,h], alpha */
function bedroom(ctx, o) {
  const B = BR, view = o.view || [0, 0, W, H];
  setCam(B.cam, o.cam);
  const on = o.on || 0, dawn = o.dawn || 0;
  setScreen(B.phone, o.screen, lerp(0.04, 1, on));
  const bz = o.buzz >= 0 && o.buzz < 0.9 ? Math.sin(o.buzz * 95) * 0.0018 * (1 - o.buzz / 0.9) : 0;
  B.phone.position.x = 0.05 + bz; B.phone.rotation.z = 0.32 + bz * 6;
  B.glow.intensity = on * 1.6 * (1 - dawn * .6);
  B.moon.color.set(0xc8d2f2).lerp(new THREE.Color(LIMES), dawn); B.moon.intensity = lerp(26, 70, dawn);
  B.hemi.intensity = lerp(0.55, 1.6, dawn); B.hemi.color.set(0x3a4a9a).lerp(new THREE.Color(0xdfe6f6), dawn);
  B.fill.intensity = lerp(0, 1.2, dawn);
  const f = o.focus || 0, bNear = 9 * f, bFar = 9 * (1 - f) + 1.5;
  B.cam.layers.set(B.FAR); renderView(B.scene, B.cam, view, true); blit(ctx, view, bFar, o.alpha);
  B.cam.layers.set(B.NEAR); renderView(B.scene, B.cam, view, true); blit(ctx, view, bNear, o.alpha);
  B.cam.layers.enableAll();
}
// where her phone's screen is on stage (for 2D overlays and transitions): corners projected through the camera
function bedroomScreenQuad(o) {
  const B = BR; setCam(B.cam, o.cam); B.cam.aspect = (o.view ? o.view[2] / o.view[3] : W / H); B.cam.updateProjectionMatrix();
  B.phone.updateMatrixWorld(true);
  const view = o.view || [0, 0, W, H];
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    const p = new THREE.Vector3(sx * 0.0695 / 2, sy * 0.1545 / 2, 0.0042).applyMatrix4(B.phone.userData.scr.matrixWorld).project(B.cam);
    return [view[0] + (p.x * .5 + .5) * view[2], view[1] + (1 - (p.y * .5 + .5)) * view[3]];
  });
}

// ---------------------------------------------------------------- TOBI'S PHONE (the shopper, top half of the open)
const TP = (() => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  const phone = makePhone(1); scene.add(phone);
  const hemi = new THREE.HemisphereLight(0x5060b0, 0x0b1437, 1.2); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-0.3, 0.5, 0.6); scene.add(key);
  // his room: a soft wall far behind, the screen's light on it
  const bok = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#0B1437'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 50; const g = c.createRadialGradient(x, y, 0, x, y, r); const col = rnd() < .3 ? '198,242,78' : '174,182,208'; g.addColorStop(0, `rgba(${col},.32)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: bok, toneMapped: false })); back.position.set(0, 0, -0.9); scene.add(back);
  const glow = new THREE.PointLight(0xeef6d8, 0.5, 0.5, 2); glow.position.set(0, 0, 0.08); scene.add(glow);
  return { scene, cam, phone, back };
})();
/* o: screen canvas, rot [x,y,z], pos [x,y,z], cam {pos, look, fov}, view, alpha, bgA */
function shopperPhone(ctx, o) {
  const P = TP; setCam(P.cam, o.cam);
  setScreen(P.phone, o.screen, 1);
  P.phone.rotation.set(...(o.rot || [0, 0, 0])); P.phone.position.set(...(o.pos || [0, 0, 0]));
  P.back.material.opacity = o.bgA === undefined ? 1 : o.bgA; P.back.material.transparent = true;
  renderView(P.scene, P.cam, o.view || [0, 0, W, H], true); blit(ctx, o.view || [0, 0, W, H], 0, o.alpha, o.ox);
}
function shopperScreenQuad(o) {
  const P = TP; setCam(P.cam, o.cam); const view = o.view || [0, 0, W, H]; P.cam.aspect = view[2] / view[3]; P.cam.updateProjectionMatrix();
  P.phone.rotation.set(...(o.rot || [0, 0, 0])); P.phone.position.set(...(o.pos || [0, 0, 0])); P.phone.updateMatrixWorld(true);
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    const p = new THREE.Vector3(sx * 0.0695 / 2, sy * 0.1545 / 2, 0.0042).applyMatrix4(P.phone.userData.scr.matrixWorld).project(P.cam);
    return [view[0] + (p.x * .5 + .5) * view[2], view[1] + (1 - (p.y * .5 + .5)) * view[3]];
  });
}

// ---------------------------------------------------------------- CITY (Lagos at night, the message crossing it)
const CT = (() => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NAVY, 0.013);
  const cam = new THREE.PerspectiveCamera(48, W / H, 0.1, 400);
  const sky = canvasTex(64, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060c24'); g.addColorStop(.6, '#0B1437'); g.addColorStop(1, '#1e2c6a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  scene.background = sky;
  const facade = (lit) => canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#0f1a48'; c.fillRect(0, 0, w, h);
    for (let y = 10; y < h; y += 24) for (let x = 8; x < w; x += 22) {
      const on = rnd() < lit; c.fillStyle = on ? (rnd() < .3 ? '#C6F24E' : '#F1FCCF') : '#16225A'; c.globalAlpha = on ? .55 + rnd() * .45 : 1; c.fillRect(x, y, 12, 14);
    }
    c.globalAlpha = 1;
  });
  const tex = [facade(.16), facade(.28), facade(.1)];
  const mats = tex.map(t => new THREE.MeshStandardMaterial({ color: 0x1a2660, roughness: .8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.0 }));
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  const N = 900, meshes = mats.map(m => new THREE.InstancedMesh(box, m, N));
  const counts = [0, 0, 0], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pp = new THREE.Vector3();
  const tops = [];
  for (let gx = -16; gx <= 16; gx++) for (let gz = -60; gz <= 8; gz++) {
    if (gx % 4 === 0 || gz % 5 === 0) continue;                // streets
    if (rnd() < .12) continue;
    const h = 2 + Math.pow(rnd(), 2.2) * 21;
    const k = Math.floor(rnd() * 3); if (counts[k] >= N) continue;
    const w = 2.1 + rnd() * .6, d = 2.1 + rnd() * .6;
    Pp.set(gx * 3, 0, gz * 3); S.set(w, h, d); M4.compose(Pp, Q, S); meshes[k].setMatrixAt(counts[k]++, M4);
    tops.push([gx * 3, h, gz * 3]);
  }
  meshes.forEach((m, i) => { m.count = counts[i]; m.instanceMatrix.needsUpdate = true; scene.add(m); });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x0a1233, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // street lights: lime-white points along streets
  const sp = []; for (let gz = -60; gz <= 8; gz += 1) for (const gx of [-12, -4, 4, 12]) sp.push(gx * 3 + (rnd() - .5), .3, gz * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: LIMES, size: .35, transparent: true, opacity: .8, fog: true })));
  const stars = []; for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, e = .25 + rnd() * .9; stars.push(Math.cos(a) * 300 * Math.cos(e), 300 * Math.sin(e), Math.sin(a) * 300 * Math.cos(e) - 100); }
  const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  scene.add(new THREE.Points(stg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, sizeAttenuation: false, fog: false, transparent: true, opacity: .7 })));
  scene.add(new THREE.HemisphereLight(0x3a4a9a, 0x0b1437, .9));
  const dl = new THREE.DirectionalLight(0xaeb6d0, .7); dl.position.set(-30, 60, 20); scene.add(dl);
  // the message's path: from Tobi's side of town, hopping the roofs, into one window on the far tower
  const path = new THREE.CatmullRomCurve3([v3([12, 22, 26]), v3([7, 26, 8]), v3([2, 27.5, -16]), v3([-1.5, 25.5, -38]), v3([0, 21.5, -55]), v3([0, 20.2, -62.2])]);
  const tubeG = new THREE.TubeGeometry(path, 400, .12, 10, false);
  const tubeM = new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: .95, toneMapped: false, fog: false });
  const tube = new THREE.Mesh(tubeG, tubeM); scene.add(tube);
  const halo = canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(241,252,207,1)'); g.addColorStop(.25, 'rgba(198,242,78,.85)'); g.addColorStop(1, 'rgba(198,242,78,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending })); head.scale.setScalar(1.7); head.material.opacity = .85; scene.add(head);
  // her building and window, at the end of the path
  const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 34, 8).translate(0, 17, 0), new THREE.MeshStandardMaterial({ color: 0x1a2660, roughness: .8, emissive: 0xffffff, emissiveMap: tex[2], emissiveIntensity: .8 }));
  tower.position.set(0, 0, -66.3); scene.add(tower);
  const slatT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9aa6d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a4a8a'; for (let y = 4; y < h; y += 16) c.fillRect(0, y, w, 7); c.strokeStyle = '#0b1437'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.fillStyle = '#0b1437'; c.fillRect(w / 2 - 5, 0, 10, h); });
  const winM = new THREE.MeshBasicMaterial({ color: 0x2a3a80, map: slatT, toneMapped: false }); const winQ = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), winM); winQ.position.set(0, 20.2, -62.28); scene.add(winQ);
  return { scene, cam, path, tube, tubeG, head, winM };
})();
/* o: u (0..1 progress of the message along its path), camU (camera's follow progress), arrive 0..1 (the window lights), view */
function city(ctx, o) {
  const C3 = CT, u = Math.max(0.001, Math.min(1, o.u));
  const n = C3.tubeG.index.count; C3.tubeG.setDrawRange(0, Math.floor(n * u / 6) * 6);
  const hp = C3.path.getPointAt(u), tan = C3.path.getTangentAt(Math.min(.999, u)); C3.head.position.copy(hp); C3.head.visible = u < .995;
  // chase camera: behind and above the light, looking past it; at the end it settles on her window
  const pos = hp.clone().addScaledVector(tan, -7.5).add(new THREE.Vector3(1.4, 3.0, 0));
  const look = hp.clone().addScaledVector(tan, 6);
  const k = Math.pow(Math.max(0, (u - .74) / .26), 1.6);
  pos.lerp(new THREE.Vector3(3.4, 22.6, -55.2), k); look.lerp(new THREE.Vector3(0, 20.2, -62.3), k);
  setCam(C3.cam, { pos: pos.toArray(), look: look.toArray(), fov: lerp(50, 32, k), roll: (o.roll || 0) * (1 - k) });
  C3.winM.color.set(0x2a3a80).lerp(new THREE.Color(LIMES), o.arrive || 0);
  renderView(C3.scene, C3.cam, o.view || [0, 0, W, H], true); blit(ctx, o.view || [0, 0, W, H], 0, o.alpha, o.ox);
}

// ---------------------------------------------------------------- PANELS (Selmo's interface, floating in light)
const PN = (() => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
  const shadowT = canvasTex(256, 256, (c, w, h) => { c.filter = 'blur(22px)'; c.fillStyle = 'rgba(11,20,55,.55)'; c.beginPath(); c.roundRect(48, 48, w - 96, h - 96, 26); c.fill(); });
  const gridT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#F6F7FB'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(11,20,55,.07)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }, { repeat: [40, 20] });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: gridT, toneMapped: false })); back.position.set(5, 0, -9); scene.add(back);
  scene.fog = new THREE.Fog(ST, 6, 26);
  const items = new Map();
  function item(key, wpx, hpx) {
    let it = items.get(key); if (it) return it;
    const k = 1 / 1000;                                 // 1000 px of panel = 1 world unit
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(wpx * k * 1.18, hpx * k * 1.18), new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, opacity: .5 }));
    sh.position.set(0.03, -0.06, -0.06); g.add(sh);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(wpx * k, hpx * k), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }));
    g.add(pl); scene.add(g); it = { g, pl, sh }; items.set(key, it); return it;
  }
  return { scene, cam, item, items };
})();
/* o: cam {pos, look, fov, roll}, panels: [{key, canvas, w, h (px), pos, rot, scale, alpha}], view, bg (0..1 light ground), alpha */
function panels(ctx, o) {
  setCam(PN.cam, o.cam);
  const seen = new Set();
  for (const p of o.panels) {
    const it = PN.item(p.key, p.w, p.h); seen.add(p.key);
    it.g.visible = (p.alpha === undefined ? 1 : p.alpha) > 0.002;
    if (!it.g.visible) continue;
    it.pl.material.map = liveTex(p.canvas); it.pl.material.needsUpdate = true;
    it.pl.material.opacity = p.alpha === undefined ? 1 : p.alpha; it.sh.material.opacity = .5 * it.pl.material.opacity * (p.shadow === undefined ? 1 : p.shadow);
    it.g.position.set(...p.pos); it.g.rotation.set(...(p.rot || [0, 0, 0])); it.g.scale.setScalar(p.scale || 1);
    it.g.renderOrder = p.order || 0;
  }
  for (const [k, it] of PN.items) if (!seen.has(k)) it.g.visible = false;
  renderView(PN.scene, PN.cam, o.view || [0, 0, W, H], true); blit(ctx, o.view || [0, 0, W, H], 0, o.alpha, o.ox);
}
// project a world point through the panel camera (for 2D overlays tied to a panel)
function panelPoint(o, xyz) {
  setCam(PN.cam, o.cam); PN.cam.aspect = W / H; PN.cam.updateProjectionMatrix();
  const p = v3(xyz).project(PN.cam); return [(p.x * .5 + .5) * W, (1 - (p.y * .5 + .5)) * H];
}

// ---------------------------------------------------------------- PHONES (where Amaka lives: three channels)
const PH = (() => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 20);
  const phones = [0, 1, 2].map(() => { const p = makePhone(1); scene.add(p); return p; });
  scene.add(new THREE.HemisphereLight(0x8090d0, 0x0b1437, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-.4, .6, .8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xC6F24E, 1.2); rim.position.set(.6, .2, -.5); scene.add(rim);
  return { scene, cam, phones };
})();
/* o: cam, phones: [{screen, pos, rot, on}], view, alpha */
function channelPhones(ctx, o) {
  setCam(PH.cam, o.cam);
  o.phones.forEach((p, i) => { const ph = PH.phones[i]; ph.visible = p.alpha === undefined || p.alpha > 0; setScreen(ph, p.screen, p.on === undefined ? 1 : p.on); ph.position.set(...p.pos); ph.rotation.set(...p.rot); ph.scale.setScalar(p.scale || 1); });
  renderView(PH.scene, PH.cam, o.view || [0, 0, W, H], true); blit(ctx, o.view || [0, 0, W, H], 0, o.alpha, o.ox);
}
function channelScreenQuad(o, i) {
  setCam(PH.cam, o.cam); PH.cam.aspect = W / H; PH.cam.updateProjectionMatrix();
  const p = o.phones[i], ph = PH.phones[i]; ph.position.set(...p.pos); ph.rotation.set(...p.rot); ph.scale.setScalar(p.scale || 1); ph.updateMatrixWorld(true);
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    const q = new THREE.Vector3(sx * 0.0695 / 2, sy * 0.1545 / 2, 0.0042).applyMatrix4(ph.userData.scr.matrixWorld).project(PH.cam);
    return [(q.x * .5 + .5) * W, (1 - (q.y * .5 + .5)) * H];
  });
}

window.S3D = { bedroom, bedroomScreenQuad, shopperPhone, shopperScreenQuad, city, panels, panelPoint, channelPhones, channelScreenQuad, gl: GL };
window.dispatchEvent(new Event('s3d-ready'));
