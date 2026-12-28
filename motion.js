let x = 0,
  tilt = 0,
  level = 0,
  hand = {},
  holding = false,
  closed = false,
  lifted = false,
  solved = false;
// RX-06 纵向准静态校核。履带接地面以相邻台阶前缘连线近似。
let trialPayload = 0,
  trackMu = 0.74,
  workMass = 1.7,
  gripMu = 0.33,
  driveV = 0;
function tractionBudget() {
  const theta = Math.atan(s.height / (tread * 200)),
    weight = 9.81 * (26 + trialPayload);
  const normal = weight * Math.cos(theta),
    required = weight * Math.sin(theta) + normal * 0.065;
  const contact = trackMu * normal,
    motor = (18 * (s.fw.TORQUE / 100)) / 0.095;
  return {
    required,
    contact,
    motor,
    available: Math.min(contact, motor),
    minimum: Math.ceil(((required * 0.095) / 18) * 100),
  };
}
function pinchRequired() {
  return Math.ceil((workMass * (9.81 + 0.75)) / (2 * gripMu));
}
function resetTrial() {
  driveV = 0;
  x = page === 7 ? topX : 0;
  run = false;
  holding = closed = lifted = solved = false;
  hand = { r: 510, h: 216, a: 0 };
  tilt = level = 0;
}
function move(dx) {
  if (solved) return;
  let nx = clamp(x + dx, 0, topX),
    f = s.fw;
  if (dx > 0 && nx > 1.26 && x < 7.92) {
    let spec = tractionBudget(),
      needed = spec.minimum,
      max = 103 - Math.round(s.height * 0.38);
    if (spec.available < spec.required || f.SPEED > max) {
      run = false;
      x = Math.max(x, 1.26);
      panel();
      if (spec.contact < spec.required)
        return fail('履带打滑。附着力不足，请提高地面附着系数或降低台阶高度。');
      return fail(
        f.TORQUE < needed
          ? '转矩不足，履带打滑。当前台阶要求 ≥ ' + needed + '%。降低台阶高度或返回第 3 步重新烧录。'
          : '速度过高，触发倾覆保护。降到 ' + max + '% 以下再挑战。',
      );
    }
  }
  x = nx;
  if (driveCommand(f, (topX - x) * 20 + f.LIMIT) === 'STOP') {
    run = false;
    solved = true;
    s.peak = s.height;
    complete('已越过 3 级台阶，距虚拟停车标记 ' + s.fw.LIMIT + ' cm，精准停靠。');
  }
}
function grip() {
  if (solved) return;
  if (!holding) {
    if (closed) {
      closed = false;
      panel();
      return;
    }
    if (Math.abs(hand.r - 608) > 12 || Math.abs(hand.h - 62) > 12 || Math.abs(hand.a + 22) > 2)
      return fail('未对准工件。将伸距、高度和回转角调到橙色工件的目标值附近。');
    if (s.fw.GRIP < pinchRequired() || s.fw.GRIP > 48)
      return fail(
        s.fw.GRIP < pinchRequired()
          ? '夹力不足，工件滑脱。至少需要 ' + pinchRequired() + ' N。可减轻工件或更换摩擦垫。'
          : '夹力过大，触发工件保护。请将 GRIP 调至 48 N 以下。',
      );
    hand = { r: 608, h: 62, a: -22 };
    holding = closed = true;
    notice = '夹持成功。先提升至 160 mm 以上，再转向绿色放置区。';
    tone = 'good';
    panel();
  } else {
    if (!lifted || Math.abs(hand.a - 26) > 3 || Math.abs(hand.r - 656) > 23 || hand.h > 80 || hand.h < 62)
      return fail('放置保护已生效。请提升后转运，对准绿色区域并下降到 62–80 mm。');
    holding = closed = false;
    solved = true;
    s.placed = true;
    complete('工件已放入绿色区域。全部七道工序完成！');
  }
}
function handAdjust(k, v) {
  if (solved) return;
  if (holding && k !== 'h' && hand.h < 160) {
    notify('转运前先提升到 160 mm，避免拖动工件。', 'bad');
    $('#slider' + k).value = hand[k];
    return;
  }
  if (
    holding &&
    k === 'h' &&
    v < 160 &&
    lifted &&
    (Math.abs(hand.a - 26) > 3 || Math.abs(hand.r - 656) > 23)
  ) {
    notify('先对准放置区，再降低高度。', 'bad');
    $('#sliderh').value = hand.h;
    return;
  }
  hand[k] = v;
  if (holding && hand.h >= 160) lifted = true;
  if (holding && lifted && hand.h >= 160) notify('已提升。调整回转角和伸距，对准绿色区域后下降。', 'good');
  updateGrip();
}
function updateGrip() {
  if (page !== 7) return;
  for (let [k, t, tol] of [
    ['r', holding ? 656 : 608, holding ? 23 : 12],
    ['h', 62, holding ? 18 : 12],
    ['a', holding ? 26 : -22, holding ? 3 : 2],
  ]) {
    let v = $('#val' + k);
    if (v) {
      v.textContent = hand[k] + (k === 'a' ? '°' : ' mm');
      v.className = Math.abs(hand[k] - t) <= tol ? 'good' : 'gold';
    }
  }
}
function terrain(cx, h) {
  // Find the shallowest supporting pose of the track over a virtual approach ramp and stair noses.
  const floorAt = (u) =>
    h * (u < start ? clamp((u - start + 0.5) / 0.5, 0, 1) : clamp(1 + (u - start) / tread, 1, 3));
  const f = floorAt(cx + 1.48),
    b = floorAt(cx - 1.48);
  let pitch = Math.atan2(f - b, 2.96),
    base = (f + b) / 2,
    extent = 1.48 * Math.cos(pitch);
  for (let i = 0; i < 3; i++) {
    let dx = start + i * tread - cx;
    let reach = Math.max(0, Math.abs(dx) - extent);
    if (reach < 0.5)
      base = Math.max(base, (i + 1) * h - Math.tan(pitch) * dx - (0.5 - Math.sqrt(0.25 - reach * reach)));
  }
  return [base + 0.5 * (1 / Math.cos(pitch) - 1), pitch];
}
function demoPose(t) {
  let anim = [
    [0, 2.48, 1.85, 0, 0.81],
    [6.1, 2.48, 1.85, 0, 0.81],
    [7.6, 3.04, 1.05, -22, 0.81],
    [8.6, 3.04, 0.31, -22, 0.81],
    [9.1, 3.04, 0.31, -22, 0.54],
    [10.2, 3.04, 1.2, -22, 0.54],
    [12.3, 3.28, 1.2, 26, 0.54],
    [13.2, 3.28, 0.31, 26, 0.54],
    [13.7, 3.28, 0.31, 26, 0.81],
    [15, 2.36, 1.37, 12, 0.81],
  ];
  for (let i = 1; i < anim.length; i++) {
    let a = anim[i - 1],
      b = anim[i];
    if (t <= b[0]) {
      let f = (t - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, j) => mix(v, b[j + 1], f * f * (3 - 2 * f)));
    }
  }
  return anim.at(-1).slice(1);
}
let assembling = Array(7).fill(0),
  lastTime = 0,
  prevDistance = 0,
  lastRender = 0,
  lastTelemetry = '';
