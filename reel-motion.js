const fs = require('fs');
const path = require('path');

const TABLE_FILE = path.join(__dirname, 'public', 'masa.png');

function selectedTable() {
  return fs.existsSync(TABLE_FILE) ? TABLE_FILE : '';
}

function plateArgs(dest) {
  const selected = selectedTable();
  if (selected) {
    return [
      '-y', '-i', selected,
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
      '-frames:v', '1', dest
    ];
  }
  return [
    '-y',
    '-f', 'lavfi', '-i', 'color=c=0x1c1816:s=1080x1920:d=1',
    '-f', 'lavfi', '-i', 'color=c=0x6a4a2e:s=1080x820:d=1',
    '-f', 'lavfi', '-i', 'color=c=0x8d6844:s=1080x24:d=1',
    '-filter_complex', '[0:v][1:v]overlay=0:1100[a];[a][2:v]overlay=0:1076',
    '-frames:v', '1', dest
  ];
}

function openingArgs(plate, photo, dest, duration) {
  const frames = Math.max(8, Math.round(Math.max(0.4, Number(duration) || 1) * 30));
  const filter = [
    '[1:v]scale=780:1120:force_original_aspect_ratio=increase,crop=780:1120[photo]',
    '[0:v][photo]overlay=150:620[comp]',
    `[comp]scale=1300:2312:flags=lanczos,zoompan=fps=30:d=1:s=1080x1920:z='1+0.14*min(1\\,on/${frames})':x='iw/2-(iw/zoom/2)+10*sin(on/8)':y='ih/2-(ih/zoom/2)+6*sin(on/13)',format=yuv420p[v]`
  ].join(';');
  return [
    '-y',
    '-loop', '1', '-framerate', '30', '-i', plate,
    '-loop', '1', '-framerate', '30', '-i', photo,
    '-filter_complex', filter,
    '-map', '[v]',
    '-t', Math.max(0.4, Number(duration) || 1).toFixed(3),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-an', '-movflags', '+faststart', dest
  ];
}

module.exports = { TABLE_FILE, selectedTable, plateArgs, openingArgs };
