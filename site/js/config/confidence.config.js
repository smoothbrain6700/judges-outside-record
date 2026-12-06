// Confidence levels and badge styles. Data only.
export default {
  levels: {
    verified: { label: 'Verified', rank: 1, badgeClass: 'badge--verified', icon: '✓', description: 'The quote and sources were checked against the primary record.' },
    partially_verified: { label: 'Partially verified', rank: 2, badgeClass: 'badge--partial', icon: '◐', description: 'Some parts were checked; others could not be confirmed.' },
    uncertain: { label: 'Uncertain', rank: 3, badgeClass: 'badge--uncertain', icon: '?', description: 'It is unclear whether the judge did the research or the material came from the parties.' },
  },
  fallback: { label: 'Unrated', badgeClass: 'badge--unrated', icon: '–', description: 'No confidence rating recorded.' },
  unknownBadgeClass: 'badge--unrated',
  unknownIcon: '–',
};
