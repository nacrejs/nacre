// Colors: strings at the upper layer.
//
// The most important rule is the **round-trip guarantee**: any string the getter returns must be
// accepted when assigned back. Next is "valid input comes back as written": no normalizing to rgba.

import { assert } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepColor(ctx) {
  const { assert: _a } = ctx;
  console.log('--- 颜色（纯 UIColor 对象） ---');
  const box = new UIView();

  // ---- Pure UIColor factories and constants ----
  const c = UIColor.colorWithRed(1, { green: 0.2, blue: 0.4, alpha: 0.5 });
  assert('UIColor.colorWithRed 返回 UIColor', c instanceof UIColor, true);
  box.backgroundColor = c;
  assert('UIView.backgroundColor 读回 UIColor', box.backgroundColor instanceof UIColor, true);

  // Semantic colors go through constant singletons
  assert('语义色是同一个常量', UIColor.systemBlueColor === UIColor.systemBlueColor, true);
  box.backgroundColor = UIColor.systemGreenColor;
  assert('写 UIColor.systemGreenColor 读回仍是同一个对象',
         box.backgroundColor === UIColor.systemGreenColor, true);

  // ---- All 51 preset UIColor static properties ----
  /** @type {(keyof typeof UIColor)[]} */
  const presetColors = [
    // Fixed (15)
    'blackColor', 'darkGrayColor', 'lightGrayColor', 'whiteColor', 'grayColor',
    'redColor', 'greenColor', 'blueColor', 'cyanColor', 'yellowColor',
    'magentaColor', 'orangeColor', 'purpleColor', 'brownColor', 'clearColor',
    // System (18)
    'systemRedColor', 'systemGreenColor', 'systemBlueColor', 'systemOrangeColor',
    'systemYellowColor', 'systemPinkColor', 'systemPurpleColor', 'systemTealColor',
    'systemIndigoColor', 'systemBrownColor', 'systemMintColor', 'systemCyanColor',
    'systemGrayColor', 'systemGray2Color', 'systemGray3Color', 'systemGray4Color',
    'systemGray5Color', 'systemGray6Color',
    // Semantic (18)
    'labelColor', 'secondaryLabelColor', 'tertiaryLabelColor', 'quaternaryLabelColor',
    'placeholderTextColor', 'separatorColor', 'opaqueSeparatorColor', 'linkColor',
    'systemBackgroundColor', 'secondarySystemBackgroundColor', 'tertiarySystemBackgroundColor',
    'systemGroupedBackgroundColor', 'secondarySystemGroupedBackgroundColor',
    'tertiarySystemGroupedBackgroundColor', 'systemFillColor', 'secondarySystemFillColor',
    'tertiarySystemFillColor', 'quaternarySystemFillColor',
  ];
  assert('预置 UIColor 静态属性共 51 个', presetColors.length, 51);
  let allAreUIColor = true;
  let allSameSingleton = true;
  let allReadOnly = true;
  let allRoundTrip = true;
  /** @type {string[]} */
  const colorFailures = [];
  for (const name of presetColors) {
    const val = /** @type {UIColor} */ (UIColor[name]);
    if (!(val instanceof UIColor)) {
      allAreUIColor = false;
      colorFailures.push(name + ': not UIColor');
      continue;
    }
    if (UIColor[name] !== val) {
      allSameSingleton = false;
      colorFailures.push(name + ': not singleton');
    }
    let threw = false;
    try {
      /** @type {any} */ (UIColor)[name] = UIColor.clearColor;
    } catch (err) {
      threw = err instanceof TypeError;
    }
    if (!threw) {
      allReadOnly = false;
      colorFailures.push(name + ': writable');
    }
    box.backgroundColor = val;
    if (box.backgroundColor !== val) {
      allRoundTrip = false;
      colorFailures.push(name + ': round-trip mismatch');
    }
  }
  if (colorFailures.length > 0) console.log('  ✗ UIColor 失败详情:', colorFailures.join('; '));
  assert('51 个预置 UIColor 都是 UIColor 实例', allAreUIColor, true);
  assert('51 个预置 UIColor 每次读取都是同一个对象', allSameSingleton, true);
  assert('51 个预置 UIColor 全部只读（赋值抛 TypeError）', allReadOnly, true);
  assert('51 个预置 UIColor 写入 backgroundColor 再读回 === 相等', allRoundTrip, true);

  // ---- Setting to null ----
  box.backgroundColor = null;
  assert('置 null 读回 null', box.backgroundColor, null);

  // ---- Color strings are rejected on migrated native classes (0.1.0) ----
  let strThrew = false;
  try {
    // @ts-expect-error strings are no longer accepted on UIView.backgroundColor
    box.backgroundColor = '#ff0000';
  } catch (err) { strThrew = err instanceof TypeError; }
  assert('UIView.backgroundColor 传字符串抛 TypeError', strThrew, true);

  // ---- CALayer CGColorRef bridges cleanly as UIColor ----
  const plain = new CALayer();
  plain.backgroundColor = UIColor.clearColor;
  assert('CALayer.backgroundColor 写 clearColor 读回 UIColor',
         plain.backgroundColor instanceof UIColor, true);
  plain.borderColor = UIColor.systemBlueColor;
  assert('CALayer.borderColor 写 systemBlueColor 读回 UIColor',
         plain.borderColor instanceof UIColor, true);
  let layerStrThrew = false;
  try {
    // @ts-expect-error strings are no longer accepted on CALayer.borderColor
    plain.borderColor = '#abcdef';
  } catch (err) { layerStrThrew = err instanceof TypeError; }
  assert('CALayer.borderColor 传字符串抛 TypeError', layerStrThrew, true);

  // ---- Migrated controls also enforce pure UIColor (0.1.0) ----
  const label = new UILabel();
  label.textColor = UIColor.labelColor;
  assert('UILabel.textColor 读回 UIColor.labelColor', label.textColor === UIColor.labelColor, true);
  let labelStrThrew = false;
  try {
    // @ts-expect-error strings are no longer accepted on UILabel.textColor
    label.textColor = 'label';
  } catch (err) { labelStrThrew = err instanceof TypeError; }
  assert('UILabel.textColor 传字符串抛 TypeError', labelStrThrew, true);

  // ---- Probe whether these built-ins exist ----
  console.log('  实测：Reflect = ' + typeof Reflect +
              '，Atomics = ' + typeof Atomics +
              '，FinalizationRegistry = ' + typeof FinalizationRegistry +
              '，WeakRef = ' + typeof WeakRef);
}
