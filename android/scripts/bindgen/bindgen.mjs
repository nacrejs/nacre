#!/usr/bin/env node
// Android's bindgen: reads android.jar from the SDK, writes first drafts following the general
// rules for binding classes, and lists gaps. Run during development, not part of the build.
//
//   node android/scripts/bindgen/bindgen.mjs extract
//       android.jar + data/annotations.zip + data/api-versions.xml →
//       android/build/bindgen/android-<version>.json
//   node android/scripts/bindgen/bindgen.mjs report
//       compares with the built-in scripts → android/build/bindgen/report.md: which members each
//       bound class still lacks, and how much the mechanical rules get right
//   node android/scripts/bindgen/bindgen.mjs scaffold <domain> <classes...> [--out <dir>] [--fresh]
//       writes a first draft of a domain in the hand-written format (native domain, built-in
//       script, acceptance tests), plus a checklist for a person
//
// scaffold is "generate once, hand-written from then on": it only writes new files and refuses if a
// file already exists. Classes are given by fully qualified name, or by a simple name that is
// unique in android.jar. For a class already written by hand only its missing members are written;
// --fresh treats it as never written (for comparing with the hand-written one). --out writes to
// another directory without touching the repository.
//
// SDK location: the one under platforms/ in ANDROID_HOME (or ANDROID_SDK_ROOT) that matches
// compileSdk. overrides.json records members decided not to bind (exclude: Java method names listed
// by fully qualified Java class name); report reads it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractAndroid } from './extract.mjs';
import { readSurface } from './surface.mjs';
import { report, reportMarkdown } from './report.mjs';
import { scaffold } from './generate.mjs';
import { generateNative } from './native.mjs';
import { reservedNames } from '../java-names.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(REPO, 'android', 'build', 'bindgen');
const gradle = fs.readFileSync(path.join(REPO, 'android', 'runtime', 'build.gradle.kts'), 'utf8');
const COMPILE_SDK = Number(gradle.match(/compileSdk = (\d+)/)[1]);
const MIN_SDK = Number(gradle.match(/minSdk = (\d+)/)[1]);
const API_FILE = path.join(OUT, `android-${COMPILE_SDK}.json`);

const [command, ...rest] = process.argv.slice(2);
if (command === 'extract') runExtract();
else if (command === 'report') runReport();
else if (command === 'scaffold') runScaffold(rest);
else if (command === 'native') runNative(rest);
else {
  console.error('usage: bindgen.mjs extract | report | scaffold <domain> <class...> [--out <dir>] [--fresh] | native <domain> [class...] [--include=file.json] [--dts-only] [--force]');
  process.exit(2);
}

function platformDir() {
  const home = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!home) { console.error('bindgen: set ANDROID_HOME first'); process.exit(2); }
  const dir = path.join(home, 'platforms');
  const found = fs.existsSync(dir) && fs.readdirSync(dir).find((d) => d === `android-${COMPILE_SDK}` || d.startsWith(`android-${COMPILE_SDK}.`));
  if (!found) { console.error(`bindgen: no android-${COMPILE_SDK} (compileSdk) under ${dir}`); process.exit(2); }
  return path.join(dir, found);
}

function runExtract() {
  const dir = platformDir();
  const started = Date.now();
  const api = extractAndroid({
    jar: fs.readFileSync(path.join(dir, 'android.jar')),
    annotations: fs.readFileSync(path.join(dir, 'data', 'annotations.zip')),
    apiVersions: fs.readFileSync(path.join(dir, 'data', 'api-versions.xml'), 'utf8'),
  });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(API_FILE, JSON.stringify({ sdk: COMPILE_SDK, ...api }, null, 1) + '\n');
  const count = (f) => api.classes.reduce((n, c) => n + f(c), 0);
  console.log(`android-${COMPILE_SDK}: ${api.classes.length} classes (including nested), ${count((c) => c.methods.length)} methods, ` +
              `${count((c) => c.fields.length)} constants, ${((Date.now() - started) / 1000).toFixed(1)} s → ` +
              path.relative(REPO, API_FILE));
}

function loadApi() {
  if (!fs.existsSync(API_FILE)) { console.error('bindgen: no extraction results yet; run extract first'); process.exit(1); }
  return JSON.parse(fs.readFileSync(API_FILE, 'utf8'));
}

function loadSurface() {
  const surface = readSurface(REPO);
  for (const f of surface.failures) {
    console.error(`bindgen: built-in script ${f.part} fails to run in Node (${f.message}); the stubs in surface.mjs need extending`);
  }
  if (surface.failures.length > 0) process.exit(1);
  return surface;
}

function runReport() {
  const api = loadApi();
  const overrides = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'overrides.json'), 'utf8'));
  const r = report(api, loadSurface(), overrides, { minSdk: MIN_SDK });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'report.md'), reportMarkdown(r) + '\n');
  const t = r.totals;
  const handwritten = t.matched + t.onlyHandwritten;
  console.log(`${t.classes} classes: ${handwritten} handwritten members, ${t.matched} of them with the same name from the mechanical rules` +
              (handwritten > 0 ? ` (${(t.matched / handwritten * 100).toFixed(1)}%)` : '') +
              `; ${t.missing} missing, ${t.todo} need review → android/build/bindgen/report.md`);
  if (r.unresolved.length > 0) console.log('not in android.jar (our own, or from AndroidX): ' + r.unresolved.join(', '));
}

