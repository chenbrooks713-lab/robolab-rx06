const T = THREE,
  V = T.Vector3,
  pi = Math.PI;
let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch {
  document.querySelector('#world').innerHTML =
    '<p style="padding:80px 30px">三维视图需要 WebGL。请使用支持硬件加速的新版 Chrome 或 Edge 打开。</p>';
  throw Error('WebGL unavailable');
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.05, 120),
  host = $('#world'),
  canvas = renderer.domElement;
host.append(canvas);
renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
scene.fog = new T.FogExp2(0x1b222b, 0.039);
function group(parent, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  parent.add(a);
  return a;
}
const cache = {},
  mats = {};
function mat(color) {
  return typeof color === 'object'
    ? color
    : (mats[color] ??= new T.MeshStandardMaterial({ color, roughness: 0.49, metalness: 0.19 }));
}
function mesh(parent, geo, col, x, y, z) {
  let a = new T.Mesh(geo, mat(col));
  a.position.set(x, y, z);
  parent.add(a);
  a.castShadow = a.receiveShadow = true;
  return a;
}
function box(p, x, y, z, w, h, d, c, r = 0) {
  let k = [w, h, d, r].join();
  return mesh(
    p,
    (cache[k] ??= r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)),
    c,
    x,
    y,
    z,
  );
}
function cyl(p, x, y, z, r, h, c, axis = 'y', n = 36) {
  let k = 'c' + [r, h, n].join(),
    a = mesh(p, (cache[k] ??= new T.CylinderGeometry(r, r, h, n)), c, x, y, z);
  if (axis === 'z') a.rotation.x = pi / 2;
  if (axis === 'x') a.rotation.z = pi / 2;
  return a;
}
function cable(p, pts, r, c) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => new V(...a))), 24, r, 8, false),
    c,
    0,
    0,
    0,
  );
}
function texture(w, h, draw) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  let m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  return m;
}
function decal(p, x, y, z, w, h, text, color = '#fff', dir = 1) {
  let map = texture(512, 128, (ctx) => {
    ctx.font = '900 98px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 100, 505);
  });
  let a = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
  a.castShadow = a.receiveShadow = false;
  a.rotation.y = dir === 1 ? 0 : pi;
  return a;
}
const gold = 0xffae10,
  light = 0xffbf16,
  dark = 0x202833,
  black = 0x10151b,
  steel = 0x718093,
  edge = 0x424f61,
  silver = 0xbac6d0,
  rubber = 0x15191f,
  glow = (c) => new T.MeshBasicMaterial({ color: c }),
  cyan = glow(0x71faff),
  led = glow(0x6bf4a7);
scene.add(new T.HemisphereLight(0xf4f8ff, 0xc0c9df, 1.52));
function sun(x, y, z, c, p) {
  let l = new T.DirectionalLight(c, p);
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
const keyLight = sun(2, 8, 5, 0xfff1dc, 2.25);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
Object.assign(keyLight.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7, near: 0.5, far: 32 });
keyLight.shadow.normalBias = 0.012;
keyLight.shadow.bias = -0.00035;
scene.add(keyLight.target);
sun(-3, 4, -5, 0xd9ecff, 2.8);
sun(6, 2, -3, 0xc4d7ff, 0.9);
const floorMap = texture(1024, 1024, (ctx, w, h) => {
  ctx.fillStyle = '#333d49';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 45000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#ffffff09' : '#0000000b';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  for (let x = 0; x < w; x += 128) {
    ctx.fillStyle = x ? '#9eb4c31c' : '#b8d8f32b';
    ctx.fillRect(x, 0, 2, h);
    ctx.fillRect(0, x, w, 2);
  }
  for (let x = 0; x < w; x += 256)
    for (let y = 0; y < h; y += 256) {
      ctx.fillStyle = '#b7cde067';
      ctx.fillRect(x - 7, y, 16, 2);
      ctx.fillRect(x, y - 7, 2, 16);
    }
});
floorMap.wrapS = floorMap.wrapT = T.RepeatWrapping;
floorMap.repeat.set(16, 16);
const floor = mesh(
  scene,
  new T.PlaneGeometry(128, 128),
  new T.MeshStandardMaterial({ map: floorMap, roughness: 0.88 }),
  0,
  -0.012,
  0,
);
floor.castShadow = false;
floor.rotation.x = -pi / 2;
const bay = group(scene),
  arena = group(scene),
  robot = group(scene),
  modules = Array.from({ length: 5 }, () => group(robot)),
  [frame, left, right, control, pivot] = modules;
