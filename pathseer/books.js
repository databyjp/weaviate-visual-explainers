// The 54-book map used by the scroll story. The coordinates are made up, and
// both axes share one unit, so a distance drawn on the map is the ranking metric.
window.bookAtlas = (() => {
  const query = [6.85, 1.64];
  let seed = 102;
  function jitter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return .78 * (seed / 2 ** 32 - .5);
  }
  const points = Array.from({length: 54}, (_, i) => [i % 9 + jitter(), Math.floor(i / 9) + jitter()]);
  const ids = points.map((_, i) => i);
  const allowed = new Set([3, 5, 10, 13, 14, 15, 19, 20, 31, 45, 51]);
  const squared = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const distance = id => squared(points[id], query);

  // A single-layer stand-in for HNSW layer zero: each book links to its four
  // most similar books, and every link works in both directions.
  const neighbors = points.map(() => new Set());
  for (const i of ids) {
    const near = ids.filter(j => j !== i).sort((a, b) => squared(points[i], points[a]) - squared(points[i], points[b]));
    for (const j of near.slice(0, 4)) { neighbors[i].add(j); neighbors[j].add(i); }
  }
  const links = neighbors.map((set, i) => [...set].sort((a, b) => squared(points[i], points[a]) - squared(points[i], points[b])));
  const names = {25: 'A Key for the Ferryman', 26: 'The Thirteenth Envelope', 24: 'Last Train to Bell Street', 15: 'The Missing Page', 14: 'A Witness in Winter', 5: 'The Clockmaker’s Alibi'};
  return {query, points, allowed, links, distance, names};
})();
