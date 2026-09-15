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
