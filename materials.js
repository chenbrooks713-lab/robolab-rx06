// 端口角色由教学转接板定义。每个模块保留完成练习所需的端口。
const categories = ['主控板', '供电', '驱动与电机', '传感与执行', '基础器件', '机械组件'];
const library = {};
function addType(id, name, cat, kind, labels, roles, desc, volts = 0) {
  library[id] = {
    id,
    name,
    cat,
    kind,
    desc,
    volts,
    pins: labels ? labels.split(' ').map((label, i) => ({ label, role: roles.split(' ')[i] })) : [],
  };
}
for (let [id, name, v, names] of [
  ['uno', 'Arduino Uno R3', 5, 'D5 D6 D9 A0 D3'],
  ['nano', 'Arduino Nano', 5, 'D5 D6 D9 A0 D3'],
  ['mega', 'Mega 2560', 5, 'D5 D6 D9 A0 D3'],
  ['esp', 'ESP32 DevKit', 3.3, '25 26 18 34 23'],
  ['pico', 'Raspberry Pi Pico', 3.3, 'GP2 GP3 GP4 GP26 GP5'],
  ['stm', 'STM32F103', 3.3, 'PA6 PA7 PB0 PA0 PB1'],
])
  addType(
    id,
    name,
    0,
    'mcu',
    '5V GND ' + names,
    'in5 g L R S I X',
    v + ' V 逻辑。教学接口依次为左 PWM、右 PWM、舵机、测距输入、辅助输出。',
    v,
  );
addType('batt', '12 V 电池组', 1, 'source', '+12V GND', 'v12 g', '为电机驱动和降压模块供电。');
addType('usb', '5 V 电源模块', 1, 'source', '+5V GND', 'v5 g', '低压控制电路的虚拟电源。');
addType('dc', 'LM2596 降压板', 1, 'buck', 'IN+ GND OUT+', 'in12 g v5', '输入 12 V，模拟稳压输出 5 V。');
addType('reg', '3.3 V 稳压板', 1, 'buck', 'IN+ GND OUT+', 'in5 g v3', '输入 5 V，模拟稳压输出 3.3 V。');
for (let [id, name] of [
  ['l298', 'L298N 双路驱动'],
  ['tb', 'TB6612FNG'],
  ['drv', 'DRV8871 双模块'],
])
  addType(
    id,
    name,
    2,
    'driver',
    'VM GND PWM-A PWM-B A+ A− B+ B−',
    'in12 g l r a1 a2 b1 b2',
    '双路教学转接板。VM 接 12 V，方向与使能由虚拟转接板管理。A、B 接左、右电机。',
  );
for (let [id, name] of [
  ['motor', '直流减速电机'],
  ['encoder', '带编码器电机'],
])
  addType(id, name, 2, 'motor', 'M+ M−', 'm1 m2', 'M+ 与 M− 接同一驱动通道的正负端。反接会反转。');