const axis = group(pivot, -0.27, 1.64, 0),
  upper = group(axis),
  elbow = group(upper, 1.95, 0, 0),
  gripper = group(elbow, 1.84, 0, 0);
modules.push(upper, gripper);
function shadow(p, x, y, z, w, d, opacity) {
  let a = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: texture(128, 128, (ctx) => {
        let g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
        g.addColorStop(0, '#000');
        g.addColorStop(1, '#0000');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
      }),
      opacity,
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  a.rotation.x = -pi / 2;
  a.castShadow = a.receiveShadow = false;
  return a;
}
const contact = shadow(scene, 0, 0.004, 0, 6.4, 4.4, 0.84);
for (let d of [-1, 1]) {
  for (let e of [-1, 1]) {
    box(bay, 2.52 * d, 0.001, 1.92 * e, 0.54, 0.008, 0.037, 0xd3a339);
    box(bay, 2.77 * d, 0.002, 1.69 * e, 0.04, 0.008, 0.5, 0xd3a339);
  }
  for (let i = -9; i <= 9; i++) box(bay, i * 0.21, 0.001, d * 1.92, 0.11, 0.006, 0.018, 0x637180);
}
box(frame, 0, 0.58, 0, 3.21, 0.64, 1.7, dark, 0.105);
box(frame, 0, 0.86, 0, 3.42, 0.27, 1.87, edge, 0.06);
box(frame, 0, 1, 0, 3.53, 0.15, 1.96, gold, 0.047);
box(frame, 0, 1.085, 0, 3.24, 0.055, 1.73, black, 0.025);
const spinning = [],
  belts = [];
