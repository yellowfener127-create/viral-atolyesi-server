'use strict';

/**
 * Yerel Remotion CLI yardımcısı.
 * Kullanım:
 *   node remotion/cli.js check
 *   node remotion/cli.js render <storyboard.json> <output.mp4>
 */

const fs = require('fs');
const path = require('path');
const remotionRenderer = require('../remotion-renderer');

async function main() {
  const cmd = String(process.argv[2] || 'check').toLowerCase();
  if (cmd === 'check') {
    const status = remotionRenderer.checkRemotionAvailability();
    console.log(JSON.stringify(status, null, 2));
    process.exit(status.available ? 0 : 1);
  }
  if (cmd === 'render') {
    const inputJson = process.argv[3];
    const outFile = process.argv[4] || path.join(process.cwd(), 'remotion-out.mp4');
    if (!inputJson || !fs.existsSync(inputJson)) {
      console.error('Kullanım: node remotion/cli.js render <storyboard.json> <output.mp4>');
      process.exit(1);
    }
    const storyboard = JSON.parse(fs.readFileSync(inputJson, 'utf8'));
    const res = await remotionRenderer.renderRemotionStoryboard({
      storyboard,
      dest: path.resolve(outFile)
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }
  console.error('Bilinmeyen komut. Kullanım: check | render');
  process.exit(1);
}

main().catch((err) => {
  console.error(err && err.message ? err.message : err);
  process.exit(1);
});
