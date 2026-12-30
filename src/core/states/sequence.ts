/**
 * 32-bit Mulberry PRNG
 */
export function createPRNG(seed: number = 1): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 1831565813) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle without immediate repeating first element
 */
export function shuffleClips(clips: string[], prng: () => number, lastClip: string | null): string[] {
  const arr = [...clips];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(prng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Ensure the new first element doesn't repeat the previous last played clip if array has > 1 items
  if (lastClip && arr.length > 1 && arr[0] === lastClip) {
    const swapIdx = arr.findIndex((c) => c !== lastClip);
    if (swapIdx > 0) {
      const tmp = arr[0];
      arr[0] = arr[swapIdx];
      arr[swapIdx] = tmp;
    }
  }
  return arr;
}
