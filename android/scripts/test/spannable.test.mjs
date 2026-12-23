import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const partPath = path.join(root, 'android', 'runtime', 'src', 'main', 'builtin', 'parts', '67-spannable.js');

const ENUMS = {
  spanStyle: ['normal', 'bold', 'italic', 'boldItalic'],
  spanFlag: ['exclusiveExclusive', 'exclusiveInclusive', 'inclusiveExclusive', 'inclusiveInclusive'],
};

function loadSpannable() {
  const globals = {
    TextView: class TextView {},
    Typeface: class Typeface {},
  };
  const context = vm.createContext(globals);
  context.globalThis = context;
  const ctx = {
    Event: class Event {},
    EventTarget: class EventTarget {},
    addEventListenerOn() {},
    colorArgument(_where, v) { return String(v); },
    define(target, name, value) {
      Object.defineProperty(target, name, { value, writable: true, enumerable: false, configurable: true });
    },
    describeValue(v) { return v === null ? 'null' : typeof v; },
    dispatchEventOn() {},
    enumArgument(kind, v, where) {
      const s = String(v);
      if (!ENUMS[kind].includes(s)) throw new TypeError(`${where}: invalid ${kind} ${s}`);
      return s;
    },
    nativeCall() { return null; },
    nativeSet() {},
    refineOwnState() {},
    requireInstance(v, Ctor, where) {
      if (!(v instanceof Ctor)) throw new TypeError(`${where}: invalid instance`);
      return v;
    },
    toInteger(v, where) {
      const n = Number(v);
      if (!Number.isFinite(n)) throw new TypeError(`${where}: expected finite number`);
      return Math.trunc(n);
    },
    toNumber(v, where) {
      const n = Number(v);
      if (!Number.isFinite(n)) throw new TypeError(`${where}: expected finite number`);
      return n;
    },
    toText(v) { return String(v); },
  };
  const fn = vm.runInContext(fs.readFileSync(partPath, 'utf8'), context, { filename: partPath });
  fn(ctx);
  return {
    SpannableStringBuilder: context.SpannableStringBuilder,
    UnderlineSpan: context.UnderlineSpan,
  };
}

test('replace() covering exact [start, end) preserves span across all four flags', () => {
  const { SpannableStringBuilder, UnderlineSpan } = loadSpannable();
  for (const flag of ['inclusiveInclusive', 'exclusiveInclusive', 'inclusiveExclusive', 'exclusiveExclusive']) {
    const sameLen = new SpannableStringBuilder('abcd');
    const spSame = new UnderlineSpan();
    sameLen.setSpan(spSame, 1, 3, flag);
    sameLen.replace(1, 3, 'XY');
    assert.equal(sameLen.toString(), 'aXYd');
    assert.deepEqual(
      [sameLen.getSpanStart(spSame), sameLen.getSpanEnd(spSame)],
      [1, 3],
      `${flag} replace(1, 3, 'XY')`,
    );

    const longer = new SpannableStringBuilder('abcd');
    const spLong = new UnderlineSpan();
    longer.setSpan(spLong, 1, 3, flag);
    longer.replace(1, 3, 'XYZ');
    assert.equal(longer.toString(), 'aXYZd');
    assert.deepEqual(
      [longer.getSpanStart(spLong), longer.getSpanEnd(spLong)],
      [1, 4],
      `${flag} replace(1, 3, 'XYZ')`,
    );

    const shorter = new SpannableStringBuilder('abcd');
    const spShort = new UnderlineSpan();
    shorter.setSpan(spShort, 1, 3, flag);
    shorter.replace(1, 3, 'X');
    assert.equal(shorter.toString(), 'aXd');
    assert.deepEqual(
      [shorter.getSpanStart(spShort), shorter.getSpanEnd(spShort)],
      [1, 2],
      `${flag} replace(1, 3, 'X')`,
    );
  }
});

test('delete() collapsing exact [1, 3) only removes exclusiveExclusive', () => {
  const { SpannableStringBuilder, UnderlineSpan } = loadSpannable();

  for (const [flag, expected] of [
    ['inclusiveInclusive', [1, 1]],
    ['exclusiveInclusive', [1, 1]],
    ['inclusiveExclusive', [1, 1]],
    ['exclusiveExclusive', [-1, -1]],
  ]) {
    const b = new SpannableStringBuilder('abcd');
    const sp = new UnderlineSpan();
    b.setSpan(sp, 1, 3, flag);
    b.delete(1, 3);
    assert.equal(b.toString(), 'ad');
    assert.deepEqual([b.getSpanStart(sp), b.getSpanEnd(sp)], expected, `${flag} delete(1, 3)`);
  }
});

