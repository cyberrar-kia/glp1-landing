// Writes timeline.json for the audio scripts (functions dropped).
const TL = require('../timeline');
const fs = require('fs'), path = require('path');
fs.writeFileSync(path.join(__dirname, '../audio/timeline.json'), JSON.stringify(TL, (k, v) => typeof v === 'function' ? undefined : v, 1));
console.log('cues', TL.sfx.length);
