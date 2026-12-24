const root = document.documentElement;
for (const [id, setting] of [['theme', 'dark'], ['size', 'large']]) {
  const button = document.getElementById(id);
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(root.classList.toggle(setting)));
    updateProgress();
  });
}

const positions = document.querySelectorAll('[data-position]');
for (const button of positions) {
  button.addEventListener('click', () => {
    const inside = button.dataset.position === 'inside';
    positions.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
    document.getElementById('indent').textContent = inside ? '    ' : '';
    document.getElementById('reported').textContent = inside ? '0' : '1';
    document.getElementById('unit').textContent = inside ? 'objects' : 'object';
  });
}

const trace = document.getElementById('trace');
const points = trace.querySelectorAll('.trace-points button');
const back = document.getElementById('back');
const next = document.getElementById('next');
const stepTitle = document.getElementById('step-title');
const stepCopy = document.getElementById('step-copy');
const steps = [
  [stepTitle.textContent, stepCopy.textContent],
  ['A worker records the failure.', 'The rejected object with name 1 goes into list B as an ErrorObject. The wrapper still points to the empty list A.'],
  ['We save the wrong list.', 'Both requests are finished. The batch counts one error in B. Inside the block, errors = col.batch.failed_objects gives us A.'],
  ['Only one arrow moves.', 'Shutdown makes the wrapper point to B, so reading the property now gives us one failure. Our earlier variable errors still points to A.'],
];
let current = 0;
function showStep(index) {
  current = index;
  const recorded = index >= 1;
  const captured = index >= 2;
  const published = index === 3;
  trace.classList.toggle('recorded', recorded);
  trace.classList.toggle('captured', captured);
  document.getElementById('list-value').textContent = recorded ? '[error]' : '[]';
  document.getElementById('public-link').setAttribute('d', published
    ? 'M0 90C50 90 50 42 100 42' : 'M0 90C50 90 50 138 100 138');
  document.getElementById('count').textContent = `${index + 1} / ${steps.length}`;
  [stepTitle.textContent, stepCopy.textContent] = steps[index];
  points.forEach((point, i) => point.setAttribute('aria-pressed', String(i === index)));
  back.disabled = index === 0;
  next.disabled = index === steps.length - 1;
}
points.forEach((point, i) => point.addEventListener('click', () => showStep(i)));
back.addEventListener('click', () => showStep(current - 1));
next.addEventListener('click', () => showStep(current + 1));

const sections = Array.from(document.querySelectorAll('article section'));
const links = document.querySelectorAll('.contents a');
const progress = document.querySelector('.progress');
function updateProgress() {
  const scrollable = root.scrollHeight - innerHeight;
  const fraction = scrollable > 0 ? Math.min(1, Math.max(0, scrollY / scrollable)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
  const active = sections.reduce((found, section, i) =>
    section.getBoundingClientRect().top <= innerHeight * 0.25 ? i : found, 0);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateProgress, { passive: true });
new ResizeObserver(updateProgress).observe(document.body);
