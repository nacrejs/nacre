import { customEventWorks } from '../support.js';
// UIPasteboard: strings on the system pasteboard.

/**
 * The panel in the "pasteboard, haptic feedback" section: a vertical stack, to which each step adds
 * a row of buttons.
 * Pasteboard and haptic feedback only show their effect when really tapped, so they get some space
 * of their own.
 *
 * @param {import("../main.js").StepContext} ctx
 * @returns {UIStackView}
 */

export function systemPanel(ctx) {
  // The first panel holds the original three rows (one for the pasteboard, two for haptic
  // feedback), height unchanged. Buttons added by capability packages go into a second panel, which
  // is only created when needed, so it comes later in the flow.
  //
  // Making the first panel tall enough for nine rows was tried; in that run one assertion in the
  // web page step failed, which at the time was blamed on the taller panel pushing the web page
  // section off screen. Later the same assertion failed again with the panel unchanged, and the
  // cause turned out to be competing for the screen with a full-screen modal page (see the
  // stepAppearance line in main.js). So the taller panel wasn't necessarily the cause; splitting
  // into two panels is the approach that stayed
  if (ctx.systemPanel) {
    if (ctx.systemPanel.arrangedSubviews.length < 3) return ctx.systemPanel;
    if (!extraPanel) extraPanel = makePanel(ctx, '能力包（点这些按钮）', 202);
    return extraPanel;
  }
  ctx.systemPanel = makePanel(ctx, '剪贴板、触感反馈（点这些按钮）', 106);
  return ctx.systemPanel;
}

/**
 * The capability packages' panel, created the first time a capability package wants a button
 * @type {UIStackView | null}
 */
let extraPanel = null;

/**
 * Builds a panel: a rounded card whose rows split the height evenly.
 *
 * @param {import("../main.js").StepContext} ctx
 * @param {string} title the section's subtitle
 * @param {number} height the section's height, in pt. About 26 per row, 6 between rows, 8 above and
 *   below
 * @returns {UIStackView}
 */
function makePanel(ctx, title, height) {
  // The panel spans the section's width (16 on each side) instead of a hard-coded width: it used to
  // sit in the top-right corner sized for the iPhone Air, and on an iPhone 14 the rightmost column
  // got cut off
  const host = ctx.section(title, height);
  const card = new UIView();
  card.translatesAutoresizingMaskIntoConstraints = false;
  card.backgroundColor = UIColor.secondarySystemBackgroundColor;
  card.layer.cornerRadius = 10;
  host.addSubview(card);
  const column = new UIStackView();
  column.axis = 'vertical';
  column.distribution = 'fillEqually';
  column.spacing = 6;
  // 8 points of margin all round: the capability from the layout-margins step, first actually used
  // here
  column.isLayoutMarginsRelativeArrangement = true;
  column.directionalLayoutMargins = { top: 8, leading: 8, bottom: 8, trailing: 8 };
  column.translatesAutoresizingMaskIntoConstraints = false;
  card.addSubview(column);
  NSLayoutConstraint.activateConstraints([
    card.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
    card.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor, { constant: -16 }),
    card.topAnchor.constraintEqualToAnchor(host.topAnchor),
    card.bottomAnchor.constraintEqualToAnchor(host.bottomAnchor),
    column.leadingAnchor.constraintEqualToAnchor(card.leadingAnchor),
    column.trailingAnchor.constraintEqualToAnchor(card.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(card.topAnchor),
    column.bottomAnchor.constraintEqualToAnchor(card.bottomAnchor),
  ]);
  return column;
}

/**
 * A row of buttons in the panel.
 *
 * @param {UIStackView} panel
 * @param {Array<[string, () => void]>} items titles and what to do on tap
 */
export function panelRow(panel, items) {
  const row = new UIStackView();
  row.axis = 'horizontal';
  row.distribution = 'fillEqually';
  row.spacing = 6;
  for (const [title, onTap] of items) {
    const button = UIButton.buttonWithType('system');
    button.setTitle(title, { forState: ['normal'] });
    // The color table doesn't have the systemFill group yet, so use a background color for now
    button.backgroundColor = UIColor.systemBackgroundColor;
    button.layer.cornerRadius = 6;
    button.addEventListener('touchupinside', onTap);
    row.addArrangedSubview(button);
  }
  panel.addArrangedSubview(row);
}

