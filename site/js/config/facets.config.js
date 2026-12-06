// Facet definitions, president order, sort options. Data only.
export default {
  definitions: [
    { id: 'court', type: 'checkbox', param: 'court', label: 'Court', entryField: 'courtId', labelField: 'courtLabel', order: 'court-groups', groupSelectAll: true, collapsed: false },
    { id: 'judge', type: 'checkbox', param: 'judge', label: 'Judge', entryField: 'judgeId', labelField: 'judgeLabel', sortField: 'judgeSortKey', order: 'sort-key', collapsed: true },
    { id: 'president', type: 'checkbox', param: 'pres', label: 'Appointed by', entryField: 'appointedById', labelField: 'appointedByLabel', order: 'president-order', collapsed: true },
    { id: 'year', type: 'range', param: 'y', label: 'Year', entryField: 'year', fromLabel: 'From', toLabel: 'To', anyLabel: 'Any', collapsed: false },
    { id: 'confidence', type: 'checkbox', param: 'conf', label: 'Confidence', entryField: 'confidenceLevel', labelField: 'confidenceLabel', order: 'confidence-rank', collapsed: false },
  ],
  presidentOrder: ['Gerald Ford', 'Ronald Reagan', 'George H. W. Bush', 'Bill Clinton', 'George W. Bush', 'Barack Obama', 'Donald Trump', 'Joe Biden'],
  // Entry property names in `by`. The first option is the default.
  sortOptions: [
    { id: 'year-desc', label: 'Newest first', keys: [{ by: 'year', dir: 'desc' }, { by: 'judgeSortKey', dir: 'asc' }, { by: 'id', dir: 'asc' }] },
    { id: 'year-asc', label: 'Oldest first', keys: [{ by: 'year', dir: 'asc' }, { by: 'judgeSortKey', dir: 'asc' }, { by: 'id', dir: 'asc' }] },
    { id: 'judge-asc', label: 'Judge A to Z', keys: [{ by: 'judgeSortKey', dir: 'asc' }, { by: 'year', dir: 'asc' }, { by: 'id', dir: 'asc' }] },
    { id: 'judge-desc', label: 'Judge Z to A', reverseOf: 'judge-asc' },
  ],
};
