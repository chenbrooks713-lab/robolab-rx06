const lab = document.createElement('div');
lab.id = 'physics';
lab.hidden = true;
document.body.append(lab);
let envReady = false,
  labObserver = new ResizeObserver(() => {
    if (phys) phys.dirty = true;
  });
const partKeys = Object.keys(library).filter((id) => library[id].cat !== 5);
function enterLab(id = '0') {
  if (!phys) {
    if ($('#modal').open) commands.close();
    if (!envReady) {
      illuminate();
      envReady = true;
    }
    $('main').hidden = true;
    studioHost.hidden = true;
    $('#report').hidden = true;
    $('#guide').hidden = true;
    $('#physicsBtn').hidden = true;
    const origin = host.parentElement;
    document.title = 'RoboLab · 物理实验台';
    lab.hidden = false;
    lab.innerHTML = `<nav id="labstock"><div class="eyebrow">DYNAMICS</div><h2>机器人模型</h2>${machines.map(([name, title], i) => `<button data-lab="pick:${i}">${icon(i > 2 ? 'track' : 'grip')}<span>${title}<small>${name}</small></span></button>`).join('')}<hr><h2>配件与板卡</h2><details open><summary>机械传动</summary>${Object.entries(
      mechanical,
    )
      .map(([k, o]) => '<button data-lab="pick:' + k + '">' + o.name + '</button>')
      .join('')}</details>${categories
      .slice(0, 5)
      .map(
        (cat, i) =>
          `<details ${i === 0 ? 'open' : ''}><summary>${cat}</summary>${partKeys
            .filter((k) => library[k].cat === i)
            .map((k) => `<button data-lab="pick:${k}">${library[k].name}</button>`)
            .join('')}</details>`,
      )
      .join('')}</nav>
 <section id="laboratory"><div class="head" id="labtop"><div class="viewname">${icon('cube')}<b id="labid"></b></div><div class="row"><button data-lab="view" title="复位视角">${icon('view')}</button><button data-lab="exit">${icon('undo')}返回</button></div></div><div id="labstage"></div><div id="labread"></div><div id="labbar"></div></section><aside><div id="labprop"></div><div id="labact"></div></aside>`;
    $('#labstage').append(host);
    labObserver.observe($('#labstage'));
    phys = { origin };
    host.hidden = false;
    $('#saved').textContent = '物理实验台';
  }
  selectLab(id);
}
function exitLab() {
  document.title = 'RoboLab · 工业机器人实验室';
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const o = phys.origin;
  phys = null;
  labObserver.disconnect();
  o.prepend(host);
  lab.hidden = true;
  lab.innerHTML = '';
  $('#physicsBtn').hidden = false;
  $('#guide').hidden = false;
  $('#report').hidden = studio;
  $('main').hidden = studio;
  studioHost.hidden = !studio;
  host.hidden = !studio && page >= 1 && page <= 3;
  $('#saved').textContent = stored ? '本地自动保存' : '请手动导出存档';
  defaultCam();
  lastRender = 0;
  if (studio) refreshD();
}
function selectLab(id) {
  const i = Number(id),
    kind = mechanical[id] ? 'mechanism' : Number.isNaN(i) ? 'part' : i < 3 ? 'arm' : 'ride';
  const b = (phys = {
    origin: phys.origin,
    id,
    index: i,
    kind,
    dirty: true,
    center: new V(),
    dist: 10.65,
    buffer: 0,
    elapsed: 0,
    display: -1,
    message: '',
    status: '待机',
    rot: 0,
  });
  labFloor.position.y = -0.69;
  if (!studioLight.target.parent) labScene.add(studioLight.target);
  studioLight.position.set(3, 8, 5);
  studioLight.target.position.set(0, 0, 0);
  for (let o of machineCache.values()) o.g.visible = false;
  for (let o of components.values()) o.g.visible = false;
  cell.visible = kind === 'arm';
  road.visible = kind === 'ride';
  labFloor.visible = kind !== 'ride';
  if (kind === 'mechanism') {
    if (!components.has(id)) components.set(id, buildTransmission(id));
    b.model = components.get(id);
    b.dist = b.model.dist;
    labFloor.visible = false;
    Object.assign(b, {
      load: id === 'gears' ? 170 : 65,
      rpm: 72,
      lead: 10,
      stroke: 0,
      dir: 1,
      on: false,
      split: false,
      message: '计算使用理想几何和简化摩擦。传动可拆开观察。',
    });
  } else if (kind === 'part') {
    let item = library[id],
      k = item.kind;
    if (!components.has(id)) components.set(id, electronic(id));
    b.model = components.get(id);
    b.dist = b.model.dist;
    let bounds = new T.Box3().setFromObject(b.model.g);
    labFloor.visible = false;
    Object.assign(b, {
      on: false,
      temp: 25,
      duty: 54,
      volts:
        id === 'tof' ? 3.3 : ['batt', 'dc', 'motor', 'encoder', 'l298', 'tb', 'drv'].includes(id) ? 12 : 5,
      load:
        k === 'sense'
          ? 470
          : k === 'servo'
            ? 120
            : k === 'bus'
              ? 100
              : k === 'source' || k === 'buck'
                ? 800
                : 270,
      split: false,
    });
    b.message = '独立测试使用虚拟电源和标准负载。自由搭建中的电路另行计算。';
  } else {
    if (!machineCache.has(i)) {
      let model =
        i === 0
          ? makeAR()
          : i === 1
            ? makeSC()
            : i === 2
              ? makeGX()
              : i === 3
                ? makeRover()
                : {
                    g: group(road),
                    pose(d) {
                      poseArm(2.48, 1.85, 0, 0.76);
                      trackPose(d);
                      robot.updateMatrixWorld(true);
                      for (let [src, dst] of this.nodes) {
                        dst.position.copy(src.position);
                        dst.quaternion.copy(src.quaternion);
                      }
                      for (const [j, o] of modules.entries()) {
                        const c = this.map.get(o);
                        if (j < 6) c.position.set(0, 0, 0);
                        else c.position.set(1.84, 0, 0);
                      }
                      prevDistance = Infinity;
                    },
                  };
      if (i === 3) road.add(model.g);
      if (i === 4) {
        let copy = robot.clone(true);
        copy.position.set(0, 0, 0);
        copy.rotation.set(0, 0, 0);
        model.g.add(copy);
        shadow(model.g, 0, 0.017, 0, 6.1, 4.2, 0.91);
        let src = [],
          dst = [];
        robot.traverse((o) => src.push(o));
        copy.traverse((o) => {
          o.visible = true;
          dst.push(o);
        });
        model.nodes = src.map((o, j) => [o, dst[j]]).slice(1);
        model.map = new Map(model.nodes);
      }
      machineCache.set(i, model);
    }
    b.model = machineCache.get(i);
    if (i < 3) {
      Object.assign(b, { mass: 1.2, mu: 0.55, force: 22, tool: 'jaw' });
      newArmDynamics(b);
      b.center.y = i === 0 ? 1.09 : 1.719;
      b.dist = i === 0 ? 12.25 : 14.21;
    } else {
      Object.assign(b, {
        grade: 12,
        traction: 0.62,
        payload: 6,
        duty: 74,
        volts: 12,
        run: false,
        end: false,
        travel: 0,
        speed: 0,
        rotation: 0,
        tractive: 0,
        resist: 0,
        slip: false,
      });
      b.dist = i === 4 ? 11.85 : 10.25;
      b.message = '从静止起步，改变坡度、附着系数和载荷，比较两种底盘。';
    }
  }
  b.model.g.visible = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.01;
  labView();
  all('[data-lab^="pick:"]').forEach((el) => {
    el.classList.toggle('selected', el.dataset.lab === 'pick:' + id);
    if (el.classList.contains('selected')) {
      if (el.parentElement.tagName === 'DETAILS') el.parentElement.open = true;
      el.scrollIntoView({ block: 'nearest' });
    }
  });
  drawProps();
}
function labView() {
  let b = phys;
  zoom = 1;
  cam = 0;
  yaw = b.kind === 'ride' ? -0.44 : b.kind === 'part' ? -0.54 : b.kind === 'mechanism' ? 0.37 : 0.68;
  elev = b.kind === 'part' ? 0.77 : b.kind === 'ride' ? 0.27 : b.kind === 'mechanism' ? 0.26 : 0.39;
  b.dirty = true;
}
const labButton = (cmd, text, klass = '') => `<button data-lab="${cmd}" class="${klass}">${text}</button>`;
function labSlider(key, label, min, max, step, unit, value = phys[key]) {
  return `<label for="ph-${key}" class="row">${label}<strong id="phv-${key}" class="gold">${value}${unit}</strong></label><input type="range" data-unit="${unit}" id="ph-${key}" min="${min}" max="${max}" step="${step}" value="${value}">`;
}
function drawProps() {
  let b = phys,
    k = b.kind,
    i = b.index,
    id = b.id,
    isPart = k === 'part' || k === 'mechanism',
    l = library[id] || mechanical[id],
    a = isPart ? ['BENCH', l.name, l.desc] : machines[i];
  $('#labid').textContent = isPart ? '器件测试台' : a[0] + '  /  物理实验';
  let props = `<div class="eyebrow">${isPart ? 'COMPONENT' : 'MODEL  0' + (i + 1)}</div><h1>${a[1]}</h1><p>${a[2]}</p>`,
    acts = '',
    bar = '';
  if (k === 'arm') {
    props +=
      `<div class="row">${labButton('jaw', '平行夹爪', b.tool === 'jaw' ? 'selected' : '')}${labButton('cup', '真空吸盘', b.tool === 'cup' ? 'selected' : '')}</div><hr>` +
      labSlider('mass', '工件质量', 0.2, 5, 0.1, ' kg') +
      (b.tool === 'jaw'
        ? labSlider('mu', '接触摩擦系数', 0.05, 1, 0.05, '') + labSlider('force', '单侧夹力', 2, 60, 1, ' N')
        : labSlider('force', '负压差', 5, 80, 1, ' kPa')) +
      '<hr><h2>末端坐标</h2>' +
      labSlider('x', 'X · 横向', -22, 268, 1, ' mm', 55) +
      labSlider('z', 'Z · 纵向', -245, 245, 1, ' mm', 0) +
      labSlider('y', 'Y · 高度', 50, 282, 1, ' mm', 282);
    acts =
      labButton('grip', b.tool === 'jaw' ? '闭合夹爪' : '开启吸附', 'wide') +
      labButton('auto', '自动搬运试验', 'primary');
    bar =
      labButton('a', 'A 取件点') +
      labButton('lift', '抬升') +
      labButton('b', 'B 放置点') +
      labButton('drop', '下降');
  } else if (k === 'ride') {
    props +=
      labSlider('grade', '坡道倾角', 0, 35, 1, '°') +
      labSlider('traction', '纵向附着系数', 0.05, 1, 0.05, '') +
      labSlider('payload', '附加载荷', 0, 40, 1, ' kg') +
      labSlider('volts', '电池端电压', 6, 13, 0.1, ' V') +
      labSlider('duty', 'PWM 占空比', 10, 100, 1, '%');
    acts = labButton('run', '启动行驶', 'primary');
    bar = labButton('ice', '光滑坡面') + labButton('dry', '干燥坡面');
  } else if (k === 'mechanism') {
    props +=
      labSlider('rpm', '空载转速', 12, 360, 6, ' rpm') +
      labSlider(
        'load',
        id === 'gears' ? '从动轴负载' : id === 'bearing' ? '径向载荷' : '轴向载荷',
        0,
        id === 'gears' ? 750 : 480,
        5,
        id === 'gears' ? ' mN·m' : ' N',
      );
    if (id === 'screw') props += labSlider('lead', '导程', 5, 20, 5, ' mm');
    props += '<div id="instruments"></div>';
    acts = labButton('spin', '启动传动', 'primary');
    bar = labButton('split', '分解视图');
  } else {
    let kind = l.kind;
    props +=
      `<p class="mono">${l.pins.map((o) => o.label).join(' · ')}</p><hr>` +
      labSlider('volts', '供电电压', 0, b.volts > 6 ? 15 : 7, 0.1, ' V');
    if (['driver', 'motor', 'servo', 'mcu'].includes(kind))
      props += labSlider('duty', kind === 'servo' ? '舵机指令' : 'PWM 占空比', 0, 100, 1, '%');
    if (['motor', 'driver', 'servo'].includes(kind))
      props += labSlider('load', '输出轴负载', 0, 2300, 10, ' mN·m');
    if (['source', 'buck'].includes(kind)) props += labSlider('load', '负载电流', 0, 3000, 10, ' mA');
    if (kind === 'sense') props += labSlider('load', '目标距离', 50, 1500, 10, ' mm');
    if (kind === 'bus') props += labSlider('load', '试验电阻', 10, 1000, 10, ' Ω');
    if (kind === 'led') props += '<small>测试支路串联 330 Ω 电阻</small>';
    props += '<div id="instruments"></div>';
    acts = '<button id="powerBtn" data-lab="supply" class="primary">接通电源</button>';
    if (['mcu', 'driver', 'motor', 'servo', 'sense', 'buck'].includes(kind) || id === 'usb')
      bar = labButton('split', '分解视图');
    bar += labButton('backside', '翻面');
  }
  $('#labprop').innerHTML =
    props + '<div id="labtip" class="note"></div><small>教学模型 · 参数可调，未按实物标定</small>';
  $('#labprop').scrollTop = 0;
  $('#labact').innerHTML = acts;
  $('#labbar').innerHTML = bar + labButton('reset', '复位试验');
}
function syncArm(b) {
  for (let [i, k] of ['x', 'y', 'z'].entries()) {
    let v = Math.round(b.target[i] * 200);
    $('#ph-' + k).value = v;
    $('#phv-' + k).textContent = v + ' mm';
  }
}
function labAction(cmd) {
  if (cmd.startsWith('pick:')) return selectLab(cmd.slice(5));
  let b = phys;
  if (cmd === 'exit') return exitLab();
  if (cmd === 'view') return labView();
  if (cmd === 'reset') {
    if (b.kind === 'arm') {
      newArmDynamics(b);
      drawProps();
    } else selectLab(b.id);
    return;
  }
  if (['cup', 'jaw'].includes(cmd)) {
    b.tool = cmd;
    b.force = cmd === 'cup' ? 50 : 22;
    newArmDynamics(b);
    drawProps();
    return;
  }
  if (cmd === 'auto') {
    if (b.phase >= 0) {
      b.phase = -1;
      b.message = '自动操作已停止。可继续手动控制。';
      b.target = b.point.slice();
      syncArm(b);
    } else {
      newArmDynamics(b);
      b.phase = 0;
    }
  }
  if (['a', 'b', 'lift', 'drop', 'grip'].includes(cmd)) {
    b.phase = -1;
    if (cmd === 'grip') {
      b.close = !b.close;
      b.message = b.close ? '正在夹持。确认工件位置与保持力。' : '已松开。';
    } else if (cmd === 'a' || cmd === 'b') {
      if (b.point[1] < 0.94) {
        b.message = '先抬升到 188 mm 以上再横移。';
        return;
      }
      b.target = [0.85, 1.32, cmd === 'a' ? 0.95 : -0.95];
      b.message = '到达上方后，点击下降。';
    } else b.target[1] = cmd === 'lift' ? 1.32 : 0.25;
    syncArm(b);
  }
  if (cmd === 'run' && !b.end) b.run = !b.run;
  if (cmd === 'ice' || cmd === 'dry') {
    b.traction = cmd === 'ice' ? 0.09 : 0.8;
    $('#ph-traction').value = b.traction;
    $('#phv-traction').textContent = b.traction;
  }
  if (cmd === 'spin') {
    b.on = !b.on;
    $('[data-lab="spin"]').textContent = b.on ? '停止传动' : '启动传动';
  }
  if (cmd === 'supply') {
    b.on = !b.on;
    $('#powerBtn').textContent = b.on ? '断开电源' : '接通电源';
  }
  if (cmd === 'split') {
    b.split = !b.split;
    $('[data-lab="split"]').textContent = b.split ? '合拢' : '分解视图';
  }
  if (cmd === 'backside') elev = elev > 0 ? -0.91 : 0.91;
  b.dirty = true;
}
lab.onclick = (e) => {
  let k = e.target.closest('[data-lab]')?.dataset.lab;
  if (k) labAction(k);
};
lab.oninput = (e) => {
  let k = e.target.id.slice(3),
    v = +e.target.value,
    b = phys;
  $('#phv-' + k).textContent = v + e.target.dataset.unit;
  if (['x', 'y', 'z'].includes(k)) {
    b.phase = -1;
    b.target['xyz'.indexOf(k)] = v / 200;
  } else b[k] = v;
  if (k === 'mass') {
    b.crate.mass = v;
    b.crate.updateMassProperties();
  }
  b.dirty = true;
};
const displays = (rows) =>
  rows.map(([k, v]) => `<div class="row"><span>${k}</span><strong>${v}</strong></div>`).join('');