/** @param {import("../main.js").StepContext} ctx */
export function stepPasteboard(ctx) {
  const { assert } = ctx;
  // ===== UIPasteboard =====
  //
  // Copying an order number, pasting a verification code. Before this, JS couldn't touch the
  // pasteboard.
  console.log('--- UIPasteboard ---');

  const pasteboard = UIPasteboard.generalPasteboard;
  assert('generalPasteboard 是 UIPasteboard', pasteboard instanceof UIPasteboard, true);
  assert('每次读是同一个包装', UIPasteboard.generalPasteboard === pasteboard, true);
  try {
    // @ts-expect-error the constructor is private
    new UIPasteboard();
    console.log('  ✗ UIPasteboard 居然能 new');
  } catch (err) {
    console.log('  ✓ UIPasteboard 不能 new:', err.message);
  }
  // These two are only queries that don't fetch content, so they don't trigger a system prompt on a
  // real device either
  assert('hasStrings 是布尔', typeof pasteboard.hasStrings, 'boolean');
  assert('changeCount 是数', typeof pasteboard.changeCount, 'number');
  try {
    // @ts-expect-error read-only
    pasteboard.changeCount = 0;
    console.log('  ✗ changeCount 居然能写');
  } catch (err) {
    console.log('  ✓ changeCount 只读:', err instanceof TypeError);
  }
  // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget in
  // browsers)
  assert('剪贴板：不认识的事件名当自定义事件', customEventWorks(pasteboard, 'not-a-real-event'), '收到一次');

  // ---- On screen: two buttons, waiting for real taps ----
  let changes = 0;
  pasteboard.addEventListener('change', () => {
    changes += 1;
    console.log('  ✓ 剪贴板 change 事件（第 ' + changes + ' 次），changeCount = ' +
                pasteboard.changeCount);
  });
  panelRow(systemPanel(ctx), [
    ['复制', () => {
      const text = 'NACRE-' + crypto.randomUUID().slice(0, 8);
      pasteboard.string = text;
      console.log('  ✓ 真实触摸：已复制 ' + text + '，changeCount = ' + pasteboard.changeCount +
                  '（到别的 App 里粘贴看看）');
    }],
    ['粘贴', () => {
      const before = performance.now();
      const text = pasteboard.string;
      const cost = performance.now() - before;
      console.log('  ✓ 真实触摸：读到 ' +
                  (text === null ? 'null' : JSON.stringify(text.slice(0, 40))) +
                  '，hasStrings = ' + pasteboard.hasStrings +
                  '，changeCount = ' + pasteboard.changeCount +
                  '，读这一下用了 ' + cost.toFixed(1) + ' ms');
    }],
  ]);
  console.log('  ✓ 面板里有「复制」「粘贴」两个按钮');

  // ---- Automated read/write assertions: only on the simulator ----
  //
  // Not run on a real device: first, it would wipe what's on the user's pasteboard; second, reading
  // content copied by another App may make the system show a prompt and block launch. Simulator and
  // real device are told apart by facts in Info.plist
  if (application.info.DTPlatformName !== 'iphonesimulator') {
    console.log('  ! 不在模拟器上，自动的读写断言不跑（免得冲掉剪贴板），请用面板里的按钮');
    return;
  }

  const countBefore = pasteboard.changeCount;
  const changesBefore = changes;
  const text = 'nacre 剪贴板 ' + crypto.randomUUID();
  pasteboard.string = text;
  assert('写进去读出来', pasteboard.string, text);
  assert('写了之后 hasStrings', pasteboard.hasStrings, true);
  assert('写了之后 changeCount 变大', pasteboard.changeCount > countBefore, true);

  // Writing a non-string: converted with String()
  // @ts-expect-error the type definition still requires a string; the runtime converts
  pasteboard.string = 42;
  assert('写数字：转成字符串', pasteboard.string, '42');

  // Writing null is passed to UIKit as is. Measured: its effect is clearing, so that's fixed as an
  // assertion
  const countMid = pasteboard.changeCount;
  pasteboard.string = null;
  assert('写 null 之后读到 null', pasteboard.string, null);
  assert('写 null 之后 hasStrings 是 false', pasteboard.hasStrings, false);
  assert('写 null 也算一次变化', pasteboard.changeCount > countMid, true);

  // The change event arrives on the next turn; wait for it, and report unverified if it hasn't come
  // by the deadline
  const deadline = Date.now() + 3000;
  (function wait() {
    if (changes > changesBefore) {
      assert('自己写剪贴板也会收到 change', changes > changesBefore, true);
      return;
    }
    if (Date.now() > deadline) {
      console.log('  ! 3 秒内没等到 change 事件，「自己写也会收到」这一条未验证');
      return;
    }
    setTimeout(wait, 50);
  })();
}
