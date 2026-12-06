// Appointing-president party map and chart styles. Data only.
// Keys must match the `appointed_by` strings in the entries file.
export default {
  presidents: {
    'Gerald Ford': 'republican',
    'Ronald Reagan': 'republican',
    'George H. W. Bush': 'republican',
    'Bill Clinton': 'democrat',
    'George W. Bush': 'republican',
    'Barack Obama': 'democrat',
    'Donald Trump': 'republican',
    'Joe Biden': 'democrat',
  },
  parties: {
    democrat: { id: 'democrat', label: 'Democratic appointees', leanLabel: 'Left-leaning', colorClass: 'chart-fill--democrat' },
    republican: { id: 'republican', label: 'Republican appointees', leanLabel: 'Right-leaning', colorClass: 'chart-fill--republican' },
    undetermined: { id: 'undetermined', label: 'Party not determined', leanLabel: 'Party not determined', colorClass: 'chart-fill--undetermined' },
  },
  mixedClass: 'chart-fill--mixed',
};