addType(
  'servo',
  'MG996R 舵机',
  3,
  'servo',
  '5V GND PWM',
  'in5 g s',
  '模拟夹爪舵机，由主控第三路 PWM 控制。',
  5,
);
addType(
  'micro',
  'SG90 微型舵机',
  3,
  'servo',
  '5V GND PWM',
  'in5 g s',
  '适合桌面开合练习，搬运任务需要更高夹力。',
  5,
);
addType('ir', '红外测距板', 3, 'sense', '5V GND OUT', 'in5 g i', '模拟 5 V 测距输出。搭配 5 V 主控。', 5);
addType(
  'tof',
  'ToF 测距转接板',
  3,
  'sense',
  '3V3 GND OUT',
  'in3 g i',
  '带转换电路的 3.3 V 模拟测距板。',
  3.3,
);
addType('led', 'LED 指示灯', 4, 'led', '正极 负极', 'ledP g', '正极通过限流电阻接主控辅助输出。');
addType('res', '330 Ω 电阻', 4, 'res', '1 2', 'res res', '串接在 LED 正极与辅助输出之间，不分方向。');
addType(
  'bus',
  '迷你面包板',
  4,
  'bus',
  'A1 A2 A3 A4 B1 B2 B3 B4',
  'bus bus bus bus bus bus bus bus',
  'A 排四孔相通，B 排四孔相通，两排独立。',
);
for (let i = 0; i < 7; i++) addType('mech' + i, parts[i], 5, 'mech', '', '', partDesc[i]);
const blank = () => ({ items: [], wires: [], serial: 0, speed: 42, torque: 78, force: 38 });
function reference(fault = false) {
  let d = blank();
  for (let [type, x, y] of [
    ['batt', 32, 54],
    ['dc', 32, 248],
    ['uno', 302, 185],
    ['l298', 572, 48],
    ['motor', 842, 40],
    ['motor', 842, 229],
    ['servo', 572, 440],
    ['ir', 302, 540],
  ])
    d.items.push({ id: ++d.serial, type, x, y });
  for (let i = 0; i < 7; i++) d.items.push({ id: ++d.serial, type: 'mech' + i, x: 0, y: 0 });
  d.wires = [
    '1.0 2.0',
    '1.0 4.0',
    '1.1 2.1',
    '2.1 3.1',
    '3.1 4.1',
    '3.1 7.1',
    '3.1 8.1',
    '2.2 3.0',
    '3.0 7.0',
    '3.0 8.0',
    '3.2 4.2',
    '3.3 4.3',
    '3.4 7.2',
    '8.2 3.5',
    '4.4 5.0',
    '4.5 5.1',
    '4.6 6.0',
    '4.7 6.1',
  ].map((w) => w.split(' '));
  if (fault) {
    d.wires.splice(6, 1);
    d.wires[15][1] = '6.1';
    d.wires[16][1] = '6.0';
  }
  return d;
}
const specOf = (o) => library[o.type],
  tagOf = (o) => specOf(o).name + ' #' + o.id;
