import { ALL_BUILTIN_SHAPES, clearSVGCache, generateSVG } from 'gb-avatars/core';

const repetitions = 60;
const rounds = 9;
function measure(cache) {
  clearSVGCache();
  const list = ALL_BUILTIN_SHAPES.map((shape, seed) => ({
    shape, seed, size: 96, state: 'idle', idPrefix: 'item-' + seed, cache
  }));
  function renderList() {
    for (const options of list) generateSVG(options);
  }
  renderList();
  const start = performance.now();
  for (let i = 0; i < repetitions; i++) renderList();
  return (performance.now() - start) / repetitions;
}

const cached = [], uncached = [];
for (let i = 0; i < rounds; i++) {
  for (const cache of i % 2 ? [true, false] : [false, true]) {
    (cache ? cached : uncached).push(measure(cache));
  }
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(rounds / 2)];
console.log(JSON.stringify({
  node: process.version, avatars: ALL_BUILTIN_SHAPES.length, repetitions, rounds,
  medianMsPerList: { cached: median(cached), uncached: median(uncached) },
  speedup: median(uncached) / median(cached)
}, null, 2));
