// Pure chart aggregation. Party comes from the appointing president on each entry.

export function partyId(appointedBy, partyConfig) {
  if (!appointedBy) return 'undetermined';
  const map = partyConfig.presidents;
  return Object.hasOwn(map, appointedBy) ? map[appointedBy] : 'undetermined';
}

// One row per named judge (or "unknown" when the name is missing).
// An entry with a single judge string counts once for that judge.
// Panel-style or multi-name strings are not split: the data field is one name.
export function aggregateJudgeBars(entries, partyConfig) {
  const groups = new Map();
  for (const e of entries) {
    const id = e.judgeId || 'unknown';
    const party = partyId(e.appointedBy, partyConfig);
    let g = groups.get(id);
    if (!g) {
      g = { id, label: e.judge || 'Judge not recorded', sortKey: e.judgeSortKey || '~', count: 0, byParty: {}, appointedBy: [] };
      groups.set(id, g);
    }
    g.count += 1;
    g.byParty[party] = (g.byParty[party] || 0) + 1;
    if (e.appointedBy && !g.appointedBy.includes(e.appointedBy)) g.appointedBy.push(e.appointedBy);
  }
  const rows = [...groups.values()].map((g) => {
    const parties = Object.keys(g.byParty);
    return { ...g, party: parties.length === 1 ? parties[0] : 'mixed' };
  });
  rows.sort((a, b) => b.count - a.count
    || a.sortKey.localeCompare(b.sortKey, 'en', { sensitivity: 'base' })
    || a.label.localeCompare(b.label, 'en', { sensitivity: 'base' })
    || a.id.localeCompare(b.id));
  return rows;
}

function percentsThatSumTo100(counts, total) {
  if (!total) return counts.map(() => 0);
  const raw = counts.map((n) => (n / total) * 100);
  const rounded = raw.map((n) => Math.round(n));
  let diff = 100 - rounded.reduce((a, b) => a + b, 0);
  const order = raw.map((n, i) => [n - Math.floor(n), i]).sort((a, b) => b[0] - a[0]);
  let k = 0;
  while (diff !== 0 && k < order.length * 2) {
    const i = order[k % order.length][1];
    if (diff > 0) { rounded[i] += 1; diff -= 1; }
    else if (rounded[i] > 0) { rounded[i] -= 1; diff += 1; }
    k += 1;
  }
  return rounded;
}

// Counts entries (not distinct judges). Label and return value say so.
export function aggregateLean(entries, partyConfig) {
  const order = ['democrat', 'republican', 'undetermined'];
  const counts = { democrat: 0, republican: 0, undetermined: 0 };
  for (const e of entries) counts[partyId(e.appointedBy, partyConfig)] += 1;
  const ids = order.filter((id) => counts[id] > 0);
  const pcts = percentsThatSumTo100(ids.map((id) => counts[id]), entries.length);
  return {
    unit: 'entries',
    total: entries.length,
    slices: ids.map((id, i) => ({ id, count: counts[id], percent: pcts[i] })),
  };
}
