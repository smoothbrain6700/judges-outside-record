// Card layout, searchable fields, labels. Data only.
export default {
  // Ordered card blocks. `key` names a normalized entry property, or a field in entry.extra for new JSON fields.
  cardFields: [
    { key: 'flags', kind: 'flags' },
    { key: 'judge', kind: 'title', placeholder: 'Unnamed judge' },
    { key: 'appointedBy', kind: 'byline', prefix: 'Appointed by', missing: 'Appointing president not recorded' },
    { key: 'caseName', kind: 'case', placeholder: 'Untitled case' },
    { key: 'year', kind: 'year' },
    { key: 'whatResearched', label: 'Researched or read', kind: 'text' },
    { key: 'howUsed', label: 'How they used it', kind: 'text' },
    { key: 'quote', label: 'Quote', kind: 'quote' },
    { key: 'sources', kind: 'links', primaryLabel: 'Primary source', noSource: 'No working source link' },
    { key: 'confidenceLevel', kind: 'badge' },
    { key: 'notes', label: 'Notes', kind: 'notes' },
  ],
  // JSON keys included in the search text.
  searchFields: ['judge', 'case_name', 'citation', 'context', 'what_researched', 'how_used', 'quote', 'notes'],
  contexts: {
    majority: 'majority opinion',
    dissent: 'dissent',
    concurrence: 'concurrence',
    oral_argument: 'oral argument',
    interview: 'interview',
    hearing: 'hearing',
    speech: 'speech',
    statement: 'statement',
  },
  placeholders: {
    judgeFacet: 'Judge not recorded',
    presidentFacet: 'Not recorded',
    sourceTitle: 'Untitled source',
  },
};
