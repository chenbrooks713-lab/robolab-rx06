let phys = null;
const deckLab = group(cell),
  workpiece = group(cell),
  toolHead = robotHand();
shadow(deckLab, 0, -0.683, 0, 8, 6.8, 0.83);
const partShadow = shadow(cell, 0, 0.009, 0, 0.94, 0.91, 0.83);
box(deckLab, 0, -0.139, 0, 4.973, 0.276, 4.116, anod, 0.075);
box(deckLab, 0, -0.035, 0, 4.942, 0.067, 4.081, brushed, 0.029);
for (let z = -6; z <= 6; z++) box(deckLab, 0, -0.002, z * 0.3, 4.844, 0.008, 0.026, dark);
for (let x of [-2.16, 2.16])
  for (let z of [-1.766, 1.766]) {
    cyl(deckLab, x, -0.431, z, 0.165, 0.49, anod);
    cyl(deckLab, x, -0.63, z, 0.194, 0.095, tire);
    boltKit(deckLab, x, 0, z, 0.113, 4, 'y', 0.023);
  }
decal(deckLab, 0, -0.158, 2.062, 1.117, 0.144, 'ROBOLAB   /   CELL 01');
const pickAt = [0.85, 0.25, 0.95],
  dropAt = [0.85, 0.25, -0.95];
for (let [x, y, z] of [pickAt, dropAt]) {
  let c = z > 0 ? 0xffad31 : 0x4df4ba;
  for (let d of [-1, 1]) {
    box(deckLab, x, 0.004, z + d * 0.409, 0.84, 0.008, 0.023, c);
    box(deckLab, x + d * 0.409, 0.004, z, 0.84 * 0.026, 0.008, 0.83, c);
  }
  plateText(deckLab, x + 0.64, 0.01, z, 0.306, 0.145, z > 0 ? 'A' : 'B', z > 0 ? '#ffad31' : '#4df4ba');
}
box(workpiece, 0, 0, 0, 0.5, 0.5, 0.5, orange, 0.024);
for (let d of [-1, 1]) box(workpiece, 0.17 * d, 0, 0, 0.042, 0.503, 0.506, 0x663615, 0.004);
decal(workpiece, 0, 0, 0.252, 0.232, 0.133, '01');
plateText(workpiece, 0, 0.253, 0, 0.25, 0.116, '01');
const road = group(labScene),
  rampModels = [];
