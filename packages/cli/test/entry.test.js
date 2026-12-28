// "entry" in nacre.config.json: the one JS file the app runs.
//
//   node --test packages/cli/test/
//
// nacre generate copies it, byte for byte, to where the platform's runtime reads it (js.outfile in
// the platform package's manifest). It defaults to main.js in the project root; a project that
// bundles sets it to the bundler's output, such as dist/main.js. The command does not look inside
// the file: what the runtime can't run is reported by the runtime.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, nacre } = require('./support');

const OUTFILE = {
  ios: 'ios/JS/main.js',
  android: 'android/app/src/main/assets/main.js',
  macos: 'macos/JS/main.js',
};

function generate(platform, { config, files } = {}) {
  const dir = makeProject({ platform, config, files });
  const out = nacre(['generate', dir, '--no-xcodegen']);
  const read = (file) => fs.readFileSync(path.join(dir, file), 'utf8');
  return { ...out, dir, read, exists: (file) => fs.existsSync(path.join(dir, file)) };
}

/** Rejected before anything was written */
function assertRejected(out, platform, pattern) {
  assert.equal(out.status, 1, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, pattern);
  assert.equal(out.exists(platform), false, platform + '/ was written despite the error');
}

for (const platform of ['ios', 'android', 'macos']) {
  const other = platform === 'ios' ? 'android' : 'ios';

  test(platform + ': no entry: main.js in the project root is copied to ' + OUTFILE[platform], () => {
    const out = generate(platform, { files: { 'main.js': "console.log('root');\n" } });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.read(OUTFILE[platform]), "console.log('root');\n");
  });

  test(platform + ': "entry": "dist/main.js" is copied instead', () => {
    const out = generate(platform, {
      config: { entry: 'dist/main.js' },
      files: { 'main.js': null, 'dist/main.js': "console.log('bundled');\n" },
    });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.read(OUTFILE[platform]), "console.log('bundled');\n");
  });

  test(platform + ': a path with ./ and a nested directory is accepted', () => {
    const out = generate(platform, {
      config: { entry: './build/js/app.js' },
      files: { 'build/js/app.js': 'void 0;\n' },
    });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.read(OUTFILE[platform]), 'void 0;\n');
  });

  test(platform + ': the file is copied as is, import and export included: the command does not look inside it', () => {
    const text = "import { a } from './a.js';\nexport const b = a;\n// 中文 ✓\n";
    const out = generate(platform, { files: { 'main.js': text } });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.read(OUTFILE[platform]), text);
  });

  test(platform + ': generating again copies the changed file', () => {
    const out = generate(platform);
    assert.equal(out.status, 0, out.stderr);
    fs.writeFileSync(path.join(out.dir, 'main.js'), "console.log('changed');\n");
    const again = nacre(['generate', out.dir, '--no-xcodegen']);
    assert.equal(again.status, 0, again.stderr);
    assert.equal(out.read(OUTFILE[platform]), "console.log('changed');\n");
  });

  test(platform + ': the default main.js is missing: error names it and says how to point elsewhere', () => {
    const out = generate(platform, { files: { 'main.js': null } });
    assertRejected(out, platform, /^nacre: cannot find JS entry main\.js/);
    assert.match(out.stderr, /"entry"/);
  });

  test(platform + ': the entry given is missing: error names it', () => {
    const out = generate(platform, { config: { entry: 'dist/main.js' } });
    assertRejected(out, platform, /^nacre: cannot find JS entry dist\/main\.js/);
  });

  test(platform + ': the entry is a directory: the same error', () => {
    const out = generate(platform, { config: { entry: 'dist' }, files: { 'dist/main.js': '' } });
    assertRejected(out, platform, /^nacre: cannot find JS entry dist/);
  });

  test(platform + ': entry outside the project: error', () => {
    for (const entry of ['../main.js', 'dist/../../main.js', '/tmp/main.js']) {
      const out = generate(platform, { config: { entry } });
      assertRejected(out, platform, /"entry"/);
      assert.match(out.stderr, /inside the project/, entry);
    }
  });

  test(platform + ': entry inside the generated ' + platform + '/: error says where to put it instead', () => {
    const out = generate(platform, { config: { entry: OUTFILE[platform] } });
    assertRejected(out, platform, /"entry"/);
    assert.ok(out.stderr.includes(platform + '/'), out.stderr);
    assert.match(out.stderr, /dist\/main\.js/);
  });

  test(platform + ': entry inside ' + other + '/ is just a directory of the project: accepted', () => {
    const out = generate(platform, { config: { entry: other + '/main.js' }, files: { [other + '/main.js']: '1;\n' } });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.read(OUTFILE[platform]), '1;\n');
  });

  test(platform + ': entry that is not a non-empty string: error', () => {
    for (const entry of ['', 5, null, ['main.js']]) {
      const out = generate(platform, { config: { entry } });
      assertRejected(out, platform, /"entry" in nacre\.config\.json must be/);
    }
  });
}

test('the old js fields are gone from all manifests', () => {
  for (const manifest of ['../../ios/nacre-ios.json', '../../android/nacre-android.json', '../../macos/nacre-macos.json']) {
    const js = JSON.parse(fs.readFileSync(path.join(__dirname, manifest), 'utf8')).js;
    for (const key of ['entry', 'format', 'platform', 'charset', 'minify']) {
      assert.equal(js[key], undefined, manifest + ' still has js.' + key);
    }
    assert.equal(typeof js.outfile, 'string');
    assert.equal(typeof js.assets, 'string');
  }
});
