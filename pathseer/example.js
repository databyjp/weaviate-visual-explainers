// The single-layer graph from TestPathseerPrefilterKeepsBurnedPathReachable.
window.pathSeerExample = (() => {
  const links = [[1, 2], [0, 3], [0, 3], [1, 2, 4], [3]];
  const d2 = [25, 9, 16, 4, 1];
  const allowed = new Set([0, 2, 4]);

  // Single-vector, layer-zero teaching model. Both walks start at node 0.
  // Count only query-to-node scores and allow-list lookups made by the walk,
  // including its seed, not index construction, heap comparisons or ground truth.
  function walk({links, allowed, distance}, {ef, adaptive = true, twoHopBudget, markSkippedVisited = false}) {
    const scores = new Map();
    let checks = 0;
    function passes(id) { checks++; return allowed.has(id); }
    const closest = (a, b) => scores.get(a) - scores.get(b);
    scores.set(0, distance(0));
    const candidates = [0], results = passes(0) ? [0] : [], visited = new Set([0]), frames = [];
    function record(current, scored = [], skipped = [], extra = []) {
      frames.push({current, scored, skipped, extra, candidates: [...candidates], results: [...results], distances: scores.size, checks});
    }
    record(null);
    while (candidates.length) {
      const u = candidates.shift();
      const threshold = adaptive ? Math.min(ef, allowed.size) : ef;
      if (results.length >= threshold && scores.get(u) > scores.get(results.at(-1))) break;
      const parentPasses = !adaptive || passes(u);
      const near = links[u].map(v => ({v}));
      if (adaptive && results.length < ef) {
        // Duplicates and rejected entries also consume the two-hop budget.
        let inspected = 0;
        scan: for (const via of links[u]) for (const v of links[via]) {
          if (inspected++ >= twoHopBudget) break scan;
          if (!visited.has(v) && passes(v)) near.push({v, via});
        }
      }
      const scored = [], skipped = [], extra = [];
      // Select the batch before any distance in it changes the result heap.
      for (const {v, via} of near) {
        if (visited.has(v)) continue;
        if (via === undefined && results.length >= threshold && !parentPasses && !passes(v)) {
          if (markSkippedVisited) visited.add(v);
          skipped.push(v);
          continue;
        }
        visited.add(v);
        scored.push(v);
        if (via !== undefined) extra.push({via, v});
      }
      for (const v of scored) {
        scores.set(v, distance(v));
        if (results.length >= ef && scores.get(v) >= scores.get(results.at(-1))) continue;
        candidates.push(v);
        if (passes(v)) {
          results.push(v);
          results.sort(closest);
          if (results.length > ef) results.pop();
        }
      }
      candidates.sort(closest);
      record(u, scored, skipped, extra);
    }
    return frames;
  }
  // The alternate visited policy is an intentional counterfactual, not PathSeer.
  function trace(ef, {markSkippedVisited = false} = {}) {
    return walk({links, allowed, distance: id => d2[id]}, {ef, twoHopBudget: 60, markSkippedVisited});
  }
  return {links, d2, allowed, trace, walk};
})();
