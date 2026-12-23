import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// Multi-line input: UITextView, its NSTextContainer, and the NSRange struct that represents
// a selection.
//
// All expected values here were measured beforehand with a native probe on an iPhone Air simulator
// (iOS 27.2). The probe has two setups, and each case below says which one it used:
//   "no window"   just create a UITextView, not in any window
//   "in window"   put into a UIWindow (the probe has no UIApplication)
//
// Measured results that go against intuition:
//   - Setting text from code does not post the "text changed" notification; insertText /
//     deleteBackward do, even insertText('')
//   - With isEditable false, insertText / deleteBackward still change the text
//   - Turning off isSelectable also turns off isEditable; turning on isEditable also turns
//     on isSelectable
//   - An out-of-range selectedRange does not throw: a location past the end stops at the end, a
//     length past the end becomes 0
//   - After setting text the caret is at the end
//   - With scrolling turned off it has an intrinsic size; in a window, positioned with constraints,
//     its height follows the text

/**
 * @param {string} label
 * @param {() => void} fn
 * @param {string} needle a fragment the error message should contain
 */
function throws(label, fn, needle) {
  try {
    fn();
    console.log('  ✗ ' + label + ' = 没抛（期望抛 ' + needle + '）');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const passed = err instanceof TypeError && message.includes(needle);
    console.log((passed ? '  ✓ ' : '  ✗ ') + label + ' = ' + message +
                (passed ? '' : '（期望 TypeError，信息里有 ' + needle + '）'));
  }
}

// If a group of assertions throws partway through (say the class is not bound yet), only that group
// is lost; the ones after it are unaffected
/**
 * @param {string} name
 * @param {() => void} fn
 */
function group(name, fn) {
  try {
    fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log('  ✗ ' + name + ' 这一组中断了 = ' + message + '（期望跑完）');
  }
}

// Wait for a condition, checking every 100 ms. If time runs out, call missed: the caller decides
// whether that is a failure (the event was triggered by us and should arrive) or unverified
// (depends on when the window settles)
/**
 * @param {() => boolean} ready
 * @param {() => void} then
 * @param {() => void} missed
 * @param {number} [limitMs]
 */
function waitUntil(ready, then, missed, limitMs = 6000) {
  const deadline = Date.now() + limitMs;
  const tick = () => {
    if (ready()) { then(); return; }
    if (Date.now() >= deadline) { missed(); return; }
    setTimeout(tick, 100);
  };
  setTimeout(tick, 0);
}

/** @param {NSRange} r */
const show = (r) => '(' + r.location + ', ' + r.length + ')';

