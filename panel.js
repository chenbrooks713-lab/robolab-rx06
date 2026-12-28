const map = `<svg viewBox="0 0 268 139" class="map" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="grid" width="28" height="14" patternUnits="userSpaceOnUse"><path d="M0 7L14 0L28 7 14 14Z" fill="none" stroke="#363e47" stroke-width=".65"/></pattern></defs><rect width="268" height="139" fill="url(#grid)"/>
<g stroke-linejoin="round" stroke="#718193" stroke-width="1.1">
<path fill="#282f38" d="M13 94L74 65V54L98 42V32L146 8 252 56V68L192 98 158 82 68 127 13 103Z"/>
<path fill="#404b58" d="M13 94L74 65 129 89 68 117Z"/><path fill="#404b58" d="M74 54L98 42 153 66 129 78Z"/><path fill="#36414d" d="M74 54V65L129 89V78Z"/>
<path fill="#404b58" d="M98 32L146 8 252 56 192 86 158 71 153 56Z"/><path fill="#36414d" d="M98 32V42L153 66V56Z"/>
<path d="M68 117V127M129 89L153 77V66M153 56L201 32M192 86V98" fill="none"/>
</g>
<path d="M65 94L101 76V64L125 52V42L151 29 202 53" fill="none" stroke-dasharray="4 3" stroke="#ffca47" stroke-width="2"/>
<path d="M76 88l-6 1 2 5M165 32l4 5-7 1" fill="none" stroke="#ffca47" stroke-width="2"/>
<g fill="#ffc443"><circle cx="60" cy="96" r="4"/><ellipse cx="60" cy="96" rx="13" ry="7" fill="none" stroke="#ffc443"/>
<path d="M187 43L204 35 221 43 204 52Z" fill="#ffe294"/><path d="M187 43V62L204 71V52Z"/><path d="M204 71L221 62V43L204 52Z" fill="#cc8925"/><path d="M194 40L211 48V55L215 53V46L198 38Z" fill="#7e592b"/></g>
<g font-size="10.5" fill="#bfc9d4"><text x="20" y="73">起点</text><text x="114" y="119">三级台阶</text><text x="193" y="114">搬运区</text></g></svg>`;
const primary = (cmd, t, i = 'arrow') => btn(cmd, t, i, 'primary'),
  secondary = (cmd, t, i = '') => btn(cmd, t, i, 'wide');
