const colors = ['#fa805e', '#8ba4be', '#fadc72', '#61cef6', '#ca9cff', '#56e4b3'];
function pcb() {
  let solder = page === 2;
  let g = `<svg class="pcb" viewBox="0 0 740 529" xmlns="http://www.w3.org/2000/svg"><defs>
 <linearGradient id="green" x2=".9" y2="1"><stop stop-color="#116055"/><stop offset="1" stop-color="#063633"/></linearGradient>
 <radialGradient id="ball" cx=".32" cy=".2" r=".8"><stop stop-color="white"/><stop offset=".4" stop-color="#b1c5d1"/><stop offset=".8" stop-color="#637889"/><stop offset="1" stop-color="#34404d"/></radialGradient></defs>
 <rect x="11" y="19" width="718" height="506" rx="20" fill="#081914"/><rect x="11" y="10" width="718" height="506" rx="20" fill="url(#green)" stroke="#468979" stroke-width="3"/>`;
  for (let i of [39, 700])
    for (let y of [38, 489])
      g += `<circle cx="${i}" cy="${y}" r="14" fill="#c3b271"/><circle cx="${i}" cy="${y}" r="9" fill="#16201e"/>`;
  for (let i = 0; i < 9; i++)
    g += `<path d="M59 ${93 + i * 8}h76l38 38v211l-68 68h-40M710 ${125 + i * 7}h-54l-36 44v186l66 49h23" transform="translate(${-i * 5} 0)" fill="none" stroke="#75c199" stroke-opacity=".28" stroke-width="2"/>`;
  for (let i = 0; i < 2; i++) {
    let x = i ? 616 : 49;
    g += `<rect x="${x - 9}" y="165" width="93" height="164" rx="6" fill="none" stroke="#8dc6ae"/>`;
    for (let j = 0; j < 12; j++)
      g += `<rect x="${x - 7}" y="${176 + j * 13}" width="89" height="6" fill="#aaa790"/>`;
    g += `<rect x="${x}" y="166" width="74" height="162" rx="5" fill="#111c21" stroke="#3a4549" stroke-width="3"/><circle cx="${x + 12}" cy="181" r="4" fill="#6f8380"/><text x="${x + 32}" y="247" font-size="16" text-anchor="middle" transform="rotate(90 ${x + 32} 247)" fill="#96aba8" font-family="monospace">${i ? 'I/O • HUB' : 'RX • MCU'}</text>`;
    for (let y of [90, 377, 413])
      g += `<rect x="${x + 7}" y="${y}" width="61" height="17" rx="2" fill="#bec7c1"/><rect x="${x + 17}" y="${y - 1}" width="41" height="19" rx="2" fill="#2c3435"/><text x="${x + 37}" y="${y + 14}" fill="#ddd" font-size="13" text-anchor="middle">103</text>`;
  }
  g +=
    '<g fill="#c2ebd9" font-size="16" font-family="Consolas,Microsoft YaHei" text-anchor="middle"><text x="208" y="54">J1 · 主控端</text><text x="536" y="54">J2 · 外设端</text><text x="370" y="492">RX-06   /   CONTROL PCB   REV.1</text></g>';
  const py = (i) => 98 + i * 66;
  for (let [a, b] of s.wires)
    g += `<path d="M235 ${py(a)}C345 ${py(a)} 395 ${py(b)} 505 ${py(b)}" fill="none" stroke="#091815" stroke-width="12"/><path d="M235 ${py(a)}C345 ${py(a)} 395 ${py(b)} 505 ${py(b)}" fill="none" stroke="${colors[a]}" stroke-width="7"/>`;
  for (let i = 0; i < 12; i++) {
    let left = i < 6,
      x = left ? 235 : 505,
      y = py(i % 6),
      hot = solder ? pad === i : sel === i,
      q = s.joints[i];
    g += `<g class="pad" role="button" tabindex="0" aria-label="${left ? pinNames[i] : ports[i - 6]}" data-do="pin${i}" transform="translate(${x} ${y})"><rect x="${left ? -85 : -28}" y="-29" width="${left ? 113 : 125}" height="58" fill="transparent"/><text x="${left ? -31 : 30}" y="6" font-size="17" fill="#f2f8f5" text-anchor="${left ? 'end' : 'start'}">${left ? pinNames[i] : ports[i - 6]}</text><circle r="23" class="ring" fill="#062927" stroke="${hot ? '#ffca3c' : '#8db7a7'}" stroke-width="${hot ? 4 : 1}"/><circle r="16" fill="#dbac50"/><circle r="${q ? 15 : 8}" fill="${q === 1 ? 'url(#ball)' : q === 2 ? '#899997' : q === 3 ? '#ad4f29' : '#15252a'}"/>${q ? `<circle cx="16" cy="-14" r="6" fill="${q === 1 ? '#53e5ad' : '#ff835a'}"/>` : ''}</g>`;
  }
  return g + '</svg>';
}
function bench() {
  const w = $('#workbench');
  w.hidden = page < 1 || page > 3;
  host.hidden = !w.hidden;
  $('#hud').hidden = !w.hidden;
  if (w.hidden) return;
  if (page !== 3)
    w.innerHTML = `<div class="head"><div class="viewname">${icon('chip')}<b>RX-06</b><em></em>控制板 · 断电</div><div class="row">${page === 1 ? btn('undo', '撤销', 'undo', 'mini') + btn('clear', '清空', 'reset', 'mini') : btn('nextpad', '下一焊盘', 'arrow', 'mini')}</div></div><div style="flex:1;min-height:215px;display:grid;grid-template-rows:minmax(0,1fr)">${pcb()}</div>${page === 1 ? `<div class="benchfoot row">${sel < 0 ? '点选左侧引脚，再点选右侧端子' : '已选 ' + pinNames[sel] + '，请连接右侧端子'}<strong class="gold">${s.wires.length} / 6</strong></div>` : `<div class="benchfoot"><div class="row"><span>焊盘 ${pad + 1} · ${pad < 6 ? pinNames[pad] : ports[pad - 6]}</span><strong id="timer">0.00 s</strong>${btn('heat', '按住焊接', 'iron', 'solder selected')}</div><div class="heat"><div id="needle"></div></div><div class="row small"><span>虚焊</span><span class="good">合格区 0.9 – 1.95 s</span><span>过热</span></div></div>`}`;
  else {
    w.innerHTML = `<div class="head"><div class="viewname">${icon('code')}虚拟控制器</div><div class="row">${btn('starter', '重置模板', 'reset', 'mini') + btn('sample', '载入示例', 'guide', 'mini')}</div></div><div class="editor"><div class="edhead"> <i></i> main.rx <div class="spacer"></div><small>RX Script</small></div><div class="edbody"><pre class="lines"></pre><textarea spellcheck="false" autocomplete="off" maxlength="4000" aria-label="控制程序"></textarea></div></div><div class="benchfoot"><div class="head">仿真终端 ${btn('compile', '编译并自测', 'play', 'mini')}</div><div class="terminal" id="terminal">等待编译 · 将测试 3 组虚拟测距值。</div></div>`;
    let ed = $('textarea');
    ed.value = s.code;
    const lines = () =>
      ($('.lines').textContent = ed.value
        .split('\n')
        .map((_, n) => n + 1)
        .join('\n'));
    ed.oninput = () => {
      s.code = ed.value;
      lines();
      save();
      $('#terminal').textContent = '程序已修改，请重新编译。';
    };
    ed.onscroll = () => ($('.lines').scrollTop = ed.scrollTop);
    lines();
  }
}
function pin(n) {
  if (page === 2) {
    if (!heatAt) {
      pad = n;
      bench();
    }
    return;
  }
  if (s.done >= 1) {
    toast('已通过检测，可在右侧选择重新接线');
    return;
  }
  if (n < 6) sel = sel === n ? -1 : n;
  else if (sel < 0) return notify('先选左侧的主控引脚。');
  else {
    s.wires = s.wires.filter(([a, b]) => a !== sel && b !== n - 6);
    s.wires.push([sel, n - 6]);
    sel = -1;
    save();
  }
  bench();
}
function wireTest() {
  let bad = s.wires.find(([a, b]) => nets[a] !== b);
  if (bad)
    return fail(
      pinNames[bad[0]] +
        ' 错接到「' +
        ports[bad[1]] +
        '」。应接「' +
        ports[nets[bad[0]]] +
        '」，重新选择两端即可更正。',
    );
  if (s.wires.length !== 6) return fail('还有 ' + (6 - s.wires.length) + ' 路未连接，请补全。');
  complete('6 路接线正确，未发现交叉误接。');
}
function heatStart() {
  if (heatAt || page !== 2) return;
  if (s.done >= 2) return toast('焊点已通过，可在右侧选择重新焊接');
  heatAt = performance.now();
  $('#timer').textContent = '0.00 s';
}
function updateHeat() {
  if (!heatAt) return;
  let t = (performance.now() - heatAt) / 1000;
  $('#timer').textContent = t.toFixed(2) + ' s';
  $('#needle').style.left = Math.min(100, (t / 3) * 100) + '%';
  if (t >= 3) heatEnd();
}
function heatEnd() {
  if (!heatAt) return;
  let t = (performance.now() - heatAt) / 1000;
  heatAt = 0;
  let q = (s.joints[pad] = t < 0.9 ? 2 : t <= 1.95 ? 1 : 3);
  if (q === 1) {
    let next = s.joints.findIndex((x) => x !== 1);
    if (next >= 0) pad = next;
    notice = t.toFixed(2) + ' s · 焊点合格。' + (next >= 0 ? '已选中下一处。' : '请执行通断检测。');
    tone = 'good';
  } else {
    s.stats[2]++;
    notice =
      t.toFixed(2) +
      ' s · ' +
      (q === 2 ? '虚焊，延长接触时间。' : '过热，缩短接触时间。') +
      '请在当前焊盘返工。';
    tone = 'bad';
  }
  save();
  bench();
  panel();
}
function driveCommand(f, d) {
  const l = f.LIMIT,
    op = f.op || '<=',
    match = { '<=': d <= l, '>=': d >= l, '==': d === l, '<': d < l, '>': d > l }[op];
  return match ? f.yes || 'STOP' : f.no || 'DRIVE';
}
function compile() {
  let vals = {},
    condition = [],
    line = 0;
  const err = (m) => {
    throw Error('第 ' + line + ' 行 · ' + m);
  };
  for (let raw of s.code.split('\n')) {
    line++;
    let t = raw.split('#')[0].trim().replace(/\s+/g, ' ').toUpperCase();
    if (!t) continue;
    if (t.includes('??')) err('请先替换 ?? 占位符。');
    let a = t.match(/^(SPEED|TORQUE|GRIP|LIMIT) *= *(\d+)$/);
    if (a && !condition.length) {
      if (a[1] in vals) err('参数重复');
      vals[a[1]] = +a[2];
    } else condition.push([t, line]);
  }
  for (let [name, min, max] of [
    ['SPEED', 10, 90],
    ['TORQUE', 30, 100],
    ['GRIP', 10, 70],
    ['LIMIT', 10, 20],
  ])
    if (!(vals[name] >= min && vals[name] <= max))
      throw Error(name + ' 需要设为 ' + min + ' 至 ' + max + ' 的整数。');
  const rule = [/^IF DIST (<=|>=|<|>|==) LIMIT$/, /^(STOP|DRIVE)$/, /^ELSE$/, /^(STOP|DRIVE)$/, /^END$/];
  for (let i = 0; i < Math.max(rule.length, condition.length); i++) {
    line = condition[i]?.[1] || line;
    if (!rule[i]?.test(condition[i]?.[0] || '')) err('检查 IF 比较、STOP / DRIVE、ELSE 和 END 的书写顺序。');
  }
  const op = condition[0][0].split(' ')[2],
    l = vals.LIMIT;
  vals.op = op;
  vals.yes = condition[1][0];
  vals.no = condition[3][0];
  const action = (d) => driveCommand(vals, d);
  let out = '';
  for (let d of [l - 5, l, l + 20]) {
    let act = action(d);
    out += 'DIST ' + d + ' cm → ' + act + '\n';
    if (act !== (d <= l ? 'STOP' : 'DRIVE')) throw Error(out + '距离 ≤ LIMIT 时需停车，超出时行驶。');
  }
  return { vals, out: out + '编译成功，3 项自测通过。' };
}
function program(flash) {
  let res;
  try {
    res = compile();
  } catch (e) {
    $('#terminal').textContent = e.message;
    fail('检查仿真终端的错误提示。');
    return;
  }
  $('#terminal').textContent = res.out;
  if (!flash) {
    notify('自测通过。确认参数后烧录到虚拟主控。', 'good');
    return;
  }
  if (s.fw && s.done >= 5 && JSON.stringify(res.vals) !== JSON.stringify(s.fw)) {
    resetAfter(4);
    log('固件已修改，需重新联调');
  }
  s.fw = res.vals;
  $('#terminal').textContent += '\nFLASH · 写入及回读校验成功';
  complete('已烧录。速度 ' + s.fw.SPEED + '%，转矩 ' + s.fw.TORQUE + '%，夹力 ' + s.fw.GRIP + ' N。');
}
const partDesc = [
  '固定底板，建立装配基准。',
  '将左履带对准车架左侧驱动轴。',
  '将右履带对准车架右侧驱动轴。',
  '连接控制板、测距头和驱动线束。',
  '对正定位孔并锁紧回转底座。',
  '将肩关节插入回转座并锁定销轴。',
  '将夹爪固定到腕部法兰，接入 D9。',
];
function install() {
  let i = piece,
    needed = [[], [0], [0], [1, 2], [3], [4], [5]][i].filter((j) => !s.parts.includes(j));
  if (s.parts.includes(i)) return toast('该组件已安装。');
  if (needed.length) return fail('缺少安装基础，请先完成' + needed.map((n) => parts[n]).join('、') + '。');
  if (tool !== required[i]) return fail('工具不匹配。该连接使用' + tools[required[i]] + '。');
  s.parts.push(i);
  piece = parts.findIndex((_, j) => !s.parts.includes(j));
  tagList();
  save();
  if (piece < 0) {
    piece = 6;
    complete('7 个组件装配完成，进入上电联调。');
  } else {
    notice = parts[i] + '已固定。';
    tone = 'good';
    panel();
  }
}
const checks = [
  '接通虚拟电源',
  '左右履带点动',
  '肩肘关节归位',
  '夹爪开合测试',
  '测距停车测试',
  '按下急停',
  '解除急停并复位',
];
function check(n) {
  if (testMotion) return toast('等待当前动作结束。');
  if (n !== s.checks) return fail('请按顺序先完成「' + checks[s.checks] + '」。');
  if (n === 0) power = true;
  if (n === 5) {
    power = false;
    estop = true;
  }
  if (n === 6) {
    power = true;
    estop = false;
  }
  testMotion = ['power', 'track', 'arm', 'grip', 'range', 'stop', 'reset'][n];
  testTime = 0;
  notify('正在执行「' + checks[n] + '」…');
}
function finishCheck() {
  const n = s.checks++;
  testMotion = '';
  save();
  notice = [
    '控制板已上电，电源指示灯亮。',
    '两侧方向一致，无反转。',
    '关节归位完成，编码器归零。',
    '夹爪开合完成。',
    'DIST = ' + s.fw.LIMIT + ' cm，控制器输出 STOP。',
    '驱动输出已切断，等待复位。',
    '急停已解除。',
  ][n];
  tone = 'good';
  if (n === 6) complete('7 项检查通过，可以进入场地。');
  else panel();
}
