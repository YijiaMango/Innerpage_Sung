(() => {
  const listEl = document.getElementById('project-list');
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const dust = Array.from({ length: reduceMotion ? 40 : 120 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.6,
    v: 0.00025 + Math.random() * 0.0007
  }));

  function draw(t) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#03060a';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(62, 196, 239, 0.16)';
    ctx.lineWidth = 1;
    const gap = 36;
    ctx.beginPath();
    for (let x = 0; x <= w; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    const cx = w * 0.72;
    const cy = h * 0.42;
    [46, 86, 128].forEach((radius, idx) => {
      ctx.beginPath();
      ctx.strokeStyle = idx === 1 ? 'rgba(200, 243, 255, 0.55)' : 'rgba(78, 200, 255, 0.28)';
      ctx.ellipse(cx, cy, radius, radius * 0.38, t * 0.00018 * (idx % 2 ? -1 : 1), 0, Math.PI * 2);
      ctx.stroke();
    });

    dust.forEach((p) => {
      p.x = (p.x + p.v) % 1;
      ctx.fillStyle = 'rgba(191, 239, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    if (!reduceMotion) requestAnimationFrame(draw);
  }

  fetch('projects.json', { cache: 'no-store' })
    .then((res) => res.json())
    .then((data) => {
      listEl.innerHTML = data.projects.map((project) => `
        <a class="project" href="${project.path}">
          <span>${project.branch}</span>
          <strong>${project.title}</strong>
          <p>${project.note}</p>
        </a>
      `).join('');
    })
    .catch(() => {
      listEl.innerHTML = '<p class="lede">專案目錄載入失敗。</p>';
    });

  window.addEventListener('resize', resize);
  resize();
  draw(0);
})();
