(() => {
  'use strict';

  const bootEl = document.getElementById('boot');
  const startBtn = document.getElementById('start-btn');
  const bootNote = document.getElementById('boot-note');
  const hudEl = document.getElementById('hud');
  const meterEl = document.getElementById('wind-meter');
  const hintEl = document.getElementById('hint');
  const toolsEl = document.getElementById('tools');
  const needleEl = document.getElementById('compass-needle');
  const sourceEl = document.getElementById('source-label');
  const windLabelEl = document.getElementById('wind-label');
  const gyroBtn = document.getElementById('gyro-btn');
  const recalibrateBtn = document.getElementById('recalibrate-btn');
  const toastEl = document.getElementById('toast');
  const workListEl = document.getElementById('work-list');
  const panels = {
    works: document.getElementById('panel-works'),
    about: document.getElementById('panel-about')
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;

  if (!window.THREE) {
    bootNote.textContent = 'Three.js 載入失敗，請確認網路後重新整理。';
    startBtn.disabled = true;
    return;
  }

  const steel = new THREE.MeshPhongMaterial({
    color: 0xd5dee6,
    specular: 0xffffff,
    shininess: 140,
    side: THREE.DoubleSide
  });
  const steelDark = new THREE.MeshPhongMaterial({
    color: 0x8b98a3,
    specular: 0xdde6ee,
    shininess: 90,
    side: THREE.DoubleSide
  });
  const ember = new THREE.MeshPhongMaterial({
    color: 0xc9a36a,
    specular: 0xffe2b0,
    shininess: 70
  });
  const iron = new THREE.MeshPhongMaterial({
    color: 0x3a332c,
    specular: 0x8a7a62,
    shininess: 28
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090c);
  scene.fog = new THREE.Fog(0x07090c, 8, 22);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0, 1.55, 6.4);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.getElementById('stage').appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xe8eef3, 0x1a1612, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.05);
  sun.position.set(4.2, 6.5, 3.4);
  scene.add(sun);
  const rim = new THREE.PointLight(0x9ec4d6, 0.85, 18);
  rim.position.set(-3.5, 2.2, 2.4);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(9, 64),
    new THREE.MeshPhongMaterial({ color: 0x10151a, specular: 0x334049, shininess: 40 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const rotors = [];
  const sculptures = {};

  function addRotor(mesh, axis, sail, drag) {
    rotors.push({ mesh, axis, sail, drag, omega: 0.15 + Math.random() * 0.1 });
    return mesh;
  }

  function makeSkipper() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 16), steelDark);
    pole.position.y = 1.15;
    g.add(pole);
    const head = new THREE.Group();
    head.position.y = 2.15;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), ember);
    head.add(hub);
    for (let i = 0; i < 2; i += 1) {
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.018), steel);
      sail.position.set(i === 0 ? 0.5 : -0.5, 0, 0);
      sail.rotation.z = i === 0 ? 0.18 : -0.18;
      head.add(sail);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 10, 32), steelDark);
    ring.rotation.x = Math.PI / 2;
    head.add(ring);
    g.add(head);
    addRotor(head, 'y', 1.15, 0.985);
    g.position.set(-1.55, 0, 0.15);
    return g;
  }

  function makeVane() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 16), steelDark);
    pole.position.y = 1.3;
    g.add(pole);
    const head = new THREE.Group();
    head.position.y = 2.35;
    for (let i = 0; i < 4; i += 1) {
      const arm = new THREE.Group();
      arm.rotation.y = (Math.PI / 2) * i;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.28), steel);
      blade.position.set(0.42, 0, 0);
      blade.rotation.z = 0.35;
      arm.add(blade);
      head.add(arm);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 12), ember);
    cap.position.y = 0.18;
    head.add(cap);
    g.add(head);
    addRotor(head, 'y', 1.35, 0.982);
    g.position.set(0, 0, -0.35);
    return g;
  }

  function makeLotus() {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 14), steelDark);
    stem.position.y = 0.75;
    g.add(stem);
    const bloom = new THREE.Group();
    bloom.position.y = 1.58;
    const petals = [];
    for (let i = 0; i < 8; i += 1) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI), steel);
      petal.scale.set(0.55, 1.15, 0.12);
      petal.rotation.y = (Math.PI * 2 * i) / 8;
      petal.rotation.x = 0.55;
      petal.position.y = 0.08;
      bloom.add(petal);
      petals.push(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), ember);
    bloom.add(core);
    bloom.userData.petals = petals;
    g.add(bloom);
    addRotor(bloom, 'y', 0.95, 0.988);
    g.position.set(1.5, 0, 0.25);
    g.userData.bloom = bloom;
    return g;
  }

  function makeWaltz() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 24), steelDark);
    base.position.y = 0.06;
    g.add(base);
    const a = new THREE.Group();
    const b = new THREE.Group();
    a.position.y = 1.15;
    b.position.y = 1.55;
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 12, 48), steel);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.03, 12, 40), steel);
    ringA.rotation.x = Math.PI / 2.4;
    ringB.rotation.x = Math.PI / 1.8;
    a.add(ringA);
    b.add(ringB);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), ember);
    bead.position.set(0.72, 0, 0);
    a.add(bead);
    g.add(a, b);
    addRotor(a, 'y', 1.05, 0.986);
    addRotor(b, 'y', -0.8, 0.986);
    g.position.set(-0.15, 0, 1.25);
    return g;
  }

  function makeRidge() {
    const g = new THREE.Group();
    const slabs = [
      [0.0, 0.42, 0.0, 1.1, 0.84, 0.28, 0.08],
      [0.55, 0.62, -0.18, 0.7, 1.24, 0.24, -0.12],
      [-0.48, 0.5, 0.16, 0.62, 1.0, 0.22, 0.16]
    ];
    slabs.forEach(([x, y, z, w, h, d, rz]) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), iron);
      slab.position.set(x, y, z);
      slab.rotation.z = rz;
      g.add(slab);
      const cut = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.03, d * 1.02), ember);
      cut.position.set(x, y + h * 0.18, z);
      cut.rotation.z = rz;
      g.add(cut);
    });
    g.position.set(1.15, 0, 1.35);
    g.userData.sway = true;
    return g;
  }

  sculptures.skipper = makeSkipper();
  sculptures.vane = makeVane();
  sculptures.lotus = makeLotus();
  sculptures.waltz = makeWaltz();
  sculptures.ridge = makeRidge();
  Object.values(sculptures).forEach((mesh) => scene.add(mesh));

  const particleCount = reduceMotion ? 80 : 420;
  const pPos = new Float32Array(particleCount * 3);
  const pVel = [];
  for (let i = 0; i < particleCount; i += 1) {
    pPos[i * 3] = (Math.random() - 0.5) * 12;
    pPos[i * 3 + 1] = Math.random() * 4.2;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    pVel.push(0.4 + Math.random() * 0.6);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xc9d7e0, size: 0.028, transparent: true, opacity: 0.55 })
  );
  scene.add(particles);

  const wind = {
    x: 0.18,
    z: 0.04,
    tx: 0.18,
    tz: 0.04,
    source: 'breeze'
  };
  const gyro = {
    enabled: false,
    ready: false,
    restBeta: 0,
    restGamma: 0,
    beta: 0,
    gamma: 0,
    calibrated: false
  };
  const pointer = {
    down: false,
    id: null,
    x: 0,
    y: 0,
    sx: 0,
    sy: 0,
    vx: 0,
    vy: 0,
    pinch: 0
  };
  const cam = {
    yaw: 0.18,
    pitch: 0.18,
    dist: 6.4,
    tYaw: 0.18,
    tPitch: 0.18,
    tDist: 6.4
  };

  let running = false;
  let userZoomed = false;
  let toastTimer = 0;
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointers = new Map();

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 1800);
  }

  function setHud(on) {
    [hudEl, meterEl, hintEl, toolsEl].forEach((el) => el.classList.toggle('is-hidden', !on));
  }

  function windStrength() {
    return Math.hypot(wind.x, wind.z);
  }

  function windName(s) {
    if (s < 0.12) return '無風';
    if (s < 0.35) return '微風';
    if (s < 0.7) return '和風';
    if (s < 1.05) return '勁風';
    return '強風';
  }

  function sourceName() {
    if (wind.source === 'touch') return isCoarse ? '手指' : '指標';
    if (wind.source === 'gyro') return '陀螺儀';
    return '環境風';
  }

  function mapTilt(beta, gamma) {
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    if (angle === 90) return { x: beta, y: -gamma };
    if (angle === -90 || angle === 270) return { x: -beta, y: gamma };
    if (angle === 180 || angle === -180) return { x: -gamma, y: -beta };
    return { x: gamma, y: beta };
  }

  function onOrient(ev) {
    if (!gyro.enabled || ev.beta == null || ev.gamma == null) return;
    const mapped = mapTilt(ev.beta, ev.gamma);
    gyro.beta = mapped.y;
    gyro.gamma = mapped.x;
    if (!gyro.calibrated) {
      gyro.restBeta = gyro.beta;
      gyro.restGamma = gyro.gamma;
      gyro.calibrated = true;
    }
    gyro.ready = true;
  }

  function onMotion(ev) {
    if (!gyro.enabled || !ev.rotationRate) return;
    const rate = ev.rotationRate;
    const kick = ((rate.alpha || 0) + (rate.beta || 0) + (rate.gamma || 0)) / 180;
    if (Math.abs(kick) > 0.08) {
      wind.tx += kick * 0.08;
      wind.source = 'gyro';
    }
  }

  async function enableGyro() {
    const DOE = window.DeviceOrientationEvent;
    const DME = window.DeviceMotionEvent;
    try {
      if (DOE && typeof DOE.requestPermission === 'function') {
        const state = await DOE.requestPermission();
        if (state !== 'granted') {
          showToast('未取得動作感測權限，改用手指控制');
          return false;
        }
      }
      if (DME && typeof DME.requestPermission === 'function') {
        await DME.requestPermission();
      }
    } catch (err) {
      showToast('此裝置無法開啟陀螺儀，改用手指控制');
      return false;
    }
    window.addEventListener('deviceorientation', onOrient, true);
    window.addEventListener('devicemotion', onMotion, true);
    gyro.enabled = true;
    gyro.calibrated = false;
    gyroBtn.classList.add('is-on');
    showToast('陀螺儀已開啟，傾斜手機即是風向');
    return true;
  }

  function disableGyro() {
    window.removeEventListener('deviceorientation', onOrient, true);
    window.removeEventListener('devicemotion', onMotion, true);
    gyro.enabled = false;
    gyro.ready = false;
    gyroBtn.classList.remove('is-on');
  }

  function calibrate() {
    if (!gyro.ready) {
      showToast('目前沒有陀螺儀讀值');
      return;
    }
    gyro.restBeta = gyro.beta;
    gyro.restGamma = gyro.gamma;
    showToast('已把目前姿勢設為水平');
  }

  function pointerPos(ev) {
    return { x: ev.clientX, y: ev.clientY };
  }

  function hitSculpture(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(Object.values(sculptures), true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj && !Object.values(sculptures).includes(obj)) obj = obj.parent;
    return obj || null;
  }

  function boost(target) {
    rotors.forEach((rotor) => {
      if (!target || target === rotor.mesh || target === rotor.mesh.parent || rotor.mesh.parent === target) {
        rotor.omega += 1.6 * Math.sign(rotor.sail || 1);
      }
    });
    if (target && target.userData && target.userData.sway) {
      target.rotation.y += 0.35;
    }
  }

  function onPointerDown(ev) {
    if (!running) return;
    try { renderer.domElement.setPointerCapture(ev.pointerId); } catch (err) { /* synthetic events */ }
    pointers.set(ev.pointerId, pointerPos(ev));
    if (pointers.size === 1) {
      pointer.down = true;
      pointer.id = ev.pointerId;
      pointer.x = ev.clientX;
      pointer.y = ev.clientY;
      pointer.sx = ev.clientX;
      pointer.sy = ev.clientY;
      pointer.vx = 0;
      pointer.vy = 0;
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pointer.pinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pointer.down = false;
    }
  }

  function onPointerMove(ev) {
    if (!running || !pointers.has(ev.pointerId)) return;
    pointers.set(ev.pointerId, pointerPos(ev));
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pointer.pinch) {
        userZoomed = true;
        cam.tDist = THREE.MathUtils.clamp(cam.tDist * (pointer.pinch / dist), 4.2, 10.4);
      }
      pointer.pinch = dist;
      return;
    }
    if (!pointer.down || ev.pointerId !== pointer.id) return;
    const dx = ev.clientX - pointer.x;
    const dy = ev.clientY - pointer.y;
    pointer.vx = dx;
    pointer.vy = dy;
    pointer.x = ev.clientX;
    pointer.y = ev.clientY;
    wind.tx = THREE.MathUtils.clamp(wind.tx + dx * 0.012, -1.6, 1.6);
    wind.tz = THREE.MathUtils.clamp(wind.tz + dy * 0.012, -1.6, 1.6);
    cam.tYaw -= dx * 0.004;
    cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + dy * 0.003, -0.15, 0.55);
    wind.source = 'touch';
  }

  function onPointerUp(ev) {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pointer.pinch = 0;
    if (ev.pointerId !== pointer.id) return;
    const moved = Math.hypot(ev.clientX - pointer.sx, ev.clientY - pointer.sy);
    pointer.down = false;
    pointer.id = null;
    if (moved < 8) {
      const hit = hitSculpture(ev.clientX, ev.clientY);
      if (hit) {
        boost(hit);
        showToast('雕塑受力加速');
      }
    } else {
      wind.tx = THREE.MathUtils.clamp(wind.tx + pointer.vx * 0.02, -1.6, 1.6);
      wind.tz = THREE.MathUtils.clamp(wind.tz + pointer.vy * 0.02, -1.6, 1.6);
    }
  }

  function renderWorks(series) {
    const items = window.SUNG_WORKS.filter((w) => series === 'all' || w.series.includes(series));
    workListEl.innerHTML = items.map((w) => `
      <li>
        <button type="button" data-sculpture="${w.sculpture}">
          <div class="meta"><span>${w.year || '設置'}</span><span>${w.place}</span></div>
          <strong>${w.title}</strong>
          <p>${w.note}</p>
        </button>
      </li>
    `).join('');
  }

  function openPanel(name) {
    Object.entries(panels).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
    document.querySelectorAll('.hud-nav button').forEach((btn) => {
      btn.classList.toggle('is-on', btn.dataset.panel === name);
    });
    const fieldBtn = document.querySelector('.hud-nav button[data-panel="field"]');
    if (fieldBtn) fieldBtn.classList.toggle('is-on', name === 'field');
  }

  function closePanels() {
    Object.values(panels).forEach((el) => { el.hidden = true; });
    document.querySelectorAll('.hud-nav button').forEach((btn) => {
      btn.classList.toggle('is-on', btn.dataset.panel === 'field');
    });
  }

  function focusSculpture(key) {
    const mesh = sculptures[key];
    if (!mesh) return;
    cam.tYaw = Math.atan2(mesh.position.x, mesh.position.z + 6.2);
    boost(mesh);
    closePanels();
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    const portrait = camera.aspect < 0.95;
    camera.fov = portrait ? 56 : 42;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (!userZoomed) cam.tDist = portrait ? 8.6 : 6.4;
  }

  function updateWind(dt, t) {
    if (gyro.enabled && gyro.ready && wind.source !== 'touch') {
      const gx = THREE.MathUtils.clamp((gyro.gamma - gyro.restGamma) / 28, -1.4, 1.4);
      const gz = THREE.MathUtils.clamp((gyro.beta - gyro.restBeta) / 32, -1.4, 1.4);
      wind.tx = gx;
      wind.tz = gz;
      wind.source = 'gyro';
      cam.tYaw = 0.18 + gx * 0.35;
      cam.tPitch = 0.18 + gz * 0.18;
    } else if (wind.source !== 'touch') {
      const breeze = reduceMotion ? 0.12 : 0.16 + Math.sin(t * 0.35) * 0.08;
      wind.tx = breeze;
      wind.tz = Math.cos(t * 0.22) * 0.08;
      wind.source = 'breeze';
    }

    if (wind.source === 'touch' && !pointer.down) {
      wind.tx *= 0.965;
      wind.tz *= 0.965;
      if (windStrengthTarget() < 0.08) wind.source = gyro.enabled && gyro.ready ? 'gyro' : 'breeze';
    }

    wind.x += (wind.tx - wind.x) * Math.min(1, dt * 4.2);
    wind.z += (wind.tz - wind.z) * Math.min(1, dt * 4.2);
  }

  function windStrengthTarget() {
    return Math.hypot(wind.tx, wind.tz);
  }

  function updateSculptures(dt, t) {
    const strength = windStrength();
    rotors.forEach((rotor) => {
      const drive = (wind.x * 0.85 + wind.z * 0.35) * Math.abs(rotor.sail);
      rotor.omega += drive * dt * 1.8;
      rotor.omega *= rotor.drag;
      if (Math.abs(rotor.omega) < 0.04) rotor.omega += 0.04 * Math.sign(rotor.sail || 1);
      rotor.mesh.rotation[rotor.axis] += rotor.omega * dt;
    });

    const lotus = sculptures.lotus.userData.bloom;
    if (lotus && lotus.userData.petals) {
      const open = 0.42 + Math.min(0.55, strength * 0.4);
      lotus.userData.petals.forEach((petal) => {
        petal.rotation.x += (open - petal.rotation.x) * Math.min(1, dt * 3);
      });
    }

    sculptures.ridge.rotation.y = Math.sin(t * 0.25) * 0.08 + wind.x * 0.12;
    sculptures.ridge.rotation.z = wind.z * 0.04;
  }

  function updateParticles(dt) {
    const pos = pGeo.attributes.position.array;
    for (let i = 0; i < particleCount; i += 1) {
      pos[i * 3] += wind.x * pVel[i] * dt * 2.4;
      pos[i * 3 + 1] += Math.sin((pos[i * 3] + i) * 0.4) * dt * 0.15;
      pos[i * 3 + 2] += wind.z * pVel[i] * dt * 2.4;
      if (pos[i * 3] > 6.5) pos[i * 3] = -6.5;
      if (pos[i * 3] < -6.5) pos[i * 3] = 6.5;
      if (pos[i * 3 + 2] > 5.5) pos[i * 3 + 2] = -5.5;
      if (pos[i * 3 + 2] < -5.5) pos[i * 3 + 2] = 5.5;
      if (pos[i * 3 + 1] > 4.4) pos[i * 3 + 1] = 0.1;
    }
    pGeo.attributes.position.needsUpdate = true;
  }

  function updateCamera() {
    cam.yaw += (cam.tYaw - cam.yaw) * 0.08;
    cam.pitch += (cam.tPitch - cam.pitch) * 0.08;
    cam.dist += (cam.tDist - cam.dist) * 0.1;
    const y = 1.35 + cam.pitch * 2.2;
    camera.position.set(Math.sin(cam.yaw) * cam.dist, y, Math.cos(cam.yaw) * cam.dist);
    camera.lookAt(0, 1.15, 0.4);
  }

  function updateHud() {
    const s = windStrength();
    const deg = Math.atan2(wind.x, wind.z) * 180 / Math.PI;
    needleEl.style.transform = `translate(-50%, -100%) rotate(${deg}deg)`;
    sourceEl.textContent = sourceName();
    windLabelEl.textContent = windName(s);
  }

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.033);
    const t = clock.elapsedTime;
    if (running) {
      updateWind(dt, t);
      updateSculptures(dt, t);
      updateParticles(dt);
      updateCamera();
      updateHud();
    } else {
      camera.position.set(Math.sin(t * 0.08) * 6.6, 1.7, Math.cos(t * 0.08) * 6.6);
      camera.lookAt(0, 1.15, 0.3);
      rotors.forEach((rotor) => {
        rotor.mesh.rotation[rotor.axis] += 0.25 * dt;
      });
    }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  async function start() {
    running = true;
    bootEl.classList.add('is-gone');
    bootEl.setAttribute('aria-hidden', 'true');
    setHud(true);
    closePanels();
    if (isCoarse || 'ontouchstart' in window) {
      await enableGyro();
    } else {
      showToast('桌機請用滑鼠撥動風場');
    }
  }

  startBtn.addEventListener('click', start);
  gyroBtn.addEventListener('click', async () => {
    if (gyro.enabled) {
      disableGyro();
      showToast('已關閉陀螺儀');
    } else {
      await enableGyro();
    }
  });
  recalibrateBtn.addEventListener('click', calibrate);
  document.querySelectorAll('.hud-nav button').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.panel === 'field') closePanels();
      else openPanel(btn.dataset.panel);
    });
  });
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', closePanels);
  });
  document.getElementById('series-chips').addEventListener('click', (ev) => {
    const chip = ev.target.closest('.chip');
    if (!chip) return;
    document.querySelectorAll('.chip').forEach((el) => el.classList.toggle('is-on', el === chip));
    renderWorks(chip.dataset.series);
  });
  workListEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-sculpture]');
    if (btn) focusSculpture(btn.dataset.sculpture);
  });

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => {
    gyro.calibrated = false;
  });

  renderWorks('all');
  resize();
  tick();

  window.__sungField = {
    getWind: () => ({ ...wind }),
    getGyro: () => ({ ...gyro }),
    start,
    sculptures: Object.keys(sculptures)
  };
})();
