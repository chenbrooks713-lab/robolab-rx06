const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s)),
  clamp = (v, l, h) => Math.min(h, Math.max(l, v)),
  mix = (a, b, t) => a + (b - a) * t,
  rad = Math.PI / 180;
const paths = {
  home: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  chip: 'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  iron: 'M4 20l4-4 M6 14l4 4m-2-2 5-5m-2-2 7-7 4 4-7 7z M13 20h8M2 22h2',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  cube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M8 5l9 5',
  test: 'M2 12h5l3-8 4 16 3-8h5',
  stair: 'M2 20h6v-5h6v-5h6V5h2M3 11l7-7M4 4h6v6',
  grip: 'M9 2h6v5H9z M5 7h14v4H5z M6 11l-3 5 4 6 2-2-2-4 3-5m8 0 3 5-4 6-2-2 2-4-3-5',
  guide: 'M12 6C9 4 5 4 2 5v15c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v15',
  report: 'M8 4H4v18h16V4h-4M8 2h8v5H8z M8 12h8M8 16h5',
  check: 'M4 12l5 5L20 6',
  circle: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  ok: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  play: 'M6 3l14 9-14 9z',
  close: 'M5 5l14 14M5 19 19 5',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  explode: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  tag: 'M3 3h9l10 10-9 9-10-10zM8 8h.1',
  view: 'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  track:
    'M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6zM10 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0m10 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  target:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 1v5m0 12v5M1 12h5m12 0h5',
  bolt: 'M13 2L4 14h7l-1 8 10-13h-8z',
  pause: 'M7 5v14m10-14v14',
  undo: 'M4 10h11a5 5 0 0 1 0 10h-5M9 5l-5 5 5 5',
  save: 'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5',
};
const icon = (id, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
const btn = (cmd, label, ic = '', css = '', attr = '') =>
  `<button class="${css}" data-do="${cmd}" ${attr}>${ic ? icon(ic) : ''}${label}</button>`;
const titles = [
    '实验总览',
    '电路接线',
    '焊接检测',
    '编程烧录',
    '机械装配',
    '上电联调',
    '爬楼测试',
    '抓取搬运',
  ],
  icons = ['home', 'chip', 'iron', 'code', 'cube', 'test', 'stair', 'grip'];
const pinNames = ['5V', 'GND', 'D5', 'D6', 'D9', 'A0'],
  ports = ['右驱动', '测距输入', '电源正', '夹爪信号', '公共地', '左驱动'],
  nets = [2, 4, 5, 0, 3, 1];
const parts = ['主车架', '左履带', '右履带', '控制盒', '回转座', '机械臂', '平行夹爪'],
  tools = ['内六角扳手', '套筒扳手', '十字螺丝刀', '插销锁扣'],
  required = [0, 1, 1, 2, 0, 3, 2],
  offsets = [
    [0, 0, 0],
    [0, 0, -1.15],
    [0, 0, 1.15],
    [-1.3, 1, 0],
    [0, 1.5, 0],
    [0, 2.25, 0],
    [1.55, 1.55, 0],
  ];
const sample =
    'SPEED = 42\nTORQUE = 78\nGRIP = 38\nLIMIT = 14\n\nIF DIST <= LIMIT\n  STOP\nELSE\n  DRIVE\nEND',
  starter = sample.replace('42', '??').replace('78', '??').replace('38', '??').replace('<=', '??');
const initial = () => ({
  v: 1,
  page: 0,
  done: 0,
  wires: [],
  joints: Array(12).fill(0),
  code: starter,
  fw: null,
  parts: [],
  checks: 0,
  height: 120,
  stats: [0, 0, 0, 0, 0, 0, 0, 0],
  log: [],
  peak: 0,
  placed: false,
});
let s = initial(),
  key = 'robolab.rx06.v1',
  stored = true;
function validate(t) {
  if (
    t?.v !== 1 ||
    !Number.isInteger(t.done) ||
    t.done < 0 ||
    t.done > 7 ||
    !Number.isInteger(t.page) ||
    t.page < 0 ||
    t.page > Math.min(7, t.done + 1) ||
    !Array.isArray(t.wires) ||
    !t.wires.every(
      (a) => Array.isArray(a) && a.length === 2 && a.every((n) => Number.isInteger(n) && n >= 0 && n < 6),
    ) ||
    !Array.isArray(t.joints) ||
    t.joints.length !== 12 ||
    !t.joints.every((a) => [0, 1, 2, 3].includes(a)) ||
    typeof t.code !== 'string' ||
    t.code.length > 4000 ||
    !Array.isArray(t.parts) ||
    !t.parts.every((a) => Number.isInteger(a) && a >= 0 && a < 7) ||
    !Array.isArray(t.stats) ||
    t.stats.length !== 8 ||
    !t.stats.every(Number.isInteger) ||
    !Number.isInteger(t.checks) ||
    ![100, 120, 150].includes(t.height) ||
    !Array.isArray(t.log) ||
    !t.log.every((x) => typeof x === 'string') ||
    !Number.isFinite(t.peak)
  )
    throw Error();
  if (t.done >= 3 && (!t.fw || !['SPEED', 'TORQUE', 'GRIP', 'LIMIT'].every((p) => Number.isInteger(t.fw[p]))))
    throw Error();
  if (
    t.done >= 3 &&
    [0, t.fw.LIMIT, t.fw.LIMIT + 1].some(
      (d) => driveCommand(t.fw, d) !== (d <= t.fw.LIMIT ? 'STOP' : 'DRIVE'),
    )
  )
    throw Error();
  if (
    t.done >= 3 &&
    [
      ['SPEED', 10, 90],
      ['TORQUE', 30, 100],
      ['GRIP', 10, 70],
      ['LIMIT', 10, 20],
    ].some(([k, min, max]) => t.fw[k] < min || t.fw[k] > max)
  )
    throw Error();
  if (
    t.checks < 0 ||
    t.checks > 7 ||
    (t.done >= 5 && t.checks !== 7) ||
    (t.done >= 4 && new Set(t.parts).size !== 7) ||
    (t.done >= 2 && t.joints.some((q) => q !== 1)) ||
    (t.done >= 1 && !nets.every((v, i) => t.wires.some(([a, b]) => a === i && b === v)))
  )
    throw Error();
  return t;
}
try {
  s = validate(JSON.parse(localStorage.getItem(key)));
} catch {}
let page = s.page,
  sel = -1,
  pad = 0,
  tool = 0,
  piece = 0,
  notice = '',
  tone = '',
  run = false,
  power = false,
  estop = false,
  angle = 0,
  exploded = false,
  tags = false,
  demo = false,
  demoT = 0,
  zoom = 1,
  cam = 0,
  heatAt = 0,
  testMotion = '',
  testTime = 0,
  toastTimer,
  flashTimer;
function save() {
  if (original) return;
  s.page = page;
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    stored = false;
    $('#saved').textContent = '请手动导出存档';
  }
}
function toast(msg) {
  let el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3100);
}
function notify(msg, type = '') {
  notice = msg;
  tone = type;
  const box = $('#notice');
  if (box) {
    box.textContent = notice;
    box.className = 'note ' + tone;
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest' });
  }
}
function log(msg) {
  s.log.unshift(new Date().toLocaleString() + '  ' + msg);
  s.log = s.log.slice(0, 100);
}
function fail(msg) {
  s.stats[page]++;
  notify(msg, 'bad');
  save();
}
function complete(msg) {
  if (s.done < page) {
    s.done = page;
    log(titles[page] + ' · ' + msg);
  }
  notice = msg;
  tone = 'good';
  save();
  panel();
  navigation();
}
function resetAfter(n) {
  s.done = Math.min(s.done, n);
  if (n < 2) s.joints = initial().joints;
  if (n < 3) s.fw = null;
  if (n < 4) s.parts = [];
  if (n < 5) s.checks = 0;
  if (n < 6) s.peak = 0;
  if (n < 7) s.placed = false;
}
function navigation() {
  if (original) {
    $('#nav').innerHTML =
      btn('studio', '返回自由搭建', 'undo') +
      btn('go6', '爬楼测试', 'stair', page === 6 ? 'active' : '') +
      btn('go7', '抓取搬运', 'grip', page === 7 ? 'active' : '');
    $('#progress').textContent = '自选方案试车 · 单独计分';
    return;
  }
  $('#nav').innerHTML = titles
    .map(
      (t, n) =>
        (n === 1
          ? btn('studio', '<span>自由搭建</span>', 'move', '', 'title="自由搭建"') +
            '<div class="label">实训流程</div>'
          : '') +
        btn(
          'go' + n,
          `<span>${t}</span>${!n ? '' : n <= s.done ? '<span class="no good">' + icon('ok', 16) + '</span>' : '<span class="no">0' + n + '</span>'}`,
          icons[n],
          page === n ? 'active' : '',
          `title="${t}"`,
        ),
    )
    .join('');
  $('#progress').innerHTML =
    `<div class="row">实训进度<strong class="gold">${Math.round((s.done / 7) * 100)}%</strong></div><div class="bars">${titles
      .slice(1)
      .map((_, i) => '<b class="' + (i < s.done ? 'on' : '') + '"></b>')
      .join('')}</div><small>已完成 ${s.done} / 7 道工序</small>`;
}
function openDialog(title, body) {
  const m = $('#modal');
  m.innerHTML = `<div class="head"><h2>${title}</h2>${btn('close', '', 'close', '', 'aria-label="关闭"')}</div><hr>${body}`;
  if (!m.open) m.showModal();
}
function esc(st) {
  return String(st).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
