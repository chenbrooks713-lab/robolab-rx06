// 电子元件外形为按系列设计的教学模型。尺寸为局部建模单位。
const components = new Map();
const solderMetal = P(0xd8dfde, 0.78, 0.285),
  pcbBlack = P(0x141b20, 0.16, 0.52),
  socket = P(0x142028, 0.09, 0.54);
const pcbColors = {
  uno: '#087c88',
  nano: '#164d9b',
  mega: '#087980',
  esp: '#192429',
  pico: '#0b6a4e',
  stm: '#16488e',
  l298: '#b5222d',
  tb: '#9d1f35',
  drv: '#357846',
  dc: '#164ba5',
  reg: '#145b6f',
  ir: '#1c6466',
  tof: '#583982',
  usb: '#196446',
};
function chipQ(p, x, z, w, d, n, mark) {
  const g = group(p, x, 0.045, z);
  box(g, 0, 0.071, 0, w, 0.139, d, pcbBlack, 0.025);
  for (let side of [-1, 1])
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      box(g, w * f, 0.037, side * (d / 2 + 0.041), (0.65 * w) / n, 0.054, 0.122, solderMetal, 0.006);
      box(g, side * (w / 2 + 0.041), 0.037, d * f, 0.122, 0.054, (0.65 * d) / n, solderMetal, 0.006);
    }
  plateText(g, 0, 0.143, 0, w * 0.85, d * 0.29, mark, '#c4cacf');
  cyl(g, -w * 0.36, 0.143, -d * 0.36, 0.027, 0.005, edge);
}
function capacitor(p, x, z, r = 0.144, h = 0.392) {
  cyl(p, x, h / 2 + 0.035, z, r, h, pcbBlack);
  cyl(p, x, h + 0.038, z, r * 0.92, 0.018, inox);
  for (let i of [-1, 1]) box(p, x, h + 0.05, z, r * 1.52, 0.004, 0.009, anod).rotation.y = i * 0.68;
  box(p, x + r * 0.958, h * 0.5 + 0.035, z, 0.014, h * 0.905, r * 0.294, brushed);
}
function terminal(p, x, z, n, dir = 1) {
  let g = group(p, x, 0, z);
  if (dir < 0) g.rotation.y = pi;
  for (let i = 0; i < n; i++) {
    let X = (i - (n - 1) / 2) * 0.298;
    box(g, X, 0.238, 0, 0.293, 0.413, 0.405, 0x125eb8, 0.023);
    box(g, X, 0.225, 0.205, 0.223, 0.174, 0.023, black, 0.012);
    cyl(g, X, 0.452, 0, 0.109, 0.021, pcbBlack);
    cyl(g, X, 0.471, 0, 0.088, 0.021, inox);
    box(g, X, 0.484, 0, 0.148, 0.006, 0.025, anod).rotation.y = i * 0.8;
  }
}
function headerPins(p, x, z, n, male = false, step = 0.146) {
  let w = step * n;
  box(p, x, 0.097, z, w, 0.105, 0.135, socket, 0.009);
  for (let i = 0; i < n; i++) {
    let k = x + (i - (n - 1) / 2) * step;
    if (!male) {
      box(p, k, 0.228, z, step * 0.97, 0.22, 0.141, socket, 0.006);
      box(p, k, 0.342, z, 0.079, 0.005, 0.077, black);
      box(p, k, 0.346, z, 0.041, 0.004, 0.041, brass);
    } else box(p, k, 0.289, z, 0.033, 0.393, 0.034, brass, 0.004);
    cyl(p, k, -0.056, z, 0.058, 0.043, solderMetal, 'y', 12);
    box(p, k, -0.114, z, 0.031, 0.123, 0.031, brass);
  }
}
function substrate(p, w, d, id) {
  let color = pcbColors[id] || '#105d4d',
    shape = new T.Shape();
  let L = w / 2,
    B = d / 2,
    R = 0.088;
  shape.moveTo(-L + R, -B);
  shape.lineTo(L - R, -B);
  shape.quadraticCurveTo(L, -B, L, -B + R);
  shape.lineTo(L, B - R);
  shape.quadraticCurveTo(L, B, L - R, B);
  shape.lineTo(-L + R, B);
  shape.quadraticCurveTo(-L, B, -L, B - R);
  shape.lineTo(-L, -B + R);
  shape.quadraticCurveTo(-L, -B, -L + R, -B);
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let x = i * (L - 0.154),
        z = j * (B - 0.154),
        hole = new T.Path();
      hole.absarc(x, z, 0.066, 0, 2 * pi);
      shape.holes.push(hole);
      let ring = mesh(p, new T.RingGeometry(0.067, 0.114, 36), brass, x, 0.045, z);
      ring.rotation.x = -pi / 2;
    }
  let geo = new T.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false, curveSegments: 12 });
  let uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5);
  const tex = texture(1536, Math.round((1536 * d) / w), (c, W, H) => {
    c.fillStyle = color;
    c.fillRect(0, 0, W, H);
    c.lineWidth = 3;
    for (let i = 0; i < 43; i++) {
      let x = ((i + 0.5) * W) / 43,
        y = (0.2 + (0.36 * (i % 4)) / 3) * H;
      for (let j of [1, -1]) {
        c.save();
        if (j < 0) {
          c.translate(W, H);
          c.rotate(pi);
        }
        c.strokeStyle = i % 2 ? '#89eca52b' : '#00161850';
        c.beginPath();
        c.moveTo(x, 80);
        c.lineTo(x, y - 40);
        c.lineTo(x + 46, y + 6);
        c.lineTo(x + 46, y + 38);
        c.stroke();
        c.fillStyle = '#dbca906b';
        c.fillRect(x + 43, y + 34, 8, 8);
        c.restore();
      }
    }
    c.strokeStyle = '#daeee89c';
    c.lineWidth = 2;
    c.strokeRect(20, 20, W - 40, H - 40);
    c.font = 'bold 18px monospace';
    c.fillStyle = '#e5ede3';
    for (let j = 0; j < 18; j++) {
      c.fillText('R' + (j + 1), 73 + j * 79, 80 + Math.round(H * 0.2));
      c.fillText('C' + (j + 2), 73 + j * 79, H - 106);
    }
  });
  let a = mesh(
    p,
    geo,
    new T.MeshStandardMaterial({ map: tex, metalness: 0.14, roughness: 0.64, envMapIntensity: 0.42 }),
    0,
    -0.04,
    0,
  );
  a.rotation.x = -pi / 2;
}
function electronic(type) {
  let item = library[type],
    g = group(labScene),
    circuit = group(g),
    detail = group(g),
    top = group(g),
    rotor = null,
    lightMat = glow(0x32403c);
  let wide = ['uno', 'mega'].includes(type),
    w = type === 'mega' ? 5.02 : wide ? 4.21 : 3.49,
    d = wide ? 3.11 : item.cat === 0 ? 1.644 : 2.45;
  let lit = [];
  function lamp(x, z) {
    box(detail, x, 0.09, z, 0.187, 0.1, 0.089, lightMat, 0.018);
    lit = [x, z];
  }
  function usb(x, z, big = false) {
    let a = group(detail, x, 0.039, z),
      h = big ? 0.59 : 0.232,
      D = big ? 0.671 : 0.458;
    box(a, 0, h / 2, 0, 0.722, h, D, inox, 0.044);
    box(a, -0.363, h * 0.51, 0, 0.017, h * 0.725, D * 0.815, socket, 0.008);
    box(a, -0.378, h * 0.48, 0, 0.024, h * 0.289, D * 0.641, 0xe2ded5);
    for (let f of [-1, 1]) box(a, -0.104, h + 0.003, D * 0.224 * f, 0.155, 0.006, 0.074, anod);
  }
  function smd(x, z, n) {
    for (let i = 0; i < n; i++) {
      let tx = x + i * 0.154;
      box(detail, tx, 0.068, z, 0.083, 0.048, 0.153, solderMetal, 0.007);
      box(detail, tx, 0.084, z, 0.076, 0.044, 0.084, i % 3 ? pcbBlack : 0xc29e76, 0.007);
    }
  }
  if (['mcu', 'driver', 'buck', 'sense'].includes(item.kind) || type === 'usb') {
    substrate(circuit, w, d, type);
    if (item.kind === 'mcu') {
      if (wide) {
        let marks = type === 'mega' ? 26 : 20;
        for (let j = 0; j < marks; j++) {
          let xx = 0.056 + (j - (marks - 1) / 2) * 0.146;
          plateText(
            circuit,
            xx,
            0.054,
            -d * 0.5 + 0.32,
            0.11,
            0.069,
            j < 2 ? ['RX', 'TX'][j] : String(j - 2),
          );
        }
        plateText(
          circuit,
          -0.028,
          0.055,
          d * 0.5 - 0.329,
          1.644,
          0.095,
          '3V3   5V   GND   VIN   A0   A1   A2   A3',
        );

        headerPins(top, 0.056, -d * 0.5 + 0.166, type === 'mega' ? 26 : 20);
        headerPins(top, 0.23, d * 0.5 - 0.167, type === 'mega' ? 23 : 16);
        usb(-w * 0.5 + 0.2, -0.62, true);
        box(detail, -w / 2 + 0.31, 0.334, 0.836, 0.776, 0.566, 0.552, pcbBlack, 0.041);
        cyl(detail, -w / 2 - 0.082, 0.336, 0.838, 0.189, 0.034, black, 'x');
        cyl(detail, -w / 2 - 0.107, 0.336, 0.838, 0.077, 0.024, brass, 'x');
        capacitor(detail, -w * 0.5 + 0.967, 0.933);
        capacitor(detail, -w * 0.5 + 1.304, 0.933);
        if (type === 'uno') {
          box(detail, 0.634, 0.127, 0.395, 2.06, 0.17, 0.51, socket, 0.02);
          box(detail, 0.634, 0.246, 0.395, 1.984, 0.187, 0.42, pcbBlack, 0.032);
          plateText(detail, 0.65, 0.342, 0.405, 1.44, 0.148, 'ATMEGA328P', '#a5aeb8');
          for (let j = 0; j < 14; j++)
            for (let k of [-1, 1])
              box(detail, -0.302 + j * 0.144, 0.177, 0.395 + k * 0.244, 0.046, 0.2, 0.061, inox, 0.01);
        } else chipQ(detail, 0.591, 0.26, 1.013, 0.993, 20, 'ATMEGA2560');
        chipQ(detail, -1.05, -0.563, 0.384, 0.382, 7, 'USB');
        plateText(circuit, 0.39, 0.055, -0.667, 1.356, 0.398, type === 'mega' ? 'MEGA 2560' : 'UNO  R3');
        smd(-0.513, 0.949, 10);
        smd(-1.29, -0.068, 5);
        headerPins(top, w * 0.5 - 0.385, -0.287, 3, true);
        headerPins(top, w * 0.5 - 0.385, -0.135, 3, true);
        box(detail, -1.632, 0.155, 0.085, 0.286, 0.214, 0.267, brushed, 0.021);
        cyl(detail, -1.63, 0.293, 0.085, 0.084, 0.113, 0xb92323);
        lamp(0.972, -0.735);
      } else {
        for (let s of [-1, 1]) headerPins(top, 0, s * (d * 0.5 - 0.14), type === 'pico' ? 20 : 18, true);
        usb(-1.52, 0);
        if (type === 'esp') {
          box(detail, 0.415, 0.201, 0, 1.211, 0.295, 0.905, brushed, 0.065);
          plateText(detail, 0.404, 0.352, 0, 0.858, 0.236, 'ESP32', '#354450');
          for (let j = 0; j < 6; j++) {
            box(detail, 1.127 + j * 0.079, 0.065, 0, 0.027, 0.017, 0.626, brass);
            box(detail, 1.163 + j * 0.079, 0.065, j % 2 ? 0.317 : -0.317, 0.095, 0.017, 0.028, brass);
          }
        } else {
          chipQ(
            detail,
            0.105,
            0,
            0.603,
            0.613,
            11,
            type === 'pico' ? 'RP2040' : type === 'stm' ? 'F103' : '328P',
          );
          headerPins(top, 1.34, 0, 3, true);
          box(detail, -0.806, 0.128, -0.031, 0.416, 0.165, 0.24, inox, 0.064);
          smd(0.671, 0, 3);
        }
        smd(-0.871, 0.396, 9);
        smd(-0.83, -0.43, 8);
        lamp(-1.04, -0.415);
      }
    } else if (item.kind === 'driver') {
      terminal(top, 0, d / 2 - 0.286, 4);
      terminal(top, 0, -d / 2 + 0.277, 4, -1);
      chipQ(detail, 0, 0, 0.788, 0.765, 10, 'DRV');
      if (type === 'l298') {
        box(detail, 0, 0.301, 0, 1.282, 0.185, 1.187, anod, 0.02);
        for (let i = -5; i <= 5; i++) box(top, i * 0.121, 0.746, 0, 0.063, 0.734, 1.171, anod, 0.014);
      }
      capacitor(detail, -1.078, 0, 0.242, 0.591);
      capacitor(detail, 1.116, 0, 0.19, 0.461);
      lamp(-1.179, 0.604);
      smd(0.918, -0.538, 4);
    } else if (item.kind === 'buck' || type === 'usb') {
      terminal(top, -0.963, 0.862, 2);
      terminal(top, 0.978, -0.86, 2, -1);
      capacitor(detail, -1.235, -0.42, 0.231, 0.693);
      capacitor(detail, 1.165, 0.501, 0.227, 0.651);
      cyl(detail, 0.124, 0.243, 0.264, 0.474, 0.401, anod);
      cyl(detail, 0.124, 0.465, 0.264, 0.342, 0.047, brushed);
      plateText(detail, 0.124, 0.494, 0.264, 0.446, 0.174, '470', '#162330');
      chipQ(detail, -0.472, -0.604, 0.521, 0.38, 5, 'DC');
      box(detail, 0.885, 0.218, -0.127, 0.641, 0.35, 0.426, cobalt, 0.04);
      cyl(detail, 1.069, 0.44, -0.11, 0.095, 0.117, brass);
      if (type === 'usb') usb(-1.546, 0.106);
      lamp(0.589, 0.785);
    } else {
      headerPins(top, 0, 0.987, 4, true);
      if (type === 'ir')
        for (let a of [-1, 1]) {
          cyl(detail, a * 0.752, 0.406, -0.21, 0.473, 0.727, inox);
          cyl(detail, a * 0.752, 0.793, -0.21, 0.386, 0.054, anod);
          for (let i = 0; i < 9; i++)
            box(detail, a * 0.752 + (i - 4) * 0.071, 0.824, -0.21, 0.023, 0.01, 0.474, brushed);
        }
      else {
        chipQ(detail, 0, 0, 0.958, 0.714, 6, '');
        for (let f of [-1, 1]) cyl(detail, f * 0.218, 0.221, 0, 0.124, 0.132, anod);
      }
      lamp(0, -0.886);
    }
  } else if (item.kind === 'motor') {
    let a = group(detail);
    cyl(a, -0.37, 0, 0, 0.695, 1.836, brushed, 'x', 64);
    for (let f of [-1, 1]) cyl(a, -0.37 + f * 0.84, 0, 0, 0.719, 0.094, anod, 'x');
    cyl(a, 0.775, 0, 0, 0.667, 0.586, brass, 'x');
    cyl(a, 1.088, 0, 0, 0.569, 0.06, inox, 'x');
    let end = group(a, 1.126, 0, 0);
    end.rotation.z = -pi / 2;
    boltKit(end, 0, 0, 0, 0.462, 6, 'y', 0.054);
    rotor = group(top, 1.228, 0, 0);
    cyl(rotor, 0.242, 0, 0, 0.166, 0.905, inox, 'x');
    box(rotor, 0.48, 0.148, 0, 0.327, 0.02, 0.079, anod);
    for (let d of [-1, 1]) box(a, -1.426, d * 0.323, 0, 0.339, 0.145, 0.052, brass);
    if (type === 'encoder') spindle(a, -1.424, 0, 0, 0.54, 0.199, 'x', anod);
    decal(a, -0.376, 0, 0.705, 1.213, 0.239, type === 'encoder' ? 'ENC 12V' : 'DC 12V');
    d = 1.8;
  } else if (item.kind === 'servo') {
    let c = type === 'micro' ? cobalt : anod;
    box(detail, 0, -0.035, 0, 2.57, 1.924, 1.164, c, 0.093);
    for (let y of [-0.726, 0.622]) box(detail, 0, y, 0, 2.588, 0.046, 1.184, black, 0.013);
    box(detail, 0, 0.34, 0, 3.334, 0.155, 1.139, c, 0.035);
    for (let f of [-1, 1])
      for (let j of [-1, 1]) cyl(detail, 1.489 * f, 0.426, j * 0.321, 0.097, 0.021, black);
    decal(detail, 0, -0.226, 0.592, 1.657, 0.434, type === 'micro' ? 'SG90' : 'MG996R');
    cyl(detail, 0.617, 1.018, 0, 0.569, 0.213, c);
    cyl(detail, 0.617, 1.198, 0, 0.206, 0.227, brass);
    rotor = group(top, 0.617, 1.321, 0);
    box(rotor, 0, 0, 0, 2.376, 0.162, 0.298, paint, 0.068);
    cyl(rotor, 0, 0.096, 0, 0.153, 0.063, anod);
    for (let i = -5; i <= 5; i++) if (i) cyl(rotor, i * 0.199, 0.084, 0, 0.046, 0.009, black);
    for (let i = -1; i <= 1; i++)
      cable(
        detail,
        [
          [-1.21, -0.79, i * 0.118],
          [-1.66, -0.846, i * 0.118],
          [-1.907, -1.01, i * 0.118],
          [-2.406, -1.164, i * 0.118],
        ],
        0.053,
        [black, 0xde412c, 0xf9be39][i + 1],
      );
  } else if (type === 'led') {
    cyl(detail, 0, 0.1, 0, 0.481, 1.11, lightMat);
    mesh(detail, new T.SphereGeometry(0.481, 40, 20), lightMat, 0, 0.653, 0);
    cyl(detail, 0, -0.404, 0, 0.565, 0.189, 0x932d2d);
    for (let f of [-1, 1]) cyl(detail, 0.215 * f, -1.099, 0, 0.053, f > 0 ? 1.64 : 1.248, inox);
  } else if (type === 'res') {
    cyl(detail, 0, 0, 0, 0.409, 2.105, 0xe7c18a, 'x');
    for (let [x, c] of [
      [-0.74, orange],
      [-0.4, orange],
      [-0.064, 0x814222],
      [0.689, brass],
    ])
      cyl(detail, x, 0, 0, 0.413, 0.139, c, 'x');
    cyl(detail, 0, 0, 0, 0.056, 4.32, inox, 'x');
  } else if (type === 'bus') {
    box(detail, 0, 0, 0, 3.914, 0.368, 2.694, paint, 0.08);
    for (let i = 0; i < 4; i++)
      for (let f of [-1, 1]) box(detail, -1.355 + i * 0.9, 0.19, f * 0.688, 0.27, 0.012, 0.27, socket, 0.006);
    for (let f of [-1, 1]) box(detail, 0, 0.192, f * 1.026, 3.373, 0.014, 0.037, f > 0 ? cobalt : orange);
  }
  let bounds = new T.Box3().setFromObject(g),
    size = bounds.getSize(new V()),
    ctr = bounds.getCenter(new V());
  g.position.sub(ctr);
  let factor = Math.max(size.x, size.y, size.z);
  return {
    g,
    dist: factor * 2.305,
    update(t, on, amount, v) {
      top.position.y = amount * 0.525;
      detail.position.y = amount * 0.147;
      circuit.position.y = -amount * 0.27;
      lightMat.color.set(on ? (type === 'led' ? 0xff522d : 0x4dfbb7) : 0x453434);
      if (rotor) {
        if (item.kind === 'motor') rotor.rotation.x = t;
        else rotor.rotation.y = on ? (v - 0.5) * pi : 0;
      }
    },
  };
}
