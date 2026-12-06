// Court grouping rules, evaluated top to bottom (first match wins). Data only.
export default {
  groups: [
    { id: 'scotus', label: 'Supreme Court' },
    { id: 'appeals', label: 'Courts of Appeals' },
    { id: 'district', label: 'District Courts' },
    { id: 'other', label: 'Other courts' },
  ],
  fallbackGroup: 'other',
  unknownLabel: 'Court not recorded',
  // exact raw court string -> { id, label, groupId, order }
  overrides: {},
  rules: [
    { pattern: '^U\\.S\\. Supreme Court$', id: 'scotus', label: 'Supreme Court', groupId: 'scotus', order: 0 },
    { pattern: '^U\\.S\\. Court of Appeals for the (\\d+)(?:st|nd|rd|th) Circuit', id: 'ca$1', label: '{1|ordinal} Circuit', groupId: 'appeals', order: { fromGroup: 1 } },
    { pattern: '^U\\.S\\. Court of Appeals for the (D\\.C\\.|Federal) Circuit', id: 'ca-$1', slug: true, label: '$1 Circuit', groupId: 'appeals', order: 90 },
    { pattern: '^U\\.S\\. District Court for the (Northern|Southern|Eastern|Western|Central|Middle) District of ([^(]+?)\\s*(\\(.*\\))?$', id: 'd-$1-$2', slug: true, label: '$1 District of $2', groupId: 'district', order: 0 },
  ],
};
