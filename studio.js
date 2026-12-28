const studioKey = 'robolab.studio.v1';
let design = blank(),
  studio = false,
  original = null,
  work3d = false,
  cat = 0,
  selected = 0,
  wireStart = '',
  checked = null,
  pan = { x: -24, y: -20, z: 1 },
  historyD = [],
  pointer = null;
try {
  design = readDesign(JSON.parse(localStorage.getItem(studioKey)));
} catch {}
const swatches = ['#3187ad', '#bc8842', '#ad5058', '#328e79', '#9173bf', '#768698'];
const studioHost = document.createElement('section');
studioHost.id = 'studio';
studioHost.hidden = true;
document.body.append(studioHost);
function storeD() {
  try {
    localStorage.setItem(studioKey, JSON.stringify(design));
  } catch {
    $('#saved').textContent = '请手动导出存档';
  }
}
function remember() {
  historyD.push(JSON.stringify(design));
  if (historyD.length > 60) historyD.shift();
}
function changeD(fn) {
  remember();
  fn();
  checked = null;
  wireStart = '';
  storeD();
  refreshD();
}
function openStudio() {
  if (original) {
    s = original;
    original = null;
    stairs();
  }
  go(0);
  studio = true;
  $('main').hidden = true;
  studioHost.hidden = false;
  $('#report').hidden = true;
  studioHost.innerHTML = `<div id="stock"><div class="head"><h2>材料库</h2><small>${Object.keys(library).length} 种</small></div>
 <div class="tabs">${categories.map((n, i) => btn('cat' + i, n, '', 'mini')).join('')}</div>
 <div id="catalog"></div><div class="spacer"></div>${secondary('leave', '回到引导实训', 'home')}</div>
 <div id="space"><div class="head" id="freeTools">${btn('plane', '接线台', 'chip', 'mini')}${btn('mount', '三维试装', 'cube', 'mini')}<div class="spacer"></div>${btn('fit', '居中', 'target', 'mini')}${btn('revert', '撤销', 'undo', 'mini')}${btn('presets', '方案', 'guide', 'mini')}</div>
 <div id="labspace"><svg id="board" xmlns="http://www.w3.org/2000/svg"></svg><div id="free3d" hidden></div><div id="empty"></div><div id="footHint"></div></div><div id="diagnostic"></div></div>
 <div id="inspector"><div id="property"></div><div id="ctrlD"></div></div>
 <input hidden type="file" id="designFile" accept=".json">`;
  $('#designFile').onchange = loadDesign;
  let c = $('#board');
  c.onpointerdown = mouseStart;
  c.onpointermove = mouseMove;
  c.onpointerup = c.onpointercancel = mouseEnd;
  c.onwheel = (e) => {
    e.preventDefault();
    let a = cursor(e);
    pan.z = clamp(pan.z * Math.exp(-e.deltaY * 0.001), 0.25, 2.2);
    let b = cursor(e);
    pan.x += a.x - b.x;
    pan.y += a.y - b.y;
    draw();
  };
  work3d = false;
  cat = 0;
  wireStart = '';
  selected = 0;
  checked = null;
  new ResizeObserver(() => {
    if (c.isConnected && studio && !work3d) draw();
  }).observe(c);
  fit();
  refreshD();
}
function see3d(on) {
  work3d = on;
  wireStart = '';
  lastRender = 0;
  $('#board').hidden = on;
  $('#free3d').hidden = !on;
  if (on) {
    $('#free3d').append(host);
    defaultCam();
  } else $('#view').prepend(host);
  refreshD();
}
function leaveStudio() {
  if (!studio) return;
  studio = false;
  for (let p of modules)
    p.traverse((n) => {
      if (n.isMesh) n.visible = true;
    });
  $('#view').prepend(host);
  studioHost.hidden = true;
  studioHost.innerHTML = '';
  $('main').hidden = false;
  $('#report').hidden = false;
  go(0);
}
function field() {
  if (!diagnose(design).ready) return;
  leaveStudio();
  original = s;
  s = initial();
  s.done = 5;
  s.fw = {
    SPEED: Math.round(design.speed * clamp((diagnose(design).readings.voltage || 12) / 12, 0.5, 1.08)),
    TORQUE: design.torque,
    GRIP: design.force,
    LIMIT: 14,
  };
  s.parts = [0, 1, 2, 3, 4, 5, 6];
  s.checks = 7;
  stairs();
  go(6);
}
function libraryUI() {
  all('.tabs button').forEach((b, i) => b.classList.toggle('selected', cat === i));
  let el = $('#catalog');
  let y = el.scrollTop;
  el.innerHTML = Object.values(library)
    .filter((o) => o.cat === cat)
    .map(
      (l) =>
        `<button data-do="add-${l.id}" title="${l.desc}"><span style="color:${swatches[l.cat]}">${icon(['chip', 'bolt', 'track', 'grip', 'test', 'cube'][l.cat], 22)}</span><span>${l.name}<small>${l.cat === 5 ? '三维装配' : l.pins.length + ' 个端口'}${l.volts ? ' · ' + l.volts + ' V' : ''}</small></span><b class="gold">${l.cat === 5 && design.items.some((o) => o.type === l.id) ? '✓' : '＋'}</b></button>`,
    )
    .join('');
  el.scrollTop = y;
}
function addItem(type) {
  let l = library[type],
    existing = design.items.find((o) => o.type === type);
  if (design.items.length >= 100) return;
  if (l.cat === 5 && existing) {
    selected = existing.id;
    see3d(true);
    return;
  }
  if ((l.cat === 5) !== work3d) see3d(l.cat === 5);
  let x = pan.x + 28 / pan.z,
    y = pan.y + 30 / pan.z,
    w = $('#labspace').clientWidth / pan.z;
  for (let i = 0; i < 110; i++) {
    if (
      !design.items.some(
        (o) =>
          specOf(o).cat !== 5 &&
          Math.abs(o.x - x) < 231 &&
          y < o.y + sizeD(o) + 20 &&
          y + 64 + l.pins.length * 32 > o.y,
      )
    )
      break;
    x += 248;
    if (x + 208 > pan.x + w) {
      x = pan.x + 28 / pan.z;
      y += 180;
    }
  }
  changeD(() => {
    selected = ++design.serial;
    design.items.push({ type, id: selected, x, y });
  });
  if (!work3d && y + 64 + l.pins.length * 32 > pan.y + $('#labspace').clientHeight / pan.z) fit();
}
function selectedItem() {
  return design.items.find((o) => o.id === selected);
}
const sizeD = (o) => 62 + specOf(o).pins.length * 32;
function fit() {
  if (work3d) {
    defaultCam();
    return;
  }
  const allE = design.items.filter((o) => specOf(o).cat !== 5);
  if (!allE.length) {
    pan = { x: -24, y: -20, z: 1 };
    draw();
    return;
  }
  const minX = Math.min(...allE.map((o) => o.x)),
    minY = Math.min(...allE.map((o) => o.y)),
    maxX = Math.max(...allE.map((o) => o.x + 206)),
    maxY = Math.max(...allE.map((o) => o.y + sizeD(o)));
  let w = $('#labspace').clientWidth,
    h = $('#labspace').clientHeight,
    z = clamp(Math.min((w - 74) / (maxX - minX), (h - 80) / (maxY - minY)), 0.25, 1.2);
  pan = { x: (maxX + minX - w / z) / 2, y: (maxY + minY - (h - 18) / z) / 2, z };
  draw();
}
function cursor(e) {
  let r = $('#board').getBoundingClientRect();
  return { x: pan.x + (e.clientX - r.left) / pan.z, y: pan.y + (e.clientY - r.top) / pan.z };
}
function pinPos(o, i) {
  let p = specOf(o).pins[i],
    right =
      ['L', 'R', 'S', 'X', 'a1', 'a2', 'b1', 'b2', 'v3', 'v5', 'v12', 'i'].includes(p.role) ||
      (specOf(o).kind === 'bus' && i > 3) ||
      (p.role === 'res' && i === 1);
  return [o.x + (right ? 205 : 1), o.y + 60 + i * 32, right];
}
function wireColor(p) {
  return p.role === 'g'
    ? '#9baabc'
    : /^(v|in)/.test(p.role)
      ? '#ff826c'
      : ['L', 'l', 'a1', 'a2'].includes(p.role)
        ? '#ffc448'
        : ['S', 's'].includes(p.role)
          ? '#d3a4ff'
          : '#68e7c1';
}
// 尝试经过卡片边缘的不同折线路径，优先选择不穿过器件的路线。
function route(x, y, r, u, v, t, i) {
  const pad = 17 + 5 * (i % 4),
    a = x + (r ? pad : -pad),
    b = u + (t ? pad : -pad),
    shapes = design.items.filter((o) => specOf(o).cat !== 5);
  if (shapes.length > 27) return 'M' + [x, y] + ' C' + [a, y, b, v, u, v];
  let lo = Math.min(y, v),
    hi = Math.max(y, v);
  let candidates = [
    [a, y, a, v, b, v],
    [a, y, b, y, b, v],
  ];
  for (const o of shapes)
    for (let cy of [o.y - pad, o.y + sizeD(o) + pad]) candidates.push([a, y, a, cy, b, cy, b, v]);
  let best = Infinity,
    result;
  for (let path of candidates) {
    let score = 0;
    let arr = [x, y, ...path, u, v];
    for (let j = 2; j < arr.length; j += 2) {
      let x1 = arr[j - 2],
        y1 = arr[j - 1],
        x2 = arr[j],
        y2 = arr[j + 1];
      score += Math.abs(x2 - x1) + Math.abs(y2 - y1);
      for (let o of shapes) {
        if (
          Math.min(x1, x2) < o.x + 204 &&
          Math.max(x1, x2) > o.x + 2 &&
          Math.min(y1, y2) < o.y + sizeD(o) &&
          Math.max(y1, y2) > o.y
        )
          score += 10000;
      }
    }
    if (score < best) {
      best = score;
      result = arr;
    }
  }
  return 'M' + result.join(' ');
}
function draw() {
  if (work3d || !studio) return;
  const c = $('#board'),
    m = endpoints(design),
    pw = c.clientWidth / pan.z,
    ph = c.clientHeight / pan.z;
  c.setAttribute('viewBox', [pan.x, pan.y, pw, ph].join(' '));
  let cards = '',
    pins = '',
    paths = '';
  for (let o of design.items) {
    let l = specOf(o);
    if (l.cat === 5) continue;
    cards += `<g data-node="${o.id}" transform="translate(${o.x},${o.y})" style="cursor:move"><rect width="206" height="${sizeD(o)}" rx="11" fill="#18212b" stroke="${selected === o.id ? '#ffc443' : '#566575'}" stroke-width="2"/><rect x="3" y="3" rx="8" width="200" height="35" fill="${swatches[l.cat]}"/><text x="13" y="26" font-size="15" fill="white" font-weight="600">${l.name}</text><text x="195" y="26" text-anchor="end" font-size="11" fill="#fff">#${o.id}</text>`;
    l.pins.forEach((p, i) => {
      let [x, y, r] = pinPos(o, i),
        k = o.id + '.' + i;
      cards += `<path d="M12 ${y - o.y + 15}h182" stroke="#26333f"/><text x="${r ? 186 : 19}" text-anchor="${r ? 'end' : 'start'}" y="${y - o.y + 5}" fill="#e9edf4" font-size="15">${p.label}</text>`;
      pins += `<g data-pin="${k}"><circle cx="${x}" cy="${y}" r="15" fill="transparent"/><circle cx="${x}" cy="${y}" r="8" fill="${wireStart === k ? 'white' : '#161f29'}" stroke="${wireColor(p)}" stroke-width="3"/></g>`;
    });
    cards += '</g>';
  }
  design.wires.forEach(([a, b], i) => {
    let p = m.get(a),
      q = m.get(b),
      [x, y, r] = pinPos(p.item, p.index),
      [u, v, t] = pinPos(q.item, q.index);
    let d = route(x, y, r, u, v, t, i);
    paths += `<g data-wire="${i}"><path d="${d}" stroke="transparent" stroke-width="14"/><path d="${d}" stroke="#10171f" stroke-width="6"/><path d="${d}" stroke="${wireColor(p)}" stroke-linejoin="round" stroke-width="3"/></g>`;
  });
  c.innerHTML = '<g fill="none">' + paths + '</g>' + cards + pins;
  $('#empty').hidden = !!cards;
  $('#empty').innerHTML =
    icon('chip', 38) + '<h2>从一块主控板开始</h2><p>点击左侧材料加入画布，或从「方案」载入样机。</p>';
  $('#footHint').textContent = wireStart
    ? '已选 ' + tagOf(m.get(wireStart).item) + ' · ' + m.get(wireStart).label + '，点另一端连接'
    : '拖动模块或空白处 · 滚轮缩放 · 点击两端接线 · 点线拆除';
}
function mouseStart(e) {
  let el = e.target.closest('[data-pin],[data-wire],[data-node]'),
    k = el?.dataset.pin,
    i = el?.dataset.wire;
  if (k) {
    if (!wireStart) {
      wireStart = k;
      draw();
      return;
    }
    if (k === wireStart) {
      wireStart = '';
      draw();
      return;
    }
    changeD(() => {
      if (design.wires.length < 350 && !design.wires.some((w) => w.includes(k) && w.includes(wireStart)))
        design.wires.push([wireStart, k]);
    });
    return;
  }
  if (i !== undefined) {
    changeD(() => design.wires.splice(+i, 1));
    return;
  }
  let id = Number(el?.dataset.node) || 0;
  selected = id;
  wireStart = '';
  pointer = { x: e.clientX, y: e.clientY, ref: selectedItem() || pan, moved: false };
  $('#board').setPointerCapture(e.pointerId);
  refreshD();
}
function mouseMove(e) {
  if (!pointer) return;
  let p = pointer,
    sign = p.ref === pan ? -1 : 1;
  if (!p.moved && p.ref !== pan) remember();
  p.moved = true;
  p.ref.x += ((e.clientX - p.x) * sign) / pan.z;
  p.ref.y += ((e.clientY - p.y) * sign) / pan.z;
  p.x = e.clientX;
  p.y = e.clientY;
  draw();
}
function mouseEnd() {
  if (pointer?.moved) storeD();
  pointer = null;
}
