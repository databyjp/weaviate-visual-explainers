const root = document.documentElement;
for (const [id, setting] of [['theme', 'dark'], ['size', 'large']]) {
  const button = document.querySelector(`#${id}`);
  const key = `python-sdk:${setting}`;
  try {
    if (sessionStorage.getItem(key) === 'true') {
      root.classList.add(setting);
      button.setAttribute('aria-pressed', 'true');
    }
  } catch { /* Reading controls still work when the browser disables storage. */ }
  button.addEventListener('click', () => {
    const enabled = String(root.classList.toggle(setting));
    button.setAttribute('aria-pressed', enabled);
    try { sessionStorage.setItem(key, enabled); } catch { /* Page only. */ }
  });
}

const navigation = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link, target: document.getElementById(link.hash.slice(1)),
}));
const progress = document.querySelector('.progress');
function updateProgress() {
  const scrollable = root.scrollHeight - innerHeight;
  const fraction = scrollable > 0 ? Math.min(1, Math.max(0, scrollY / scrollable)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
  let active = navigation.reduce((found, item) =>
    item.target.getBoundingClientRect().top <= innerHeight * 0.25 ? item : found);
  if (scrollable > 0 && scrollY >= scrollable - 1) {
    // On tall screens the last few links can scroll to exactly the same position.
    const linked = navigation.find(item => item.link.hash === location.hash);
    active = linked && linked.target.getBoundingClientRect().top >= 0 ? linked : navigation.at(-1);
  }
  for (const item of navigation) {
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('hashchange', updateProgress);
new ResizeObserver(updateProgress).observe(document.body);

function openLinkedNote() {
  const note = document.getElementById(location.hash.slice(1));
  if (note instanceof HTMLDetailsElement) note.open = true;
}
window.addEventListener('hashchange', openLinkedNote);
openLinkedNote();