function bolts(p, x, y, z, r, n, dir, size = 0.03) {
  for (let i = 0; i < n; i++)
    cyl(
      p,
      x + r * Math.cos((2 * pi * i) / n),
      y + r * Math.sin((2 * pi * i) / n),
      z,
      size,
      0.025,
      silver,
      'z',
      6,
    );
}
for (let d of [-1, 1]) {
  let p = d === 1 ? right : left,
    z = 1.11 * d;
  box(frame, 0, 1.045, z, 3.45, 0.15, 0.68, gold, 0.045);
  box(frame, 0.17, 1.129, z, 2.81, 0.022, 0.51, dark, 0.01);
  for (let i = -6; i <= 6; i++) box(frame, 0.17 + i * 0.2, 1.144, z, 0.11, 0.025, 0.42, edge, 0.01);
  box(p, 0, 0.484, z, 2.94, 0.818, 0.49, black, 0.12);
  for (let i = 0; i < 5; i++) {
    let x = (i - 2) * 0.743,
      r = i === 0 || i === 4 ? 0.403 : 0.337,
      y = r + 0.086,
      w = group(p, x, y, z);
    spinning.push([w, r]);
    for (let [k, dep, col] of [
      [1, 0, rubber],
      [0.88, 0.235, steel],
      [0.795, 0.248, dark],
      [0.63, 0.267, edge],
      [0.44, 0.283, black],
      [0.33, 0.299, i % 2 ? steel : gold],
      [0.16, 0.32, dark],
    ])
      cyl(w, 0, 0, z * 0 + dep * d, k * r, dep === 0 ? 0.45 : 0.037, col, 'z');
    bolts(w, 0, 0, d * 0.297, r * 0.555, 8, d, 0.025);
  }
  let track = [],
    num = 68;
  for (let i = 0; i < num; i++) {
    let link = group(p);
    track.push(link);
    box(link, 0, 0, 0, 0.134, 0.099, 0.65, rubber, 0.018);
    box(link, 0, 0.055, 0, 0.071, 0.036, 0.548, 0x303741, 0.009);
    for (let f of [-1, 1]) box(link, 0, 0.016, 0.293 * f, 0.117, 0.05, 0.06, edge, 0.008);
    cyl(link, 0, 0, d * 0.333, 0.021, 0.015, steel, 'z', 8);
  }
  belts.push([track, z]);
  for (let k of [-1, 1]) {
    box(frame, 1.73 * k, 0.74, d * 0.71, 0.14, 0.29, 0.38, black, 0.04);
    box(frame, 1.81 * k, 0.77, d * 0.71, 0.025, 0.103, 0.235, k === 1 ? cyan : glow(0xff5243), 0.012);
  }
  box(control, -1.2, 1.34, 0.58 * d, 0.55, 0.35, 0.09, dark, 0.03);
  for (let j = 0; j < 5; j++)
    box(control, -1.41 + j * 0.103, 1.35, 0.634 * d, 0.043, 0.21, 0.018, steel, 0.007);
}
function trackPose(x) {
  let L = 2.972,
    R = 0.427,
    C = pi * R,
    P = 2 * (L + C);
  for (let [arr, z] of belts)
    arr.forEach((link, i) => {
      let t = ((((i / arr.length) * P + x) % P) + P) % P,
        a = 0,
        dx = 0;
      if (t < L) dx = t - L / 2;
      else if (t < L + C) {
        a = (t - L) / R;
        dx = L / 2 + Math.sin(a) * R;
      } else if (t < 2 * L + C) {
        a = pi;
        dx = 1.5 * L + C - t;
      } else {
        a = pi + (t - 2 * L - C) / R;
        dx = -L / 2 + Math.sin(a) * R;
      }
      link.position.set(dx, 0.495 + R * Math.cos(a), z);
      link.rotation.z = -a;
    });
  for (let [w, r] of spinning) w.rotation.z = -x / r;
}
trackPose(0);
box(control, -1.22, 1.32, 0, 0.77, 0.48, 1.2, edge, 0.065);
box(control, -1.22, 1.57, 0, 0.81, 0.098, 1.24, gold, 0.031);
for (let j = 0; j < 5; j++) box(control, -1.22, 1.625, -0.31 + j * 0.15, 0.52, 0.02, 0.063, black, 0.01);
for (let j = 0; j < 3; j++) box(control, -1.63, 1.32, -0.22 + j * 0.22, 0.028, 0.068, 0.138, led, 0.01);
box(control, 1.24, 1.254, 0, 0.63, 0.32, 1.48, gold, 0.063);
box(control, 1.55, 1.25, 0, 0.085, 0.247, 1.285, black, 0.03);
for (let d of [-1, 1]) {
  cyl(control, 1.61, 1.25, d * 0.39, 0.115, 0.13, steel, 'x');
  cyl(control, 1.689, 1.25, d * 0.39, 0.086, 0.05, black, 'x');
  cyl(control, 1.717, 1.25, d * 0.39, 0.058, 0.01, cyan, 'x');
  for (let j = 0; j < 4; j++) cyl(frame, (j - 1.5) * 0.87, 1.144, d * 0.75, 0.046, 0.038, silver, 'y', 6);
}
box(control, 1.24, 1.43, 0, 0.34, 0.049, 0.56, black, 0.01);
for (let j = -1; j <= 1; j++) box(control, 1.24 + j * 0.09, 1.46, 0, 0.044, 0.02, 0.4, led);
for (let [r, y, h, c] of [
  [0.73, 1.17, 0.15, edge],
  [0.65, 1.26, 0.08, black],
  [0.64, 1.34, 0.12, light],
  [0.57, 1.43, 0.08, dark],
])
  cyl(pivot, -0.27, y, 0, r, h, c);
for (let j = 0; j < 12; j++)
  cyl(
    pivot,
    -0.27 + 0.68 * Math.cos((j * pi) / 6),
    1.25,
    0.68 * Math.sin((j * pi) / 6),
    0.031,
    0.037,
    silver,
    'y',
    6,
  );
