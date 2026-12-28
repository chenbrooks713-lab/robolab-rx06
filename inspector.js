function refreshD() {
  if (!studio) return;
  design.supply ??= 12;
  design.load ??= 280;
  libraryUI();
  $('#freeTools [data-do="mount"]').classList.toggle('selected', work3d);
  $('#freeTools [data-do="plane"]').classList.toggle('selected', !work3d);
  $('#freeTools [data-do="revert"]').disabled = !historyD.length;
  if (work3d) {
    const on = diagnose(design).installed;
    modules.forEach((p, i) =>
      p.traverse((n) => {
        if (n.isMesh) n.visible = on[i];
      }),
    );
    lastRender = 0;
    $('#empty').hidden = on.some(Boolean);
    $('#empty').innerHTML =
      icon('cube', 40) + '<h2>从主车架开始试装</h2><p>在左侧「机械组件」中选择零件。</p>';
    $('#footHint').textContent = '点击机械组件装到对应位置 · 拖动旋转 · 滚轮缩放';
  } else draw();
  let o = selectedItem(),
    l = o ? specOf(o) : null;
  let props = $('#property'),
    top = props.scrollTop,
    m = endpoints(design);
  let connections = '';
  if (o)
    design.wires.forEach(([a, b], i) => {
      let p = m.get(a),
        q = m.get(b);
      if (q.item === o) [p, q] = [q, p];
      if (p.item === o)
        connections += btn('cut-' + i, p.label + ' ↔ #' + q.item.id + ' ' + q.label, 'close', 'part');
    });
  props.innerHTML = `<div class="eyebrow">FREE BUILD</div><h1>自由搭建</h1>${o ? `<div class="note"><b>${tagOf(o)}</b><p>${l.desc}</p>${connections}${l.cat !== 5 ? btn('bench-' + l.id, '三维测试', 'cube', 'mini selected') : ''} ${btn('removeD', '移除此件', 'close', 'mini danger')}</div>` : '<p>自由选择和连接材料，试装机械组件，再通电排查。此处进度与引导实训分开保存。</p>'}
 <div class="head"><h2>已用材料</h2><small>${design.items.length} 件 · ${design.wires.length} 根线</small></div>
 ${design.items.map((item) => btn('select-' + item.id, esc(tagOf(item)), specOf(item).cat === 5 ? 'cube' : 'chip', 'part ' + (selected === item.id ? 'selected' : ''))).join('')}
 <hr><h2>试车参数</h2>${[
   ['supply', '电池电压', 6, 13, ' V'],
   ['load', '单轴负载', 0, 1800, ' mN·m'],
   ['speed', '速度', 10, 90, '%'],
   ['torque', '转矩', 30, 100, '%'],
   ['force', '夹力', 10, 70, ' N'],
 ]
   .map(
     ([k, t, min, max, u]) =>
       `<label class="row">${t}<strong class="gold" id="d-${k}">${design[k]}${u}</strong></label><input type="range" aria-label="${t}" min="${min}" max="${max}" value="${design[k]}" data-value="${k}" data-unit="${u}">`,
   )
   .join('')}`;
  props.scrollTop = top;
  $('#ctrlD').innerHTML =
    primary('inspectD', '模拟通电', 'bolt') +
    (checked?.ready ? secondary('fieldD', '进入爬楼与抓取', 'stair') : '');
  let diag = $('#diagnostic');
  diag.innerHTML = !checked
    ? '<b>虚拟电源已断开</b><p>允许试错，接线后点击「模拟通电」。端口为教学转接板的抽象接口。</p>'
    : checked.issues.length
      ? `<b class="bad">保护断电 · ${checked.issues.length} 项异常</b>${checked.issues.map((t, i) => '<div>' + (i + 1) + '. ' + esc(t) + '</div>').join('')}`
      : `<b class="good">电路通过 · ${checked.results}</b><div>${checked.ready ? '整机装配就绪，可以进入场地试车。' : '如需进入整机试车，还需完成以下配置。<br>' + checked.needs.join('、')}</div>`;
  if (checked?.readings)
    diag.innerHTML += '<div class="mono gold">' + checked.readings.metrics.join('　·　') + '</div>';
  diag.scrollTop = 0;
}
studioHost.addEventListener('input', (e) => {
  let k = e.target.dataset.value;
  if (!k) return;
  design[k] = +e.target.value;
  $('#d-' + k).textContent = design[k] + e.target.dataset.unit;
  storeD();
});
studioHost.addEventListener('change', (e) => {
  if (e.target.dataset.value) {
    checked = null;
    refreshD();
  }
});
function designMenu() {
  openDialog(
    '搭建方案',
    `<p>载入方案会替换画布。可撤销，或提前导出自己的设计。</p>
 ` +
      ['新建空白方案', '载入接线正确的整机', '故障挑战 · 找出两处错误']
        .map((n, i) => '<p>' + secondary('load-' + i, n, ['chip', 'cube', 'test'][i]) + '</p>')
        .join('') +
      row(btn('saveD', '导出设计', 'save'), btn('openD', '导入设计'), btn('bom', '材料清单')),
  );
}
function studioGuide() {
  openDialog(
    '自由搭建手册',
    `<h3>1　选择材料</h3><p>点击左侧分类和材料加入画布。拖动卡片排布，拖动背景平移。点击卡片或右侧清单可查看引脚用途、拆线和移除零件。机械组件会装到对应的三维安装位，允许任意顺序试装。</p>
 <h3>2　最小练习</h3><p>加入 Uno、5 V 电源模块和 SG90。把电源正端连到 Uno 和舵机的 5V，三个 GND 相连，D9 接 PWM，点击模拟通电。故意拆掉一根地线，再次通电观察变化。</p>
 <h3>3　整机练习</h3><p>用「方案」查看样机或挑战故障。电源和降压板分别供给驱动与控制部分，所有 GND 共地。主控的五个信号依次连接左驱动、右驱动、夹爪、测距和可选 LED 支路。每个驱动通道对应一台电机。机械组件集齐后即可试车。试车沿用 RX-06 的停车逻辑，速度、转矩和夹力取自本方案。</p>
 <h3>4　仿真范围</h3><p>使用简化教学转接接口和规则诊断，未模拟所有引脚、电源容量、器件发热、元件寿命或实机安全。面包板每排四孔内部相通。连线交叉处不相连，只在端口连接。电机编码器、舵机电流与传感器协议没有展开。三维模型使用固定安装位，板卡与电机在电路图中选择。</p>`,
  );
}
async function loadDesign(e) {
  let f = e.target.files[0];
  if (!f) return;
  try {
    let d = readDesign(JSON.parse(await f.text()));
    changeD(() => {
      design = d;
      selected = 0;
    });
    see3d(false);
    fit();
  } catch {
    alert('无法读取该设计，请确认是自由搭建导出的 JSON。');
  }
  e.target.value = '';
}
function studioAction(cmd) {
  if (cmd === 'guide') return studioGuide();
  if (cmd === 'close') return commands.close();
  if (cmd.startsWith('cat')) {
    cat = +cmd.slice(3);
    $('#catalog').scrollTop = 0;
    libraryUI();
    return;
  }
  if (cmd.startsWith('add-')) return addItem(cmd.slice(4));
  if (cmd.startsWith('select-')) {
    selected = +cmd.slice(7);
    let o = selectedItem();
    see3d(specOf(o).cat === 5);
    $('#property').scrollTop = 0;
    return;
  }
  if (cmd.startsWith('cut-')) return changeD(() => design.wires.splice(+cmd.slice(4), 1));
  if (cmd.startsWith('load-')) {
    commands.close();
    let n = +cmd.slice(5);
    changeD(() => {
      design = n ? reference(n === 2) : blank();
      selected = 0;
    });
    see3d(false);
    fit();
    return;
  }
  switch (cmd) {
    case 'leave':
      leaveStudio();
      break;
    case 'plane':
      see3d(false);
      break;
    case 'mount':
      cat = 5;
      see3d(true);
      break;
    case 'inspectD':
      checked = diagnose(design);
      refreshD();
      break;
    case 'fieldD':
      field();
      break;
    case 'fit':
      fit();
      break;
    case 'removeD':
      changeD(() => {
        design.items = design.items.filter((o) => o.id !== selected);
        design.wires = design.wires.filter((w) => !w.some((k) => k.startsWith(selected + '.')));
        selected = 0;
      });
      break;
    case 'revert':
      if (historyD.length) {
        design = JSON.parse(historyD.pop());
        wireStart = '';
        selected = 0;
        checked = null;
        storeD();
        refreshD();
        fit();
      }
      break;
    case 'presets':
      designMenu();
      break;
    case 'saveD':
      download('自由设计.json', JSON.stringify(design));
      break;
    case 'openD':
      commands.close();
      $('#designFile').click();
      break;
    case 'bom':
      download(
        '材料清单.txt',
        '\uFEFF' +
          design.items.map(tagOf).join('\n') +
          '\n\n' +
          design.wires
            .map((w) =>
              w
                .map((k) => {
                  let p = endpoints(design).get(k);
                  return tagOf(p.item) + ' ' + p.label;
                })
                .join(' ↔ '),
            )
            .join('\n'),
      );
      break;
  }
}
