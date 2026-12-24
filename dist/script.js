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
// Fade sections in as they scroll into view; watchReveal is reused for content rendered later
let watchReveal = () => {};
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .08 });
  watchReveal = element => { element.classList.add('reveal'); observer.observe(element); };
  document.querySelectorAll('.section-heading, .project, .expertise-grid article, .timeline article, .additional-work').forEach(watchReveal);
}
// Cartoon characters: pop in on scroll, then lean a little toward the pointer
(() => {
  const characters = [...document.querySelectorAll('.about-character, .contact-character')];
  if (!characters.length) return;
  characters.forEach(element => watchReveal(element));
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let pointer = null, queued = false;
  const lean = () => {
    queued = false;
    for (const element of characters) {
      const image = element.querySelector('img');
      if (!image) continue;
      const rect = element.getBoundingClientRect();
      const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
      if (!pointer || !onScreen || reducedMotion.matches) { image.removeAttribute('style'); continue; }
      const x = Math.max(-1, Math.min(1, (pointer.x - (rect.left + rect.width / 2)) / (window.innerWidth / 2)));
      const y = Math.max(-1, Math.min(1, (pointer.y - (rect.top + rect.height / 2)) / (window.innerHeight / 2)));
      image.style.setProperty('--lx', `${(x * 10).toFixed(1)}px`);
      image.style.setProperty('--ly', `${(y * 5).toFixed(1)}px`);
      image.style.setProperty('--lr', `${(x * 3.5).toFixed(2)}deg`);
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(lean); } };
  window.addEventListener('pointermove', event => { pointer = { x: event.clientX, y: event.clientY }; queue(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; queue(); });
})();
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
// Editable details: /content.json is managed from the admin panel at /admin/ and overrides the text written in index.html
(() => {
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const str = value => (value && typeof value === 'object' ? Object.values(value)[0] : value) || '';
  const list = value => Array.isArray(value) ? value : [];
  const setLink = (selector, href) => { if (href) document.querySelectorAll(selector).forEach(a => { a.href = href; }); };

  function apply(data) {
    if (data.resume) document.querySelectorAll('a[data-resume]').forEach(a => { a.href = data.resume; a.download = 'Adithyan-KG-Resume.pdf'; });

    const hero = data.hero || {};
    const intro = document.querySelector('.intro');
    if (intro && hero.intro) intro.textContent = hero.intro;
    const stats = document.querySelector('.hero-bottom');
    if (stats && list(hero.stats).length) stats.replaceChildren(...list(hero.stats).map(stat => {
      const cell = make('div');
      cell.append(make('strong', '', stat.value), make('span', '', stat.label));
      return cell;
    }));

    const about = document.querySelector('.about-intro');
    const paragraphs = list(data.about).map(str).filter(Boolean);
    if (about && paragraphs.length) {
      about.querySelectorAll(':scope > p').forEach(p => p.remove());
      const anchor = about.querySelector(':scope > .text-link');
      paragraphs.forEach(text => about.insertBefore(make('p', '', text), anchor));
    }

    const timeline = document.querySelector('.timeline');
    const jobs = list(data.experience), schools = list(data.education), certs = list(data.certifications);
    if (timeline && jobs.length + schools.length + certs.length) {
      const articles = [];
      for (const job of jobs) {
        const article = make('article');
        article.append(make('span', 'micro', job.period), make('h4', '', job.title), make('p', 'organization', job.organization));
        if (job.description) article.append(make('p', '', job.description));
        articles.push(article);
      }
      for (const school of schools) {
        const article = make('article');
        article.append(make('span', 'micro', school.period), make('h4', '', school.degree), make('p', 'organization', school.field), make('p', '', school.institution));
        if (school.grade) {
          const grade = make('span', 'grade', school.grade + ' ');
          if (school.grade_label) grade.append(make('span', '', school.grade_label));
          article.append(grade);
        }
        articles.push(article);
      }
      if (certs.length) {
        const article = make('article'), items = make('ul', 'certs');
        for (const cert of certs) {
          const item = make('li', '', cert.name);
          if (cert.issuer) item.append(make('span', '', cert.issuer));
          items.append(item);
        }
        article.append(make('span', 'micro', 'CERTIFICATIONS'), items);
        articles.push(article);
      }
      timeline.querySelectorAll('article').forEach(article => article.remove());
      timeline.append(...articles);
      articles.forEach(watchReveal);
    }

    // Expertise cards, and the matching skill cards in the fly-through
    const cards = document.querySelectorAll('.expertise-grid article'), stations = document.querySelectorAll('.station-skill');
    list(data.expertise).forEach((item, i) => {
      const chips = () => list(item.skills).map(skill => make('span', '', str(skill)));
      const card = cards[i], station = stations[i];
      if (card) {
        card.querySelector('h3').textContent = item.title;
        card.querySelector('p').textContent = item.description;
        card.querySelector('.skill-list').replaceChildren(...chips());
      }
      if (station) {
        const title = station.querySelector('.hg-title');
        title.textContent = item.title;
        title.dataset.text = item.title;
        station.dataset.label = `Skills · ${item.title}`;
        station.querySelector('.hg-skills').replaceChildren(...chips());
      }
    });

    const contact = data.contact || {};
    const email = document.querySelector('.email');
    if (email && contact.email) {
      const arrow = email.querySelector('span');
      email.href = `mailto:${contact.email}`;
      email.replaceChildren(`${contact.email} `, ...(arrow ? [arrow] : []));
    }
    setLink('a[href*="linkedin.com"]', contact.linkedin);
    setLink('a[href*="github.com"]', contact.github);
  }

  fetch('/content.json', { cache: 'no-cache' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error(`content.json: ${response.status}`)))
    .then(apply)
    .catch(error => console.warn('Using the built-in page content.', error));
})();
// Résumé preview: the résumé links open the PDF in a dialog, with download and new-tab actions
(() => {
  // Browsers without a built-in PDF viewer (most phones) keep the plain download link
  if (typeof HTMLDialogElement === 'undefined' || navigator.pdfViewerEnabled === false) return;
  let dialog, frame, downloadLink, openLink;
  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'resume-dialog';
    dialog.setAttribute('aria-label', 'Résumé preview');
    dialog.innerHTML = '<div class="resume-bar"><span class="eyebrow">RÉSUMÉ PREVIEW</span><div class="resume-actions"><a class="resume-open" target="_blank" rel="noopener">Open in new tab <span aria-hidden="true">↗</span></a><a class="button primary resume-download">Download <span aria-hidden="true">↓</span></a><button class="resume-close" type="button" aria-label="Close preview">✕</button></div></div><iframe class="resume-frame" title="Résumé"></iframe>';
    frame = dialog.querySelector('.resume-frame');
    downloadLink = dialog.querySelector('.resume-download');
    openLink = dialog.querySelector('.resume-open');
    dialog.querySelector('.resume-close').addEventListener('click', () => dialog.close());
    // A click on the backdrop lands on the dialog element itself
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { frame.removeAttribute('src'); document.documentElement.classList.remove('dialog-open'); });
    document.body.append(dialog);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-resume]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    if (!dialog) build();
    frame.src = `${link.href}#toolbar=0&view=FitH`;
    openLink.href = link.href;
    downloadLink.href = link.href;
    downloadLink.download = link.download || 'Adithyan-KG-Resume.pdf';
    document.documentElement.classList.add('dialog-open');
    dialog.showModal();
  });
})();