box(road, 0, -0.092, 0, 32, 0.176, 4.36, anod, 0.044);
for (let d of [-1, 1]) {
  box(road, 0, 0, d * 1.901, 31.9, 0.009, 0.034, 0xe4a535);
  for (let j = -29; j <= 29; j++)
    box(road, j * 0.5, 0.002, d * 1.781, 0.021, 0.008, j % 2 ? 0.093 : 0.164, 0xb9ccde);
}
for (let j = -53; j <= 53; j++) box(road, j * 0.292, 0.001, 0, 0.012, 0.011, 3.42, 0x3b444f);
function newArmDynamics(b) {
  b.point = [0.275, 1.41, 0];
  b.target = b.point.slice();
  b.lastVel = [0, 0, 0];
  b.open = 0.87;
  b.close = false;
  b.grasp = false;
  b.elapsed = 0;
  b.phase = -1;
  b.wait = 0;
  b.message = '先移动到 A 点，再下降、夹紧和提升。';
  const C = CANNON;
  b.world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) });
  b.world.solver.iterations = 18;
  b.world.defaultContactMaterial.restitution = 0.08;
  b.world.defaultContactMaterial.friction = 0.35;
  function body(pos, half, mass = 0, kin = false) {
    const obj = new C.Body({
      mass,
      shape: new C.Box(new C.Vec3(...half.map((v) => v * M))),
      position: new C.Vec3(...pos.map((v) => v * M)),
      type: kin ? C.Body.KINEMATIC : mass ? C.Body.DYNAMIC : C.Body.STATIC,
    });
    b.world.addBody(obj);
    return obj;
  }
  body([0, -0.15, 0], [2.47, 0.15, 2.04]);
  body([0, -0.79, 0], [10, 0.1, 10]);
  b.crate = body([0.85, 0.265, 0.95], [0.25, 0.25, 0.25], b.mass);
  b.pads = [-1, 1].map((d) => body([0, 2, d * 0.5], [0.125, 0.205, 0.049], 0, true));
  b.limit = b.demand = 0;
  b.buffer = 0;
  b.status = '待机';
  b.delivered = false;
  b.peak = 0;
}
function within(b, here) {
  return Math.hypot(here[0] - b.point[0], here[1] - b.point[1], here[2] - b.point[2]) < 0.006;
}
const pathArm = [
  [0.85, 1.32, 0.95],
  pickAt,
  'close',
  [0.85, 1.32, 0.95],
  [0.85, 1.32, -0.95],
  dropAt,
  'release',
  [0.85, 1.32, -0.95],
];
const namesArm = [
  '移动至 A 点',
  '下探工件',
  '建立夹持',
  '抬升',
  '横移至 B 点',
  '低位放置',
  '松开工件',
  '撤离',
];
function playArm(b) {
  const n = b.phase;
  if (n < 0) return;
  if (n === 8) {
    b.phase = -1;
    b.message = b.delivered ? '搬运完成，工件在 B 区稳定落台。' : '工件未落在 B 区。请复位重试。';
    return;
  }
  let next = pathArm[n];
  if (n > 2 && n <= 5 && !b.grasp) {
    b.phase = -1;
    b.message = '工件滑脱。观察载荷与保持力，减轻负载或增大夹力。';
    return;
  }
  if (typeof next === 'string') {
    b.close = next === 'close';
    if (!b.close) b.grasp = false;
    if (b.wait > 0.58) {
      b.wait = 0;
      b.phase++;
    }
  } else {
    b.target = next.slice();
    if (within(b, next) && b.wait > 0.16) {
      b.wait = 0;
      b.phase++;
    } else if (!within(b, next)) b.wait = 0;
  }
}
function armStep(b, dt) {
  b.elapsed += dt;
  b.wait += dt;
  playArm(b);
  let body = b.crate,
    coords = body.position,
    vel = body.velocity;
  const vec = [coords.x, coords.y, coords.z],
    vels = [vel.x, vel.y, vel.z];
  const accel = [0, 0, 0],
    v = b.lastVel;
  for (let i = 0; i < 3; i++) {
    let dis = (b.target[i] - b.point[i]) * M;
    let speed = Math.sign(dis) * Math.min(0.285, Math.sqrt(2 * 1.15 * Math.abs(dis)), Math.abs(dis) * 24);
    let old = v[i];
    v[i] += clamp(speed - v[i], -1.53 * dt, 1.53 * dt);
    accel[i] = (v[i] - old) / dt;
    b.point[i] += (v[i] * dt) / M;
  }
  let delta = vec.map((k, i) => b.point[i] * M - k);
  const aligned = Math.abs(delta[0]) < 0.028 && Math.abs(delta[1]) < 0.025 && Math.abs(delta[2]) < 0.018;
  b.open = clamp(
    b.open + (b.close ? -1 : 1) * dt * 1.6,
    b.close && (aligned || b.grasp) ? 0.511 : 0.17,
    0.87,
  );
  let vacuum = b.tool === 'cup';
  for (let i = 0; i < 2; i++) {
    let pad = b.pads[i],
      d = i ? 1 : -1;
    pad.collisionResponse = !vacuum;
    pad.position.set(b.point[0] * M, b.point[1] * M, (b.point[2] + d * (b.open / 2 + 0.05)) * M);
    pad.velocity.set(...v);
    pad.aabbNeedsUpdate = true;
  }
  b.limit = vacuum ? b.force * 1000 * pi * 0.014 ** 2 * 0.78 : 2 * b.force * b.mu;
  b.demand = b.mass * Math.hypot(accel[0], 9.81 + accel[1], accel[2]);
  if (b.close && aligned && !b.grasp && (vacuum ? Math.abs(delta[1]) < 0.005 : b.open < 0.517)) {
    b.grasp = true;
    b.message = '已接触工件。观察保持力与所需载荷。';
  }
  if (
    !b.close ||
    Math.abs(delta[0]) > 0.044 ||
    Math.abs(delta[1]) > (vacuum ? 0.012 : 0.068) ||
    Math.abs(delta[2]) > 0.038
  )
    b.grasp = false;
  if (b.grasp) {
    // 接触斑点等效阻尼和弹性，切向力受库仑摩擦或吸附力约束。
    let force = delta.map(
      (d, k) => b.mass * (d * 2200 + (v[k] - vels[k]) * 82 + accel[k] + (k === 1 ? 9.81 : 0)),
    );
    let ratio = Math.min(1, b.limit / (Math.hypot(force[0], force[1], vacuum ? force[2] : 0) || 1));
    body.force.set(
      force[0] * ratio,
      force[1] * ratio,
      vacuum ? force[2] * ratio : clamp(force[2], -b.force, b.force),
    );
    body.angularVelocity.scale(0.8, body.angularVelocity);
    if (b.demand > b.limit) b.message = '保持力低于载荷，工件可能滑脱。';
  }
  b.world.step(dt);
  b.delivered =
    !b.grasp &&
    Math.abs(coords.x / M - 0.85) < 0.157 &&
    Math.abs(coords.z / M + 0.95) < 0.157 &&
    Math.abs(coords.y / M - 0.25) < 0.018 &&
    vel.length() < 0.023;
  b.peak = Math.max(b.peak, coords.y / M);
  b.status = b.delivered
    ? '放置完成'
    : b.grasp
      ? b.limit < b.demand
        ? '滑动'
        : '已夹持'
      : coords.y < 0.046
        ? '跌落'
        : b.close
          ? '未夹住'
          : '已松开';
}
function driveStep(b, dt) {
  // 纵向受力，包含电机反电势、减速传动、滚动阻力、附着极限及坡度。
  const track = b.index === 4,
    theta = b.grade * rad,
    kg = (track ? 26 : 16) + b.payload,
    r = track ? 0.095 : 0.1156;
  const w0 = ((track ? 14 : 21) * b.volts) / 12,
    torque = ((track ? 18 : 12) * b.volts) / 12;
  const slope = kg * 9.81 * Math.sin(theta),
    normal = kg * 9.81 * Math.cos(theta),
    roll = normal * (track ? 0.065 : 0.028);
  let req = b.run
    ? (torque / r) * clamp(b.duty / 100 - b.speed / (r * w0), -1, 1)
    : clamp(slope - b.speed * 100, -torque / r, torque / r);
  let limit = b.traction * normal,
    traction = clamp(req, -limit, limit);
  let f = traction - slope - 0.25 * b.speed * Math.abs(b.speed);
  let sign = Math.abs(b.speed) > 0.0001 ? Math.sign(b.speed) : Math.sign(f);
  let next = b.speed + ((f - roll * sign) / kg) * dt;
  if ((b.speed * next <= 0 || Math.abs(b.speed) < 0.0001) && Math.abs(f) < roll) next = 0;
  b.speed = next;
  b.tractive = traction;
  b.resist = slope + roll;
  b.slip = Math.abs(req) > limit + 0.05;
  b.travel += b.speed * dt;
  b.rotation += dt * (b.slip && b.run ? (w0 * r * b.duty) / 100 : b.speed);
  b.status = b.slip ? '驱动打滑' : b.speed < -0.01 ? '倒溜' : Math.abs(b.speed) < 0.01 ? '静止' : '行驶';
  if (Math.abs(b.travel) >= 2.46) {
    b.travel = clamp(b.travel, -2.46, 2.46);
    b.speed = 0;
    b.run = false;
    b.end = true;
    b.message = '已到试验道边界，复位后可再次行驶。';
  }
}
function renderDynamics(b, dt) {
  b.buffer += Math.min(dt, 0.12);
  const h = 1 / 180;
  while (b.buffer >= h) {
    if (b.kind === 'arm') armStep(b, h);
    else if (!b.end) driveStep(b, h);
    b.buffer -= h;
  }
  if (b.kind === 'arm') {
    b.angles = b.model.pose(...b.point);
    toolHead.pose(...b.point, b.open, b.tool === 'cup');
    let c = b.crate;
    workpiece.position.copy(c.position).multiplyScalar(1 / M);
    workpiece.quaternion.copy(c.quaternion);
    partShadow.position.set(workpiece.position.x, 0.009, workpiece.position.z);
    partShadow.material.opacity = 0.78 * clamp(1.25 - workpiece.position.y, 0, 1);
  } else {
    road.rotation.z = b.grade * rad;
    b.model.g.position.x = b.travel / M;
    b.model.pose(b.rotation / M);
    let x = b.travel / M;
    b.center.set(
      x * Math.cos(b.grade * rad),
      x * Math.sin(b.grade * rad) + (b.index === 4 ? 1.414 : 0.884),
      0,
    );
    labFloor.position.y = -10;
    studioLight.target.position.copy(b.center);
    studioLight.position.copy(b.center).add(new V(3, 8, 5));
  }
}
