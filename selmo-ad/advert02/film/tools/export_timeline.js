// Writes ../audio/timeline.json for audio/build.py (functions dropped).
const TL = require('../timeline');
const fs = require('fs'), path = require('path');
fs.writeFileSync(path.join(__dirname, '../../audio/timeline.json'), JSON.stringify(TL, (k, v) => typeof v === 'function' ? undefined : v, 1));
console.log('cues', TL.sfx.length, 'duration', TL.duration);
