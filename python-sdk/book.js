const root = document.documentElement;
for (const [id, setting] of [['theme', 'dark'], ['size', 'large']]) {
  const button = document.querySelector(`#${id}`);
  const key = `python-sdk:${setting}`;
  try {
    if (localStorage.getItem(key) === 'true') {
      root.classList.add(setting);
      button.setAttribute('aria-pressed', 'true');
    }
  } catch { /* Reading controls still work when the browser disables storage. */ }
  button.addEventListener('click', () => {
    const enabled = String(root.classList.toggle(setting));
    button.setAttribute('aria-pressed', enabled);
    try { localStorage.setItem(key, enabled); } catch { /* Page only. */ }
  });
}

// Without JavaScript each comparison is still readable as a set of disclosures.
for (const figure of document.querySelectorAll('.lab')) {
  const choices = document.createElement('div');
  choices.className = 'lab-choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Compare outcomes');
  const panels = Array.from(figure.querySelectorAll(':scope > details'));
  for (const panel of panels) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = panel.querySelector('summary').textContent;
    button.addEventListener('click', () => select(panel));
    choices.append(button);
  }
  function select(selected) {
    panels.forEach((panel, index) => {
      panel.open = panel === selected;
      panel.hidden = panel !== selected;
      choices.children[index].setAttribute('aria-pressed', String(panel === selected));
    });
  }
  select(panels.find(panel => panel.open) || panels[0]);
  figure.prepend(choices);
  figure.setAttribute('aria-live', 'polite');
}

const navigation = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link, target: document.getElementById(link.hash.slice(1)),
}));
// Reuse the chapter links as a compact section picker on narrow screens.
// Without JS, the original inline contents are still available.
const contents = document.querySelector('nav.contents');
const chapter = document.querySelector('.eyebrow span').textContent;
const picker = document.createElement('button');
const bookmarkKey = 'python-sdk:bookmark';
if (contents) {
  const links = contents.querySelector('ol');
  links.id = 'section-links';
  picker.type = 'button';
  picker.className = 'section-picker';
  picker.setAttribute('aria-controls', links.id);
  picker.setAttribute('aria-expanded', 'false');
  contents.prepend(picker);

  const options = document.createElement('li');
  options.className = 'reading-options';
  const index = document.querySelector('.meta a').cloneNode(true);
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.textContent = 'Wrap code';
  function wrapCode(enabled) {
    root.classList.toggle('original-lines', !enabled);
    wrap.setAttribute('aria-pressed', String(enabled));
  }
  try { wrapCode(localStorage.getItem('python-sdk:wrap') !== 'false'); } catch { wrapCode(true); }
  wrap.addEventListener('click', () => {
    wrapCode(root.classList.contains('original-lines'));
    try { localStorage.setItem('python-sdk:wrap', wrap.getAttribute('aria-pressed')); } catch { /* Page only. */ }
  });
  options.append(index, wrap);
  links.append(options);

  function closePicker() { picker.setAttribute('aria-expanded', 'false'); }
  picker.addEventListener('click', () => {
    const opening = picker.getAttribute('aria-expanded') !== 'true';
    picker.setAttribute('aria-expanded', String(opening));
    if (opening && links.getBoundingClientRect().bottom > innerHeight) {
      contents.scrollIntoView({ block: 'start' });
    }
  });
  contents.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.getAttribute('aria-expanded') === 'true') {
      closePicker();
      picker.focus();
    }
  });
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, e => {
      if (!contents.contains(e.target) || (event === 'click' && e.target.closest('a'))) closePicker();
    });
  }
} else {
  // Only resume to a page already listed in this edition's contents.
  const resume = document.createElement('a');
  resume.className = 'resume';
  document.querySelector('.sample').after(resume);
  function showBookmark() {
    resume.hidden = true;
    try {
      const saved = JSON.parse(localStorage.getItem(bookmarkKey));
      if (!saved || !/^[a-z0-9-]+$/.test(saved.section)) return;
      const page = Array.from(document.querySelectorAll('#contents a')).find(a =>
        a.pathname.replace(/index\.html$/, '') === saved.path);
      if (!page) return;
      resume.href = page.href + '#' + saved.section;
      resume.textContent = `Resume ${saved.chapter} · ${saved.title} →`;
      resume.hidden = false;
    } catch { /* No saved reading position. */ }
  }
  showBookmark();
  window.addEventListener('pageshow', showBookmark);
}

const progress = document.querySelector('.progress');
let lastSection;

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
  if (contents && active !== lastSection) {
    const title = active.link.textContent.trim();
    picker.textContent = `${chapter} · ${title}`;
    picker.setAttribute('aria-label', `Sections: ${picker.textContent}`);
    // Don't replace the last bookmark just because someone looked at a cover.
    if (navigation[0].target.getBoundingClientRect().top <= innerHeight * 0.5) {
      lastSection = active;
      const saved = { chapter, title, section: active.target.id, path: location.pathname.replace(/index\.html$/, '') };
      try { localStorage.setItem(bookmarkKey, JSON.stringify(saved)); } catch { /* Page only. */ }
    }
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
updateProgress();