function joint(p, x, r, width) {
  cyl(p, x, 0, 0, r, width, gold, 'z');
  for (let d of [-1, 1]) {
    for (let [k, f, c] of [
      [0.82, 0.008, dark],
      [0.69, 0.04, steel],
      [0.56, 0.065, black],
      [0.4, 0.078, edge],
      [0.28, 0.1, gold],
    ])
      cyl(p, x, 0, d * (width / 2 + f), r * k, 0.054, c, 'z');
    bolts(p, x, 0, d * (width / 2 + 0.071), r * 0.586, 8, d, r * 0.05);
  }
}
joint(upper, 0, 0.448, 0.92);
joint(elbow, 0, 0.356, 0.77);
joint(gripper, 0, 0.246, 0.59);
for (let d of [-1, 1]) {
  box(axis, 0, -0.095, d * 0.415, 0.69, 0.41, 0.12, gold, 0.067);
  box(upper, 0.956, 0, d * 0.302, 1.83, 0.529, 0.17, gold, 0.08);
  box(upper, 0.99, 0.028, d * 0.393, 1.003, 0.303, 0.025, dark, 0.012);
  decal(upper, 0.99, 0.025, d * 0.41, 0.85, 0.233, 'RX-06', '#f4f5f7', d);
  box(elbow, 0.91, 0, d * 0.231, 1.66, 0.366, 0.15, light, 0.064);
  box(elbow, 0.91, 0, d * 0.308, 0.94, 0.185, 0.02, edge, 0.009);
  for (let i = 0; i < 5; i++) {
    let b = box(elbow, 0.65 + i * 0.13, 0, d * 0.323, 0.062, 0.127, 0.013, black);
    b.rotation.z = -0.35;
  }
}
box(upper, 0.955, 0, 0, 1.71, 0.36, 0.49, edge, 0.07);
box(elbow, 0.95, 0, 0, 1.71, 0.263, 0.42, dark, 0.05);
cable(
  upper,
  [
    [0.03, 0.18, 0],
    [0.12, 0.51, 0],
    [0.64, 0.39, 0],
    [1.56, 0.38, 0],
    [1.89, 0.46, 0],
    [2.03, 0.17, 0],
  ],
  0.062,
  black,
);
cable(
  elbow,
  [
    [0.06, 0.24, 0],
    [0.16, 0.4, 0],
    [0.97, 0.288, 0],
    [1.55, 0.295, 0],
    [1.84, 0.18, 0],
  ],
  0.049,
  black,
);
for (let y of [-0.29, -0.4]) {
  cyl(gripper, 0, y, 0, y === -0.29 ? 0.181 : 0.204, 0.144, y === -0.29 ? steel : dark);
}
box(gripper, 0, -0.505, 0, 0.41, 0.176, 1.01, gold, 0.038);
box(gripper, 0, -0.595, 0, 0.34, 0.062, 0.96, edge, 0.019);
const fingers = [];
for (let d of [-1, 1]) {
  let p = group(gripper);
  fingers.push([p, d]);
  box(p, 0, -0.665, 0, 0.32, 0.163, 0.16, steel, 0.02);
  box(p, 0, -0.807, 0, 0.273, 0.381, 0.111, dark, 0.025);
  box(p, 0, -0.862, -d * 0.057, 0.251, 0.21, 0.036, black, 0.01);
  cyl(p, 0.144, -0.7, 0, 0.048, 0.017, silver, 'x', 6);
}
function poseArm(reach, height, yaw, opening) {
  axis.rotation.y = -rad * yaw;
  let a = 1.95,
    b = 1.84,
    y = height + 0.84 - 1.64,
    t = -Math.acos(clamp((reach * reach + y * y - a * a - b * b) / (2 * a * b), -1, 1)),
    f = Math.atan2(y, reach) - Math.atan2(b * Math.sin(t), a + b * Math.cos(t));
  upper.rotation.z = f;
  elbow.rotation.z = t;
  gripper.rotation.z = -f - t;
  fingers.forEach(([p, d]) => (p.position.z = d * (opening / 2 + 0.072)));
}
const topX = 8.6,
  start = 3.25,
  tread = 1.45,
  loadR = 3.04,
  binR = 3.28,
  loadYaw = -22,
  binYaw = 26,
  rest = 0.31;
const goal = (r, yaw, h) => [topX - 0.27 + r * Math.cos(rad * yaw), h, r * Math.sin(rad * yaw)];
const deck = group(arena),
  cargo = group(scene);