function labTick(dt, now) {
  if (document.hidden || $('#modal').open) return;
  let b = phys;
  b.elapsed += b.kind === 'arm' ? 0 : dt;
  if (b.kind === 'mechanism') transmissionStep(b, dt);
  else if (b.kind === 'part') devicePoint(b, dt);
  else renderDynamics(b, dt);
  if (now - b.display >= 85 || b.dirty) {
    b.display = now;
    let rows = [['状态', b.status]];
    if (b.kind === 'arm') {
      rows.push(
        ['所需载荷', b.demand.toFixed(1) + ' N'],
        ['保持力上限', b.limit.toFixed(1) + ' N'],
        ['工件中心', Math.round(b.crate.position.y * 1000) + ' mm'],
        [b.index === 2 ? '轴位置' : '关节角', b.angles],
      );
      $('[data-lab="grip"]').textContent = b.close ? '松开工件' : b.tool === 'cup' ? '开启吸附' : '闭合夹爪';
      $('[data-lab="auto"]').textContent = b.phase >= 0 ? '停止自动搬运' : '自动搬运试验';
      if (b.phase >= 0) syncArm(b);
    } else if (b.kind === 'ride') {
      rows.push(
        ['行程', b.travel.toFixed(2) + ' m'],
        ['车速', b.speed.toFixed(2) + ' m/s'],
        ['驱动力', b.tractive.toFixed(1) + ' N'],
        ['上坡阻力', b.resist.toFixed(1) + ' N'],
      );
      $('[data-lab="run"]').textContent = b.end ? '已到边界' : b.run ? '制动' : '启动行驶';
      $('[data-lab="run"]').disabled = b.end;
    } else $('#instruments').innerHTML = displays(b.measure);
    $('#labread').innerHTML = displays(rows);
    $('#labtip').textContent = b.phase >= 0 ? '自动搬运 · ' + (namesArm[b.phase] || '完成') : b.message;
  }
  let r = host.clientWidth / Math.max(1, host.clientHeight);
  if (!r) return;
  const d = b.dist * Math.max(1, 1.04 / r) * zoom;
  labCam.aspect = r;
  labCam.updateProjectionMatrix();
  labCam.position
    .set(d * Math.sin(yaw) * Math.cos(elev), d * Math.sin(elev), d * Math.cos(yaw) * Math.cos(elev))
    .add(b.center);
  labCam.lookAt(b.center);
  const f = [
    yaw,
    elev,
    zoom,
    r,
    b.kind === 'ride'
      ? b.rotation
      : b.kind === 'arm'
        ? [...b.point, b.open, ...workpiece.position, ...workpiece.quaternion].map((n) => n.toFixed(5))
        : b.rot,
    b.grade,
    b.volts,
    b.travel,
    b.status,
  ].join();
  if (f !== b.frame || b.dirty) {
    renderer.render(labScene, labCam);
    b.frame = f;
    b.dirty = false;
  }
}
