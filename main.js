function go(n) {
  if (n > s.done + 1) return toast('请先完成第 ' + (s.done + 1) + ' 步「' + titles[s.done + 1] + '」');
  if (document.fullscreenElement) document.exitFullscreen();
  lastRender = 0;
  page = n;
  demo = false;
  exploded = tags = false;
  sel = -1;
  notice = tone = testMotion = '';
  heatAt = 0;
  $('#toast').hidden = true;
  pad = Math.max(
    0,
    s.joints.findIndex((q) => q !== 1),
  );
  piece = Math.max(
    0,
    parts.findIndex((_, i) => !s.parts.includes(i)),
  );
  tool = 0;
  power = s.checks > 0 && s.checks !== 6;
  estop = s.checks === 6;
  resetTrial();
  defaultCam();
  save();
  navigation();
  bench();
  panel();
  hud();
  $('#info').scrollTop = 0;
  $('#workbench').scrollTop = 0;
}
function guide() {
  openDialog(
    '实验手册',
    `<h3>从接线到搬运</h3><p>点击顶部「物理实验台」可以试用另外四种机型、22 种电子材料和 3 套机械传动。三台固定式机器人使用独立刚体工件，移动底盘使用沿坡面的纵向动力学。参数均为教学假设。转动视角可用鼠标拖动，滚轮缩放。</p><p>依次完成七道工序。总览的整机演示可预览完整任务，不会计入实训成绩。左侧可随时回看已通过的步骤。</p>
 <h3>01 – 02　控制板</h3><p>按对照表连接 6 路信号。每条线的两端都要焊接。按住焊接键，绿色区间内松开，红点需要返工。空格键也可控制焊接。</p>
 <h3>03　编写程序</h3><p>将前三个占位符改为 42、78、38，比较符使用 &lt;= 。可以先载入示例，再逐个调整。以 # 开头的内容是注释。编译成功后点击烧录。</p>
 <h3>04 – 05　装配与联调</h3><p>先固定车架，再装两侧履带、控制盒、回转座、机械臂和夹爪。选好工具后安装，逐项测试到急停复位。</p>
 <h3>06 – 07　场地操作</h3><p>选择台阶后启动行驶。若打滑，调低高度或返回编程修改转矩。抓取时先调至 608 mm、62 mm、−22°，闭合后提升到 160 mm 或更高，再转到 26°、伸距 656 mm，降低到 62 mm 后松开。</p>
 <h3>模型与记录</h3><p>使用虚拟端口、焊接节奏窗口、简化履带支撑模型、速度与转矩阈值、机械臂逆运动学和夹持范围判定。模型没有模拟真实电流、焊锡流动、材料强度或完整碰撞，不用于实机控制或安全验证。转运时三维场景按教学坐标定位。</p><p>浏览器在本地保存进度。可在实训报告中导出存档，换浏览器或移动文件后再导入。正在进行的场地动作在切换工序后复位。</p>`,
  );
}
function reportText() {
  return (
    'RoboLab  /  RX-06  工业机器人实训报告\n' +
    new Date().toLocaleString() +
    '\n已完成 ' +
    s.done +
    ' / 7 道工序\n\n' +
    titles
      .slice(1)
      .map(
        (a, i) =>
          '0' +
          (i + 1) +
          '  ' +
          a +
          '    ' +
          (i < s.done ? '通过' : '待完成') +
          '    纠错 ' +
          s.stats[i + 1] +
          ' 次',
      )
      .join('\n') +
    '\n\n已连线 ' +
    s.wires.length +
    ' / 6    合格焊点 ' +
    s.joints.filter((x) => x === 1).length +
    ' / 12\n已装配 ' +
    s.parts.length +
    ' / 7    联调 ' +
    s.checks +
    ' / 7\n' +
    (s.fw
      ? '已烧录参数  ' +
        Object.entries(s.fw)
          .filter(([k]) => ['SPEED', 'TORQUE', 'GRIP', 'LIMIT'].includes(k))
          .map(([n, v]) => n + '=' + v)
          .join('  ')
      : '尚未烧录') +
    '\n上次通过台阶 ' +
    s.peak +
    ' mm × 3    搬运 ' +
    (s.placed ? '已完成' : '待完成') +
    '\n\n最近操作\n' +
    s.log.slice(0, 15).join('\n')
  );
}
function report() {
  openDialog(
    '实训报告',
    `<div class="note">${esc(reportText())}</div>${row(btn('txt', '下载报告', 'save'), btn('json', '导出存档'), btn('import', '导入存档'))}<hr>${secondary('new', '重置全部实训记录', 'reset')}`,
  );
}
function download(name, data) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain;charset=utf-8' }));
  a.download = 'RX06-' + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function confirmReset(all) {
  openDialog(
    all ? '重置实训' : '重新练习',
    `<p>${all ? '将清除本地的所有实训进度和纠错记录。' : '将清除当前工序和后续工序的通过记录，保留程序草稿。'}建议先导出存档。</p>${row(btn('close', '取消'), btn(all ? 'resetAll' : 'resetStep', '确认重置', '', 'danger'))}`,
  );
}
const commands = {
  close: () => $('#modal').close(),
  report,
  guide,
  txt: () => download('报告.txt', '\uFEFF' + reportText()),
  json: () => download('存档.json', JSON.stringify(s)),
  import: () => $('#importFile').click(),
  new: () => confirmReset(true),
  redo: () => confirmReset(false),
  resetAll: () => {
    commands.close();
    s = initial();
    stairs();
    go(0);
  },
  resetStep: () => {
    commands.close();
    resetAfter(page - 1);
    if (page === 1) s.wires = [];
    log('重练 · ' + titles[page]);
    go(page);
  },
  demo: () => {
    if (demo) return go(0);
    demo = true;
    exploded = tags = false;
    demoT = 0;
    defaultCam();
    hud();
    panel();
  },
  expand: () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : $('#view')
          .requestFullscreen()
          .catch(() => toast('当前环境暂不支持全屏')),
  tags: () => {
    tags = !tags;
    hud();
  },
  explode: () => {
    exploded = !exploded;
    hud();
  },
  resetCam: () => {
    defaultCam();
    hud();
  },
  cam: () => {
    cam = (cam + 1) % 4;
    if (!cam) defaultCam();
    else {
      zoom = 1;
      yaw = cam === 3 ? pi / 2 : 0;
      elev = cam === 2 ? 1.56 : 0.13;
    }
    hud();
  },
  clear: () => {
    if (s.done) return toast('如需返工，请点击重新接线');
    s.wires = [];
    sel = -1;
    bench();
    save();
  },
  undo: () => {
    if (s.done) return toast('如需返工，请点击重新接线');
    s.wires.pop();
    sel = -1;
    bench();
    save();
  },
  wireTest,
  nextpad: () => {
    if (!heatAt) {
      pad = (pad + 1) % 12;
      bench();
    }
  },
  jointTest: () => {
    let i = s.joints.findIndex((q) => q !== 1);
    if (i >= 0) {
      pad = i;
      bench();
      fail('第 ' + (i + 1) + ' 号焊盘未通过，已选中，请返工。');
    } else complete('12 个焊点合格，6 路通断检测通过。');
  },
  starter: () => {
    s.code = starter;
    bench();
    save();
  },
  sample: () => {
    s.code = sample;
    bench();
    save();
  },
  compile: () => program(false),
  flash: () => program(true),
  install,
  drive: () => {
    run = !run;
    notice = tone = '';
    panel();
  },
  step: () => {
    run = false;
    move(0.24);
    panel();
  },
  back: () => {
    run = false;
    move(-0.24);
    panel();
  },
  again: () => go(page),
  grip,
};
function action(cmd) {
  if (cmd === 'physics') return enterLab();
  if (cmd.startsWith('bench-')) return enterLab(cmd.slice(6));
  if (studio) return studioAction(cmd);
  if (cmd === 'studio') return openStudio();
  if (original && cmd === 'report')
    return openDialog(
      '自由搭建试车',
      '<p>自选材料 ' +
        design.items.length +
        ' 件 · 接线 ' +
        design.wires.length +
        ' 根</p><div class="note">爬楼 ' +
        (s.done >= 6 ? '已通过' : '待完成') +
        ' · 搬运 ' +
        (s.done >= 7 ? '已通过' : '待完成') +
        '</div>' +
        secondary('returnLab', '返回自由搭建'),
    );
  if (cmd === 'returnLab') {
    commands.close();
    return openStudio();
  }
  if (cmd.startsWith('go')) go(+cmd.slice(2));
  else if (cmd.startsWith('part')) {
    let i = +cmd.slice(4);
    if (page === 4) {
      piece = i;
      panel();
    } else toast(parts[i] + ' · ' + partDesc[i]);
  } else if (cmd.startsWith('check')) check(+cmd.slice(5));
  else if (cmd.startsWith('pin')) pin(+cmd.slice(3));
  else commands[cmd]?.();
}
for (let n of ['guide', 'report']) {
  let b = $('#' + n);
  b.innerHTML = icon(n) + (n === 'guide' ? '实验手册' : '实训报告');
  b.dataset.do = n;
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-do]');
  if (b && !heatAt) action(b.dataset.do);
});
document.addEventListener('pointerdown', (e) => {
  let b = e.target.closest('.solder');
  if (b && e.button === 0) {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    heatStart();
  }
});
for (let n of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(n, heatEnd);
document.addEventListener('keydown', (e) => {
  if (phys || $('#modal').open) return;
  if (e.key === 'Enter' && e.target.matches('.pad')) action(e.target.dataset.do);
  if (e.code === 'Space' && page === 2) {
    e.preventDefault();
    if (!e.repeat) heatStart();
  }
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') heatEnd();
});
document.addEventListener('input', (e) => {
  if (e.target.id.startsWith('slider')) handAdjust(e.target.id.slice(-1), +e.target.value);
});
document.addEventListener('change', async (e) => {
  if (['trialPayload', 'trackMu', 'workMass', 'gripMu'].includes(e.target.id)) {
    const val = +e.target.value;
    if (e.target.id === 'trialPayload') trialPayload = val;
    if (e.target.id === 'trackMu') trackMu = val;
    if (e.target.id === 'workMass') workMass = val;
    if (e.target.id === 'gripMu') gripMu = val;
    go(page);
    return;
  }
  if (e.target.id === 'tool') tool = +e.target.value;
  if (e.target.id === 'height') {
    s.height = +e.target.value;
    stairs();
    go(6);
  }
  if (e.target.id === 'importFile' && e.target.files.length) {
    try {
      let t = validate(JSON.parse(await e.target.files[0].text()));
      if (confirm('导入存档将覆盖当前进度，确认导入？')) {
        s = t;
        commands.close();
        stairs();
        go(s.page);
      }
    } catch {
      alert('存档无效。请使用本实验室导出的 JSON 文件。');
    }
    e.target.value = '';
  }
});
go(s.page);
if (location.hash === '#physics') enterLab();
requestAnimationFrame(tick);