test('replace() overlapping and strictly interior spans follow AOSP MARK/POINT rules', () => {
  const { SpannableStringBuilder, UnderlineSpan } = loadSpannable();

  // Strictly inside [1, 3): [1, 2) on replace(1, 3, 'XYZ')
  for (const [flag, expected] of [
    ['inclusiveInclusive', [1, 4]],
    ['exclusiveInclusive', [1, 4]],
    ['inclusiveExclusive', [1, 1]],
    ['exclusiveExclusive', [-1, -1]],
  ]) {
    const b = new SpannableStringBuilder('abcd');
    const sp = new UnderlineSpan();
    b.setSpan(sp, 1, 2, flag);
    b.replace(1, 3, 'XYZ');
    assert.deepEqual([b.getSpanStart(sp), b.getSpanEnd(sp)], expected, `${flag} inside [1,2) on replace(1,3,'XYZ')`);
  }

  // Strictly inside (0, 3): [1, 2) on replace(0, 3, 'XYZ')
  for (const [flag, expected] of [
    ['inclusiveInclusive', [0, 3]],
    ['exclusiveInclusive', [3, 3]],
    ['inclusiveExclusive', [0, 0]],
    ['exclusiveExclusive', [-1, -1]],
  ]) {
    const b = new SpannableStringBuilder('abcd');
    const sp = new UnderlineSpan();
    b.setSpan(sp, 1, 2, flag);
    b.replace(0, 3, 'XYZ');
    assert.deepEqual([b.getSpanStart(sp), b.getSpanEnd(sp)], expected, `${flag} inside [1,2) on replace(0,3,'XYZ')`);
  }

  // Straddling boundaries: left [0, 2), right [2, 4), wrap [0, 4) on replace(1, 3, 'XYZ')
  {
    const b = new SpannableStringBuilder('abcd');
    const left = new UnderlineSpan();
    const right = new UnderlineSpan();
    const wrap = new UnderlineSpan();
    b.setSpan(left, 0, 2, 'exclusiveExclusive');
    b.setSpan(right, 2, 4, 'exclusiveExclusive');
    b.setSpan(wrap, 0, 4, 'exclusiveExclusive');
    b.replace(1, 3, 'XYZ');
    assert.deepEqual([b.getSpanStart(left), b.getSpanEnd(left)], [0, 1], 'left [0,2)');
    assert.deepEqual([b.getSpanStart(right), b.getSpanEnd(right)], [4, 5], 'right [2,4)');
    assert.deepEqual([b.getSpanStart(wrap), b.getSpanEnd(wrap)], [0, 5], 'wrap [0,4)');
  }
});

test('insert() at span start/end respects MARK/POINT flags', () => {
  const { SpannableStringBuilder, UnderlineSpan } = loadSpannable();

  for (const [flag, atStartExpected, atEndExpected] of [
    ['inclusiveInclusive', [1, 5], [1, 5]],
    ['inclusiveExclusive', [1, 5], [1, 3]],
    ['exclusiveInclusive', [3, 5], [1, 5]],
    ['exclusiveExclusive', [3, 5], [1, 3]],
  ]) {
    const bStart = new SpannableStringBuilder('abcd');
    const spStart = new UnderlineSpan();
    bStart.setSpan(spStart, 1, 3, flag);
    bStart.insert(1, 'XY');
    assert.deepEqual(
      [bStart.getSpanStart(spStart), bStart.getSpanEnd(spStart)],
      atStartExpected,
      `${flag} insert(1, 'XY') on [1,3)`,
    );

    const bEnd = new SpannableStringBuilder('abcd');
    const spEnd = new UnderlineSpan();
    bEnd.setSpan(spEnd, 1, 3, flag);
    bEnd.insert(3, 'XY');
    assert.deepEqual(
      [bEnd.getSpanStart(spEnd), bEnd.getSpanEnd(spEnd)],
      atEndExpected,
      `${flag} insert(3, 'XY') on [1,3)`,
    );
  }
});
