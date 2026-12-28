// macOS app icon helpers (icon.icon or 1024x1024 icon.png), used by lib/macos.js.
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, copyDir, pngSize } = require('./common.js');

const ICON_NAME = 'AppIcon';
const ICON_SIZE = 1024;
const CATALOG = 'Assets.xcassets';

function findIcon(projectDir) {
  const names = fs.readdirSync(projectDir);

  if (names.includes('icon.icon')) {
    const from = path.join(projectDir, 'icon.icon');
    const usage = 'It must be an icon saved by Icon Composer: a directory containing icon.json';
    if (!fs.statSync(from).isDirectory()) {
      fail('icon.icon is not a directory. ' + usage);
    }
    if (!fs.readdirSync(from).includes('icon.json')) {
      fail('icon.icon has no icon.json. ' + usage);
    }
    return { kind: 'composer', from };
  }

  if (names.includes('icon.png')) {
    const from = path.join(projectDir, 'icon.png');
    const usage = 'The app icon must be a ' + ICON_SIZE + '×' + ICON_SIZE + ' PNG';
    if (fs.statSync(from).isDirectory()) fail('icon.png is a directory. ' + usage);
    const size = pngSize(from);
    if (size === null) fail('icon.png is not a PNG file (bad file signature). ' + usage);
    if (size.width !== ICON_SIZE || size.height !== ICON_SIZE) {
      fail('icon.png is ' + size.width + '×' + size.height + '. ' + usage);
    }
    return { kind: 'png', from };
  }

  return null;
}

function writeIcon(icon, appDir) {
  if (icon === null) return;
  if (icon.kind === 'composer') {
    copyDir(icon.from, path.join(appDir, ICON_NAME + '.icon'));
    return;
  }
  const catalog = path.join(appDir, CATALOG);
  if (!fs.existsSync(catalog)) {
    fs.mkdirSync(catalog, { recursive: true });
    fs.writeFileSync(path.join(catalog, 'Contents.json'),
                     JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2) + '\n');
  }
  const set = path.join(catalog, ICON_NAME + '.appiconset');
  fs.mkdirSync(set, { recursive: true });
  fs.writeFileSync(path.join(set, 'Contents.json'), JSON.stringify({
    images: [{ filename: 'icon.png', idiom: 'mac', scale: '2x', size: '512x512' }],
    info: { author: 'xcode', version: 1 },
  }, null, 2) + '\n');
  fs.copyFileSync(icon.from, path.join(set, 'icon.png'));
}

module.exports = { ICON_NAME, findIcon, writeIcon };
