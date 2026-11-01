document.getElementById('year').textContent = new Date().getFullYear();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const pauseButton = document.getElementById('motion-toggle');
let paused = reducedMotion.matches;
function updateMotion() {
  document.body.classList.toggle('motion-paused', paused);
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.innerHTML = paused ? 'Resume motion <span aria-hidden="true">▷</span>' : 'Pause motion <span aria-hidden="true">Ⅱ</span>';
  if (reducedMotion.matches) {
    pauseButton.textContent = 'Reduced motion enabled';
    pauseButton.disabled = true;
  } else pauseButton.disabled = false;
}
pauseButton.addEventListener('click', () => { paused = !paused; updateMotion(); });
reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; updateMotion(); });
updateMotion();
const portrait = document.querySelector('[data-tilt]');
const stage = document.querySelector('.portrait-stage');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  stage.addEventListener('pointermove', event => {
    if (paused || reducedMotion.matches) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    portrait.style.setProperty('--ry', `${x * 15}deg`);
    portrait.style.setProperty('--rx', `${-y * 10}deg`);
  });
  stage.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--ry', '-7deg');
    portrait.style.setProperty('--rx', '0deg');
  });
}
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .08 });
  document.querySelectorAll('.section-heading, .project, .expertise-grid article, .timeline article, .additional-work').forEach(element => {
    element.classList.add('reveal');
    observer.observe(element);
  });
}
// Scroll-driven fly-through: scroll position sets the camera depth; particles and cards are projected from it
(() => {
  const flight = document.querySelector('.flight');
  if (!flight) return;
  if (reducedMotion.matches) { flight.classList.add('flight-static'); return; }
  const sticky = flight.querySelector('.flight-sticky');
  const canvas = flight.querySelector('.flight-canvas');
  const ctx = canvas.getContext('2d');
  const stations = [...flight.querySelectorAll('.station')];
  const hudLabel = flight.querySelector('.hud-label');
  const hudBar = flight.querySelector('.hud-bar i');
  const hudCount = flight.querySelector('.hud-count');
  const FOCAL = 1000, GAP = 1500, SPAN = 4200;
  const total = (stations.length - 1) * GAP;
  // Nearer stations come earlier in the markup, so stack them above the ones further down the path
  stations.forEach((station, i) => { station.style.zIndex = stations.length - i; });
  const pad = n => String(n).padStart(2, '0');
  let width = 0, height = 0, particles = [], cam = 0, prevCam = 0, drift = 0, running = false, active = -1, last = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = sticky.clientWidth; height = sticky.clientHeight;
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 720 ? 260 : 520;
    particles = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2, radius = 140 + Math.random() * 1500;
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z: Math.random() * SPAN, bright: Math.random() < .18 };
    });
  }

  function progress() {
    // The pinned viewport sits below the sticky header, so measure against its own top offset and height
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const scrollable = flight.offsetHeight - sticky.offsetHeight;
    return Math.min(1, Math.max(0, (top - flight.getBoundingClientRect().top) / scrollable));
  }

  function drawParticles(speed) {
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2, cy = height / 2, view = cam + drift;
    ctx.lineCap = 'round';
    for (const p of particles) {
      const dz = ((p.z - view) % SPAN + SPAN) % SPAN;
      if (dz < 12) continue;
      const scale = FOCAL / dz, sx = cx + p.x * scale, sy = cy + p.y * scale;
      if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) continue;
      const alpha = Math.min(1, (1 - dz / SPAN) * 1.5) * (p.bright ? 1 : .55);
      const streak = Math.max(-300, Math.min(300, speed * 7));
      const tail = Math.max(12, dz + (Math.abs(streak) < 24 ? 24 : streak));
      const ts = FOCAL / tail;
      ctx.strokeStyle = p.bright ? `rgba(240,255,210,${alpha})` : `rgba(206,239,130,${alpha})`;
      ctx.lineWidth = Math.max(.6, Math.min(3, scale * 1.4));
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(cx + p.x * ts + .01, cy + p.y * ts); ctx.stroke();
    }
  }

  function placeStations() {
    const spreadX = width < 720 ? width * .05 : Math.min(width * .2, 340);
    let nearest = 0, nearestDist = Infinity;
    stations.forEach((station, i) => {
      const d = cam - i * GAP;
      if (Math.abs(d) < nearestDist) { nearestDist = Math.abs(d); nearest = i; }
      const fadeIn = Math.min(1, Math.max(0, (d + GAP) / (GAP * .7)));
      const fadeOut = Math.min(1, Math.max(0, 1 - d / 560));
      const opacity = Math.min(fadeIn, fadeOut);
      if (opacity <= 0) { station.style.visibility = 'hidden'; return; }
      const side = Number(station.dataset.x || 0), lift = Number(station.dataset.y || 0);
      station.style.visibility = 'visible';
      station.style.opacity = opacity.toFixed(3);
      station.style.transform = `translate(-50%,-50%) translate3d(${side * spreadX}px,${lift * height * .18}px,${d}px) rotateY(${-side * 9}deg)`;
    });
    if (nearest !== active) {
      active = nearest;
      hudLabel.textContent = stations[nearest].dataset.label;
      hudCount.textContent = `${pad(nearest + 1)} / ${pad(stations.length)}`;
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(64, now - last); last = now;
    cam += (progress() * total - cam) * Math.min(1, dt / 110);
    if (!paused) drift += dt * .12;
    const speed = cam - prevCam; prevCam = cam;
    hudBar.style.width = `${(cam / total) * 100}%`;
    drawParticles(speed);
    placeStations();
    requestAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!entry.isIntersecting) running = false;
  }).observe(flight);
  window.addEventListener('resize', resize);
  resize();
  cam = prevCam = progress() * total;
  placeStations();
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) { running = false; flight.classList.add('flight-static'); } });
})();
// Highlight the menu link for the section currently in view
(() => {
  const links = new Map([...document.querySelectorAll('nav a[href^="#"]')].map(link => [link.getAttribute('href').slice(1), link]));
  const sections = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if (!('IntersectionObserver' in window) || !sections.length) return;
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id);
    const current = sections.find(section => visible.has(section.id));
    links.forEach((link, id) => current && id === current.id ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'));
  }, { rootMargin: '-40% 0px -55% 0px' });
  sections.forEach(section => observer.observe(section));
})();