box(cargo, 0, 0, 0, 0.54, 0.54, 0.54, 0xf07921, 0.04);
for (let d of [-1, 1]) {
  box(cargo, d * 0.16, 0, 0, 0.046, 0.554, 0.556, 0x663420, 0.008);
  decal(cargo, 0, 0, 0.274, 0.26, 0.13, '01');
}
function stairs() {
  arena.clear();
  let h = s.height / 200;
  for (let i = 0; i < 3; i++) {
    let w = i === 2 ? 7.8 : tread,
      x = start + i * tread,
      y = h * (i + 1);
    box(arena, x + w / 2, y / 2, 0, w, y, 5.8, 0x485665, 0.028);
    box(arena, x + w / 2, y - 0.024, 0, w, 0.055, 5.8, 0x657385, 0.012);
    for (let j = -11; j <= 11; j++)
      box(arena, x + 0.04, y + 0.006, j * 0.249, 0.08, 0.015, 0.25, j % 2 ? gold : black);
    for (let d of [-1, 1]) {
      box(arena, x + w / 2, y - 0.11, d * 2.905, w - 0.08, 0.035, 0.017, 0xffb526);
      decal(arena, x + 0.36, y - 0.28, d * 2.912, 0.48, 0.25, '0' + (i + 1), '#bac9d5', d);
    }
  }
  for (let d of [-1, 1]) box(arena, 0, 0, d * 2.5, 6.4, 0.02, 0.063, 0xffb835);
  for (let [r, a, c] of [
    [loadR, loadYaw, 0xf59d36],
    [binR, binYaw, 0x42e2be],
  ]) {
    let p = group(arena, ...goal(r, a, 3 * h + 0.025));
    p.rotation.y = -a * rad;
    box(p, 0, 0, 0, 1.05, 0.04, 1.05, dark, 0.02);
    for (let d of [-1, 1]) {
      box(p, d * 0.49, 0.027, 0, 0.052, 0.024, 1, c);
      box(p, 0, 0.027, d * 0.49, 1, 0.024, 0.052, c);
    }
  }
}
stairs();
let yaw = 0.64,
  elev = 0.38,
  drag = null,
  distance = 0,
  explodeAmount = 0;
function defaultCam() {
  zoom = 1;
  cam = 0;
  yaw = page === 7 ? 1.02 : page === 6 || demo ? -0.42 : 0.64;
  elev = page === 7 ? 0.66 : page === 6 || demo ? 0.33 : 0.39;
}
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  yaw -= (e.clientX - drag[0]) * 0.009;
  elev = clamp(
    elev + (e.clientY - drag[1]) * 0.008,
    phys && ['mechanism', 'part'].includes(phys.kind) ? -1.56 : 0.04,
    1.56,
  );
  drag = [e.clientX, e.clientY];
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom = clamp(zoom * Math.exp(0.001 * e.deltaY), phys?.kind === 'part' ? 0.2 : 0.52, 2.4);
};
new ResizeObserver(() => {
  let w = host.clientWidth,
    h = host.clientHeight;
  if (!h) return;
  lastRender = 0;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(host);
function tagList() {
  let li = page === 4 ? parts.map((_, i) => i).filter((i) => !s.parts.includes(i)) : [2, 3, 4, 5, 6];
  $('#tags').innerHTML = li.map((i) => btn('part' + i, parts[i], '', '', `data-idx="${i}"`)).join('');
}
function placeTags() {
  let a = [
    [0, 0.7, 0],
    [0.5, 0.5, -1.45],
    [0.5, 0.5, 1.45],
    [-1.32, 1.74, 0],
    [-0.44, 1.28, 0.65],
    [1.35, 0.45, 0],
    [0, -0.76, 0.44],
  ];
  if (page !== 4) a[1] = [0.4, 0.43, -1.6];
  for (let el of all('#tags button')) {
    let i = +el.dataset.idx,
      v = modules[i].localToWorld(new V(...a[i])).project(camera);
    el.style.left = clamp((v.x + 1) * host.clientWidth * 0.5, 42, host.clientWidth - 42) + 'px';
    el.style.top = clamp((1 - v.y) * host.clientHeight * 0.5, 50, host.clientHeight - 90) + 'px';
  }
}
