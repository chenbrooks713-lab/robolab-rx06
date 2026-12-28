// 实验台只共用渲染器与几何缓存；刚体使用 m、kg、s，绘图为 200 mm / 单位。
const M = 0.2,
  labScene = new T.Scene(),
  labCam = new T.PerspectiveCamera(33, 1, 0.03, 100);
const cell = group(labScene),
  baseDeck = group(labScene),
  machineCache = new Map();
const P = (color, metalness = 0.2, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const inox = P(0xc5d2dd, 0.88, 0.22),
  brushed = P(0x98aab8, 0.78, 0.36),
  anod = P(0x293744, 0.69, 0.32),
  tire = P(0x14202a, 0.05, 0.85),
  paint = P(0xe8edf0, 0.26, 0.3),
  orange = P(0xf46c18, 0.27, 0.27),
  cobalt = P(0x1d6ac0, 0.35, 0.24),
  jade = P(0x098c8d, 0.27, 0.27),
  brass = P(0xe3aa4c, 0.75, 0.29);
const machines = [
  ['AR-40', '关节机械臂', '回转底座、肩肘关节和腕部补偿联动，末端保持竖直。'],
  ['SC-24', 'SCARA 机器人', '双水平回转臂配合垂直滑轴，适合平面取放。'],
  ['GX-30', '龙门机器人', '三条直线轴沿导轨独立移动，完成直角坐标搬运。'],
  ['WD-04', '四轮移动平台', '改变坡度和轮胎附着力，观察上坡、打滑和倒溜。'],
  ['RX-06', '履带搬运车', '比较履带与轮胎的整车质量、牵引能力和滚动阻力。'],
];
function illuminate() {
  let data = new Float32Array(256 * 128 * 4);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 256; i++) {
      const t = j / 128,
        u = i / 256,
        k = 4 * (256 * j + i);
      let v = 0.12 + 0.23 * t;
      if (t > 0.52 && t < 0.78 && ((u > 0.1 && u < 0.25) || (u > 0.51 && u < 0.56) || (u > 0.82 && u < 0.98)))
        v = 3.6;
      if (t > 0.78 && t < 0.86 && i % 32 < 25) v = 6;
      data.set([v * 0.91, v * 0.965, v * 1.07, 1], k);
    }
  const pixels = new T.DataTexture(data, 256, 128, T.RGBAFormat, T.FloatType);
  pixels.mapping = T.EquirectangularReflectionMapping;
  pixels.needsUpdate = true;
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromEquirectangular(pixels).texture;
  generator.dispose();
  pixels.dispose();
  labScene.environment = env;
  scene.environment = env;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  for (let c of [steel, silver, edge]) {
    mat(c).metalness = 0.68;
    mat(c).roughness = 0.34;
  }
  mat(gold).roughness = 0.32;
}
labScene.add(new T.HemisphereLight(0xe2eeff, 0x91a5bc, 0.79));
let studioLight = new T.DirectionalLight(0xfff4e2, 1.96);
studioLight.position.set(3, 8, 5);
studioLight.castShadow = true;
Object.assign(studioLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.2, far: 26 });
studioLight.shadow.mapSize.set(2048, 2048);
studioLight.shadow.camera.updateProjectionMatrix();
studioLight.shadow.normalBias = 0.004;
studioLight.shadow.bias = -0.00009;
labScene.add(studioLight);
let backLight = new T.DirectionalLight(0xcce4ff, 1.05);
backLight.position.set(-4, 5, -4);
labScene.add(backLight);
labScene.background = new T.Color(0x202936);
labScene.fog = new T.FogExp2(0x1d2630, 0.048);
const labFloor = mesh(labScene, floor.geometry, floor.material, 0, -0.69, 0);
labFloor.rotation.x = -pi / 2;
labFloor.castShadow = false;
function boltKit(p, x, y, z, r, n = 8, axis = 'y', size = 0.031) {
  for (let i = 0; i < n; i++) {
    let a = (pi * 2 * i) / n,
      dx = r * Math.cos(a),
      dz = r * Math.sin(a);
    let g = group(p, x + dx, y + (axis === 'z' ? dz : 0), z + (axis === 'z' ? 0 : dz));
    if (axis === 'z') g.rotation.x = pi / 2;
    cyl(g, 0, 0, 0, size, 0.022, inox, 'y', 16);
    cyl(g, 0, 0.012, 0, size * 0.54, 0.003, black, 'y', 6);
  }
}
function spindle(p, x, y, z, r, length, axis = 'y', color = anod) {
  let g = group(p, x, y, z);
  if (axis === 'z') g.rotation.x = pi / 2;
  if (axis === 'x') g.rotation.z = -pi / 2;
  cyl(g, 0, 0, 0, r, length, color, 'y', 64);
  for (let d of [-1, 1]) {
    cyl(g, 0, d * (length / 2 + 0.022), 0, r * 0.97, 0.045, brushed);
    cyl(g, 0, d * (length / 2 + 0.058), 0, r * 0.78, 0.053, anod);
    cyl(g, 0, d * (length / 2 + 0.09), 0, r * 0.52, 0.03, inox);
    let end = group(g, 0, d * (length / 2 + 0.083), 0);
    if (d < 0) end.rotation.x = pi;
    boltKit(end, 0, 0, 0, r * 0.66, 8, 'y', r * 0.064);
  }
  return g;
}
function plateText(p, x, y, z, w, h, str, col = '#f4f8ff') {
  let n = decal(p, x, y, z, w, h, str, col);
  n.rotation.x = -pi / 2;
  return n;
}
function blockBar(p, x, y, z, w, h, d, color) {
  box(p, x, y, z, w, h, d, color, Math.min(w, h, d) * 0.17);
  for (let f of [-1, 1]) box(p, x, y, z + f * (d / 2 + 0.002), w * 0.74, h * 0.16, 0.008, anod, 0.002);
}
function robotHand() {
  let g = group(cell),
    jaw = group(g),
    cup = group(g),
    pads = [];
  cyl(g, 0, 0.76, 0, 0.144, 0.144, brushed);
  cyl(g, 0, 0.714, 0, 0.164, 0.042, anod);
  box(jaw, 0, 0.54, 0, 0.365, 0.265, 0.986, anod, 0.047);
  box(jaw, 0, 0.385, 0, 0.293, 0.05, 0.963, brushed, 0.009);
  for (let d of [-1, 1]) {
    let p = group(jaw);
    pads.push(p);
    box(p, 0, 0.286, 0, 0.265, 0.165, 0.16, inox, 0.018);
    box(p, 0, 0.03, 0, 0.25, 0.43, 0.084, anod, 0.012);
    box(p, 0, 0.02, -d * 0.052, 0.233, 0.358, 0.024, tire, 0.007);
    for (let i of [-1, 1]) cyl(p, 0.127, 0.26, i * 0.042, 0.024, 0.014, brushed, 'x', 6);
    for (let j = 0; j < 7; j++) box(p, 0, -0.13 + j * 0.047, -d * 0.065, 0.219, 0.009, 0.006, 0x303844);
  }
  for (let j = 0; j < 4; j++) cyl(cup, 0, 0.31 + 0.057 * j, 0, 0.189 - 0.018 * j, 0.053, tire);
  cyl(cup, 0, 0.61, 0, 0.084, 0.23, brass);
  cyl(cup, 0, 0.273, 0, 0.21, 0.044, black);
  return {
    g,
    pose(x, y, z, gap, vacuum) {
      g.position.set(x, y, z);
      jaw.visible = !vacuum;
      cup.visible = vacuum;
      pads.forEach((p, i) => (p.position.z = (i ? 1 : -1) * (gap / 2 + 0.066)));
    },
  };
}
function makeAR() {
  const g = group(cell, -1.56, 0, 0);
  for (let [r, h, y, c] of [
    [0.72, 0.115, 0.067, anod],
    [0.58, 0.205, 0.204, orange],
    [0.56, 0.09, 0.35, brushed],
    [0.514, 0.09, 0.44, anod],
  ])
    cyl(g, 0, y, 0, r, h, c, 'y', 64);
  boltKit(g, 0, 0.129, 0, 0.655, 12);
  const hub = group(g, 0, 0.48, 0);
  cyl(hub, 0, 0.11, 0, 0.492, 0.205, orange);
  box(hub, -0.09, 0.32, 0, 0.72, 0.57, 0.77, orange, 0.102);
  const shoulder = group(hub, 0, 0.55, 0),
    arm = group(shoulder, 2.06, 0, 0),
    wrist = group(arm, 1.92, 0, 0);
  spindle(shoulder, 0, 0, 0, 0.461, 1.015, 'z', orange);
  spindle(arm, 0, 0, 0, 0.372, 0.815, 'z', orange);
  spindle(wrist, 0, 0, 0, 0.246, 0.512, 'z', orange);
  for (let d of [-1, 1]) {
    box(shoulder, 1.04, 0, 0.33 * d, 1.995, 0.591, 0.194, orange, 0.087);
    box(shoulder, 1.025, -0.029, 0.428 * d, 1.176, 0.348, 0.018, anod, 0.009);
    decal(shoulder, 1.02, -0.03, 0.44 * d, 1, 0.235, 'AR-40', '#ffffff', d);
    for (let i = 0; i < 6; i++) box(arm, 0.78 + i * 0.105, 0, d * 0.25, 0.053, 0.143, 0.02, anod, 0.006);
  }
  box(shoulder, 1, 0, 0, 1.75, 0.408, 0.558, brushed, 0.063);
  box(arm, 0.94, 0, 0, 1.863, 0.463, 0.497, orange, 0.106);
  spindle(arm, 1.49, 0, 0, 0.219, 0.293, 'x', orange);
  box(wrist, 0, -0.235, 0, 0.307, 0.45, 0.28, orange, 0.05);
  cyl(wrist, 0, -0.45, 0, 0.17, 0.158, anod);
  cable(
    shoulder,
    [
      [0.18, 0.34, 0],
      [0.33, 0.52, 0],
      [0.78, 0.43, 0],
      [1.84, 0.411, 0],
      [1.96, 0.25, 0],
    ],
    0.059,
    tire,
  );
  cable(
    arm,
    [
      [0.26, 0.19, 0.14],
      [0.44, 0.353, 0.138],
      [1.53, 0.298, 0.128],
      [1.84, 0.167, 0.09],
    ],
    0.039,
    tire,
  );
  for (let k = 0; k < 8; k++) cyl(arm, 0.65 + k * 0.089, 0.322, 0.14, 0.05, 0.026, anod, 'x', 12);
  let counter = group(hub, -0.36, 0.04, 0.425);
  cyl(counter, 0.02, 0.02, 0, 0.13, 0.22, brushed, 'z');
  cyl(counter, 0.38, 0, 0, 0.105, 0.69, anod, 'x');
  cyl(counter, 0.88, 0, 0, 0.055, 0.51, inox, 'x');
  return {
    g,
    pose(x, y, z) {
      let r = Math.hypot(x + 1.56, z),
        v = y + 1.259 - 1.03,
        a = 2.06,
        b = 1.92;
      let j = -Math.acos(clamp((r * r + v * v - a * a - b * b) / (2 * a * b), -1, 1)),
        f = Math.atan2(v, r) - Math.atan2(b * Math.sin(j), a + b * Math.cos(j));
      hub.rotation.y = -Math.atan2(z, x + 1.56);
      shoulder.rotation.z = f;
      arm.rotation.z = j;
      wrist.rotation.z = -f - j;
      counter.rotation.z = Math.atan2(0.51 + 0.68 * Math.sin(f), 0.36 + 0.68 * Math.cos(f));
      return [hub.rotation.y, f, j].map((k) => Math.round(k / rad) + '°').join('  /  ');
    },
  };
}
function makeSC() {
  let g = group(cell, -1.56, 0, 0),
    base = group(g, 0, 2.08, 0),
    fore = group(base, 1.92, 0.435, 0),
    tip = group(fore, 1.8, 0, 0);
  box(g, 0, 0.091, 0, 1.15, 0.182, 1.06, anod, 0.055);
  boltKit(g, 0, 0.185, 0, 0.495);
  spindle(g, 0, 1.074, 0, 0.391, 1.72, 'y', paint);
  box(g, -0.38, 1.03, 0, 0.283, 1.5, 0.536, cobalt, 0.071);
  for (let k = 0; k < 10; k++) box(g, -0.387, 1.145 + 0.052 * k, 0.271, 0.168, 0.027, 0.008, anod);
  box(base, 0.94, 0, 0, 1.925, 0.343, 0.698, paint, 0.084);
  spindle(base, 0, 0, 0, 0.412, 0.38, 'y', cobalt);
  spindle(base, 1.92, 0.185, 0, 0.354, 0.611, 'y', anod);
  box(fore, 0.846, 0.16, 0, 2.27, 0.677, 0.704, paint, 0.169);
  box(fore, 0.853, 0.416, 0, 2.213, 0.209, 0.684, cobalt, 0.084);
  decal(fore, 0.848, 0.071, 0.355, 1.131, 0.262, 'SC-24', '#163c78');
  spindle(fore, 0.031, 0.57, 0, 0.264, 0.141, 'y', cobalt);
  cable(
    base,
    [
      [-0.23, 0.22, -0.1],
      [-0.34, 0.96, -0.15],
      [0.16, 1.298, -0.22],
      [1.404, 1.36, -0.2],
      [1.84, 1.113, -0.09],
    ],
    0.067,
    tire,
  );
  spindle(tip, 0, 0.09, 0, 0.207, 0.843, 'y', brushed);
  const rod = group(tip);
  cyl(rod, 0, 1.234, 0, 0.079, 2.464, inox);
  cyl(rod, 0, 2.47, 0, 0.104, 0.106, anod);
  for (let j = 0; j < 12; j++) cyl(rod, 0, 0.031 + 0.053 * j, 0, 0.116, 0.031, tire);
  return {
    g,
    pose(x, y, z) {
      const dx = x + 1.56,
        a = 1.92,
        b = 1.8;
      let j = -Math.acos(clamp((dx * dx + z * z - a * a - b * b) / (2 * a * b), -1, 1)),
        f = Math.atan2(-z, dx) - Math.atan2(b * Math.sin(j), a + b * Math.cos(j));
      base.rotation.y = f;
      fore.rotation.y = j;
      rod.position.y = y + 0.824 - 2.515;
      return [
        Math.round(f / rad) + '°',
        Math.round(j / rad) + '°',
        Math.round((1.48 - y) * 200) + ' mm',
      ].join('  /  ');
    },
  };
}
function makeGX() {
  const g = group(cell),
    bridge = group(g, 0, 2.54, 0),
    slide = group(bridge),
    ram = group(slide);
  for (let x of [-1.91, 1.91]) {
    for (let z of [-1.48, 1.48]) {
      box(g, x, 1.16, z, 0.268, 2.32, 0.265, brushed, 0.016);
      for (let d of [-1, 1]) box(g, x + 0.066 * d, 1.16, z + 0.134, 0.036, 2.32, 0.01, anod);
      box(g, x, 0.08, z, 0.481, 0.16, 0.43, jade, 0.033);
      boltKit(g, x, 0.164, z, 0.184, 4);
    }
    box(g, x, 2.243, 0, 0.293, 0.265, 3.708, anod, 0.034);
    box(g, x, 2.396, 0, 0.143, 0.074, 3.584, inox, 0.01);
    box(bridge, x, 0, 0, 0.385, 0.247, 0.487, jade, 0.027);
    spindle(g, x, 2.245, -1.98, 0.151, 0.287, 'z', black);
  }
  box(bridge, 0, 0.15, 0, 4.16, 0.43, 0.302, paint, 0.038);
  for (let y of [0.02, 0.26]) box(bridge, 0, y, 0.178, 3.855, 0.076, 0.06, brushed, 0.008);
  for (let j = -18; j <= 18; j++) cyl(bridge, j * 0.096, 0.263, 0.214, 0.013, 0.011, anod, 'z', 8);
  box(slide, 0, 0.16, 0.261, 0.678, 0.691, 0.237, jade, 0.046);
  blockBar(ram, 0, 1.083, 0.36, 0.29, 2.158, 0.309, brushed);
  cyl(ram, 0, 0.03, 0.36, 0.138, 0.19, inox);
  spindle(ram, 0, 2.249, 0.36, 0.17, 0.225, 'y', anod);
  decal(bridge, -1.12, 0.138, 0.17, 0.693, 0.157, 'GX-30', '#142835');
  return {
    g,
    pose(x, y, z) {
      slide.position.x = x;
      bridge.position.z = z - 0.36;
      ram.position.y = y + 0.86 - 2.54;
      return [x, y, z].map((k) => Math.round(k * 200)).join(' / ') + ' mm';
    },
  };
}
function makeRover() {
  let g = group(cell),
    wheels = [];
  shadow(g, 0, 0.018, 0, 5.2, 3.84, 0.8);
  box(g, 0, 0.724, 0, 3.1, 0.652, 1.868, anod, 0.164);
  box(g, 0, 0.998, 0, 3.19, 0.234, 1.961, paint, 0.085);
  box(g, 0, 1.13, 0, 2.99, 0.07, 1.75, jade, 0.03);
  for (let d of [-1, 1]) {
    box(g, 0, 0.71, 0.953 * d, 2.956, 0.156, 0.042, jade, 0.016);
    for (let x of [-1.073, 1.073]) {
      let p = group(g, x, 0.578, 1.173 * d);
      wheels.push(p);
      shadow(g, x, 0.019, 1.173 * d, 1.49, 0.871, 0.88);
      cyl(p, 0, 0, 0, 0.549, 0.48, tire, 'z', 64);
      for (let j = 0; j < 36; j++) {
        let a = (2 * pi * j) / 36;
        let tread = box(p, 0.556 * Math.cos(a), 0.556 * Math.sin(a), 0, 0.042, 0.108, 0.448, 0x252a2f, 0.012);
        tread.rotation.z = a;
      }
      spindle(p, 0, 0, 0, 0.344, 0.515, 'z', brushed);
      cyl(g, x, 0.578, d * 0.824, 0.15, 0.584, anod, 'z');
    }
    box(g, 1.585, 0.912, d * 0.67, 0.062, 0.136, 0.284, cyan, 0.022);
    box(g, -1.536, 0.895, d * 0.72, 0.076, 0.165, 0.316, glow(0xff4343), 0.025);
  }
  for (let j = 0; j < 7; j++) box(g, -0.905 + j * 0.104, 1.17, 0, 0.065, 0.026, 1.116, anod, 0.01);
  box(g, 0.63, 1.266, 0, 1.008, 0.224, 1.447, paint, 0.066);
  spindle(g, 0.643, 1.503, 0, 0.376, 0.216, 'y', black);
  cyl(g, 0.643, 1.635, 0, 0.356, 0.093, jade);
  for (let d of [-1, 1]) decal(g, 0.615, 1.267, d * 0.729, 0.762, 0.179, 'WD-04', '#12545b', d);
  return {
    g,
    pose(distance) {
      for (let w of wheels) w.rotation.z = -distance / 0.578;
    },
  };
}