function runNative(args) {
  const force = args.includes('--force');
  const dtsOnly = args.includes('--dts-only');
  const flag = (prefix, fallback) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : fallback;
  };
  const includePath = flag('--include=', null);
  const positional = args.filter((a) => !a.startsWith('--'));
  const domain = positional[0];
  const manifestFile = includePath
    ? path.resolve(includePath)
    : (domain ? path.join(REPO, 'android', 'scripts', 'bindgen', 'domains', domain + '.json') : null);
  const manifest = manifestFile && fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : null;
  const api = loadApi();
  const resolveClass = (n) => {
    if (n.includes('.')) return n;
    const found = api.classes.filter((c) => c.simpleName === n && !c.outer);
    if (found.length !== 1) {
      console.error(`bindgen: ${n} ${found.length === 0 ? 'is not in android.jar' : 'is ambiguous: ' + found.map((c) => c.name).join(', ')}; write the full class name`);
      process.exit(1);
    }
    return found[0].name;
  };
  const rawClasses = positional.length > 1 ? positional.slice(1) : (manifest && Array.isArray(manifest.classes) ? manifest.classes : []);
  if (!domain || rawClasses.length === 0) {
    console.error('usage: bindgen.mjs native <domain> [class...] [--include=file.json] [--dts-only] [--force]');
    process.exit(2);
  }
  const classes = rawClasses.map(resolveClass);
  const overrides = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'overrides.json'), 'utf8'));
  const { files, report: genReport } = generateNative({
    api,
    domain,
    classes,
    minSdk: MIN_SDK,
    include: manifest && manifest.include ? manifest.include : null,
    ctor: (manifest && manifest.ctor) || {},
    hostClass: (manifest && manifest.hostClass) || {},
    constants: (manifest && manifest.constants) || {},
    ownership: (manifest && manifest.ownership) || {},
    overrides,
    extraDts: (manifest && manifest.extraDts) || {},
    extraEnums: (manifest && manifest.extraEnums) || [],
    preambleDts: (manifest && manifest.preambleDts) || [],
    imports: (manifest && manifest.imports) || [],
    events: (manifest && manifest.events) || {},
    eventClasses: (manifest && manifest.eventClasses) || {},
    knownTypes: new Set(manifest && Array.isArray(manifest.knownTypes) ? manifest.knownTypes : ['Activity']),
    reserved: new Set(reservedNames(REPO).keys()),
    classNames: (manifest && manifest.classNames) || {},
  });
  const targets = Object.entries(files).filter(([relative]) => !dtsOnly || relative.endsWith('.d.ts'));
  const existing = targets.map(([relative]) => relative).filter((relative) => fs.existsSync(path.join(REPO, relative)));
  if (existing.length > 0 && !force) {
    console.error('These files already exist:\n  ' + existing.join('\n  ') + '\nPass --force to overwrite generated *Gen.cpp / .d.ts files.');
    process.exit(1);
  }
  for (const [relative, text] of targets) {
    fs.mkdirSync(path.dirname(path.join(REPO, relative)), { recursive: true });
    fs.writeFileSync(path.join(REPO, relative), text);
    console.log('wrote  ' + relative);
  }
  for (const entry of genReport) {
    console.log(`\n${entry.class}: ${entry.properties} properties, ${entry.methods} methods, ${entry.constants} constants`);
    for (const s of entry.skipped) console.log(`  skipped: ${s.kind} ${s.name}: ${s.reason}`);
  }
}

function runScaffold(args) {
  const flag = (name) => args.includes(name);
  const outIdx = args.indexOf('--out');
  const outDir = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : REPO;
  const positional = args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1));
  const [domain, ...names] = positional;
  if (!domain || names.length === 0) {
    console.error('usage: bindgen.mjs scaffold <domain> <class...> [--out <dir>] [--fresh]\nexample: bindgen.mjs scaffold clipboard android.content.ClipboardManager');
    process.exit(2);
  }
  const api = loadApi();
  const classes = names.map((n) => {
    if (n.includes('.')) return n;
    const found = api.classes.filter((c) => c.simpleName === n && !c.outer);
    if (found.length !== 1) {
      console.error(`bindgen: ${n} ${found.length === 0 ? 'is not in android.jar' : 'is ambiguous: ' + found.map((c) => c.name).join(', ')}; write the full class name`);
      process.exit(1);
    }
    return found[0].name;
  });
  const surface = flag('--fresh') ? { classes: new Map(), java: new Map() } : loadSurface();
  const partsDir = path.join(REPO, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
  let out;
  try {
    out = scaffold(api, {
      domain, classes, surface, minSdk: MIN_SDK,
      parts: fs.readdirSync(partsDir),
      exists: (p) => fs.existsSync(path.join(outDir, p)),
      reserved: new Set(reservedNames(REPO).keys()),
    });
  } catch (e) {
    console.error('bindgen: ' + e.message);
    process.exit(1);
  }
  for (const [p, text] of Object.entries(out.files)) {
    const file = path.join(outDir, p);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    console.log('wrote ' + path.relative(process.cwd(), file));
  }
  console.log(`${out.todo.length} members not written; what to do next is in ${Object.keys(out.files).find((p) => p.endsWith('.md'))}`);
}
