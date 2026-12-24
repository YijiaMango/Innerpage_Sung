(() => {
  'use strict';

  const bootEl = document.getElementById('boot');
  const bootLede = bootEl.querySelector('.boot-lede');
  const bootNote = document.getElementById('boot-note');
  const hudEl = document.getElementById('hud');
  const needleEl = document.getElementById('compass-needle');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;

  if (!window.THREE) {
    bootNote.hidden = false;
    bootNote.textContent = 'Three.js 載入失敗，請確認網路後重新整理。';
    return;
  }

  const LINE = 0xc8f3ff;
  const HALO = 0x4ec8ff;
  const NODE = 0xe9fbff;

  function makeDiscTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.28, 'rgba(210,244,255,0.85)');
    glow.addColorStop(0.62, 'rgba(122,215,255,0.28)');
    glow.addColorStop(1, 'rgba(122,215,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  const discMap = makeDiscTexture();

  const lineMat = new THREE.LineBasicMaterial({
    color: LINE,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const haloMat = new THREE.LineBasicMaterial({
    color: HALO,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const nodeMat = new THREE.PointsMaterial({
    color: NODE,
    size: 0.055,
    map: discMap,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060a);
  scene.fog = new THREE.FogExp2(0x03060a, 0.045);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0, 1.55, 6.4);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  document.getElementById('stage').appendChild(renderer.domElement);

  let composer = null;
  let bloomPass = null;
  if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass) {
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.72,
      0.42,
      0.18
    );
    composer.addPass(bloomPass);
  }

  const rotors = [];
  const sculptures = {};
  function addRotor(mesh, axis, sail, drag) {
    rotors.push({ mesh, axis, sail, drag, omega: 0.15 + Math.random() * 0.1 });
    return mesh;
  }

  function wire(geometry, threshold) {
    const edges = new THREE.EdgesGeometry(geometry, threshold == null ? 18 : threshold);
    const group = new THREE.Group();
    const halo = new THREE.LineSegments(edges, haloMat);
    halo.scale.setScalar(1.018);
    group.add(halo, new THREE.LineSegments(edges, lineMat));
    return group;
  }

  function node(x, y, z) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x || 0, y || 0, z || 0], 3));
    return new THREE.Points(geo, nodeMat);
  }

  function hit(geometry, x, y, z) {
    const mesh = new THREE.Mesh(geometry, hitMat);
    mesh.position.set(x || 0, y || 0, z || 0);
    return mesh;
  }

  function placeWire(geometry, x, y, z, rx, ry, rz) {
    const mesh = wire(geometry);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx) mesh.rotation.x = rx;
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    return mesh;
  }

  function makeSkipper() {
    const g = new THREE.Group();
    g.add(placeWire(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 8), 0, 1.15, 0));
    g.add(hit(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8), 0, 1.15, 0));
    const head = new THREE.Group();
    head.position.y = 2.15;
    head.add(placeWire(new THREE.OctahedronGeometry(0.09, 0)));
    head.add(node());
    for (let i = 0; i < 2; i += 1) {
      const sail = placeWire(new THREE.BoxGeometry(0.92, 0.42, 0.018), i === 0 ? 0.5 : -0.5, 0, 0);
      sail.rotation.z = i === 0 ? 0.18 : -0.18;
      head.add(sail);
    }
    head.add(placeWire(new THREE.TorusGeometry(0.28, 0.018, 6, 24), 0, 0, 0, Math.PI / 2));
    head.add(hit(new THREE.SphereGeometry(0.7, 8, 8)));
    g.add(head);
    addRotor(head, 'y', 1.15, 0.985);
    g.position.set(-1.55, 0, 0.15);
    return g;
  }

  function makeVane() {
    const g = new THREE.Group();
    g.add(placeWire(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 8), 0, 1.3, 0));
    g.add(hit(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), 0, 1.3, 0));
    const head = new THREE.Group();
    head.position.y = 2.35;
    for (let i = 0; i < 4; i += 1) {
      const arm = new THREE.Group();
      arm.rotation.y = (Math.PI / 2) * i;
      const blade = placeWire(new THREE.BoxGeometry(0.08, 0.72, 0.28), 0.42, 0, 0);
      blade.rotation.z = 0.35;
      arm.add(blade);
      head.add(arm);
    }
    head.add(placeWire(new THREE.ConeGeometry(0.09, 0.18, 6), 0, 0.18, 0));
    head.add(node());
    head.add(hit(new THREE.SphereGeometry(0.72, 8, 8)));
    g.add(head);
    addRotor(head, 'y', 1.35, 0.982);
    g.position.set(0, 0, -0.35);
    return g;
  }

  function makeLotus() {
    const g = new THREE.Group();
    g.add(placeWire(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 8), 0, 0.75, 0));
    g.add(hit(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 8), 0, 0.75, 0));
    const bloom = new THREE.Group();
    bloom.position.y = 1.58;
    const petals = [];
    for (let i = 0; i < 8; i += 1) {
      const petal = placeWire(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI), 0, 0.08, 0);
      petal.scale.set(0.55, 1.15, 0.12);
      petal.rotation.y = (Math.PI * 2 * i) / 8;
      petal.rotation.x = 0.55;
      bloom.add(petal);
      petals.push(petal);
    }
    bloom.add(placeWire(new THREE.IcosahedronGeometry(0.12, 0)));
    bloom.add(node());
    bloom.add(hit(new THREE.SphereGeometry(0.55, 8, 8)));
    bloom.userData.petals = petals;
    g.add(bloom);
    addRotor(bloom, 'y', 0.95, 0.988);
    g.position.set(1.5, 0, 0.25);
    g.userData.bloom = bloom;
    return g;
  }

  function makeWaltz() {
    const g = new THREE.Group();
    g.add(placeWire(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 16), 0, 0.06, 0));
    const a = new THREE.Group();
    const b = new THREE.Group();
    a.position.y = 1.15;
    b.position.y = 1.55;
    a.add(placeWire(new THREE.TorusGeometry(0.72, 0.035, 8, 48), 0, 0, 0, Math.PI / 2.4));
    b.add(placeWire(new THREE.TorusGeometry(0.48, 0.03, 8, 40), 0, 0, 0, Math.PI / 1.8));
    a.add(placeWire(new THREE.OctahedronGeometry(0.08, 0), 0.72, 0, 0));
    a.add(node(0.72, 0, 0));
    a.add(hit(new THREE.TorusGeometry(0.72, 0.12, 6, 16), 0, 0, 0, Math.PI / 2.4));
    b.add(hit(new THREE.TorusGeometry(0.48, 0.1, 6, 16), 0, 0, 0, Math.PI / 1.8));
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
      const slab = placeWire(new THREE.BoxGeometry(w, h, d), x, y, z, 0, 0, rz);
      g.add(slab);
      g.add(hit(new THREE.BoxGeometry(w, h, d), x, y, z));
      const cut = placeWire(new THREE.BoxGeometry(w * 0.92, 0.03, d * 1.02), x, y + h * 0.18, z, 0, 0, rz);
      g.add(cut);
    });
    g.position.set(1.15, 0, 1.35);
    g.userData.sway = true;
    return g;
  }

  function addAtmosphere() {
    const grid = new THREE.GridHelper(16, 32, 0x3ec4ef, 0x123044);
    grid.position.y = 0.01;
    const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
    mats.forEach((mat) => {
      mat.transparent = true;
      mat.opacity = 0.32;
      mat.blending = THREE.AdditiveBlending;
      mat.depthWrite = false;
    });
    scene.add(grid);

    [1.4, 2.6, 3.9].forEach((radius, idx) => {
      const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2);
      const pts = curve.getPoints(96).map((p) => new THREE.Vector3(p.x, 0.02, p.y));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const ring = new THREE.LineLoop(geo, idx === 1 ? lineMat : haloMat);
      scene.add(ring);
    });
  }

  sculptures.skipper = makeSkipper();
  sculptures.vane = makeVane();
  sculptures.lotus = makeLotus();
  sculptures.waltz = makeWaltz();
  sculptures.ridge = makeRidge();
  Object.values(sculptures).forEach((mesh) => scene.add(mesh));
  addAtmosphere();

  function makeParticles(count, size, opacity, color) {
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = Math.random() * 4.6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;
      vel.push(0.35 + Math.random() * 0.8);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color,
        size,
        map: discMap,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(points);
    return { geo, vel, count };
  }

  const dust = makeParticles(reduceMotion ? 90 : 520, 0.028, 0.7, 0xbfefff);
  const sparks = makeParticles(reduceMotion ? 24 : 140, 0.055, 0.95, 0x7ad7ff);

  const GENTLE = 0.16;
  const MAX_POWER = 1.55;
  const wind = {
    x: -GENTLE * Math.SQRT1_2,
    z: -GENTLE * Math.SQRT1_2,
    tx: -GENTLE * Math.SQRT1_2,
    tz: -GENTLE * Math.SQRT1_2,
    dx: -Math.SQRT1_2,
    dz: -Math.SQRT1_2,
    power: GENTLE,
    lastTap: 0,
    source: 'breeze'
  };
  const gyro = {
    enabled: false,
    ready: false,
    restBeta: 0,
    restGamma: 0,
    beta: 0,
    gamma: 0,
    calibrated: false,
    moved: false,
    heading: 0,
    restHeading: 0,
    headingReady: false,
    headingMoved: false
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
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointers = new Map();

  function setHud(on) {
    hudEl.classList.toggle('is-hidden', !on);
  }

  function windStrength() {
    return Math.hypot(wind.x, wind.z);
  }

  function mapTilt(beta, gamma) {
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    if (angle === 90) return { x: beta, y: -gamma };
    if (angle === -90 || angle === 270) return { x: -beta, y: gamma };
    if (angle === 180 || angle === -180) return { x: -gamma, y: -beta };
    return { x: gamma, y: beta };
  }

  function angleDelta(now, rest) {
    let delta = now - rest;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    return delta;
  }

  function readHeading(ev) {
    if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
      return (ev.webkitCompassHeading + 360) % 360;
    }
    if (ev.absolute && typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
      return (360 - ev.alpha + 360) % 360;
    }
    return null;
  }

  function onOrient(ev) {
    if (!gyro.enabled) return;
    const heading = readHeading(ev);
    if (heading != null) {
      gyro.heading = heading;
      if (!gyro.headingReady) {
        gyro.restHeading = heading;
        gyro.headingReady = true;
      } else if (Math.abs(angleDelta(heading, gyro.restHeading)) > 2) {
        gyro.headingMoved = true;
      }
    }
    if (ev.beta == null || ev.gamma == null) return;
    const mapped = mapTilt(ev.beta, ev.gamma);
    gyro.beta = mapped.y;
    gyro.gamma = mapped.x;
    if (!gyro.calibrated) {
      gyro.restBeta = gyro.beta;
      gyro.restGamma = gyro.gamma;
      gyro.calibrated = true;
    } else if (Math.abs(gyro.beta - gyro.restBeta) > 0.8 || Math.abs(gyro.gamma - gyro.restGamma) > 0.8) {
      gyro.moved = true;
    }
    gyro.ready = true;
  }

  function hasAzimuth() {
    return gyro.enabled && gyro.headingReady && (isCoarse || gyro.headingMoved);
  }

  function hasGyro() {
    return gyro.enabled && gyro.ready && (isCoarse || gyro.moved);
  }

  function hasSensor() {
    return hasAzimuth() || hasGyro();
  }

  function pointerControlsWind() {
    return !hasSensor();
  }

  function onMotion(ev) {
    if (!gyro.enabled || hasAzimuth() || !ev.rotationRate) return;
    const rate = ev.rotationRate;
    const kick = ((rate.alpha || 0) + (rate.beta || 0) + (rate.gamma || 0)) / 180;
    if (Math.abs(kick) > 0.08) {
      wind.power = Math.min(MAX_POWER, wind.power + Math.abs(kick) * 0.04);
      wind.source = 'gyro';
    }
  }

  async function enableGyro() {
    const DOE = window.DeviceOrientationEvent;
    const DME = window.DeviceMotionEvent;
    try {
      if (DOE && typeof DOE.requestPermission === 'function') {
        const state = await DOE.requestPermission();
        if (state !== 'granted') return false;
      }
      if (DME && typeof DME.requestPermission === 'function') {
        await DME.requestPermission();
      }
    } catch (err) {
      return false;
    }
    if (!DOE) return false;
    window.addEventListener('deviceorientation', onOrient, true);
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('devicemotion', onMotion, true);
    gyro.enabled = true;
    gyro.calibrated = false;
    gyro.moved = false;
    gyro.headingReady = false;
    gyro.headingMoved = false;
    return true;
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

  function gust() {
    const now = performance.now();
    const rapid = now - wind.lastTap < 380;
    wind.power = Math.min(MAX_POWER, wind.power + (rapid ? 0.32 : 0.2));
    wind.lastTap = now;
  }

  function setWindDir(x, z) {
    const len = Math.hypot(x, z);
    if (len < 0.001) return;
    wind.dx = x / len;
    wind.dz = z / len;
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
    cam.tYaw -= dx * 0.004;
    cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + dy * 0.003, -0.15, 0.55);
    if (!pointerControlsWind()) return;
    setWindDir(wind.dx + dx * 0.012, wind.dz + dy * 0.012);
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
      gust();
      const hit = hitSculpture(ev.clientX, ev.clientY);
      if (hit) boost(hit);
    } else if (pointerControlsWind()) {
      setWindDir(wind.dx + pointer.vx * 0.02, wind.dz + pointer.vy * 0.02);
    }
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    const portrait = camera.aspect < 0.95;
    camera.fov = portrait ? 56 : 42;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    if (bloomPass) bloomPass.setSize(window.innerWidth, window.innerHeight);
    if (!userZoomed) cam.tDist = portrait ? 8.6 : 6.4;
  }

  function updateWind(dt, t) {
    if (hasAzimuth()) {
      const rad = gyro.heading * Math.PI / 180;
      setWindDir(Math.sin(rad), Math.cos(rad));
      wind.source = 'azimuth';
      if (hasGyro()) {
        const gx = THREE.MathUtils.clamp((gyro.gamma - gyro.restGamma) / 28, -1.4, 1.4);
        const gz = THREE.MathUtils.clamp((gyro.beta - gyro.restBeta) / 32, -1.4, 1.4);
        cam.tYaw = 0.18 + gx * 0.35;
        cam.tPitch = 0.18 + gz * 0.18;
      }
    } else if (hasGyro()) {
      const gx = THREE.MathUtils.clamp((gyro.gamma - gyro.restGamma) / 28, -1.4, 1.4);
      const gz = THREE.MathUtils.clamp((gyro.beta - gyro.restBeta) / 32, -1.4, 1.4);
      if (Math.hypot(gx, gz) > 0.08) setWindDir(gx, gz);
      wind.source = 'gyro';
      cam.tYaw = 0.18 + gx * 0.35;
      cam.tPitch = 0.18 + gz * 0.18;
    } else if (wind.source !== 'touch') {
      setWindDir(-Math.SQRT1_2, -Math.SQRT1_2);
      wind.source = 'breeze';
    }

    if (wind.source === 'touch' && !pointer.down && wind.power <= GENTLE + 0.02) {
      wind.source = hasAzimuth() ? 'azimuth' : (hasGyro() ? 'gyro' : 'breeze');
    }

    const rest = reduceMotion ? 0.14 : GENTLE + Math.sin(t * 0.35) * 0.02;
    wind.power += (rest - wind.power) * Math.min(1, dt * 0.7);
    wind.tx = wind.dx * wind.power;
    wind.tz = wind.dz * wind.power;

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

    lineMat.opacity = 0.82 + Math.min(0.18, strength * 0.12);
    haloMat.opacity = 0.16 + Math.min(0.18, strength * 0.12);
    if (bloomPass) bloomPass.strength = 0.62 + Math.min(0.32, strength * 0.22);
    nodeMat.size = 0.04 + Math.min(0.03, strength * 0.02);
  }

  function updateCloud(cloud, dt, lift) {
    const pos = cloud.geo.attributes.position.array;
    for (let i = 0; i < cloud.count; i += 1) {
      pos[i * 3] += wind.x * cloud.vel[i] * dt * 2.6;
      pos[i * 3 + 1] += Math.sin((pos[i * 3] + i) * 0.4) * dt * lift;
      pos[i * 3 + 2] += wind.z * cloud.vel[i] * dt * 2.6;
      if (pos[i * 3] > 7) pos[i * 3] = -7;
      if (pos[i * 3] < -7) pos[i * 3] = 7;
      if (pos[i * 3 + 2] > 6) pos[i * 3 + 2] = -6;
      if (pos[i * 3 + 2] < -6) pos[i * 3 + 2] = 6;
      if (pos[i * 3 + 1] > 4.8) pos[i * 3 + 1] = 0.08;
    }
    cloud.geo.attributes.position.needsUpdate = true;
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
    const deg = Math.atan2(wind.x, wind.z) * 180 / Math.PI;
    needleEl.style.transform = `translate(-50%, -100%) rotate(${deg}deg)`;
  }

  function draw() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.033);
    const t = clock.elapsedTime;
    if (running) {
      updateWind(dt, t);
      updateSculptures(dt, t);
      updateCloud(dust, dt, 0.18);
      updateCloud(sparks, dt, 0.28);
      updateCamera();
      updateHud();
    } else {
      camera.position.set(Math.sin(t * 0.08) * 6.6, 1.7, Math.cos(t * 0.08) * 6.6);
      camera.lookAt(0, 1.15, 0.3);
      rotors.forEach((rotor) => {
        rotor.mesh.rotation[rotor.axis] += 0.25 * dt;
      });
      updateCloud(dust, dt, 0.12);
      updateCloud(sparks, dt, 0.2);
    }
    draw();
    requestAnimationFrame(tick);
  }

  function scatterLede() {
    const text = bootLede.textContent;
    const dirX = wind.x || -0.16;
    const dirZ = wind.z || -0.16;
    bootLede.textContent = '';
    [...text].forEach((ch, i) => {
      const span = document.createElement('span');
      span.textContent = ch;
      const drift = 42 + (i % 7) * 6 + Math.random() * 28;
      span.style.setProperty('--dx', `${dirX * drift + (Math.random() * 10 - 5)}vw`);
      span.style.setProperty('--dy', `${-dirZ * drift * 0.55 + (Math.random() * 8 - 2)}vh`);
      span.style.setProperty('--rot', `${(Math.random() * 48 - 18).toFixed(1)}deg`);
      span.style.animationDelay = `${i * 16}ms`;
      bootLede.appendChild(span);
    });
  }

  async function start() {
    if (running || bootEl.classList.contains('is-blowing') || !window.THREE) return;
    enableGyro();
    scatterLede();
    bootEl.classList.add('is-blowing');
    running = true;
    const wait = reduceMotion ? 80 : 900 + bootLede.childElementCount * 16;
    window.setTimeout(() => {
      bootEl.classList.add('is-gone');
      bootEl.setAttribute('aria-hidden', 'true');
      setHud(true);
    }, wait);
  }

  bootEl.addEventListener('click', start);

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => {
    gyro.calibrated = false;
    gyro.headingReady = false;
  });

  resize();
  tick();

  window.__sungField = {
    getWind: () => ({ ...wind }),
    getGyro: () => ({ ...gyro, active: hasGyro(), azimuth: hasAzimuth() }),
    start,
    sculptures: Object.keys(sculptures),
    bloom: () => !!composer
  };
})();
