const mechanical = {
  gears: {
    name: '直齿轮减速组',
    desc: '18 齿主动轮与 36 齿从动轮。改变电机转速和轴端载荷，观察转向、减速和堵转。',
  },
  screw: {
    name: '丝杠直线模组',
    desc: '转动丝杠驱动滑台。改变轴向载荷和导程，观察进给速度与推力。到达行程端点后自动换向。',
  },
  bearing: {
    name: '深沟球轴承',
    desc: '外圈固定，内圈旋转。观察保持架公转与钢球自转，以及径向载荷对摩擦损耗的影响。',
  },
};
function hollow(parent, outer, inner, depth, color) {
  const path = new T.Shape();
  path.absarc(0, 0, outer, 0, pi * 2);
  const hole = new T.Path();
  hole.absarc(0, 0, inner, 0, pi * 2, true);
  path.holes.push(hole);
  return mesh(
    parent,
    new T.ExtrudeGeometry(path, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.011,
      bevelSegments: 3,
      curveSegments: 45,
    }),
    color,
    0,
    0,
    -depth / 2,
  );
}
function gear(g, n, c) {
  const w = 0.044,
    r = n * w,
    rb = r * Math.cos(20 * rad),
    root = r - w * 2.4,
    outer = r + 2 * w;
  const shape = new T.Shape();
  function inv(r) {
    let a = Math.acos(clamp(rb / r, 0, 1));
    return Math.tan(a) - a;
  }
  function pos(angle, dist, start) {
    let f = start ? 'moveTo' : 'lineTo';
    shape[f](dist * Math.cos(angle), dist * Math.sin(angle));
  }
  for (let i = 0; i < n; i++) {
    let phase = (i * 2 * pi) / n;
    pos(phase - pi / n, root, i === 0);
    for (let s of [-1, 1]) {
      if (s === -1) pos(phase - (0.675 * pi) / n, root);
      for (let k = 0; k <= 6; k++) {
        let d = mix(Math.max(rb, root), outer, (s === -1 ? k : 6 - k) / 6);
        pos(phase + s * (pi / (2 * n) + inv(r) - inv(d)), d);
      }
      if (s === 1) pos(phase + (0.675 * pi) / n, root);
    }
  }
  shape.closePath();
  for (let i = 0; i < 6; i++) {
    let a = (pi * i) / 3,
      h = new T.Path();
    h.absarc(0.616 * r * Math.cos(a), 0.616 * r * Math.sin(a), r * 0.131, 0, 2 * pi, true);
    shape.holes.push(h);
  }
  mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.392,
      bevelSize: 0.006,
      bevelThickness: 0.008,
      bevelSegments: 2,
      curveSegments: 14,
    }),
    c,
    0,
    0,
    -0.196,
  );
  cyl(g, 0, 0, 0, 0.316, 0.604, anod, 'z');
  cyl(g, 0, 0, 0, 0.188, 0.871, inox, 'z');
  box(g, 0, 0.158, 0.441, 0.082, 0.084, 0.024, anod);
  boltKit(g, 0, 0, 0.305, 0.247, 6, 'z', 0.026);
}
function buildTransmission(id) {
  const g = group(labScene),
    driven = group(g),
    extra = group(g);
  if (id === 'gears') {
    driven.position.x = -1.585;
    extra.position.x = 0.791;
    gear(driven, 18, brass);
    gear(extra, 36, brushed);
    return {
      g,
      dist: 10.3,
      pose(b) {
        driven.rotation.z = b.rot;
        extra.rotation.z = pi / 36 - b.rot / 2;
        driven.position.z = b.split ? 0.74 : 0;
      },
    };
  }
  if (id === 'screw') {
    box(g, 0, -0.539, 0, 5.22, 0.21, 1.74, anod, 0.057);
    for (let d of [-1, 1]) {
      box(g, d * 2.294, -0.06, 0, 0.342, 0.918, 1.661, brushed, 0.046);
      cyl(g, 0, -0.05, d * 0.57, 0.109, 4.96, inox, 'x');
      box(g, d * 2.295, 0.427, 0, 0.322, 0.071, 1.658, jade, 0.022);
      for (let f of [-1, 1]) cyl(g, d * 2.294, 0.476, 0.56 * f, 0.083, 0.049, inox, 'y', 6);
    }
    cyl(driven, 0, 0, 0, 0.125, 5.2, brushed, 'x');
    let helix = new T.CatmullRomCurve3(
      Array.from(
        { length: 626 },
        (_, i) =>
          new V(-2.1 + (i / 625) * 4.2, 0.129 * Math.cos(i * pi * 0.09), 0.129 * Math.sin(i * pi * 0.09)),
      ),
    );
    mesh(driven, new T.TubeGeometry(helix, 850, 0.026, 8, false), inox, 0, 0, 0);
    spindle(driven, -2.61, 0, 0, 0.227, 0.367, 'x', jade);
    box(extra, 0, 0.127, 0, 0.913, 0.644, 1.47, jade, 0.066);
    box(extra, 0, 0.49, 0, 0.988, 0.172, 1.656, brushed, 0.029);
    for (let z of [-0.566, 0.566])
      for (let x of [-0.329, 0.329]) cyl(extra, x, 0.578, z, 0.081, 0.012, anod, 'y', 16);
    return {
      g,
      dist: 11.1,
      pose(b) {
        driven.rotation.x = b.rot;
        extra.position.x = b.stroke * 8.25;
        extra.position.y = b.split ? 0.864 : 0;
      },
    };
  }
  hollow(g, 1.81, 1.38, 0.823, brushed);
  hollow(driven, 0.818, 0.491, 0.827, inox);
  hollow(extra, 1.22, 0.983, 0.196, brass);
  const balls = [];
  for (let i = 0; i < 10; i++) {
    let a = (i * 2 * pi) / 10;
    let p = group(extra, 1.1 * Math.cos(a), 1.1 * Math.sin(a), 0);
    mesh(p, new T.SphereGeometry(0.266, 40, 24), inox, 0, 0, 0);
    mesh(p, new T.TorusGeometry(0.264, 0.009, 8, 40), anod, 0, 0, 0).rotation.y = pi / 2;
    balls.push(p);
  }
  box(driven, 0, 0.655, 0.431, 0.05, 0.195, 0.016, cobalt);
  return {
    g,
    dist: 8.6,
    pose(b) {
      driven.rotation.z = b.rot;
      extra.rotation.z = b.rot * 0.379;
      for (let p of balls) p.rotation.z = -2.067 * b.rot;
      extra.position.z = b.split ? 0.976 : 0;
      driven.position.z = b.split ? 1.91 : 0;
    },
  };
}
function transmissionStep(b, dt) {
  let n = b.on ? b.rpm : 0;
  if (b.id === 'bearing') {
    let t = 0.0018 * b.load * 0.016;
    b.rot += (dt * n * pi) / 30;
    b.measure = [
      ['内圈转速', n + ' rpm'],
      ['保持架转速', (n * 0.379).toFixed(1) + ' rpm'],
      ['摩擦转矩', (t * 1000).toFixed(1) + ' mN·m'],
      ['估算损耗', ((t * n * pi) / 30).toFixed(2) + ' W'],
    ];
  } else {
    let screw = b.id === 'screw',
      cap = screw ? (2 * pi * 0.32 * 0.82) / (b.lead * 0.001) : 0.32 * 2 * 0.94;
    let a = clamp(1 - (screw ? b.load : b.load / 1000) / cap, 0, 1);
    n *= a;
    if (screw) {
      let velocity = (n * b.lead) / 60000;
      b.stroke += b.dir * velocity * dt;
      if (Math.abs(b.stroke) >= 0.2) {
        b.stroke = clamp(b.stroke, -0.2, 0.2);
        b.dir *= -1;
      }
      b.rot += (dt * b.dir * n * pi) / 30;
      b.measure = [
        ['最大推力', cap.toFixed(1) + ' N'],
        ['进给速度', (velocity * 1000).toFixed(1) + ' mm/s'],
        ['滑台坐标', (b.stroke * 1000).toFixed(1) + ' mm'],
      ];
    } else {
      b.rot += (dt * n * pi) / 30;
      b.measure = [
        ['主动轮', n.toFixed(1) + ' rpm'],
        ['从动轮', (-n / 2).toFixed(1) + ' rpm'],
        ['输出功率', (((b.load / 1000) * n * pi) / 60).toFixed(2) + ' W'],
      ];
    }
  }
  b.status = !b.on ? '停止' : n > 0 ? '运转' : '堵转';
  b.model.pose(b);
}
