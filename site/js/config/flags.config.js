// Flag rules. `field` is a normalized entry property. Data only.
export default {
  rules: [
    { id: 'amicus', label: 'Amicus-based fact', icon: '⚑', field: 'notes', pattern: '\\bamic(us|i)\\b', flags: 'i', className: 'flag--amicus', description: 'The notes mention a fact that came from an amicus brief.' },
    { id: 'uncertain', label: 'Uncertain', icon: '?', field: 'confidenceLevel', equals: 'uncertain', className: 'flag--uncertain', description: 'Confidence is marked uncertain.' },
  ],
};
