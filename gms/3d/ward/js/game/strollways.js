// The path somebody out for a walk keeps to, and how fast
export async function pathLines(place) {
  if (place === 'park') { const { PATHS } = await import('../places/park/plan.js'); return { line: PATHS.find(p => p.id === 'ring').line, loop: true, gap: 1, pace: 0.95 }; }
  const { PATHS } = await import('../places/bush/plan.js'); return { line: PATHS.find(p => p.id === 'track').line.slice(12, 100), loop: false, gap: 2, pace: 1.05 };
}