function tick(now) {
  requestAnimationFrame(tick);
  let dt = Math.min(0.125, (now - lastTime) * 0.001);
  lastTime = now;
  if (phys) return labTick(dt, now);
  if (heatAt) updateHeat();
  if (studio && !work3d) return;
  if ((page >= 1 && page <= 3) || document.hidden || $('#modal').open) return;
  if (demo) {
    demoT += dt;
    if (!drag && cam === 0) {
      let v = clamp((demoT - 4.6) / 2.4, 0, 1);
      yaw = mix(-0.42, 1.02, v);
      elev = mix(0.33, 0.66, v);
    }
    x = clamp(demoT / 6, 0, 1) * topX;
    if (demoT > 16.6) {
      go(0);
      return;
    }
  }
  if (run && page === 6) {
    const target = s.fw.SPEED * 0.0054,
      budget = tractionBudget();
    const reserve = (budget.available - (x > 1.26 && x < 7.92 ? budget.required : 16)) / (26 + trialPayload);
    driveV = Math.min(
      target,
      driveV + dt * clamp(reserve, 0.14, 0.79),
      Math.sqrt(Math.max(0, 1.4 * (topX - x) * 0.2)),
    );
    move(Math.max(0.0002, (dt * driveV) / 0.2));
  } else driveV = 0;
  if (testMotion) {
    testTime += dt;
    if (testTime > 1.3) finishCheck();
  }
  let active = demo || page >= 6,
    high = s.height / 200,
    travel = active ? x : 0;
  [level, tilt] = active ? terrain(travel, high) : [0, 0];
  arena.visible = cargo.visible = active;
  bay.visible = !active;
  robot.position.set(travel, level, 0);
  robot.rotation.z = tilt;
  contact.position.set(travel, level + 0.01, 0);
  contact.visible = !tilt;
  let u = Math.min(1, testTime / 1.3),
    jog = Math.sin(pi * u),
    step = demo ? demoT : 0;
  let d = travel + (testMotion === 'track' ? 2 * u : 0);
  if (d !== prevDistance) {
    trackPose(d);
    prevDistance = d;
  }
  let [r, h, a, o] = demo
    ? demoPose(step)
    : page === 7
      ? [hand.r / 200, hand.h / 200, hand.a, closed ? 0.54 : 0.82]
      : [2.48, 1.85, 0, 0.76];
  if (testMotion === 'arm') {
    h += 0.6 * jog;
    a = 25 * jog;
    r -= 0.39 * jog;
  }
  if (testMotion === 'grip') o -= 0.65 * jog;
  poseArm(r, h, a, o);
  let held = demo ? step >= 9.1 && step <= 13.2 : holding,
    placed = demo ? step > 13.2 : page === 7 && solved;
  cargo.position.set(
    ...goal(
      held ? r : placed ? binR : loadR,
      held ? a : placed ? binYaw : loadYaw,
      3 * high + (held ? h : rest),
    ),
  );
  cargo.rotation.y = -(held ? a : placed ? binYaw : loadYaw) * rad;
  led.color.set(page === 5 && !power ? 0x37424a : 0x64ffb0);
  let spread = exploded || (page === 4 && s.parts.length < 7);
  explodeAmount = mix(explodeAmount, spread ? 1 : 0, Math.min(1, dt * 6));
  for (let i = 0; i < 7; i++) {
    let dest = page === 4 ? (s.parts.includes(i) ? 0 : 1) : exploded ? 1 : 0;
    assembling[i] = mix(assembling[i], dest, Math.min(1, dt * 7));
    let [xx, yy, zz] = offsets[i],
      f = assembling[i];
    if (i === 5) {
      yy -= 1.5 * assembling[4];
      upper.position.set(0, 2.25 * f - 1.5 * assembling[4], 0);
    } else if (i === 6) {
      let q = elbow.rotation.z + upper.rotation.z,
        X = xx * f,
        Y = 3.4 * f - 2.25 * assembling[5];
      gripper.position.set(1.84 + X * Math.cos(q) + Y * Math.sin(q), Y * Math.cos(q) - X * Math.sin(q), 0);
    } else modules[i].position.set(xx * f, yy * f, zz * f);
  }
  let ratio = camera.aspect,
    focus = demo ? clamp((step - 5.1) / 2, 0, 1) : page === 7 ? 1 : 0,
    wide = active ? 1 - focus : 0;
  let center = new V(
    travel + 0.28 + wide * 1.06 + focus * 0.97,
    level + 1.34 + explodeAmount * 1.37 + wide * 0.03 - focus * 0.33,
    0,
  );
  let dist = (Math.max(10.65, 10.6 / ratio) + explodeAmount * 5.4 + wide * 3.9 + focus * 1.12) * zoom;
  camera.position.set(
    center.x + dist * Math.sin(yaw) * Math.cos(elev),
    center.y + dist * Math.sin(elev),
    dist * Math.cos(yaw) * Math.cos(elev),
  );
  camera.lookAt(center);
  keyLight.position.set(travel + 2, level + 8, 5);
  keyLight.target.position.set(travel, level, 0);
  if (
    $('#tele') &&
    (demo || !$('#tele').innerHTML || lastTelemetry !== [x, power, s.checks, holding, estop].join())
  ) {
    lastTelemetry = [x, power, s.checks, holding, estop].join();
    $('#tele').innerHTML = demo
      ? `<div class="gold">${step < 6 ? '越障爬楼' : step < 9.1 ? '定位夹持' : step < 13.2 ? '转运放置' : '演示完成'}</div>${step.toFixed(1)} / 16 s`
      : page === 6
        ? `<div class="row">行程<strong>${Math.round(x * 200)} mm</strong></div><div class="row">俯仰角<strong>${(tilt / rad).toFixed(1)}°</strong></div><div class="row">测距<strong>${Math.ceil((topX - x) * 20 + s.fw.LIMIT)} cm</strong></div><div class="row">台阶<strong>${clamp(Math.floor((x - start) / tread) + 1, 0, 3)} / 3</strong></div>`
        : page === 7
          ? `<div class="row">夹爪<strong>${holding ? '夹持中' : '已张开'}</strong></div><div class="row">夹力<strong>${holding ? s.fw.GRIP : 0} N</strong></div>`
          : `<div class="row">驱动<strong>${estop ? '急停' : power ? '上电' : '断电'}</strong></div><div class="row">检查<strong>${s.checks} / 7</strong></div>`;
  }
  const signature = [
    travel,
    level,
    tilt,
    r,
    h,
    a,
    o,
    d,
    power,
    spread,
    ...assembling.map((n) => n.toFixed(3)),
    explodeAmount.toFixed(3),
    yaw,
    elev,
    zoom,
    page,
    step,
    solved,
    s.height,
    renderer.domElement.width,
    renderer.domElement.height,
  ].join();
  if (lastRender !== signature) {
    renderer.render(scene, camera);
    lastRender = signature;
  }
  if (!$('#tags').hidden) placeTags();
}