const spec = (ic, name, v) => `<div class="spec">${icon(ic, 17)}${name}<b>${v}</b></div>`;
const row = (a, b) => `<div class="row">${a}${b}</div>`;
function optionLab(id, title, choices, v, unit) {
  return (
    '<label class="row" style="margin:8px 0">' +
    title +
    '<select style="width:48%;padding:6px" id="' +
    id +
    '">' +
    choices
      .map((n) => '<option value="' + n + '" ' + (n === v ? 'selected' : '') + '>' + n + unit + '</option>')
      .join('') +
    '</select></label>'
  );
}
function panel() {
  let html = '',
    act = '',
    done = page <= s.done,
    desc = [
      '从控制板接线开始，亲手组装一台履带式机器人，操控它爬上台阶，抓取并转移工件。',
      '按下方引脚表连接主控与外设。若接错，重新选择两端即可替换原线路。',
      '选择焊盘，按住「焊接」或空格键。指针进入绿色区间后松开，焊点合格后自动换位。',
      '将 ?? 替换为数值或比较运算符。程序将控制履带、夹持力和测距停车逻辑。',
      '选择组件和对应工具，按安装依赖将零件装回机体。左、右履带可交换安装顺序。',
      '逐项验证驱动与执行机构，最后测试急停和复位。请观察模型动作和电源灯。',
      '选择台阶高度，启动履带。也可以单步前进，观察俯仰角和停车过程。',
      '对准橙色工件并夹紧，抬升后转到绿色放置区。滑块读数变绿表示已在允许误差内。',
    ][page];
  html = `<div class="eyebrow">${page ? 'STEP 0' + page + ' / 07' : 'PROJECT  01'}</div><h1>${page ? titles[page] : '爬楼搬运机器人'}</h1><p>${desc}</p>`;
  if (page === 0) {
    html +=
      '<hr><h2>机器人配置</h2>' +
      spec('track', '底盘结构', '双履带驱动') +
      spec('move', '机械臂', '4 自由度') +
      spec('grip', '末端执行器', '平行夹爪') +
      '<hr><h2>任务路线</h2>' +
      map;
    act =
      primary(
        s.done === 7 ? 'report' : 'go' + (s.done + 1),
        s.done === 7 ? '查看实训报告' : s.done ? '继续实训' : '开始实训',
        s.done === 7 ? 'report' : 'arrow',
      ) + secondary('demo', demo ? '结束演示' : '观看整机演示', demo ? 'close' : 'play');
  }
  if (page === 1) {
    html +=
      '<hr><h2>引脚对照表</h2>' +
      nets
        .map(
          (b, a) =>
            `<div class="readout"><i style="background:${colors[a]}"></i>${pinNames[a]}<strong>→</strong>${ports[b]}</div>`,
        )
        .join('') +
      '<p style="margin-top:14px">D5、D6 分别控制左右驱动，A0 接收模拟距离信号。</p>';
    act = primary('wireTest', '检查接线', 'test');
  }
  if (page === 2) {
    html +=
      '<hr><h2>焊点质检</h2>' +
      ['未焊接', '合格焊点', '虚焊', '过热']
        .map(
          (t, i) =>
            `<div class="readout"><i style="background:${['#d1ab5b', '#5bddb1', '#939eaf', '#ff9075'][i]}"></i>${t}<strong>${s.joints.filter((q) => q === i).length}</strong></div>`,
        )
        .join('') +
      '<p style="margin-top:15px">点击红点焊盘可返工。时间窗口仅用于节奏训练。</p>';
    act = primary('jointTest', '通断检测', 'test');
  }
  if (page === 3) {
    html +=
      '<hr><h2>程序参数</h2>' +
      [
        ['SPEED', '行驶速度', '10–90 %'],
        ['TORQUE', '转矩', '30–100 %'],
        ['GRIP', '夹力', '10–70 N'],
        ['LIMIT', '停车距离', '10–20 cm'],
      ]
        .map(([k, n, v]) => `<div class="readout"><b class="mono">${k}</b>${n}<strong>${v}</strong></div>`)
        .join('') +
      '<div class="note">练习目标<br>距离 DIST 小于或等于 LIMIT 时停车，其余情况前进。<br>建议速度 42、转矩 78、夹力 38。</div><small>使用 RX 教学语言。更改已烧录的参数后需重新联调。</small>';
    act = primary('flash', '烧录至虚拟主控', 'bolt');
  }
  if (page === 4) {
    html +=
      row('<h2>组件清单</h2>', '<span class="gold mono">' + s.parts.length + ' / 7</span>') +
      parts
        .map((p, i) =>
          btn('part' + i, p, s.parts.includes(i) ? 'ok' : 'cube', 'part ' + (piece === i ? 'selected' : '')),
        )
        .join('');
    if (s.parts.length !== 7)
      html +=
        '<div class="note">' +
        partDesc[piece] +
        '<br>推荐工具 · ' +
        tools[required[piece]] +
        '</div><select id="tool" aria-label="装配工具">' +
        tools.map((t, i) => `<option value="${i}" ${i === tool ? 'selected' : ''}>${t}</option>`).join('') +
        '</select>';
    act = primary('install', '安装' + parts[piece], 'cube');
  }
  if (page === 5) {
    html +=
      '<hr><h2>联调清单</h2>' +
      checks
        .map((a, i) =>
          btn('check' + i, a, i < s.checks ? 'ok' : 'circle', 'part ' + (i === s.checks ? 'selected' : '')),
        )
        .join('');
    act = primary('check' + s.checks, checks[s.checks] || '联调完成', s.checks === 5 ? 'pause' : 'bolt');
  }
  if (page === 6) {
    let f = s.fw,
      budget = tractionBudget();
    html +=
      '<h3>单级高度</h3><select aria-label="台阶高度" id="height">' +
      [100, 120, 150]
        .map(
          (h, i) =>
            `<option value="${h}" ${s.height === h ? 'selected' : ''}>${['基础', '标准', '进阶'][i]} · ${h} mm × 3</option>`,
        )
        .join('') +
      '</select>' +
      optionLab('trialPayload', '附加质量', [0, 4, 8, 12, 16], trialPayload, ' kg') +
      optionLab('trackMu', '地面附着系数', [0.18, 0.35, 0.55, 0.74, 0.92], trackMu, '') +
      spec(
        'test',
        '可用 / 所需牵引力',
        Math.round(budget.available) + ' / ' + Math.round(budget.required) + ' N',
      ) +
      '<hr><h2>已烧录参数</h2>' +
      spec('track', '行驶速度', f.SPEED + ' %') +
      spec('bolt', '驱动转矩', f.TORQUE + ' %') +
      spec('target', '停车距离', f.LIMIT + ' cm') +
      '<div class="note">当前台阶建议速度 ≤ ' +
      (103 - Math.round(s.height * 0.38)) +
      '%，转矩 ≥ ' +
      budget.minimum +
      '%。</div>' +
      row(btn('back', '后退'), btn('step', '单步前进'));
    act =
      primary('drive', run ? '暂停行驶' : '启动行驶', run ? 'pause' : 'play') +
      secondary('again', '重置场地', 'reset');
  }
  if (page === 7) {
    html +=
      `<div class="note"><b class="${holding ? 'good' : 'gold'}">${holding ? '放置区' : '取件点'}</b>　${holding ? '656 mm · 62 mm · 26°' : '608 mm · 62 mm · −22°'}</div>` +
      [
        ['r', '水平伸距', 420, 670],
        ['h', '夹爪高度', 62, 300],
        ['a', '回转角度', -50, 50],
      ]
        .map(
          ([k, t, min, max]) =>
            `<label class="row" for="slider${k}">${t}<strong id="val${k}"></strong></label><input type="range" min="${min}" max="${max}" value="${hand[k]}" id="slider${k}" ${solved ? 'disabled' : ''}>`,
        )
        .join('') +
      spec('grip', '烧录夹力', s.fw.GRIP + ' N') +
      optionLab('workMass', '工件质量', [0.5, 1.2, 1.7, 2.2, 3.5], workMass, ' kg') +
      optionLab('gripMu', '夹垫摩擦系数', [0.15, 0.33, 0.55, 0.75], gripMu, '') +
      '<small>所需夹力 ≥ ' +
      pinchRequired() +
      ' N，保护上限 48 N。转运高度 ≥ 160 mm。</small>';
    act =
      primary('grip', holding ? '松开放置' : '闭合夹爪', 'grip') + secondary('again', '重新练习', 'reset');
  }
  if (page && done && page < 6) {
    act =
      primary('go' + (page + 1), '下一步 · ' + titles[page + 1]) +
      secondary(
        page === 3 ? 'flash' : 'redo',
        page === 3 ? '重新烧录' : '重新' + ['', '接线', '焊接', '', '装配', '联调'][page],
        page === 3 ? 'bolt' : 'reset',
      );
    if (!notice) {
      notice = '该工序已通过。';
      tone = 'good';
    }
  }
  if (page === 6 && done && !run)
    act =
      primary('go7', '前往抓取搬运') +
      secondary(solved ? 'again' : 'drive', solved ? '重新练习' : '再次行驶', solved ? 'reset' : 'play');
  if (page === 7 && solved)
    act = primary('report', '查看实训报告', 'report') + secondary('again', '重新练习', 'reset');
  $('#info').innerHTML =
    html + `<div id="notice" class="note ${tone}" ${notice ? '' : 'hidden'}>${esc(notice)}</div>`;
  $('#actions').innerHTML = act;
  updateGrip();
}
function hud() {
  $('#tags').hidden =
    !(tags || (page === 4 && s.parts.length < 7)) || demo || page > 4 || (page > 0 && page < 4);
  tagList();
  let metric = page >= 5 || demo;
  $('#hud').innerHTML =
    `<div class="meta"><div class="viewname">${icon('cube', 20)}<b>RX-06</b><em></em>${demo ? '自动演示' : page >= 6 ? '任务场地' : page === 4 ? '装配台' : '三维视图'}</div>${btn('expand', '', 'expand', 'glass', 'title="切换全屏"')}</div>${metric ? '<div id="tele" class="meter"></div>' : ''}<div class="hint">拖动旋转视角　·　滚轮缩放</div><div class="tools">${btn('cam', ['透视', '正侧', '俯视', '正面'][cam], 'view', '', 'title="切换视角"')}${page === 0 && !demo ? btn('explode', '分解', 'explode', exploded ? 'selected' : '', 'title="查看分解图"') + btn('tags', '标注', 'tag', tags ? 'selected' : '', 'title="显示部件标注"') : ''}<hr>${btn('resetCam', '复位', 'reset', '', 'title="重置视角"')}${demo ? btn('demo', '结束', 'close') : ''}</div>`;
}