function endpoints(d) {
  let m = new Map();
  for (let item of d.items)
    specOf(item).pins.forEach((pin, i) =>
      m.set(item.id + '.' + i, { ...pin, item, index: i, key: item.id + '.' + i }),
    );
  return m;
}
function readDesign(d) {
  if (
    !Array.isArray(d.items) ||
    !Array.isArray(d.wires) ||
    d.items.length > 100 ||
    d.wires.length > 350 ||
    !Number.isInteger(d.serial) ||
    d.serial > 100000 ||
    d.items.some(
      (o) =>
        !Object.hasOwn(library, o.type) ||
        typeof o.type !== 'string' ||
        !Number.isInteger(o.id) ||
        o.id <= 0 ||
        o.id > d.serial ||
        ![o.x, o.y].every((x) => Number.isFinite(x) && Math.abs(x) <= 100000),
    ) ||
    new Set(d.items.map((i) => i.id)).size !== d.items.length
  )
    throw Error();
  if (!Number.isFinite(d.load) || d.load < 0 || d.load > 1800) d.load = 280;
  if (!Number.isFinite(d.supply) || d.supply < 6 || d.supply > 13) d.supply = 12;
  let map = endpoints(d);
  if (
    !d.wires.every((w) => Array.isArray(w) && w.length === 2 && w.every((k) => map.has(k))) ||
    [
      ['speed', 10, 90],
      ['torque', 30, 100],
      ['force', 10, 70],
    ].some(([k, l, h]) => !Number.isInteger(d[k]) || d[k] < l || d[k] > h)
  )
    throw Error();
  return d;
}
function diagnose(d) {
  const map = endpoints(d),
    parent = new Map(),
    issues = [],
    needs = [],
    byKind = (k) => d.items.filter((o) => specOf(o).kind === k),
    find = (x) => (parent.has(x) ? find(parent.get(x)) : x);
  function join(a, b) {
    if (find(a) !== find(b)) parent.set(find(a), find(b));
  }
  for (let [a, b] of d.wires) join(a, b);
  for (let o of byKind('bus')) for (let i = 0; i < 8; i++) join(o.id + '.' + i, o.id + '.' + (i < 4 ? 0 : 4));
  const nets = new Map();
  for (let [k, p] of map) {
    let root = find(k);
    if (!nets.has(root)) nets.set(root, []);
    nets.get(root).push(p);
  }
  const net = (o, i) => nets.get(find(o.id + '.' + i)) || [],
    has = (n, t) => n.some((p) => p.role === t);
  const err = (m) => {
    if (!issues.includes(m)) issues.push(m);
  };
  const power = byKind('source'),
    controllers = byKind('mcu'),
    drivers = byKind('driver'),
    motors = byKind('motor'),
    servos = byKind('servo'),
    sensors = byKind('sense');
  if (!power.length) err('电路缺少电源，请添加电池组或电源模块。');
  if (!controllers.length) err('尚未加入主控板。');
  if (controllers.length > 1) err('控制总线冲突，请保留一块主控。');
  for (let n of nets.values()) {
    let labels = n.map((p) => tagOf(p.item) + ' ' + p.label).join('、'),
      outs = n.filter((p) =>
        ['v12', 'v5', 'v3', 'L', 'R', 'S', 'X', 'i', 'a1', 'a2', 'b1', 'b2'].includes(p.role),
      );
    if (outs.length && has(n, 'g')) err('短路或输出接地 · ' + labels);
    if (outs.length > 1) err('多个输出端直接相连 · ' + labels);
    if (
      outs.length === 1 &&
      outs[0].role.startsWith('v') &&
      n.some((p) => !['v12', 'v5', 'v3', 'in12', 'in5', 'in3', 'bus'].includes(p.role))
    )
      err('电源误接信号或负载 · ' + labels);
  }
  const expected = {
    in12: ['v12', '12 V'],
    in5: ['v5', '5 V'],
    in3: ['v3', '3.3 V'],
    l: ['L', '左 PWM'],
    r: ['R', '右 PWM'],
    s: ['S', '舵机 PWM'],
    i: ['I', '主控测距输入'],
  };
  for (let p of map.values()) {
    let n = net(p.item, p.index),
      t = expected[p.role],
      prefix = tagOf(p.item) + ' / ' + p.label;
    if (p.role === 'g' && power.length && !net(power[0], 1).includes(p)) err(prefix + ' 未与电源共地。');
    if (t && !has(n, t[0])) err(prefix + ' 需要连接' + t[1] + '。');
    if (p.role === 'i' && n.some((q) => q.role === 'I' && specOf(q.item).volts < specOf(p.item).volts))
      err('测距输出逻辑电平过高，请选择 3.3 V 测距转接板。');
    if (p.role === 'ledP') {
      let via = n.find((q) => q.role === 'res');
      if (!via || !has(net(via.item, 1 - via.index), 'X') || has(n, 'X'))
        err('LED 缺少正确的限流支路。辅助输出 → 电阻 → LED 正极。');
    }
    if (
      p.role === 'res' &&
      (!n.some((q) => ['X', 'ledP'].includes(q.role)) || (has(n, 'X') && has(n, 'ledP')))
    )
      err('电阻应串入辅助输出和 LED 之间，两端分属不同网络。');
  }
  let occupied = new Set();
  for (let m of motors) {
    let [p, q] = [0, 1].map((i) => net(m, i).find((a) => ['a1', 'a2', 'b1', 'b2'].includes(a.role)));
    if (!p || !q || p.item !== q.item || p.role[0] !== q.role[0] || p === q)
      err(tagOf(m) + ' 两极应接同一驱动通道。');
    else if (p.role.endsWith('2')) err(tagOf(m) + ' 极性反接，电机会反转。');
    else if (occupied.has(p.key)) err('电机共用同一输出，请分配独立通道。');
    else occupied.add(p.key);
  }
  if (drivers.length && !motors.length) err('驱动输出空载，尚未连接电机。');
  if (!servos.length && !sensors.length && !motors.length && !byKind('led').length)
    err('添加负载或传感器以观察结果。');
  let installed = parts.map((_, i) => d.items.some((o) => o.type === 'mech' + i));
  for (let i = 0; i < 7; i++) if (!installed[i]) needs.push(parts[i]);
  if (motors.length !== 2 || drivers.length !== 1) needs.push('一块双路驱动与两台独立电机');
  if (servos.length !== 1 || servos[0].type !== 'servo') needs.push('一只 MG996R 舵机');
  if (sensors.length !== 1) needs.push('一块测距板');
  if (d.force < 28 || d.force > 48) needs.push('夹力调至 28–48 N');
  const readings = issues.length ? null : solvePower(d, find, net);
  if (readings) issues.push(...readings.bad);
  return {
    readings,
    issues,
    needs,
    installed,
    ready: !issues.length && !needs.length,
    results: [
      motors.length ? '电机正转 × ' + motors.length : '',
      servos.length ? '舵机响应' : '',
      sensors.length ? '距离回读正常' : '',
      byKind('led').length ? 'LED 亮起' : '',
    ]
      .filter(Boolean)
      .join(' · '),
  };
}
