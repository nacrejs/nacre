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

  // ---- The 12 added system colors ----
  /** @type {UIColor[]} */
  const added = [
    UIColor.systemGray2Color,
    UIColor.systemGray3Color,
    UIColor.systemGray4Color,
    UIColor.systemGray5Color,
    UIColor.systemGray6Color,
    UIColor.systemFillColor,
    UIColor.secondarySystemFillColor,
    UIColor.tertiarySystemFillColor,
    UIColor.quaternarySystemFillColor,
    UIColor.systemGroupedBackgroundColor,
    UIColor.secondarySystemGroupedBackgroundColor,
    UIColor.tertiarySystemGroupedBackgroundColor,
  ];
  for (const constant of added) {
    assert('系统颜色常量是 UIColor', constant instanceof UIColor, true);
    box.backgroundColor = constant;
    assert('写入后读回 UIColor', box.backgroundColor instanceof UIColor, true);
  }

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
