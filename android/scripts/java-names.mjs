// What a Java class is called when put on the global object. Used by both check-globals.mjs and
// bindgen.
//
// Two rules:
//
// 1. A collision with a reserved name gets an A in front: JS built-ins, Web globals, names our
//    upper layer defines. ImageDecoder -> AImageDecoder
// 2. Classes in different android.* packages with the same simple class name: the deprecated one
//    gives way; if neither is deprecated, the first one bound gets the simple class name, and later
//    ones get the last segment of their package name in front (android.opengl.Matrix ->
//    OpenglMatrix). Once a name is exposed it does not change.
//
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// SAME_SIMPLE_NAME lists all 29 such names in android.jar of android-37: the value is the package
// that takes the simple class name, null means not decided yet. Before binding one of them, write
// down here who takes it (the one bound first); check-globals and bindgen both follow this.

export const SAME_SIMPLE_NAME = {
  // One side is already deprecated: the non-deprecated one takes it
  Camera: 'android.graphics', // android.hardware.Camera deprecated since version 21
  ClipboardManager: 'android.content', // android.text.ClipboardManager deprecated since version 11
  Element: 'android.sax', // android.renderscript.Element deprecated since version 31
  SmsManager: 'android.telephony', // android.telephony.gsm deprecated since version 4
  SmsMessage: 'android.telephony',
  // Neither side deprecated: the first one bound takes it; write it down before binding
  AppInfo: null, // adservices.ondevicepersonalization / health.connect.datatypes
  Capability: null, // content.pm / hardware.camera2.params
  ClearCredentialStateRequest: null, // credentials / service.credentials
  CreateCredentialRequest: null,
  Credential: null, // credentials / net.wifi.hotspot2.pps
  DateFormat: null, // icu.text / text.format
  DeviceId: null, // companion / devicelock
  DisconnectCause: null, // telecom / telephony
  FieldClassification: null, // service.assist.classification / service.autofill
  GetCredentialRequest: null,
  InputMethod: null, // accessibilityservice / view.inputmethod
  Interpolator: null, // graphics / view.animation
  Matrix: 'android.graphics', // graphics / opengl
  MediaController: null, // media.session / widget
  Message: null, // crypto.hpke / os
  NetworkEvent: null, // app.admin / media.metrics
  OperationCanceledException: null, // accounts / os
  PrintJob: null, // print / printservice
  Proxy: null, // net / net.http (both also collide with JS's Proxy, so both need the A)
  ScanResult: null, // bluetooth.le / net.wifi
  ServiceInfo: null, // content.pm / telephony.mbms
  Transformation: null, // service.autofill / view.animation
  UserData: null, // adservices.ondevicepersonalization / service.autofill
  Visibility: null, // opengl / transition
};

// android.view.View -> { pkg: 'android.view', simple: 'View' }; a nested class's simple name is the
// innermost segment
export function splitJavaName(fqn) {
  const parts = fqn.split('.');
  const idx = parts.findIndex((s) => /^[A-Z]/.test(s));
  return { pkg: parts.slice(0, idx).join('.'), simple: parts[parts.length - 1] };
}

const pascal = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The name of a Java class on the JS global object.
 * @param {string} fqn
 * @param {{ reserved: Set<string>, owners?: Record<string, string|null>, duplicates?: Set<string>
 *   }} options reserved: the reserved names; owners: which of the same-named classes takes the
 *   simple class name, defaults to the table above; duplicates: which simple class names have more
 *   than one class, defaults to the keys of owners
 */
export function globalName(fqn, { reserved, owners = SAME_SIMPLE_NAME, duplicates = new Set(Object.keys(owners)) }) {
  const { pkg, simple } = splitJavaName(fqn);
  let name = simple;
  if (duplicates.has(simple)) {
    const owner = owners[simple];
    if (owner === null || owner === undefined) {
      throw new Error(simple + ' is the simple name of more than one android.* class; ' +
                      'decide which package owns it in android/scripts/java-names.mjs first');
    }
    if (owner !== pkg) name = pascal(pkg.slice(pkg.lastIndexOf('.') + 1)) + simple;
  }
  return reserved.has(name) ? 'A' + name : name;
}

// ---- Reserved names ----
//
// JS built-ins and Web globals: globals declared in TypeScript's own lib.es*.d.ts, lib.dom.d.ts and
// lib.webworker.d.ts, as pinned by acceptance/; names our upper layer defines: globals declared in
// packages/types/nacre.d.ts and ios/application.d.ts. Run npm ci in acceptance/ first (TypeScript is
// installed there).

function declaredGlobals(text) {
  const names = new Set();
  const re = /^declare\s+(?:var|let|const|function|class|abstract\s+class)\s+([A-Za-z_$][\w$]*)/gm;
  for (const m of text.matchAll(re)) names.add(m[1]);
  return names;
}

/** @returns {Map<string, string>} name -> where it comes from */
export function reservedNames(root) {
  const tsLib = join(root, 'acceptance', 'node_modules', 'typescript', 'lib');
  if (!existsSync(join(tsLib, 'lib.dom.d.ts'))) {
    throw new Error('lib.dom.d.ts from TypeScript not found; run npm ci in acceptance/ first');
  }
  const reserved = new Map();
  const tsFiles = readdirSync(tsLib).filter((f) => /^lib\.(es|decorators|dom|webworker)[\w.]*\.d\.ts$/.test(f)).sort();
  for (const f of tsFiles) {
    const from = f.startsWith('lib.es') || f.startsWith('lib.decorators') ? 'JS built-in' : 'Web global';
    for (const name of declaredGlobals(readFileSync(join(tsLib, f), 'utf8'))) {
      if (!reserved.has(name)) reserved.set(name, from);
    }
  }
  // The upper layer: the shared part, and iOS's application (the names were reserved before the
  // split and stay reserved)
  for (const file of ['nacre.d.ts', 'ios/application.d.ts']) {
    for (const name of declaredGlobals(readFileSync(join(root, 'packages', 'types', file), 'utf8'))) {
      if (!reserved.has(name)) reserved.set(name, `Nacre global (${file})`);
    }
  }
  return reserved;
}
