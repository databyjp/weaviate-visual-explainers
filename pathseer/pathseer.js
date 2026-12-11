(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  function svg(parent, tag, attrs = {}, text) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'style') for (const [prop, v] of Object.entries(value)) node.style.setProperty(prop, v);
      else node.setAttribute(key, value);
    }
    node.append(...children.filter(c => c !== null && c !== undefined));
    return node;
  }

  // ---------------------------------------------------------------------------
  // The book map and the walks drawn on it. Every count in the page comes from
  // these walks; nothing is typed in by hand.
  const {query, points, allowed, links, distance, names} = window.bookAtlas;
  const {walk} = window.pathSeerExample;
  const ids = points.map((_, i) => i);
  const map = ([x, y]) => [78 + 63 * x, 68 + 63 * y];
  const xy = points.map(map), [qx, qy] = map(query);
  const graph = {links, allowed, distance};
  const ef = 4, budget = Math.max(...links.map(list => list.length));
  const byDistance = (a, b) => distance(a) - distance(b);
  const nearest = [...ids].sort(byDistance).slice(0, 3);
  const eligible = [...allowed].sort(byDistance);
  const edges = [];
  for (const a of ids) for (const b of links[a]) if (a < b) edges.push([a, b]);
  const both = ([a, b]) => allowed.has(a) && allowed.has(b);
  const touches = ([a, b]) => allowed.has(a) || allowed.has(b);

  const walks = {
    open: walk({links, allowed: new Set(ids), distance}, {ef, adaptive: false, twoHopBudget: 0}),
    sweep: walk(graph, {ef, adaptive: false, twoHopBudget: 0}),
    pathseer: walk(graph, {ef, adaptive: true, twoHopBudget: budget}),
    filterOnly: filterOnlyWalk(),
  };
  // A naive filter-first walk: check the allow-list before scoring and never
  // score a checked-out book. It is the failure case, not ACORN.
  function filterOnlyWalk() {
    const scores = new Map(), visited = new Set([0]), frames = [];
    let checks = 1;
    const candidates = [0], results = [];
    const record = (current, scored = [], rejected = []) =>
      frames.push({current, scored, rejected, skipped: [], extra: [], candidates: [...candidates], results: [...results], distances: scores.size + 1, checks});
    record(null);
    while (candidates.length) {
      const u = candidates.shift();
      const scored = [], rejected = [];
      for (const v of links[u]) {
        if (visited.has(v)) continue;
        visited.add(v); checks++;
        if (!allowed.has(v)) { rejected.push(v); continue; }
        scores.set(v, distance(v)); scored.push(v); candidates.push(v); results.push(v);
      }
      results.sort(byDistance); candidates.sort(byDistance);
      record(u, scored, rejected);
    }
    return frames;
  }
  // The two-hop shortcuts a filter-first strategy like ACORN adds between matches.
  const directPairs = new Set(edges.map(([a, b]) => a + '-' + b));
  const shortcuts = [];
  for (const a of allowed) for (const via of links[a]) if (!allowed.has(via)) for (const b of links[via]) {
    if (allowed.has(b) && a < b && !directPairs.has(a + '-' + b) && !shortcuts.some(s => s[0] === a && s[1] === b)) shortcuts.push([a, b, via]);
  }
  const psEnd = walks.pathseer.length - 1;
  const burstEnd = walks.pathseer.findIndex(f => f.results.length >= ef);
  const skip21 = walks.pathseer.findIndex(f => f.skipped.includes(21));
  const score21 = walks.pathseer.findIndex(f => f.scored.includes(21));

  // ---------------------------------------------------------------------------
  // Persistent map elements: edges and books are created once and restyled,
  // so CSS transitions carry the reader between scenes.
  const layer = name => $(name);
  svg(layer('rings'), 'circle', {cx: qx, cy: qy, r: 230, fill: 'url(#glow)'});
  for (let r = 63; r < 760; r += 63) svg(layer('rings'), 'circle', {cx: qx, cy: qy, r, class: 'ring'});
  const edgeEls = edges.map(([a, b]) => svg(layer('edges'), 'line', {x1: xy[a][0], y1: xy[a][1], x2: xy[b][0], y2: xy[b][1], class: 'edge'}));
  const nodeEls = ids.map(i => {
    const g = svg(layer('nodes'), 'g', {transform: `translate(${xy[i][0]} ${xy[i][1]})`, class: 'book'});
    svg(g, 'title', {}, `Book ${i}${names[i] ? ': ' + names[i] : ''} · ${allowed.has(i) ? 'on the shelf' : 'checked out'}`);
    svg(g, 'circle', {r: 11, class: 'halo'});
    svg(g, 'circle', {r: 5.2, class: 'dot'});
    return g;
  });

  function curve(a, b, bend = .22) {
    const [x1, y1] = xy[a], [x2, y2] = xy[b];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
    return `M${x1} ${y1}Q${mx - dy * bend} ${my + dx * bend} ${x2} ${y2}`;
  }
  function ray(parent, from, to, cls, delay = 0) {
    const d = from === undefined ? '' : `M${xy[from][0]} ${xy[from][1]}L${xy[to][0]} ${xy[to][1]}`;
    if (d) svg(parent, 'path', {d, class: cls + ' draw', pathLength: 1, style: `--delay:${delay}s`});
  }
  function pin(id, text, cls = 'pin') {
    const [x, y] = xy[id], g = svg(layer('marks'), 'g', {transform: `translate(${x} ${y})`, class: cls});
    svg(g, 'circle', {r: 10.5});
    svg(g, 'text', {y: 4.2}, text);
  }
  function cross(id) {
    const [x, y] = xy[id];
    svg(layer('marks'), 'path', {d: `M${x - 7} ${y - 7}l14 14m0 -14l-14 14`, class: 'cross'});
  }
  function label(id, text, dx = 9, dy = -13, cls = 'label') {
    svg(layer('labels'), 'text', {x: xy[id][0] + dx, y: xy[id][1] + dy, class: cls}, text);
  }
  function queryMark() {
    const g = svg(layer('labels'), 'g', {transform: `translate(${qx} ${qy})`});
    svg(g, 'path', {d: 'M0 -9 9 0 0 9 -9 0Z', class: 'query'});
    svg(g, 'text', {x: 14, y: -12, class: 'label gold'}, 'your last read');
  }

  // ---------------------------------------------------------------------------
  // Scenes. Each one styles the static map, then draws one tick of its walk.
  const legend = {
    points: [['k-q', 'The novel you loved'], ['k-pin', 'Nearest three'], [null, 'Rings: equal distance']],
    graph: [['k-cur', 'Expanding'], ['k-ray', 'Distance calculated this step'], ['k-seen', 'Scored']],
    filter: [['k-yes', 'On the shelf'], ['k-no', 'Checked out'], ['k-x', 'Old top three'], ['k-pin', 'New top three']],
    filterfirst: [['k-mm', 'Link between two matches'], ['k-skip', 'Rejected, never measured'], ['k-ghost', 'Unreachable answer']],
    sweep: [['k-seen', 'Scored, can be returned'], ['k-waste', 'Scored, can never be returned']],
    acorn: [['k-mm', 'Direct match link'], ['k-hop', 'Two-hop shortcut through a non-match']],
    rule: [['k-touch', 'Link touches a match'], ['k-dead', 'Both ends fail']],
    burst: [['k-ray', 'Scored direct neighbor'], ['k-hop', 'Match found two hops out']],
    skip: [['k-waste', 'Scored non-match'], ['k-skip', 'Skipped link, no distance']],
    book21: [['k-skip', 'Skipped from 22'], ['k-ray', 'Scored from 13']],
    result: [['k-seen', 'Scored match'], ['k-waste', 'Scored non-match'], ['k-skip', 'Skipped']],
  };
  const scenes = {
    points: {frames: 1, draw() {
      style({edges: 'hidden', filter: false});
      nearest.forEach((id, i) => { pin(id, i + 1); line(id); });
    }},
    graph: {walk: 'open', name: 'Unfiltered search', draw(t) { style({edges: 'plain', filter: false}); drawWalk('open', t); }},
    filter: {frames: 1, draw() {
      style({edges: 'plain', filter: true});
      nearest.forEach(cross);
      eligible.slice(0, 3).forEach((id, i) => { pin(id, i + 1); line(id); });
    }},
    filterfirst: {walk: 'filterOnly', name: 'Filter-only walk', draw(t) {
      style({edges: 'islands', filter: true});
      drawWalk('filterOnly', t);
      if (t === walks.filterOnly.length - 1) {
        eligible.slice(0, 3).forEach((id, i) => pin(id, i + 1, 'pin ghost'));
        label(19, 'stuck', -14, -16, 'label rose');
      }
    }},
    sweep: {walk: 'sweep', name: 'Sweeping', draw(t) { style({edges: 'plain', filter: true}); drawWalk('sweep', t); }},
    acorn: {frames: 1, draw() {
      style({edges: 'islands', filter: true});
      shortcuts.forEach(([a, b], i) => svg(layer('arcs'), 'path', {d: curve(a, b), class: 'hop draw', pathLength: 1, style: `--delay:${i * .07}s`}));
    }},
    rule: {frames: 1, draw() { style({edges: 'rule', filter: true}); }},
    burst: {walk: 'pathseer', name: 'PathSeer · phase 1', range: [0, burstEnd], draw(t) { style({edges: 'plain', filter: true}); drawWalk('pathseer', t); }},
    skip: {walk: 'pathseer', name: 'PathSeer · phase 2', range: [burstEnd, psEnd], draw(t) { style({edges: 'plain', filter: true}); drawWalk('pathseer', t); }},
    book21: {walk: 'pathseer', name: 'PathSeer · book 21', range: [skip21, score21], tempo: 1500, camera: [21, 22, 13], draw(t) {
      style({edges: 'plain', filter: true});
      drawWalk('pathseer', t);
      label(22, '22', 8, -12); label(13, '13', 8, -12);
      if (t >= score21) label(21, '21 · scored from 13', -12, 22, 'label mint');
      else label(21, '21 · still unvisited', -12, 22, 'label rose');
    }},
    result: {walk: 'pathseer', name: 'PathSeer', range: [psEnd, psEnd], draw(t) {
      style({edges: 'plain', filter: true});
      drawWalk('pathseer', t);
      eligible.slice(0, 3).forEach((id, i) => pin(id, i + 1));
    }},
  };
  function line(id) {
    svg(layer('rays'), 'line', {x1: qx, y1: qy, x2: xy[id][0], y2: xy[id][1], class: 'reach'});
  }
  function style({edges: mode, filter}) {
    edgeEls.forEach((el, i) => {
      const e = edges[i];
      let cls = 'edge';
      if (mode === 'hidden') cls += ' off';
      else if (mode === 'islands') cls += both(e) ? ' mm' : ' faint';
      else if (mode === 'rule') cls += touches(e) ? ' touch' : ' dead';
      el.setAttribute('class', cls);
    });
    nodeEls.forEach((el, i) => el.setAttribute('class', 'book' + (filter ? allowed.has(i) ? ' yes' : ' no' : '')));
    queryMark();
  }
  // Draw the walk's cumulative state after frame t, with this frame's work animated.
  function drawWalk(name, t) {
    const frames = walks[name], f = frames[t];
    const scored = new Set([0]), skipped = [];
    frames.slice(1, t + 1).forEach((frame, n) => {
      frame.scored.forEach(v => scored.add(v));
      frame.skipped.forEach(v => skipped.push([frame.current, v, n + 1 === t]));
      if (name === 'filterOnly') frame.rejected.forEach(v => skipped.push([frame.current, v, n + 1 === t]));
    });
    if (name === 'filterOnly') scored.delete(0);
    const filtered = name !== 'open';
    nodeEls.forEach((el, i) => {
      const base = el.getAttribute('class');
      let cls = base;
      if (scored.has(i)) cls += !filtered || allowed.has(i) ? ' seen' : ' waste';
      if (f.results.includes(i) && filtered) cls += ' kept';
      if (i === f.current || (t === 0 && i === 0)) cls += ' current';
      el.setAttribute('class', cls);
    });
    for (const [a, b, fresh] of skipped) {
      svg(layer('skips'), 'line', {x1: xy[a][0], y1: xy[a][1], x2: xy[b][0], y2: xy[b][1], class: 'skip' + (fresh ? ' fresh' : '')});
    }
    if (t > 0) for (const v of f.scored) {
      const via = f.extra.find(e => e.v === v)?.via;
      if (via !== undefined) svg(layer('arcs'), 'path', {d: `M${xy[f.current][0]} ${xy[f.current][1]}L${xy[via][0]} ${xy[via][1]}L${xy[v][0]} ${xy[v][1]}`, class: 'hop live draw', pathLength: 1, style: '--delay:.25s'});
      else ray(layer('rays'), f.current, v, 'ray');
    }
    if (t === 0) label(0, 'entry', -16, 24);
    hud(name, f);
  }
  function hud(name, f) {
    $('hud').hidden = false;
    $('hud-name').textContent = activeScene().name || '';
    $('hud-d').textContent = f.distances;
    $('hud-c').textContent = name === 'open' ? '–' : f.checks;
    const shown = f.results.slice(0, ef), goal = name === 'open' ? nearest : eligible.slice(0, 3);
    $('heap').replaceChildren(...Array.from({length: ef}, (_, i) => {
      const li = document.createElement('li'), id = shown[i];
      if (id === undefined) li.className = 'empty';
      else { li.textContent = id; li.className = goal.includes(id) ? 'top' : ''; }
      return li;
    }));
  }

  // ---------------------------------------------------------------------------
  // Playback: scrolling chooses the scene; a timer advances the walk inside it.
  let current = 'points', tick = 0, timer = 0;
  const activeScene = () => scenes[current];
  function range(scene) {
    if (scene.range) return scene.range;
    return [0, (scene.walk ? walks[scene.walk].length : 1) - 1];
  }
  function render() {
    for (const name of ['arcs', 'skips', 'rays', 'marks', 'labels']) layer(name).replaceChildren();
    $('hud').hidden = true;
    const scene = activeScene();
    scene.draw(tick);
    $('legend').replaceChildren(...legend[current].map(([key, text]) => h('span', {}, key ? h('i', {class: key}) : null, text)));
    camera(scene.camera);
  }
  function camera(focus) {
    const cam = $('cam');
    if (!focus) { cam.style.transform = ''; cam.classList.remove('zoomed'); return; }
    const cx = focus.reduce((s, i) => s + xy[i][0], 0) / focus.length, cy = focus.reduce((s, i) => s + xy[i][1], 0) / focus.length;
    const k = 2.4;
    cam.style.transform = `translate(${325 - cx * k}px, ${227 - cy * k}px) scale(${k})`;
    cam.classList.add('zoomed');
  }
  function play(scene) {
    clearInterval(timer); timer = 0;
    const [start, end] = range(scene);
    tick = motion.matches ? end : start;
    render();
    if (tick < end) timer = setInterval(() => {
      tick++; render();
      if (tick >= end) { clearInterval(timer); timer = 0; }
    }, scene.tempo || (scene.walk === 'filterOnly' ? 700 : 420));
  }
  function enter(name) {
    if (name === current && (timer || tick)) return;
    current = name;
    play(scenes[name]);
  }
  $('replay').onclick = () => play(activeScene());
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      document.querySelectorAll('.step.on').forEach(s => s.classList.remove('on'));
      entry.target.classList.add('on');
      enter(entry.target.dataset.scene);
    }
  }, {rootMargin: matchMedia('(max-width: 900px)').matches ? '-72% 0px -26% 0px' : '-48% 0px -48% 0px'});
  document.querySelectorAll('.step').forEach(step => observer.observe(step));

  // Inline numbers in the prose come from the same walks.
  const sweepEnd = walks.sweep.at(-1), psLast = walks.pathseer.at(-1);
  const sweepScored = [0, ...walks.sweep.flatMap(f => f.scored)];
  const fill = {
    'open-d': walks.open.at(-1).distances,
    'sweep-d': sweepEnd.distances,
    'sweep-waste': sweepScored.filter(i => !allowed.has(i)).length,
    touch: edges.filter(touches).length,
    dead: edges.filter(e => !touches(e)).length,
  };
  document.querySelectorAll('[data-fill]').forEach(el => { el.textContent = fill[el.dataset.fill]; });
  const ns = (d, c) => d * 80 + c * 17;
  const rows = [
    ['Sweeping', sweepEnd.distances, sweepEnd.checks, 'correct top three'],
    ['PathSeer', psLast.distances, psLast.checks, 'correct top three'],
  ];
  const maxD = Math.max(...rows.map(r => r[1])), maxC = Math.max(...rows.map(r => r[2]));
  const saved = Math.round(100 - 100 * ns(psLast.distances, psLast.checks) / ns(sweepEnd.distances, sweepEnd.checks));
  $('compare').replaceChildren(
    ...rows.map(([n, d, c, note]) => h('div', {class: 'cmp-row' + (n === 'PathSeer' ? ' ps' : '')}, h('b', {}, n),
      h('span', {class: 'bar d', style: {'--w': d / maxD}}, h('i'), h('em', {}, `${d} distances`)),
      h('span', {class: 'bar c', style: {'--w': c / maxC}}, h('i'), h('em', {}, `${c} filter checks`)),
      h('small', {}, note))),
    h('p', {class: 'cmp-sum'}, `At 80\u00a0ns per distance and 17\u00a0ns per filter check, PathSeer's estimated time for those two operations is ${saved}% lower than sweeping's.`));

  render();
  heroArt();

  // The opening image: PathSeer's whole walk drawing itself, one expansion at a time.
  function heroArt() {
    const art = $('hero-art'), f = walks.pathseer;
    for (let r = 63; r < 760; r += 63) svg(art, 'circle', {cx: qx, cy: qy, r, class: 'ring'});
    for (const [a, b] of edges) svg(art, 'line', {x1: xy[a][0], y1: xy[a][1], x2: xy[b][0], y2: xy[b][1], class: 'edge'});
    const pace = .32;
    f.slice(1).forEach((frame, n) => {
      const delay = .6 + n * pace;
      for (const v of frame.skipped) svg(art, 'path', {d: `M${xy[frame.current][0]} ${xy[frame.current][1]}L${xy[v][0]} ${xy[v][1]}`, class: 'skip draw', pathLength: 1, style: `--delay:${delay}s`});
      for (const v of frame.scored) {
        const via = frame.extra.find(e => e.v === v)?.via;
        const d = via === undefined ? `M${xy[frame.current][0]} ${xy[frame.current][1]}L${xy[v][0]} ${xy[v][1]}` : `M${xy[frame.current][0]} ${xy[frame.current][1]}L${xy[via][0]} ${xy[via][1]}L${xy[v][0]} ${xy[v][1]}`;
        svg(art, 'path', {d, class: (via === undefined ? 'ray' : 'hop live') + ' draw', pathLength: 1, style: `--delay:${delay}s`});
      }
    });
    const scored = new Set([0, ...f.flatMap(frame => frame.scored)]);
    ids.forEach(i => {
      const g = svg(art, 'g', {transform: `translate(${xy[i][0]} ${xy[i][1]})`, class: 'book ' + (allowed.has(i) ? 'yes' : 'no') + (scored.has(i) ? allowed.has(i) ? ' seen' : ' waste' : '')});
      svg(g, 'circle', {r: 11, class: 'halo'});
      svg(g, 'circle', {r: 5.2, class: 'dot'});
    });
    eligible.slice(0, 3).forEach((id, i) => {
      const g = svg(art, 'g', {transform: `translate(${xy[id][0]} ${xy[id][1]})`, class: 'pin arrive', style: `--delay:${.8 + f.length * pace}s`});
      svg(g, 'circle', {r: 10.5}); svg(g, 'text', {y: 4.2}, i + 1);
    });
    const q = svg(art, 'g', {transform: `translate(${qx} ${qy})`});
    svg(q, 'path', {d: 'M0 -9 9 0 0 9 -9 0Z', class: 'query'});
  }

  // ---------------------------------------------------------------------------
  // Close-up: the five-node regression test, drawn at true distance from the query.
  const ex = window.pathSeerExample;
  const mini = $('mini'), C = [400, 220], unit = 44;
  const angle = [175, 120, 235, 60, -20];
  // Where each node's outcome note goes, so notes clear the edges around it.
  const noteAt = {2: [0, 60, 'middle'], 4: [28, 5, 'start']};
  const pos = ex.d2.map((d, i) => {
    const r = Math.sqrt(d) * unit, a = angle[i] * Math.PI / 180;
    return [C[0] + r * Math.cos(a), C[1] - r * Math.sin(a)];
  });
  let mode = 'real', step = 0, frames = ex.trace(1), btimer = 0;
  function drawMini() {
    mini.querySelectorAll(':scope > :not(title)').forEach(n => n.remove());
    const f = frames[step], broken = mode === 'broken', last = step === frames.length - 1;
    for (let r = 1; r <= 5; r++) {
      svg(mini, 'circle', {cx: C[0], cy: C[1], r: r * unit, class: 'mring'});
      svg(mini, 'text', {x: C[0] - 5, y: C[1] + r * unit - 5, class: 'mring-label', style: 'text-anchor:end'}, `d²=${r * r}`);
    }
    const visited = new Set([0]), scored = new Set([0]), skippedOnce = new Set();
    frames.slice(1, step + 1).forEach(fr => {
      fr.scored.forEach(v => { visited.add(v); scored.add(v); });
      fr.skipped.forEach(v => { skippedOnce.add(v); if (broken) visited.add(v); });
    });
    for (let a = 0; a < ex.links.length; a++) for (const b of ex.links[a]) if (a < b) {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const from = f.current === a ? a : f.current === b ? b : null, to = from === a ? b : a;
      let cls = 'medge';
      if (from !== null && f.scored.includes(to)) cls += ' lit';
      if (from !== null && f.skipped.includes(to)) cls += ' mskip';
      const blocked = broken && f.current === 2 && to === 3 && from === 2;
      if (blocked) cls += ' blocked';
      svg(mini, 'line', {x1, y1, x2, y2, class: cls});
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      if (cls.includes('mskip')) svg(mini, 'text', {x: mx, y: my - 10, class: 'mnote rose'}, 'skip: both fail');
      if (blocked) svg(mini, 'text', {x: mx - 14, y: my + 4, class: 'mnote rose', 'text-anchor': 'end', style: 'text-anchor:end'}, '3 already visited');
    }
    const q = svg(mini, 'g', {transform: `translate(${C[0]} ${C[1]})`});
    svg(q, 'path', {d: 'M0 -10 10 0 0 10 -10 0Z', class: 'query'});
    svg(q, 'text', {x: -16, y: 5, class: 'mnote gold', style: 'text-anchor:end'}, 'query');
    pos.forEach(([x, y], i) => {
      const ok = ex.allowed.has(i), isCur = i === (f.current ?? 0);
      const g = svg(mini, 'g', {transform: `translate(${x} ${y})`, class: 'mnode' + (ok ? ' yes' : ' no') + (scored.has(i) ? ' scored' : '') + (isCur ? ' current' : '') + (f.results.includes(i) ? ' kept' : '')});
      if (isCur) svg(g, 'circle', {r: 27, class: 'mhalo'});
      svg(g, 'circle', {r: 19, class: 'mdot'});
      svg(g, 'text', {y: 6, class: 'mid'}, i);
      let state = scored.has(i) ? `d²=${ex.d2[i]}` : 'not scored';
      if (!scored.has(i) && skippedOnce.has(i)) state = broken ? 'marked visited' : 'skipped · unvisited';
      svg(g, 'text', {y: 38, class: 'mstate' + (skippedOnce.has(i) && !scored.has(i) ? ' rose' : '')}, state);
      const note = (text, cls) => { const [dx, dy, anchor] = noteAt[i]; svg(g, 'text', {x: dx, y: dy, class: 'mnote ' + cls, style: `text-anchor:${anchor}`}, text); };
      if (last && f.results[0] === i) note(broken ? 'returned (wrong)' : 'returned', broken ? 'rose' : 'mint');
      if (last && broken && i === 4) note('never reached', 'gold');
    });
    const [tag, title, note] = bridgeText(f);
    $('b-tag').textContent = tag; $('b-title').textContent = title; $('b-note').textContent = note;
    $('b-seek').max = frames.length - 1; $('b-seek').value = step;
    $('b-count').textContent = `${step + 1} / ${frames.length}`;
    $('b-back').disabled = step === 0; $('b-next').disabled = last;
  }
  function bridgeText(f) {
    const broken = mode === 'broken', last = step === frames.length - 1;
    const kept = f.results.map(i => `${i} (d²=${ex.d2[i]})`).join(', ');
    if (f.current === null) return ['Start', 'Begin at node 0.', 'Node 0 passes the filter, so it fills the single result slot. From now on, the skip rule is active.'];
    if (f.current === 0) return ['Expand 0', 'Score both neighbors.', `0 is a match, so every neighbor gets a distance. 2 is a match and closer than 0, so it takes the slot: ${kept}. 1 is closer still (d²=9), so it is expanded next.`];
    if (f.current === 1) return broken
      ? ['Expand 1 · the mistake', 'Skip 3, and mark it visited.', 'Neither 1 nor 3 passes, so the distance to 3 is skipped, as before. But this variant also marks 3 as visited, which closes it to every other parent.']
      : ['Expand 1 · the skip', 'Skip 3, but leave it unvisited.', 'Neither 1 nor 3 passes, so PathSeer skips the distance to 3. It does not mark 3 visited. Another parent can still reach it.'];
    if (f.current === 2 && broken) return ['Expand 2 · end', 'The bridge is gone.', `2 is a match and would score 3, but 3 is already marked visited. Nothing is left to explore. The search returns 2 at d²=16, while 4 at d²=1 was one bridge away.`];
    if (f.current === 2) return ['Expand 2', 'A match reaches 3.', '2 passes the filter, so its neighbor 3 is scored even though 3 fails. At d²=4 it beats the current result (16), so it joins the candidates. It is never a result.'];
    if (f.current === 3) return ['Expand 3', 'Cross the bridge.', `3 fails, but its neighbor 4 passes, so the link is scored. 4 at d²=1 takes the slot: ${kept}.`];
    if (last) return ['End', 'Return 4, the closest match.', 'Nothing is left to explore. The search used a non-match as a bridge without ever returning it.'];
    return ['', '', ''];
  }
  function setMode(next, keepStep) {
    mode = next;
    frames = ex.trace(1, {markSkippedVisited: mode === 'broken'});
    step = Math.min(keepStep ?? step, frames.length - 1);
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    drawMini();
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  $('b-back').onclick = () => { step = Math.max(0, step - 1); drawMini(); };
  $('b-next').onclick = () => { step = Math.min(frames.length - 1, step + 1); drawMini(); };
  $('b-seek').oninput = e => { step = +e.target.value; drawMini(); };
  drawMini();
  // Auto-step once when the close-up first scrolls into view.
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting || motion.matches) return;
    obs.disconnect();
    step = 0; drawMini();
    btimer = setInterval(() => { if (step >= frames.length - 1) return clearInterval(btimer); step++; drawMini(); }, 2600);
    ['b-back', 'b-next', 'b-seek'].forEach(id => $(id).addEventListener('pointerdown', () => clearInterval(btimer)));
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => clearInterval(btimer)));
  }, {threshold: .6}).observe($('mini'));

  // ---------------------------------------------------------------------------
  // Benchmarks: selected rows from Weaviate's 1.40 post, QPS at recall@10 = 0.90.
  const bench = [
    ['Topical · BEIR 500k · 20% pass · low correlation', 1700, 5626, 6996],
    ['Conjunction · wiki-dpr 10M · 2.4% pass', 478, null, 649],
    ['Random · wiki-dpr 10M · 4% pass', 983, 376, 1047],
    ['Random · wiki-dpr 10M · 10% pass', 1236, 765, 1223],
    ['Negatively correlated · BEIR 1.1M · ~4.5% pass', 79, 1880, 216],
  ];
  $('bench').replaceChildren(
    h('div', {class: 'bench-key'}, h('span', {class: 'b-sw'}, 'Sweeping'), h('span', {class: 'b-ac'}, 'ACORN'), h('span', {class: 'b-ps'}, 'PathSeer')),
    ...bench.map(([label, ...qps]) => {
      const top = Math.max(...qps.filter(Boolean));
      return h('div', {class: 'bench-row'}, h('p', {}, label), ...['sw', 'ac', 'ps'].map((k, i) => qps[i] === null
        ? h('span', {class: `b b-${k} na`}, h('em', {}, 'below 0.90 recall through ef = 512'))
        : h('span', {class: `b b-${k}` + (qps[i] === top ? ' win' : ''), style: {'--w': qps[i] / top}}, h('i'), h('em', {}, `${qps[i].toLocaleString()} QPS`))));
    }));
})();
