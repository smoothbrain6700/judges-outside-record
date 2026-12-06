// One frozen object composed from the config files.
import fields from './fields.config.js';
import courts from './courts.config.js';
import confidence from './confidence.config.js';
import flags from './flags.config.js';
import facets from './facets.config.js';
import content from './content.config.js';
import party from './party.config.js';

const deepFreeze = (o) => {
  Object.values(o).forEach((v) => { if (v && typeof v === 'object') deepFreeze(v); });
  return Object.freeze(o);
};

export default deepFreeze({
  fields,
  courts,
  confidence,
  flags,
  facets,
  content,
  party,
  judge: { suffixes: ['Jr.', 'Sr.', 'II', 'III', 'IV'], overrides: {} },
  files: { entries: 'data/judges_outside_record.json', sources: 'data/judges_outside_record_sources.json', appointments: 'data/appointments.json' },
  repoUrl: 'https://github.com/smoothbrain6700/judges-outside-record',
});
