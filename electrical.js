// 简化直流工作点。教学参数只用于本模型，不代表具体厂商的极限或额定值。
const logicAmps = {
  uno: 0.048,
  mega: 0.078,
  nano: 0.026,
  pico: 0.036,
  stm: 0.042,
  esp: 0.151,
  ir: 0.036,
  tof: 0.024,
};
function motorPoint(v, duty, load, type = 'motor') {
  const R = type === 'encoder' ? 2.15 : 2.63,
    ke = 0.027,
    kt = 0.027,
    vis = 0.000022,
    drag = 0.0016,
    ratio = 28,
    eff = 0.78;
  let torque = load / (ratio * eff) + drag;
  let omega = Math.max(0, (v * duty - (R * torque) / kt) / (ke + (R * vis) / kt));
  let amp = Math.max(0, (v * duty - ke * omega) / R);
  return {
    rpm: ((omega / ratio) * 30) / pi,
    amp,
    loss: R * amp * amp,
    shaft: Math.max(0, (amp * kt - drag - vis * omega) * ratio * eff),
    stall: omega < 0.01 && duty > 0.02 && load > 0,
  };
}
function driverPoint(v, duty, load, type, motor = 'motor') {
  let r = type === 'l298' ? 0.858 : type === 'tb' ? 0.316 : 0.245;
  let drop = type === 'l298' ? 1.35 : 0.122,
    op,
    vm = v;
  for (let i = 0; i < 14; i++) {
    op = motorPoint(vm, duty, load, motor);
    vm = mix(vm, Math.max(0, v - drop - r * op.amp), 0.45);
  }
  return { ...op, vm: vm * duty, driverLoss: (v - vm) * op.amp * duty, input: op.amp * duty };
}
function logicDraw(type, v, duty, force) {
  if (type === 'servo' || type === 'micro')
    return ((0.09 + force * (type === 'servo' ? 0.023 : 0.038)) * v) / 5;
  return ((logicAmps[type] || 0.015) * v) / (type === 'tof' ? 3.3 : 5);
}
function solvePower(d, find, net) {
  let sources = d.items.filter((o) => specOf(o).kind === 'source'),
    regs = d.items.filter((o) => specOf(o).kind === 'buck');
  const n = (o, i) => find(o.id + '.' + i),
    nominal = (o) => (o.type === 'batt' ? (d.supply ?? 12) : 5);
  let v = new Map(),
    amps = new Map(),
    metrics = [],
    bad = [];
  for (let o of sources) v.set(n(o, 0), nominal(o));
  for (let o of regs) v.set(n(o, 2), o.type === 'dc' ? 5 : 3.3);
  for (let step = 0; step < 22; step++) {
    amps = new Map();
    metrics = [];
    bad = [];
    const draw = (id, a) => amps.set(id, (amps.get(id) || 0) + a);
    for (let o of d.items) {
      const item = specOf(o),
        rail = n(o, 0),
        u = v.get(rail) || 0;
      if (['mcu', 'sense', 'servo'].includes(item.kind)) {
        let a = logicDraw(o.type, u, d.speed / 100, d.force);
        if (item.kind === 'mcu') {
          let res = net(o, 6).find((p) => p.role === 'res');
          if (res) {
            let led = Math.max(0, (Math.min(item.volts, u) - 1.95) / 350);
            a += led;
            metrics.push('LED ' + (led * 1000).toFixed(1) + ' mA');
          }
        }
        draw(rail, a);
        if (u < (o.type === 'tof' ? 2.91 : 4.45)) bad.push(tagOf(o) + ' 欠压，控制端供电不足。');
      }
      if (item.kind === 'driver') {
        let total = 0.032,
          heat = 0;
        for (let i of [4, 6]) {
          let m = net(o, i).find((p) => p.role === 'm1')?.item;
          if (!m) continue;
          let op = driverPoint(u, d.speed / 100, (d.load ?? 280) * 0.001, o.type, m.type);
          total += op.input;
          heat += op.driverLoss;
          metrics.push('电机 #' + m.id + ' · ' + Math.round(op.rpm) + ' rpm / ' + op.amp.toFixed(2) + ' A');
          if (op.stall) bad.push(tagOf(m) + ' 堵转，请降低负载或提高占空比。');
        }
        draw(rail, total);
        metrics.push('驱动损耗 ' + heat.toFixed(2) + ' W');
        if (heat > 6) bad.push('驱动损耗过高，触发模拟保护。');
      }
    }
    for (let stage of ['reg', 'dc'])
      for (let o of regs.filter((k) => k.type === stage)) {
        let input = n(o, 0),
          output = n(o, 2),
          vin = v.get(input) || 0,
          target = stage === 'dc' ? 5 : 3.3,
          current = amps.get(output) || 0;
        let vo = Math.max(0, Math.min(target, vin - (stage === 'dc' ? 1.35 : 0.4)) - 0.08 * current);
        v.set(output, vo);
        draw(input, 0.011 + (current * vo) / (Math.max(vin, 0.1) * 0.87));
        metrics.push('稳压 #' + o.id + ' · ' + vo.toFixed(2) + ' V / ' + current.toFixed(2) + ' A');
        if (current > 2) bad.push(tagOf(o) + ' 输出电流超过模型上限。');
      }
    for (let o of sources) {
      let rail = n(o, 0),
        current = amps.get(rail) || 0,
        oc = nominal(o);
      let u = Math.max(0, oc - current * (o.type === 'batt' ? 0.186 : 0.146));
      v.set(rail, mix(v.get(rail), u, 0.63));
      metrics.unshift(
        '电源 #' +
          o.id +
          ' · ' +
          u.toFixed(2) +
          ' V / ' +
          current.toFixed(2) +
          ' A / ' +
          (current * u).toFixed(2) +
          ' W',
      );
      if (current > (o.type === 'batt' ? 6 : 2.4)) bad.push('电源 #' + o.id + ' 过流，保护断电。');
    }
  }
  return { metrics, bad, voltage: v.get(n(sources[0], 0)) };
}
function devicePoint(b, dt) {
  let item = library[b.id],
    type = item.id,
    k = item.kind,
    v = b.on ? b.volts : 0,
    d = b.duty / 100,
    a = 0,
    power = 0,
    loss = 0,
    output = '—',
    rpm = 0,
    fault = '';
  if (k === 'motor' || k === 'driver') {
    let o = k === 'driver' ? driverPoint(v, d, b.load * 0.001, type) : motorPoint(v, d, b.load * 0.001, type);
    a = k === 'motor' ? o.amp * d : o.input;
    rpm = o.rpm;
    loss = k === 'driver' ? o.driverLoss : o.loss;
    output = Math.round(rpm) + ' rpm · ' + o.amp.toFixed(2) + ' A';
    if (o.stall) fault = '堵转，调低轴负载';
  } else if (k === 'source' || k === 'buck') {
    a = b.load / 1000;
    let out =
      k === 'source'
        ? Math.max(0, v - a * 0.17)
        : Math.max(0, Math.min(type === 'dc' ? 5 : 3.3, v - (type === 'dc' ? 1.35 : 0.4)) - 0.08 * a);
    output = out.toFixed(2) + ' V / ' + a.toFixed(2) + ' A';
    if (k === 'buck') {
      a = (out * a) / (Math.max(0.1, v) * 0.87) + 0.011;
      loss = a * v - (out * b.load) / 1000;
    } else loss = a * a * 0.17;
    if (k === 'buck' && a > 2.4) fault = '模拟过流';
  } else if (k === 'servo') {
    a = logicDraw(type, v, d, b.load / 20);
    loss = a * v * 0.48;
    output = Math.round(d * 180) + '° · ' + (1 + d).toFixed(2) + ' ms';
    if (b.load > ((type === 'servo' ? 920 : 175) * v) / 5) fault = '负载过大，舵机堵转';
  } else if (k === 'sense') {
    a = logicDraw(type, v, d, 0);
    loss = a * v;
    output = b.load + ' mm · ' + (v * clamp(1 - b.load / 1600, 0, 1)).toFixed(2) + ' V';
  } else if (k === 'mcu') {
    a = logicDraw(type, v, d, 0) + 0.008 * d;
    loss = a * v;
    output = 'PWM 平均 ' + (Math.min(item.volts, v) * d).toFixed(2) + ' V';
  } else if (k === 'led' || k === 'res') {
    a = Math.max(0, v - (k === 'led' ? 1.95 : 0)) / 330;
    loss = k === 'led' ? a * 1.95 : a * a * 330;
    output = (a * 1000).toFixed(2) + ' mA';
  } else {
    a = v / (b.load + 0.052);
    loss = a * a * 0.052;
    output = (a * b.load).toFixed(3) + ' V';
  }
  if (['mcu', 'sense', 'servo'].includes(k) && v < (type === 'tof' ? 2.85 : 4.4)) fault = '电压不足';
  if (['mcu', 'sense', 'servo'].includes(k) && v > (type === 'tof' ? 3.65 : 5.55)) fault = '过压保护';
  if (!b.on) {
    a = loss = rpm = 0;
    output = '—';
    fault = '';
  }
  if (fault === '过压保护') a = loss = 0;
  power = a * v;
  b.temp += ((loss - (b.temp - 25) / 13) * dt) / 5;
  if (b.temp > 87 && b.on) {
    b.on = false;
    fault = '热保护断电';
    b.message = '达到模拟热保护点。请复位并降低负载。';
    $('#powerBtn').textContent = '接通电源';
  }
  b.rot += ((rpm * pi) / 30) * dt;
  b.model.update(b.rot, b.on && !fault, b.split ? 1 : 0, d);
  b.status = b.on ? fault || '运行中' : '断电';
  b.measure = [
    ['输入电压', v.toFixed(2) + ' V'],
    ['输入电流', a.toFixed(3) + ' A'],
    ['输入功率', power.toFixed(2) + ' W'],
    ['输出', output],
    ['热损耗', loss.toFixed(2) + ' W'],
    ['估算温度', b.temp.toFixed(1) + ' °C'],
  ];
}