/** @param {import("../main.js").StepContext} ctx */
export function stepTextView(ctx) {
  // This step needs focus (only one first responder at a time): it returns the moment that part
  // finishes as a Promise, and the steps after it wait for it (see main.js). When it did not hand
  // this over, later steps that had taken focus had it stolen by this one
  /** @type {() => void} */
  let focusDone = () => {};
  /** @type {Promise<void>} */
  const focusFinished = new Promise((resolve) => { focusDone = resolve; });
  const { assert } = ctx;
  const host = ctx.section('多行输入：UITextView（点上面那块打字；下面那块跟着内容长高）', 250);
  console.log('--- UITextView ---');

  // =====================================================================
  group('默认值', () => {
    const tv = new UITextView();
    assert('是 UIScrollView 的子类', tv instanceof UIScrollView, true);
    assert('也是 UIView', tv instanceof UIView, true);
    assert('不是控件', tv instanceof UIControl, false);
    assert('默认文字是空串不是 null', tv.text, '');
    assert('默认 hasText 为假', tv.hasText, false);
    assert('默认字体是 null', tv.font, null);
    assert('默认文字颜色是 labelColor', tv.textColor === UIColor.labelColor, true);
    assert('默认对齐 natural', tv.textAlignment, 'natural');
    assert('默认内边距是上下各 8',
           String(tv.textContainerInset), 'UIEdgeInsets(8, 0, 8, 0)');
    assert('内边距读出来是 UIEdgeInsets', tv.textContainerInset instanceof UIEdgeInsets, true);
    assert('默认可编辑', tv.isEditable, true);
    assert('默认可选中', tv.isSelectable, true);
    assert('默认可滚动（继承来的）', tv.isScrollEnabled, true);
    assert('默认选区 (0, 0)', show(tv.selectedRange), '(0, 0)');
    assert('选区读出来是 NSRange', tv.selectedRange instanceof NSRange, true);
    assert('默认底色 systemBackgroundColor',
           tv.backgroundColor === UIColor.systemBackgroundColor, true);
    assert('默认 frame 宽 0', tv.frame.width, 0);
    assert('默认 frame 高 0', tv.frame.height, 0);
    assert('还没上屏时不是 first responder', tv.isFirstResponder, false);
    // Keyboard group
    assert('默认键盘', tv.keyboardType, 'default');
    assert('默认回车键', tv.returnKeyType, 'default');
    assert('默认键盘外观', tv.keyboardAppearance, 'default');
    assert('默认回车键不自动变灰', tv.enablesReturnKeyAutomatically, false);
    assert('默认不遮点', tv.isSecureTextEntry, false);
    assert('默认句首大写', tv.autocapitalizationType, 'sentences');
    assert('默认自动纠错', tv.autocorrectionType, 'default');
    assert('默认拼写检查', tv.spellCheckingType, 'default');
    assert('默认没配内容类型', tv.textContentType, null);
    assert('默认拖动时不收键盘', tv.keyboardDismissMode, 'none');
  });

  // =====================================================================
  group('内容：text / hasText', () => {
    const tv = new UITextView();
    tv.text = '第一行\n第二行';
    assert('文字写得进去，换行留着', tv.text, '第一行\n第二行');
    assert('有内容时 hasText 为真', tv.hasText, true);
    // Measured: after setting text the caret is at the end
    assert('写 text 之后光标在末尾', show(tv.selectedRange), '(7, 0)');
    // Non-nullable string: null and undefined give the empty string
    // @ts-expect-error typed as string
    tv.text = null;
    assert('写 null 得到空串', tv.text, '');
    tv.text = 'x';
    // @ts-expect-error typed as string
    tv.text = undefined;
    assert('写 undefined 得到空串', tv.text, '');
    assert('清空之后 hasText 为假', tv.hasText, false);
    // @ts-expect-error typed as string
    tv.text = 5;
    assert('写数字按 String() 转', tv.text, '5');
    throws('hasText 只读',
           // @ts-expect-error read-only
           () => { tv.hasText = true; }, 'hasText');
  });

  group('内容：insertText / deleteBackward', () => {
    const tv = new UITextView();
    tv.text = 'hello';
    tv.insertText(' world');
    assert('insertText 插在光标处（写 text 之后光标在末尾）', tv.text, 'hello world');
    assert('插完光标在插入的内容后面', show(tv.selectedRange), '(11, 0)');
    tv.selectedRange = new NSRange(0, 0);
    tv.insertText('>');
    assert('光标挪到开头再插', tv.text, '>hello world');
    tv.deleteBackward();
    assert('deleteBackward 删光标前面那一个', tv.text, 'hello world');
    tv.deleteBackward();
    assert('光标在开头时 deleteBackward 什么都不删', tv.text, 'hello world');
    tv.selectedRange = new NSRange(0, 5);
    tv.insertText('HEY');
    assert('有选区时 insertText 换掉选中的', tv.text, 'HEY world');
    assert('换完选区收成光标', show(tv.selectedRange), '(3, 0)');
    tv.selectedRange = new NSRange(1, 2);
    tv.deleteBackward();
    assert('有选区时 deleteBackward 删掉选中的', tv.text, 'H world');
    // @ts-expect-error typed as string
    tv.insertText(7);
    assert('insertText 的参数按 String() 转', tv.text, 'H7 world');
    // @ts-expect-error typed as string
    tv.insertText(null);
    assert('insertText(null) 插的是空串', tv.text, 'H7 world');
  });

  // =====================================================================
  group('外观：font / textColor / textAlignment / textContainerInset', () => {
    const tv = new UITextView();
    const font = UIFont.systemFontOfSize(17);
    tv.font = font;
    assert('字体写得进去，读回来是同一个对象', tv.font === font, true);
    tv.font = null;
    assert('字体能写回 null', tv.font, null);
    throws('字体给字符串被拒',
           // @ts-expect-error expects a UIFont
           () => { tv.font = 'Helvetica'; }, 'font');
    throws('字体给别的原生对象被拒',
           // @ts-expect-error expects a UIFont
           () => { tv.font = UIColor.redColor; }, 'UIFont');
    assert('写错之后字体没被动过', tv.font, null);

    tv.textColor = UIColor.darkGrayColor;
    assert('文字颜色读回 UIColor', tv.textColor === UIColor.darkGrayColor, true);
    let colorStringRejected = false;
    try {
      // @ts-expect-error color string is rejected in 0.1.0
      tv.textColor = '#333333';
    } catch (e) {
      colorStringRejected = e instanceof TypeError;
    }
    assert('textColor 传字符串抛 TypeError', colorStringRejected, true);
    assert('传错之后文字颜色没被动过', tv.textColor === UIColor.darkGrayColor, true);
    tv.textColor = null;
    assert('文字颜色能写成 null', tv.textColor, null);

    tv.textAlignment = 'center';
    assert('对齐写得进去', tv.textAlignment, 'center');
    assert('对齐写错：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such value
      tv.textAlignment = 'middle';
    }, () => tv.textAlignment), ENUM_IGNORED);

    tv.textContainerInset = new UIEdgeInsets(1, 2, 3, 4);
    assert('内边距写得进去', String(tv.textContainerInset), 'UIEdgeInsets(1, 2, 3, 4)');
    tv.textContainerInset = { top: 12, left: 8, bottom: 12, right: 8 };
    assert('内边距也收普通对象', String(tv.textContainerInset), 'UIEdgeInsets(12, 8, 12, 8)');
    throws('内边距缺字段被拒',
           // @ts-expect-error missing right
           () => { tv.textContainerInset = { top: 1, left: 2, bottom: 3 }; }, 'right');
  });

  // =====================================================================
  group('textContainer', () => {
    const tv = new UITextView();
    const box = tv.textContainer;
    assert('textContainer 是 NSTextContainer', box instanceof NSTextContainer, true);
    assert('它是 NSObject，不是视图', box instanceof NSObject && !(box instanceof UIView), true);
    assert('读两次是同一个对象', tv.textContainer === box, true);
    throws('textContainer 只读',
           // @ts-expect-error read-only
           () => { tv.textContainer = box; }, 'textContainer');
    throws('NSTextContainer 不能 new',
           // @ts-expect-error the constructor is not public
           () => new NSTextContainer(), 'Illegal constructor');

    assert('默认左右各缩进 5 pt', box.lineFragmentPadding, 5);
    box.lineFragmentPadding = 0;
    assert('lineFragmentPadding 写得进去', box.lineFragmentPadding, 0);
    // @ts-expect-error typed as number
    box.lineFragmentPadding = '2.5';
    assert('像数的字符串按数转', box.lineFragmentPadding, 2.5);
    throws('lineFragmentPadding 给不出有限数被拒',
           () => { box.lineFragmentPadding = NaN; }, 'finite number');
    box.lineFragmentPadding = 5;

    assert('默认不限行数', box.maximumNumberOfLines, 0);
    box.maximumNumberOfLines = 2;
    assert('maximumNumberOfLines 写得进去', box.maximumNumberOfLines, 2);
    box.maximumNumberOfLines = 3.9;
    assert('小数向零取整', box.maximumNumberOfLines, 3);
    throws('负的行数被拒',
           () => { box.maximumNumberOfLines = -1; }, 'non-negative');
    throws('行数给 undefined 被拒',
           // @ts-expect-error typed as number
           () => { box.maximumNumberOfLines = undefined; }, 'finite number');
    assert('写错之后行数没被动过', box.maximumNumberOfLines, 3);

    assert('默认按词折行', box.lineBreakMode, 'byWordWrapping');
    box.lineBreakMode = 'byTruncatingTail';
    assert('lineBreakMode 写得进去', box.lineBreakMode, 'byTruncatingTail');
    assert('lineBreakMode 写错：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such value
      box.lineBreakMode = 'ellipsis';
    }, () => box.lineBreakMode), ENUM_IGNORED);

    // The line limit really takes effect: with the same six lines of text, the height it wants
    // shrinks once limited to two lines. Measured with no window: 138 unlimited, 56.67 with
    // two lines
    const sized = new UITextView();
    sized.font = UIFont.systemFontOfSize(17);
    sized.text = 'one\ntwo\nthree\nfour\nfive\nsix';
    const all = sized.sizeThatFits(new CGSize(200, 10000)).height;
    sized.textContainer.maximumNumberOfLines = 2;
    const two = sized.sizeThatFits(new CGSize(200, 10000)).height;
    assert('六行字不限行数时想要的高度（17 pt 的字）', Math.round(all), 138);
    assert('限两行之后想要的高度变小', two < all, true);
  });

  // =====================================================================
  group('行为：isEditable / isSelectable', () => {
    const tv = new UITextView();
    tv.text = '0123456789';
    tv.selectedRange = new NSRange(4, 0);
    tv.isEditable = false;
    assert('isEditable 写得进去', tv.isEditable, false);
    assert('只关编辑，选中还开着', tv.isSelectable, true);
    // Measured: isEditable controls whether the user can edit; code can still change the text
    tv.insertText('Z');
    assert('isEditable 为假时 insertText 照样改得动', tv.text, '0123Z456789');
    tv.deleteBackward();
    assert('deleteBackward 也是', tv.text, '0123456789');

    tv.isEditable = true;
    tv.isSelectable = false;
    assert('isSelectable 写得进去', tv.isSelectable, false);
    // Measured: the system changes these along with it
    assert('关掉选中会连带关掉编辑', tv.isEditable, false);
    tv.isSelectable = true;
    assert('再打开选中，编辑不会自己回来', tv.isEditable, false);
    tv.isSelectable = false;
    tv.isEditable = true;
    assert('打开编辑会连带打开选中', tv.isSelectable, true);
    // Booleans are converted per Web IDL
    // @ts-expect-error typed as boolean
    tv.isEditable = 0;
    assert('isEditable = 0 是 false', tv.isEditable, false);
    // @ts-expect-error typed as boolean
    tv.isEditable = 'false';
    assert("isEditable = 'false' 是 true（非空字符串）", tv.isEditable, true);
  });

  // =====================================================================
  group('NSRange 结构体', () => {
    const r = new NSRange(1, 2);
    assert('location', r.location, 1);
    assert('length', r.length, 2);
    assert('toString', String(r), 'NSRange(1, 2)');
    assert('过 JSON 是两个字段', JSON.stringify(r), '{"location":1,"length":2}');
    throws('字段只读：写 location 抛',
           // @ts-expect-error read-only
           () => { r.location = 5; }, 'read-only');
    throws('字段只读：写 length 抛',
           // @ts-expect-error read-only
           () => { r.length = 5; }, 'read-only');
    throws('不能往上加字段',
           () => { /** @type {any} */ (r).extra = 1; }, 'extra');
    assert('写不进去，值没变', show(r), '(1, 2)');
    // @ts-expect-error both arguments are required by the type
    assert('不给参数是 (0, 0)', show(new NSRange()), '(0, 0)');
    assert('小数向零取整', show(new NSRange(1.9, 2.2)), '(1, 2)');
    // @ts-expect-error typed as number
    assert('像数的字符串按数转', show(new NSRange('3', '4')), '(3, 4)');
    throws('负的 location 被拒', () => new NSRange(-1, 0), 'non-negative');
    throws('负的 length 被拒', () => new NSRange(0, -1), 'non-negative');
    throws('转不出有限数被拒',
           // @ts-expect-error typed as number
           () => new NSRange('abc', 0), 'finite number');
  });

  group('选区：selectedRange', () => {
    const tv = new UITextView();
    tv.text = '0123456789';
    tv.selectedRange = new NSRange(3, 4);
    assert('选区写得进去', show(tv.selectedRange), '(3, 4)');
    tv.selectedRange = { location: 1, length: 2 };
    assert('也收普通对象', show(tv.selectedRange), '(1, 2)');
    // @ts-expect-error typed as number
    tv.selectedRange = { location: '2.7', length: 1.2 };
    assert('字段按整数转（向零取整）', show(tv.selectedRange), '(2, 1)');
    // Measured (no window): out of range does not throw. A location past the end stops at the end,
    // a length past the end becomes 0
    tv.selectedRange = new NSRange(100, 5);
    assert('位置越界：停在末尾', show(tv.selectedRange), '(10, 0)');
    tv.selectedRange = new NSRange(2, 100);
    assert('长度越界：位置留着，长度变成 0', show(tv.selectedRange), '(2, 0)');
    // The native range is two unsigned 64-bit numbers; when location plus length overflows, UIKit
    // throws an exception (in the probe the process just died). The runtime clamps each number to
    // below 2^53 so it cannot overflow
    tv.selectedRange = { location: 8, length: 2 ** 64 };
    assert('大到溢出的长度不崩', tv.selectedRange.location, 8);
    tv.selectedRange = { location: 1e300, length: 0 };
    assert('大到溢出的位置不崩，停在末尾', show(tv.selectedRange), '(10, 0)');

    throws('缺字段被拒',
           // @ts-expect-error missing length
           () => { tv.selectedRange = { location: 1 }; }, 'length');
    throws('不是对象被拒',
           // @ts-expect-error expects an NSRange
           () => { tv.selectedRange = 3; }, 'selectedRange');
    throws('null 被拒',
           // @ts-expect-error expects an NSRange
           () => { tv.selectedRange = null; }, 'selectedRange');
    throws('负的 location 被拒',
           () => { tv.selectedRange = { location: -1, length: 0 }; }, 'non-negative');
    throws('负的 length 被拒',
           () => { tv.selectedRange = { location: 0, length: -2 }; }, 'non-negative');
    assert('写错之后选区没被动过', show(tv.selectedRange), '(10, 0)');

    // Units are UTF-16 code units, the same as JS string indices: an emoji takes two
    tv.text = 'a😀b';
    assert('一个表情在 JS 里长度是 2', tv.text.length, 4);
    tv.selectedRange = new NSRange(1, 2);
    const sel = tv.selectedRange;
    assert('(1, 2) 正好盖住那个表情',
           tv.text.slice(sel.location, sel.location + sel.length), '😀');
    tv.insertText('!');
    assert('换掉之后', tv.text, 'a!b');
  });

  group('选区：scrollRangeToVisible', () => {
    // Measured with no window: with a 200×60 frame and 40 lines of text, after scrolling to the end
    // contentOffset.y goes from 0 to 788
    const tv = new UITextView();
    tv.frame = new CGRect(0, 0, 200, 60);
    tv.font = UIFont.systemFontOfSize(17);
    let lines = '';
    for (let i = 0; i < 40; i++) lines += 'line ' + i + '\n';
    tv.text = lines;
    tv.layoutIfNeeded();
    assert('一开始在顶上', tv.contentOffset.y, 0);
    tv.scrollRangeToVisible(new NSRange(tv.text.length - 5, 5));
    tv.layoutIfNeeded();
    assert('滚到末尾那一段之后往下走了', tv.contentOffset.y > 100, true);
    tv.scrollRangeToVisible({ location: 0, length: 0 });
    tv.layoutIfNeeded();
    console.log('  · 再滚回开头，contentOffset.y = ' + tv.contentOffset.y +
                '（探针里量到它不往回走，这一条只打印）');
    // Measured: out of range does not throw and does not move
    const before = tv.contentOffset.y;
    tv.scrollRangeToVisible(new NSRange(100000, 5));
    assert('范围越界不抛，位置不动', tv.contentOffset.y, before);
    throws('不给参数被拒',
           // @ts-expect-error missing argument
           () => tv.scrollRangeToVisible(), 'scrollRangeToVisible');
    throws('负的 location 被拒',
           () => tv.scrollRangeToVisible({ location: -1, length: 0 }), 'non-negative');
  });

  // =====================================================================
  group('键盘：九个属性', () => {
    const tv = new UITextView();
    tv.keyboardType = 'emailAddress';
    assert('keyboardType', tv.keyboardType, 'emailAddress');
    tv.returnKeyType = 'send';
    assert('returnKeyType', tv.returnKeyType, 'send');
    tv.keyboardAppearance = 'light';
    assert('keyboardAppearance', tv.keyboardAppearance, 'light');
    // In the header Alert = Dark, one value with two names: both can be written, and it reads back
    // as the primary name
    tv.keyboardAppearance = 'dark';
    assert('keyboardAppearance = dark 读回来是 dark', tv.keyboardAppearance, 'dark');
    tv.keyboardAppearance = 'alert';
    assert('alert 是 dark 的别名，读回来是 dark', tv.keyboardAppearance, 'dark');
    tv.enablesReturnKeyAutomatically = true;
    assert('enablesReturnKeyAutomatically', tv.enablesReturnKeyAutomatically, true);
    tv.isSecureTextEntry = true;
    assert('isSecureTextEntry', tv.isSecureTextEntry, true);
    tv.isSecureTextEntry = false;
    tv.autocapitalizationType = 'none';
    assert('autocapitalizationType', tv.autocapitalizationType, 'none');
    tv.autocorrectionType = 'no';
    assert('autocorrectionType', tv.autocorrectionType, 'no');
    tv.spellCheckingType = 'no';
    assert('spellCheckingType', tv.spellCheckingType, 'no');
    tv.textContentType = 'username';
    assert('textContentType', tv.textContentType, 'username');
    tv.textContentType = null;
    assert('textContentType 能清掉', tv.textContentType, null);

    for (const [key, bad] of /** @type {[string, string][]} */ ([
      ['keyboardType', 'numeric'], ['returnKeyType', 'enter'],
      ['keyboardAppearance', 'black'], ['autocapitalizationType', 'all'],
      ['autocorrectionType', 'off'], ['spellCheckingType', 'off'],
      ['textContentType', 'passwd'],
    ])) {
      assert(key + ' 写错：不抛、值不变', enumIgnored(() => {
        /** @type {any} */ (tv)[key] = bad;
      }, () => /** @type {any} */ (tv)[key]), ENUM_IGNORED);
    }
    assert('写错之后原值没被动过', tv.keyboardType, 'emailAddress');
  });

  group('键盘：keyboardDismissMode', () => {
    const tv = new UITextView();
    for (const mode of /** @type {UIScrollViewKeyboardDismissMode[]} */ (
           ['onDrag', 'interactive', 'onDragWithAccessory', 'interactiveWithAccessory',
            'none'])) {
      tv.keyboardDismissMode = mode;
      assert('keyboardDismissMode = ' + mode, tv.keyboardDismissMode, mode);
    }
    assert('keyboardDismissMode 写错：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such value
      tv.keyboardDismissMode = 'drag';
    }, () => tv.keyboardDismissMode), ENUM_IGNORED);
    // This property is defined on UIScrollView; the text view gets it through inheritance. The
    // scroll view's own cases are in scroll.js
    assert('普通的滚动视图上也有 keyboardDismissMode',
           'keyboardDismissMode' in new UIScrollView(), true);
    assert('文本视图上写的，按滚动视图的取值器读是同一个值', (() => {
      tv.keyboardDismissMode = 'interactive';
      const descriptor = Object.getOwnPropertyDescriptor(UIScrollView.prototype,
                                                         'keyboardDismissMode');
      return descriptor && descriptor.get ? descriptor.get.call(tv) : '没有取值器';
    })(), 'interactive');
  });

  // The toolbar above the keyboard. Shaped like the property of the same name on the search bar and
  // the single-line text field; this group was written from reasoning and has not been run on the
  // simulator. The half that happens after the keyboard appears is in input-editing.js
  group('键盘：inputAccessoryView', () => {
    const tv = new UITextView();
    assert('多行输入：默认没有 inputAccessoryView', tv.inputAccessoryView, null);
    const toolbar = new UIToolbar();
    toolbar.items = [UIBarButtonItem.flexibleSpace(), UIBarButtonItem.systemItem('done')];
    tv.inputAccessoryView = toolbar;
    assert('多行输入：inputAccessoryView 写得进去，读回原来的包装',
           tv.inputAccessoryView === toolbar, true);
    throws('多行输入：inputAccessoryView 给别的原生对象被拒',
           // @ts-expect-error expects a view
           () => { tv.inputAccessoryView = UIFont.systemFontOfSize(12); },
           'UITextView.inputAccessoryView needs a UIView or null, got UIFont');
    throws('多行输入：inputAccessoryView 给数字被拒',
           // @ts-expect-error expects a view
           () => { tv.inputAccessoryView = 5; },
           'UITextView.inputAccessoryView needs a UIView or null, got 5');
    assert('多行输入：inputAccessoryView 被拒之后原值没动',
           tv.inputAccessoryView === toolbar, true);
    // One toolbar given to a single-line and a multi-line input: each holds it independently
    const field = new UITextField();
    field.inputAccessoryView = toolbar;
    assert('多行输入：同一个视图可以同时给单行和多行输入框',
           field.inputAccessoryView === toolbar && tv.inputAccessoryView === toolbar, true);
    tv.inputAccessoryView = null;
    assert('多行输入：inputAccessoryView 写 null：去掉', tv.inputAccessoryView, null);
    assert('多行输入：去掉之后，单行输入框的那一个还在', field.inputAccessoryView === toolbar, true);
  });

  // =====================================================================
  // Events. Native events are dispatched on the next turn, so everything below is "trigger → wait
  // for it to arrive → then assert"
  console.log('--- UITextView：事件 ---');

  group('事件：订阅', () => {
    const tv = new UITextView();
    const noop = () => {};
    for (const type of /** @type {const} */ (['focus', 'blur', 'input'])) {
      tv.addEventListener(type, noop);
      tv.removeEventListener(type, noop);
    }
    assert('三个事件名订得上也退得掉', true, true);
    // The scroll view's eight events and the appearance change can be subscribed as usual
    for (const type of /** @type {const} */ (
           ['scroll', 'dragbegin', 'dragend', 'deceleratebegin', 'decelerateend',
            'scrollanimationend', 'scrolltotop', 'adjustedcontentinsetchange',
            'traitchange'])) {
      tv.addEventListener(type, noop);
      tv.removeEventListener(type, noop);
    }
    assert('滚动视图的八个事件和 traitchange 照常订得上', true, true);
    assert('不认识的事件名当自定义事件', customEventWorks(tv, 'not-a-real-event'), '收到一次');
    // The three input controls use one set of names: focus / blur / input. Before the rename
    // the multi-line input called them editingbegin / editingend / textchange; the old names
    // are not kept
    for (const old of ['editing' + 'begin', 'editing' + 'end', 'text' + 'change']) {
      assert('多行输入框：旧的事件名 ' + old + ' 当自定义事件', customEventWorks(tv, old), '收到一次');
    }
    assert('同一个不认识的名字再来一遍，还是当自定义事件', customEventWorks(tv, 'not-a-real-event'), '收到一次');
    throws('@ 开头的名字是运行时保留的', () => tv.addEventListener('@x', noop), 'reserved');
    // This used to use selectionchange as the example of an "unrecognized event name" to see which
    // names the error listed. Unrecognized names have not thrown for a long time, and
    // selectionchange is now a real event; its cases are at the end of this step
  });

  group('事件：input', () => {
    const tv = new UITextView();
    let changes = 0;
    /** @type {unknown} */
    let lastTarget = null;
    let lastType = '';
    /** @param {Event} e */
    const onChange = (e) => { changes++; lastTarget = e.target; lastType = e.type; };
    tv.addEventListener('input', onChange);
    // First set text (should not dispatch), then insertText (should dispatch). Events queue in
    // order, so by the time the insertText one arrives, any earlier one would already have arrived
    tv.text = 'abc';
    tv.insertText('d');
    assert('事件不是同步派发的：刚触发完还是 0', changes, 0);
    waitUntil(() => changes >= 1, () => {
      console.log('--- UITextView：input ---');
      assert('insertText 派发 input，写 text 不派发：一共 1 次', changes, 1);
      assert('event.target 是这个文本视图', lastTarget === tv, true);
      assert('event.type', lastType, 'input');
      assert('这时文字已经是改过的', tv.text, 'abcd');
      tv.deleteBackward();
      waitUntil(() => changes >= 2, () => {
        assert('deleteBackward 也派发 input', changes, 2);
        // Measured: with the caret at the start, deleteBackward deletes nothing and posts no
        // notification; whereas insertText('') inserts nothing yet does post
        tv.selectedRange = new NSRange(0, 0);
        tv.deleteBackward();
        tv.insertText('');
        waitUntil(() => changes >= 3, () => {
          assert("开头的 deleteBackward 不派发，insertText('') 派发：到 3 次", changes, 3);
          tv.removeEventListener('input', onChange);
          tv.insertText('x');
          // Add another, unrelated listener as the signal that "this turn has passed"
          let later = 0;
          tv.addEventListener('input', () => { later++; });
          tv.insertText('y');
          waitUntil(() => later >= 1, () => {
            assert('removeEventListener 之后收不到了', changes, 3);
            console.log('--- UITextView：input 跑完 ---');
          }, () => assert('重新订阅之后的 input', '没等到', '1 次'));
        }, () => assert("insertText('') 的 input", '没等到', '第 3 次'));
      }, () => assert('deleteBackward 的 input', '没等到', '第 2 次'));
    }, () => assert('insertText 的 input', '没等到', '1 次'));
  });

  // Scroll events work as usual: the text view's delegate slot is the same one the scroll view
  // uses, and text events go through notifications, so they do not take it
  group('事件：滚动事件和文字事件互不妨碍', () => {
    const tv = new UITextView();
    tv.frame = new CGRect(0, 0, 200, 60);
    tv.font = UIFont.systemFontOfSize(17);
    let lines = '';
    for (let i = 0; i < 40; i++) lines += 'line ' + i + '\n';
    tv.text = lines;
    tv.layoutIfNeeded();
    let scrolls = 0;
    let changes = 0;
    const onScroll = () => { scrolls++; };
    const onChange = () => { changes++; };
    // Text events subscribed first, scroll events after; both must arrive
    tv.addEventListener('input', onChange);
    tv.addEventListener('scroll', onScroll);
    tv.contentOffset = new CGPoint(0, 40);
    tv.insertText('!');
    waitUntil(() => scrolls >= 1 && changes >= 1, () => {
      console.log('--- UITextView：滚动事件 ---');
      assert('文本视图上收得到 scroll', scrolls >= 1, true);
      assert('同时也收得到 input', changes, 1);
      // Unsubscribe the text events; scroll events are unaffected
      tv.removeEventListener('input', onChange);
      const seen = scrolls;
      tv.contentOffset = new CGPoint(0, 80);
      waitUntil(() => scrolls > seen, () => {
        assert('退掉 input 之后 scroll 还在', scrolls > seen, true);
        // The other way round: unsubscribe the scroll events; text events are unaffected
        tv.removeEventListener('scroll', onScroll);
        tv.addEventListener('input', onChange);
        const quiet = scrolls;
        tv.contentOffset = new CGPoint(0, 120);
        tv.insertText('?');
        waitUntil(() => changes >= 2, () => {
          assert('退掉 scroll 之后 input 还在', changes, 2);
          assert('退掉之后收不到 scroll', scrolls, quiet);
          console.log('--- UITextView：滚动事件跑完 ---');
        }, () => assert('退掉 scroll 之后的 input', '没等到', '第 2 次'));
      }, () => assert('退掉 input 之后的 scroll', '没等到', '又一次'));
    }, () => assert('scroll 和 input',
                    'scroll ' + scrolls + ' 次，input ' + changes + ' 次', '各至少 1 次'));
  });

  // =====================================================================
  // On screen: a scrollable editing area on top, and below it one that does not scroll and grows
  // with its content
  /** @type {UITextView | undefined} */
  let editor;
  /** @type {UITextView | undefined} */
  let grower;
  group('屏幕上', () => {
    const safe = host.safeAreaLayoutGuide;

    const edit = new UITextView();
    edit.translatesAutoresizingMaskIntoConstraints = false;
    edit.font = UIFont.systemFontOfSize(16);
    edit.backgroundColor = UIColor.secondarySystemBackgroundColor;
    edit.layer.cornerRadius = 10;
    edit.textContainerInset = { top: 10, left: 8, bottom: 10, right: 8 };
    // In multi-line input, return inserts a newline; the keyboard is dismissed by dragging
    edit.keyboardDismissMode = 'onDrag';
    edit.text = '多行输入。点这里打字，回车换行；\n内容超过这一块的高度就能滚，\n往下拖一下收键盘。\n第四行\n第五行\n第六行';
    host.addSubview(edit);

    // Placeholder text: UITextView has none of its own, so overlay a UILabel and show/hide it
    // in input
    const grow = new UITextView();
    grow.translatesAutoresizingMaskIntoConstraints = false;
    grow.font = UIFont.systemFontOfSize(17);
    grow.isScrollEnabled = false;
    grow.backgroundColor = UIColor.tertiarySystemBackgroundColor;
    grow.layer.cornerRadius = 10;
    grow.layer.borderWidth = 1;
    grow.layer.borderColor = UIColor.separatorColor;
    grow.text = 'one\ntwo\nthree';
    host.addSubview(grow);

    const placeholder = new UILabel();
    placeholder.translatesAutoresizingMaskIntoConstraints = false;
    placeholder.text = '写点什么…';
    placeholder.font = grow.font;
    placeholder.textColor = UIColor.placeholderTextColor;
    placeholder.isHidden = grow.hasText;
    grow.addSubview(placeholder);
    grow.addEventListener('input', () => { placeholder.isHidden = grow.hasText; });

    NSLayoutConstraint.activateConstraints([
      edit.topAnchor.constraintEqualToAnchor(safe.topAnchor),
      edit.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
      edit.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
      edit.heightAnchor.constraintEqualToConstant(96),
      // No height given: with scrolling off it knows how tall it needs to be
      grow.topAnchor.constraintEqualToAnchor(edit.bottomAnchor, { constant: 12 }),
      grow.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
      grow.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
      // Text starts at padding 8 + line fragment padding 5; align the placeholder with it
      placeholder.topAnchor.constraintEqualToAnchor(grow.topAnchor, { constant: 8 }),
      placeholder.leadingAnchor.constraintEqualToAnchor(grow.leadingAnchor, { constant: 5 }),
    ]);
    host.layoutIfNeeded();

    // Intrinsic size. Measured as the same number with and without a window: three lines of 17 pt
    // text, 3 × 20.33 line height + 8 padding top and bottom = 77
    assert('能滚的那块没有固有大小（-1 表示没有）', edit.intrinsicContentSize.height, -1);
    assert('关掉滚动之后有固有大小：三行 17 pt 的字高 77',
           Math.round(grow.intrinsicContentSize.height), 77);

    // Logs for real touches (never appear in the automated acceptance run)
    edit.addEventListener('focus', () => console.log('  · [UITextView] focus'));
    edit.addEventListener('blur', () => console.log('  · [UITextView] blur'));
    edit.addEventListener('input', () => {
      console.log('  · [UITextView] input，现在 ' + edit.text.length + ' 个码元，选区 ' +
                  show(edit.selectedRange));
    });
    editor = edit;
    grower = grow;
  });

  // ---- Does the height follow the text ----
  // In the probe this depends on the window: with no window, changing the text and laying out again
  // still gives 77; in a window both setting text and insertText follow it (five lines 117.67, six
  // lines 138, empty 36.33). At the moment this step runs its section is not in the window yet and
  // may not have a width (with a section width of 0 this lays out 20 tall, not 77), so anything
  // that looks at frame waits until it is in the window before measuring
  const grow = grower;
  const fixed = editor;
  if (grow !== undefined && fixed !== undefined) {
    waitUntil(() => grow.window !== null, () => {
      console.log('--- UITextView：高度跟着文字 ---');
      host.layoutIfNeeded();
      assert('编辑区的高是约束给的 96', fixed.frame.height, 96);
      assert('没给高度约束，三行字排出来就是 77', Math.round(grow.frame.height), 77);
      grow.text = 'one\ntwo\nthree\nfour\nfive';
      host.layoutIfNeeded();
      assert('写 text 改成五行，高度跟着变成 118', Math.round(grow.frame.height), 118);
      grow.insertText('\nsix');
      host.layoutIfNeeded();
      assert('insertText 加到六行，高度跟着变成 138', Math.round(grow.frame.height), 138);
      grow.text = '';
      host.layoutIfNeeded();
      assert('清空之后剩一行的高度 36', Math.round(grow.frame.height), 36);
      console.log('--- UITextView：高度跟着文字跑完 ---');
    }, () => console.log('  ! 30 秒里区块没进窗口，「高度跟着文字」这一组未验证'), 30000);
  }

  // ---- Focus and blur ----
  // UIKit refuses in the middle of a transition (see the cases recorded in textfield.js), so use
  // "did it succeed this time" as the condition. Once focus is obtained, finish right away and give
  // it back, so the keyboard does not stay on screen.
  //
  // Do not wait for other inputs to be idle: this used to wait, with the condition "none of the
  // inputs in the bottom card is first responder". Measured: that condition did not hold when this
  // step started, and never did; after the bottom input gave up focus, it became first responder
  // again before this step (the timing matches the modal presentation step dismissing its modal
  // page; that was not verified separately). It used to pass because the later search bar step ran
  // at the same time and stole focus. Now steps are queued (see main.js), and when this step starts
  // no other step is using focus, so take it directly
  const edit = editor;
  if (edit !== undefined) {
    let begins = 0;
    let ends = 0;
    edit.addEventListener('focus', () => { begins++; });
    edit.addEventListener('blur', () => { ends++; });
    const unverified = (/** @type {string} */ what) =>
      console.log('  ! 没等到「' + what + '」，聚焦和失焦这一组未验证');

    waitUntil(() => edit.becomeFirstResponder(), () => {
      console.log('--- UITextView：聚焦和失焦 ---');
      assert('成了 first responder', edit.isFirstResponder, true);
      waitUntil(() => begins >= 1, () => {
        assert('聚焦派发 focus', begins, 1);
        const gave = edit.resignFirstResponder();
        assert('resignFirstResponder 返回 true', gave, true);
        assert('交还之后不再是 first responder', edit.isFirstResponder, false);
        waitUntil(() => ends >= 1, () => {
          assert('失焦派发 blur', ends, 1);
          // Wait one more beat to see whether extra ones show up
          setTimeout(() => {
            assert('聚焦和失焦各只派发了一次', begins + ' / ' + ends, '1 / 1');
            console.log('  ✓ 屏幕上：一块灰底的多行输入，点它弹键盘、能打字能换行、往下拖收键盘；' +
                        '下面一块带边框的，打字时跟着内容长高，清空时出现灰色的占位文字（肉眼看）');
            console.log('--- UITextView：以上异步断言跑完 ---');
            // The existing assertions are done and focus still belongs to this step: go on to
            // verify that focus and blur behave normally while selectionchange is subscribed, and
            // hand it over only after that
            selectionWhileEditing(edit, () => begins, () => ends, focusDone);
          }, 300);
        }, () => { assert('blur', '没等到', '1 次'); focusDone(); });
      }, () => { assert('focus', '没等到', '1 次'); focusDone(); });
    }, () => { unverified('拿到 first responder'); focusDone(); }, 30000);
  }

  // ---- Ownership: the text view holds its textContainer and font ----
  // No references are kept on the JS side; after GC, reading back must give the original wrapper.
  // This does not force GC itself (other steps do); it only leaves an unreferenced text view as a
  // control: if it was collected, a full GC has run and the conclusion of this group counts
  group('所有权', () => {
    const kept = new UITextView();
    let controlCollected = false;
    const registry = new FinalizationRegistry(() => { controlCollected = true; });
    (() => {
      /** @type {any} */ (kept.textContainer).probe = '挂在 textContainer 的包装上';
      // The font size 13.5 is not used anywhere else, so no one else holds the wrapper
      const font = UIFont.systemFontOfSize(13.5);
      /** @type {any} */ (font).probe = '挂在字体的包装上';
      kept.font = font;
      registry.register(new UITextView(), 'control');
    })();
    let waited = 0;
    const check = () => {
      // Someone has to hold the registry, or the callbacks never come
      if (registry === null) return;
      if (!controlCollected) {
        waited += 1;
        if (waited < 45) { setTimeout(check, 1000); return; }
        console.log('--- UITextView：持有边 ---');
        console.log('  ! 对照组 45 秒里没被回收，GC 没跑到，这一组未验证');
        return;
      }
      console.log('--- UITextView：持有边 ---');
      assert('对照组（没人持有的文本视图）被回收了', controlCollected, true);
      assert('textContainer：GC 后读回来还是原来那个包装',
             /** @type {any} */ (kept.textContainer).probe, '挂在 textContainer 的包装上');
      assert('字体：GC 后读回来还是原来那个包装',
             /** @type {any} */ (kept.font).probe, '挂在字体的包装上');
      console.log('--- UITextView：持有边跑完 ---');
    };
    setTimeout(check, 8000);
  });

  // =====================================================================
  // The selection change event: selectionchange.
  //
  // The cases were first written from reasoning, without running them. A full acceptance run
  // (iPhone Air, iOS 27.2, Debug) then passed every assertion in this section; the ones marked
  // "Measured" below were confirmed by that run.
  //
  // It goes through the delegate method textViewDidChangeSelection:, and the text view's delegate
  // slot is the same one scroll events use (the core scroll delegate is in it too), so besides the
  // event itself we also watch that scroll events and the three existing text events are unaffected
  group('事件：selectionchange', () => {
    const tv = new UITextView();
    tv.text = '0123456789';
    assert('选区事件：selectionchange 订得上也退得掉', (() => {
      const noop = () => {};
      try {
        tv.addEventListener('selectionchange', noop);
        tv.removeEventListener('selectionchange', noop);
        return '没有抛';
      } catch (err) { return '抛了：' + (err instanceof Error ? err.message : String(err)); }
    })(), '没有抛');

    let changes = 0;
    /** @type {unknown} */
    let lastTarget = null;
    let lastType = '';
    let lastCancelable = true;
    let seen = '';
    /** @param {Event} e */
    const onSelection = (e) => {
      changes++;
      lastTarget = e.target;
      lastType = e.type;
      lastCancelable = e.cancelable;
      seen = show(tv.selectedRange);
    };
    // Subscribe only after the content is in place: selection changes caused by setting text do not
    // get counted
    tv.addEventListener('selectionchange', onSelection);
    tv.selectedRange = new NSRange(2, 3);
    assert('选区事件：事件不是同步派发的：刚写完还是 0', changes, 0);
    // Measured: setting the selection from code, like the user moving the caret, is reported to the
    // delegate; the same goes for a text view that is not in a window and not first responder
    waitUntil(() => changes >= 1, () => {
      console.log('--- UITextView：selectionchange ---');
      assert('选区事件：代码写 selectedRange 派发 selectionchange', changes >= 1, true);
      assert('选区事件：event.target 是这个文本视图', lastTarget === tv, true);
      assert('选区事件：event.type', lastType, 'selectionchange');
      assert('选区事件：不可取消', lastCancelable, false);
      assert('选区事件：监听器里读 selectedRange 就是现在的选区', seen, '(2, 3)');
      // Measured: insertText replaces the selection and moves the caret after it; the selection
      // changes, so it dispatches too
      const before = changes;
      tv.insertText('x');
      waitUntil(() => changes > before, () => {
        assert('选区事件：insertText 挪了光标，也派发', changes > before, true);
        assert('选区事件：这时读到的是挪过之后的光标', seen, '(3, 0)');
        // After unsubscribing nothing arrives. Use input as the marker: it is queued in order with
        // selectionchange on the same queue, so once it arrives, any earlier selectionchange would
        // have too
        tv.removeEventListener('selectionchange', onSelection);
        const quiet = changes;
        let marks = 0;
        tv.addEventListener('input', () => { marks++; });
        tv.selectedRange = new NSRange(0, 1);
        tv.insertText('y');
        waitUntil(() => marks >= 1, () => {
          assert('选区事件：removeEventListener 之后收不到了', changes, quiet);
          console.log('--- UITextView：selectionchange 跑完 ---');
        }, () => assert('选区事件：当标记的 input', '没等到', '1 次'));
      }, () => assert('选区事件：insertText 之后的 selectionchange', '没等到', '又一次'));
    }, () => assert('选区事件：代码写 selectedRange 之后的 selectionchange', '没等到', '至少 1 次'));
  });

  group('事件：selectionchange 和滚动事件、文字事件互不妨碍', () => {
    const tv = new UITextView();
    tv.frame = new CGRect(0, 0, 200, 60);
    tv.font = UIFont.systemFontOfSize(17);
    let lines = '';
    for (let i = 0; i < 40; i++) lines += 'line ' + i + '\n';
    tv.text = lines;
    tv.layoutIfNeeded();
    let scrolls = 0;
    let inputs = 0;
    let selections = 0;
    const onScroll = () => { scrolls++; };
    const onInput = () => { inputs++; };
    const onSelection = () => { selections++; };
    // Scroll events subscribed first (the core scroll delegate takes the delegate slot first),
    // selection events after; all three must arrive
    tv.addEventListener('scroll', onScroll);
    tv.addEventListener('input', onInput);
    tv.addEventListener('selectionchange', onSelection);
    tv.contentOffset = new CGPoint(0, 40);
    tv.selectedRange = new NSRange(1, 1);
    tv.insertText('!');
    waitUntil(() => scrolls >= 1 && inputs >= 1 && selections >= 1, () => {
      console.log('--- UITextView：selectionchange 和别的事件 ---');
      assert('选区事件：三种一起订着：收得到 scroll', scrolls >= 1, true);
      assert('选区事件：三种一起订着：收得到 input', inputs >= 1, true);
      assert('选区事件：三种一起订着：收得到 selectionchange', selections >= 1, true);
      // Unsubscribe the selection event: the scroll delegate is still in the slot, and both scroll
      // and text events still work
      tv.removeEventListener('selectionchange', onSelection);
      const scrolled = scrolls;
      const typed = inputs;
      const quiet = selections;
      tv.contentOffset = new CGPoint(0, 80);
      tv.selectedRange = new NSRange(2, 1);
      tv.insertText('?');
      waitUntil(() => scrolls > scrolled && inputs > typed, () => {
        assert('选区事件：退掉 selectionchange 之后 scroll 还在', scrolls > scrolled, true);
        assert('选区事件：退掉 selectionchange 之后 input 还在', inputs > typed, true);
        assert('选区事件：退掉之后收不到 selectionchange', selections, quiet);
        // The other way round: subscribe the selection event again and unsubscribe the scroll
        // events; only the selection delegate is left in the slot
        tv.addEventListener('selectionchange', onSelection);
        tv.removeEventListener('scroll', onScroll);
        const still = scrolls;
        const typedAgain = inputs;
        const selected = selections;
        tv.contentOffset = new CGPoint(0, 120);
        tv.selectedRange = new NSRange(0, 2);
        tv.insertText('#');
        waitUntil(() => selections > selected && inputs > typedAgain, () => {
          assert('选区事件：退掉 scroll 之后 selectionchange 还在', selections > selected, true);
          assert('选区事件：退掉 scroll 之后 input 还在', inputs > typedAgain, true);
          assert('选区事件：退掉之后收不到 scroll', scrolls, still);
          console.log('--- UITextView：selectionchange 和别的事件跑完 ---');
        }, () => assert('选区事件：退掉 scroll 之后的 selectionchange 和 input',
                        'selectionchange ' + (selections - selected) + ' 次，input ' +
                        (inputs - typedAgain) + ' 次', '各至少 1 次'));
      }, () => assert('选区事件：退掉 selectionchange 之后的 scroll 和 input',
                      'scroll ' + (scrolls - scrolled) + ' 次，input ' + (inputs - typed) + ' 次',
                      '各至少 1 次'));
    }, () => assert('选区事件：scroll、input 和 selectionchange',
                    'scroll ' + scrolls + ' 次，input ' + inputs + ' 次，selectionchange ' +
                    selections + ' 次', '各至少 1 次'));
  });

  // While selectionchange is subscribed (the selection delegate is in the delegate slot), focus and
  // blur are each still dispatched once. Runs right after the existing focus sequence, while focus
  // still belongs to this step
  /**
   * @param {UITextView} view the editing area on screen
   * @param {() => number} begins how many focus events have arrived so far
   * @param {() => number} ends how many blur events have arrived so far
   * @param {() => void} done
   */
  function selectionWhileEditing(view, begins, ends, done) {
    let selections = 0;
    const onSelection = () => { selections++; };
    const finish = () => {
      view.removeEventListener('selectionchange', onSelection);
      if (view.isFirstResponder) view.resignFirstResponder();
      done();
    };
    const beganBefore = begins();
    const endedBefore = ends();
    view.addEventListener('selectionchange', onSelection);
    waitUntil(() => view.becomeFirstResponder(), () => {
      console.log('--- UITextView：订着 selectionchange 时聚焦和失焦 ---');
      waitUntil(() => begins() > beganBefore, () => {
        assert('选区事件：订着 selectionchange 时聚焦照常派发 focus', begins() - beganBefore, 1);
        const before = selections;
        view.selectedRange = new NSRange(1, 2);
        // Measured: in a window and while editing, setting the selection from code dispatches
        // as well
        waitUntil(() => selections > before, () => {
          assert('选区事件：正在编辑时代码写 selectedRange 派发 selectionchange', selections > before, true);
          assert('选区事件：选区写进去了', show(view.selectedRange), '(1, 2)');
          view.resignFirstResponder();
          waitUntil(() => ends() > endedBefore, () => {
            assert('选区事件：订着 selectionchange 时失焦照常派发 blur', ends() - endedBefore, 1);
            console.log('--- UITextView：订着 selectionchange 时聚焦和失焦跑完 ---');
            finish();
          }, () => { assert('选区事件：订着 selectionchange 时的 blur', '没等到', '1 次'); finish(); });
        }, () => {
          assert('选区事件：正在编辑时代码写 selectedRange 之后的 selectionchange', '没等到', '至少 1 次');
          finish();
        });
      }, () => { assert('选区事件：订着 selectionchange 时的 focus', '没等到', '1 次'); finish(); });
    }, () => {
      console.log('  ! 没等到「再拿到一次 first responder」，订着 selectionchange 时聚焦和失焦这一组未验证');
      finish();
    });
  }

  return focusFinished;
}
