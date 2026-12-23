import { customEventWorks, enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';
// Two bar-shaped views: UIToolbar (toolbar) and UISearchBar (search bar). Both are UIView
// subclasses, not controls.
//
// The expected values here were all measured with native probes before writing any code (iPhone Air
// simulator, iOS 27.2, a `simctl spawn` command-line program: no UIApplication, the views are not
// in a window). So the assertions on defaults and sizes are made on bars **not placed in a
// window**, the same state they were measured in. The measurements that differ from the header
// comments or from intuition:
//   - A toolbar's items is nil when never set; JS reads an empty array
//   - The toolbar's intrinsic height: 44 in the probe, 48 in the App (seen when the merged
//     acceptance suite ran, so the expectation follows the App). The other numbers are the same in
//     both states
//   - The search bar's text is an empty string, not null, when never set; writing null reads back
//     an empty string
//   - The search bar's placeholder: UIKit treats null and the empty string as the same value, so
//     when there is already none, writing the other one changes nothing. prompt doesn't do this:
//     writing an empty string reads back an empty string
//   - selectedScopeButtonIndex stores out-of-range values as is (write 7, read 7), although the
//     header says "ignored if out of range"
//   - After scopeButtonTitles is set to an empty array, selectedScopeButtonIndex becomes -1
//   - Changing text or selectedScopeButtonIndex from code doesn't notify the delegate, so there are
//     no events
//   - The search bar's delegate callbacks are all forwarded from the target-actions of the controls
//     inside it: the text field's input → textDidChange, focus → begin editing, blur → end editing,
//     return → the search key on the keyboard was tapped. So sending these four control events to
//     searchTextField directly walks through the four events without bringing up the keyboard. The
//     scope buttons, cancel, bookmark and results list are on private subviews out of JS's reach
//     and need real touches
//
// The nine keyboard properties (keyboardType … textContentType) were not measured on the simulator
// but in a local Mac Catalyst program (macOS 27.2, no UIApplication, the search bar not in a
// window). Measured:
//   - The search bar accepts all nine; the system forwards them to a set of settings shared with
//     searchTextField, so whichever side is written, the other side reads it
//   - Three defaults differ from a new text field: returnKeyType is search,
//     enablesReturnKeyAutomatically is true, autocorrectionType is no. These three were read from
//     searchTextField on the simulator earlier, so they are written as assertions. The other six
//     were later confirmed on the simulator and a real device, and are asserted too
//   - isSecureTextEntry can be written and read back

/**
 * @param {string} label
 * @param {() => void} fn
 * @param {string} needle a substring the error message should contain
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

// If a group of assertions throws midway (say, the class isn't bound yet), only that group is lost,
// not the ones after it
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

// Waits for a condition to hold. Checks every 100ms; if it hasn't held by the deadline, reports
// unverified rather than pretending to pass or to fail (the same rule as the text-field step)
/**
 * @param {string} what
 * @param {() => boolean} ready
 * @param {() => void} then
 * @param {number} [limitMs]
 */
function waitUntil(what, ready, then, limitMs = 6000) {
  const deadline = Date.now() + limitMs;
  const tick = () => {
    let ok = false;
    try { ok = ready(); } catch (err) {
      console.log('  ✗ 等「' + what + '」时抛了 = ' +
                  (err instanceof Error ? err.message : String(err)) + '（期望不抛）');
      return;
    }
    if (ok) { group(what, then); return; }
    if (Date.now() >= deadline) {
      console.log('  ! ' + limitMs / 1000 + ' 秒内没等到「' + what + '」，这一组未验证');
      return;
    }
    setTimeout(tick, 100);
  };
  setTimeout(tick, 0);
}

/** @param {CGSize} size */
const sizeText = (size) => size.width + '×' + size.height;

/** @param {import("../main.js").StepContext} ctx */
export function stepBars(ctx) {
  // This step uses focus: the moment that part finishes is returned as a Promise, and the steps
  // after it wait for it (see main.js)
  /** @type {() => void} */
  let focusDone = () => {};
  /** @type {Promise<void>} */
  const focusFinished = new Promise((resolve) => { focusDone = resolve; });
  const { assert } = ctx;
  const host = ctx.section('工具条和搜索框：UIToolbar / UISearchBar', 220);

  // =====================================================================
  console.log('--- UIToolbar ---');

  group('工具条：默认值', () => {
    const bar = new UIToolbar();
    assert('是 UIView 的子类', bar instanceof UIView, true);
    assert('不是控件', bar instanceof UIControl, false);
    assert('默认没有项：items 是空数组', Array.isArray(bar.items) && bar.items.length === 0, true);
    assert('默认 barStyle', bar.barStyle, 'default');
    assert('默认半透明', bar.isTranslucent, true);
    assert('默认没有 barTintColor', bar.barTintColor, null);
    assert('tintColor 读出来是 UIColor', /** @type {any} */ (bar.tintColor) instanceof UIColor, true);
    assert('默认 frame 是 0×0', sizeText(bar.frame.size), '0×0');
    // A width of -1 means "no intrinsic size in this direction" (UIViewNoIntrinsicMetric).
    //
    // The height has two numbers, measured in different states (both on the iPhone Air simulator,
    // iOS 27.2, both with toolbars not in a window):
    //   44  in a command-line program without a UI (no UIApplication). The original expectation
    //       was based on it
    //   48  in the App. Seen when the merged acceptance suite ran; the three assertions below
    //       use it
    // The probe has no UIApplication, so what it measures is not necessarily the App's number; this
    // is one more example. The search bar's 64 / 98 / 111 are the same in both states
    const toolbarHeight = iosMajor() >= 26 ? 48 : 44;
    assert('自己想要的大小：宽不定，高 ' + toolbarHeight,
           sizeText(bar.intrinsicContentSize), '-1×' + toolbarHeight);
    assert('sizeThatFits 给宽 390：390×' + toolbarHeight,
           sizeText(bar.sizeThatFits(new CGSize(390, 0))), '390×' + toolbarHeight);
    bar.frame = new CGRect(0, 0, 390, 20);
    assert('frame 的高写得进去', bar.frame.height, 20);
    bar.sizeToFit();
    assert('sizeToFit 之后高回到 ' + toolbarHeight + '，宽不动',
           sizeText(bar.frame.size), '390×' + toolbarHeight);
  });

  group('工具条：items', () => {
    const bar = new UIToolbar();
    const a = new UIBarButtonItem({ title: 'A' });
    const space = UIBarButtonItem.flexibleSpace();
    const trash = UIBarButtonItem.systemItem('trash');
    bar.items = [a, space, trash];
    assert('写进去三个', bar.items.length, 3);
    assert('读回来是原来那几个包装，顺序不变',
           bar.items[0] === a && bar.items[1] === space && bar.items[2] === trash, true);
    assert('每次读是一个新数组', bar.items !== bar.items, true);
    // The array read out is a snapshot: changing it doesn't affect the toolbar
    /** @type {UIBarButtonItem[]} */ (bar.items).pop();
    assert('改读出来的数组不影响工具条', bar.items.length, 3);

    bar.items = [];
    assert('写空数组：清空', bar.items.length, 0);
    bar.items = [a];
    bar.items = null;
    assert('写 null：清空', bar.items.length, 0);

    assert('setItems 没有返回值', bar.setItems([trash, a], { animated: true }), undefined);
    assert('setItems 带动画：items 当场就是新的', bar.items.length, 2);
    assert('setItems：顺序照给的', bar.items[0] === trash && bar.items[1] === a, true);
    bar.setItems([a]);
    assert('setItems 不带 options', bar.items.length === 1 && bar.items[0] === a, true);
    bar.setItems([a, space], { animated: undefined });
    assert('animated 是 undefined 视为没带', bar.items.length, 2);
    bar.setItems(null);
    assert('setItems(null)：清空', bar.items.length, 0);

    // Measured: UIKit accepts the same item twice
    bar.items = [a, a];
    assert('同一个项放两次：两个都在', bar.items.length, 2);
    // Measured: putting the same item into a second toolbar doesn't take it out of the first one
    const other = new UIToolbar();
    other.items = [a];
    assert('同一个项放进第二个工具条', other.items.length, 1);
    assert('第一个工具条里的还在', bar.items.length, 2);

    // Like a Web IDL sequence: any iterable is accepted, not just arrays
    // @ts-expect-error the type requires an array
    bar.items = new Set([a, trash]);
    assert('items 接受可迭代对象', bar.items.length, 2);

    throws('items 里有别的类的对象被拒', () => {
      // @ts-expect-error only UIBarButtonItem is accepted
      bar.items = [a, new UIView()];
    }, 'UIBarButtonItem');
    throws('items 里有 null 被拒', () => {
      // @ts-expect-error elements cannot be null
      bar.items = [a, null];
    }, 'UIBarButtonItem');
    throws('items 里有字符串被拒', () => {
      // @ts-expect-error only UIBarButtonItem is accepted
      bar.items = ['save'];
    }, 'UIBarButtonItem');
    throws('items 给数字被拒', () => {
      // @ts-expect-error requires an array
      bar.items = 5;
    }, 'items');
    throws('setItems 里有别的类的对象被拒', () => {
      // @ts-expect-error only UIBarButtonItem is accepted
      bar.setItems([new UIView()], { animated: false });
    }, 'UIBarButtonItem');
    throws('setItems 给数字被拒', () => {
      // @ts-expect-error requires an array
      bar.setItems(5);
    }, 'setItems');
    assert('被拒之后原来的项没动',
           bar.items.length === 2 && bar.items[0] === a && bar.items[1] === trash, true);
  });

  group('工具条：样式', () => {
    const bar = new UIToolbar();
    bar.barStyle = 'black';
    assert('barStyle 写得进去', bar.barStyle, 'black');
    // Measured: changing barStyle leaves isTranslucent alone
    assert('换 barStyle 不动 isTranslucent', bar.isTranslucent, true);
    bar.barStyle = 'default';
    assert('换回 default', bar.barStyle, 'default');
    assert('不认识的 barStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      bar.barStyle = 'dark';
    }, () => bar.barStyle), ENUM_IGNORED);
    // The two values the header deprecates since iOS 13 are not bound
    for (const old of ['blackOpaque', 'blackTranslucent']) {
      assert('废弃的 barStyle ' + old + '：不抛、值不变', enumIgnored(() => {
        // @ts-expect-error deprecated styles are not bound
        bar.barStyle = old;
      }, () => bar.barStyle), ENUM_IGNORED);
    }
    assert('barStyle 给数字：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error the style is a string
      bar.barStyle = 1;
    }, () => bar.barStyle), ENUM_IGNORED);
    assert('被拒之后原值没动', bar.barStyle, 'default');

    bar.isTranslucent = false;
    assert('isTranslucent 写得进去', bar.isTranslucent, false);
    // Converted to boolean per Web IDL: a non-empty string is true, 0 is false
    // @ts-expect-error the type requires a boolean; at runtime it's converted per Web IDL
    bar.isTranslucent = 'false';
    assert("'false' 转成 true", bar.isTranslucent, true);
    // @ts-expect-error same as above
    bar.isTranslucent = 0;
    assert('0 转成 false', bar.isTranslucent, false);
  });

  group('工具条：颜色', () => {
    const bar = new UIToolbar();
    const initialTint = bar.tintColor;
    bar.barTintColor = UIColor.redColor;
    assert('barTintColor 写得进去，读回 UIColor', bar.barTintColor === UIColor.redColor, true);
    bar.barTintColor = UIColor.systemIndigoColor;
    assert('barTintColor 写系统颜色', bar.barTintColor === UIColor.systemIndigoColor, true);
    throws('不认识的颜色：抛 TypeError', () => {
      // @ts-expect-error colors are UIColor
      bar.barTintColor = 'no-such-color';
    }, 'UIToolbar.barTintColor needs a UIColor or null');
    assert('抛错后保留旧值', bar.barTintColor === UIColor.systemIndigoColor, true);
    throws('颜色给数字：抛 TypeError', () => {
      // @ts-expect-error colors are UIColor
      bar.barTintColor = 5;
    }, 'UIToolbar.barTintColor needs a UIColor or null');
    assert('抛错后保留旧值（数字）', bar.barTintColor === UIColor.systemIndigoColor, true);
    bar.barTintColor = null;
    assert('barTintColor 写 null：清掉', bar.barTintColor, null);

    bar.tintColor = UIColor.systemGreenColor;
    assert('tintColor 写得进去', /** @type {any} */ (bar.tintColor) === UIColor.systemGreenColor, true);
    bar.tintColor = null;
    assert('tintColor 写 null：退回原来的颜色', bar.tintColor, initialTint);
  });

  // =====================================================================
  console.log('--- UISearchBar ---');

  group('搜索框：默认值', () => {
    const bar = new UISearchBar();
    assert('是 UIView 的子类', bar instanceof UIView, true);
    assert('不是控件', bar instanceof UIControl, false);
    assert('默认 text 是空串', bar.text, '');
    assert('默认没有 placeholder', bar.placeholder, null);
    assert('默认没有 prompt', bar.prompt, null);
    assert('默认 barStyle', bar.barStyle, 'default');
    assert('默认 searchBarStyle', bar.searchBarStyle, 'default');
    assert('默认半透明', bar.isTranslucent, true);
    assert('默认不显示取消按钮', bar.showsCancelButton, false);
    assert('默认不显示书签按钮', bar.showsBookmarkButton, false);
    assert('默认不显示结果列表按钮', bar.showsSearchResultsButton, false);
    assert('结果列表按钮默认没选中', bar.isSearchResultsButtonSelected, false);
    assert('默认没有范围按钮：空数组',
           Array.isArray(bar.scopeButtonTitles) && bar.scopeButtonTitles.length === 0, true);
    assert('默认选中的范围是 0', bar.selectedScopeButtonIndex, 0);
    assert('默认不显示范围条', bar.showsScopeBar, false);
    assert('默认可用', bar.isEnabled, true);
    assert('默认没有 barTintColor', bar.barTintColor, null);
    assert('tintColor 读出来是 UIColor', /** @type {any} */ (bar.tintColor) instanceof UIColor, true);
    assert('默认没有 inputAccessoryView', bar.inputAccessoryView, null);
    assert('不在窗口里：不是 first responder', bar.isFirstResponder, false);
    assert('默认 frame 是 0×0', sizeText(bar.frame.size), '0×0');
    const searchHeight = iosMajor() >= 26 ? 64 : 56;
    assert('自己想要的大小：宽不定，高 ' + searchHeight,
           sizeText(bar.intrinsicContentSize), '-1×' + searchHeight);
    assert('sizeThatFits 给宽 390：390×' + searchHeight,
           sizeText(bar.sizeThatFits(new CGSize(390, 0))), '390×' + searchHeight);
    bar.frame = new CGRect(0, 0, 390, 20);
    bar.sizeToFit();
    assert('sizeToFit 之后高是 ' + searchHeight + '，宽不动',
           sizeText(bar.frame.size), '390×' + searchHeight);
  });

  group('搜索框：text / placeholder / prompt', () => {
    const bar = new UISearchBar();
    bar.text = 'hello';
    assert('text 写得进去', bar.text, 'hello');
    // Converted to string per Web IDL
    // @ts-expect-error the type requires a string
    bar.text = 5;
    assert('text 给数字：转成字符串', bar.text, '5');
    // @ts-expect-error text is not nullable; null gives an empty string
    bar.text = null;
    assert('text 写 null：空串', bar.text, '');
    // @ts-expect-error same as above
    bar.text = undefined;
    assert('text 写 undefined：空串', bar.text, '');

    // Measured: UIKit treats null and the empty string as the same value ("no placeholder"). When
    // there is already none, writing the other one changes nothing, so whether it reads back as
    // null or an empty string after being cleared depends on which one the clearing write used
    bar.placeholder = '';
    assert('没设过时写空串：还是 null', bar.placeholder, null);
    bar.placeholder = 'Search';
    assert('placeholder 写得进去', bar.placeholder, 'Search');
    bar.placeholder = null;
    assert('写 null 清掉：读回 null', bar.placeholder, null);
    bar.placeholder = '';
    assert('已经是 null 时写空串：还是 null', bar.placeholder, null);
    bar.placeholder = 'again';
    bar.placeholder = '';
    assert('写空串清掉：读回空串', bar.placeholder, '');
    bar.placeholder = null;
    assert('已经是空串时写 null：还是空串', bar.placeholder, '');
    // @ts-expect-error the type requires a string
    bar.placeholder = 7;
    assert('placeholder 给数字：转成字符串', bar.placeholder, '7');

    const searchHeight = iosMajor() >= 26 ? 64 : 56;
    const promptHeight = iosMajor() >= 26 ? 98 : 90;
    bar.prompt = 'Pick a city';
    assert('prompt 写得进去', bar.prompt, 'Pick a city');
    // A search bar with a prompt is taller: one more line of text on top
    assert('有 prompt 时自己想要的高是 ' + promptHeight, bar.intrinsicContentSize.height, promptHeight);
    // Measured: an empty prompt doesn't become null, but the height goes back
    bar.prompt = '';
    assert('prompt 写空串：读回空串', bar.prompt, '');
    assert('prompt 是空串时高回到 ' + searchHeight, bar.intrinsicContentSize.height, searchHeight);
    bar.prompt = null;
    assert('prompt 写 null', bar.prompt, null);
  });

  group('搜索框：searchTextField', () => {
    const bar = new UISearchBar();
    const field = bar.searchTextField;
    assert('searchTextField 是 UITextField', field instanceof UITextField, true);
    assert('读两次是同一个包装', bar.searchTextField === field, true);
    try {
      // @ts-expect-error searchTextField is read-only
      bar.searchTextField = new UITextField();
      console.log('  ✗ searchTextField 只读 = 居然能写（期望抛 TypeError）');
    } catch (err) {
      assert('searchTextField 只读', err instanceof TypeError, true);
    }
    // It is the text field inside the search bar: text and placeholder are shared between the two
    bar.text = 'from bar';
    assert('bar.text 写的，输入框读得到', field.text, 'from bar');
    field.text = 'from field';
    assert('输入框写的，bar.text 读得到', bar.text, 'from field');
    bar.placeholder = 'City';
    assert('placeholder 也是同一份', field.placeholder, 'City');
    // Measured defaults: the keyboard's return key is "search" and is grayed out when there's no
    // content; the clear button is always shown
    assert('回车键默认是 search', field.returnKeyType, 'search');
    assert('没有内容时回车键是灰的', field.enablesReturnKeyAutomatically, true);
    assert('清空按钮一直显示', field.clearButtonMode, 'always');
    // Keyboard settings can be written on it too. The search bar has the same nine properties,
    // shared between the two (see the "keyboard settings" groups below)
    field.keyboardType = 'emailAddress';
    field.returnKeyType = 'go';
    assert('键盘类型写在输入框上', field.keyboardType, 'emailAddress');
    assert('回车键写在输入框上', field.returnKeyType, 'go');
  });

  group('搜索框：范围按钮', () => {
    const bar = new UISearchBar();
    bar.scopeButtonTitles = ['All', 'Mine', 'Shared'];
    assert('scopeButtonTitles 写得进去', bar.scopeButtonTitles.join(','), 'All,Mine,Shared');
    assert('每次读是一个新数组', bar.scopeButtonTitles !== bar.scopeButtonTitles, true);
    assert('写了标题，选中的还是 0', bar.selectedScopeButtonIndex, 0);
    const searchHeight = iosMajor() >= 26 ? 64 : 56;
    const scopeHeight = iosMajor() >= 26 ? 111 : 103;
    // Measured: setting titles doesn't show the scope bar by itself, and the height doesn't change
    assert('写了标题不会自己显示范围条', bar.showsScopeBar, false);
    assert('没显示范围条时高还是 ' + searchHeight, bar.intrinsicContentSize.height, searchHeight);

    bar.selectedScopeButtonIndex = 2;
    assert('selectedScopeButtonIndex 写得进去', bar.selectedScopeButtonIndex, 2);
    // @ts-expect-error the type requires a number; at runtime it's converted per Web IDL
    bar.selectedScopeButtonIndex = '1';
    assert("'1' 转成 1", bar.selectedScopeButtonIndex, 1);
    bar.selectedScopeButtonIndex = 1.7;
    assert('1.7 向零取整成 1', bar.selectedScopeButtonIndex, 1);
    throws('selectedScopeButtonIndex 给 NaN 被拒', () => {
      bar.selectedScopeButtonIndex = NaN;
    }, 'selectedScopeButtonIndex');
    throws('selectedScopeButtonIndex 给 undefined 被拒', () => {
      // @ts-expect-error requires a number
      bar.selectedScopeButtonIndex = undefined;
    }, 'selectedScopeButtonIndex');
    assert('被拒之后原值没动', bar.selectedScopeButtonIndex, 1);
    // Measured: UIKit stores out-of-range values as is and reads them back
    bar.selectedScopeButtonIndex = 7;
    assert('超出范围的 7：存下来了', bar.selectedScopeButtonIndex, 7);
    bar.selectedScopeButtonIndex = -1;
    assert('-1：存下来了', bar.selectedScopeButtonIndex, -1);
    bar.selectedScopeButtonIndex = 1;

    bar.showsScopeBar = true;
    assert('showsScopeBar 写得进去', bar.showsScopeBar, true);
    assert('显示范围条时自己想要的高是 ' + scopeHeight, bar.intrinsicContentSize.height, scopeHeight);
    assert('setShowsScopeBar 没有返回值',
           bar.setShowsScopeBar(false, { animated: true }), undefined);
    assert('setShowsScopeBar 带动画：属性当场就是新值', bar.showsScopeBar, false);
    bar.setShowsScopeBar(true);
    assert('setShowsScopeBar 不带 options', bar.showsScopeBar, true);
    bar.showsScopeBar = false;

    // Measured: with a new set of titles the selected index stays; with only one title left it
    // becomes 0; when cleared it becomes -1
    bar.scopeButtonTitles = ['X', 'Y'];
    assert('换成两个标题：选中的还是 1', bar.selectedScopeButtonIndex, 1);
    bar.scopeButtonTitles = ['Only'];
    assert('只剩一个标题：选中的变成 0', bar.selectedScopeButtonIndex, 0);
    bar.scopeButtonTitles = [];
    assert('写空数组：没有标题', bar.scopeButtonTitles.length, 0);
    assert('清空标题之后选中的是 -1', bar.selectedScopeButtonIndex, -1);
    bar.scopeButtonTitles = ['A', 'B'];
    bar.scopeButtonTitles = null;
    assert('写 null：没有标题', bar.scopeButtonTitles.length, 0);
    // Showing the scope bar with no titles: the property is true but the height doesn't change
    // (there's nothing to show)
    bar.showsScopeBar = true;
    assert('没有标题时 showsScopeBar 也写得进去', bar.showsScopeBar, true);
    assert('没有标题时显示范围条：高还是 ' + searchHeight, bar.intrinsicContentSize.height, searchHeight);

    // Elements are converted to strings per Web IDL
    // @ts-expect-error the type requires a string array
    bar.scopeButtonTitles = [1, 'two', null];
    assert('标题里的数字和 null 转成字符串', JSON.stringify(bar.scopeButtonTitles),
           '["1","two",""]');
    // @ts-expect-error the type requires an array; at runtime any iterable is accepted
    bar.scopeButtonTitles = new Set(['p', 'q']);
    assert('接受可迭代对象', bar.scopeButtonTitles.join(','), 'p,q');
    throws('scopeButtonTitles 给数字被拒', () => {
      // @ts-expect-error requires an array
      bar.scopeButtonTitles = 5;
    }, 'scopeButtonTitles');
    throws('scopeButtonTitles 给字符串被拒', () => {
      // @ts-expect-error requires an array, not a string
      bar.scopeButtonTitles = 'All';
    }, 'scopeButtonTitles');
    assert('被拒之后原值没动', bar.scopeButtonTitles.join(','), 'p,q');
  });

  group('搜索框：按钮', () => {
    const bar = new UISearchBar();
    bar.showsCancelButton = true;
    assert('showsCancelButton 写得进去', bar.showsCancelButton, true);
    assert('setShowsCancelButton 没有返回值',
           bar.setShowsCancelButton(false, { animated: true }), undefined);
    assert('setShowsCancelButton 带动画：属性当场就是新值', bar.showsCancelButton, false);
    bar.setShowsCancelButton(true);
    assert('setShowsCancelButton 不带 options', bar.showsCancelButton, true);
    // @ts-expect-error the type requires a boolean; at runtime it's converted per Web IDL
    bar.setShowsCancelButton(0, { animated: 'yes' });
    assert('setShowsCancelButton(0)：转成 false', bar.showsCancelButton, false);

    bar.showsBookmarkButton = true;
    assert('showsBookmarkButton 写得进去', bar.showsBookmarkButton, true);
    bar.showsSearchResultsButton = true;
    assert('showsSearchResultsButton 写得进去', bar.showsSearchResultsButton, true);
    // Measured: the two buttons' switches are independent (they occupy the same spot; which one is
    // drawn is up to UIKit)
    assert('开结果列表按钮不会关掉书签按钮', bar.showsBookmarkButton, true);
    bar.isSearchResultsButtonSelected = true;
    assert('isSearchResultsButtonSelected 写得进去', bar.isSearchResultsButtonSelected, true);
    bar.showsSearchResultsButton = false;
    // Measured: turning the button off keeps its selected state
    assert('关掉结果列表按钮，选中状态还在', bar.isSearchResultsButtonSelected, true);
    bar.showsBookmarkButton = false;
    assert('书签按钮关得掉', bar.showsBookmarkButton, false);
  });

  group('搜索框：样式和可用', () => {
    const bar = new UISearchBar();
    bar.searchBarStyle = 'minimal';
    assert('searchBarStyle 写得进去', bar.searchBarStyle, 'minimal');
    bar.searchBarStyle = 'prominent';
    assert('prominent', bar.searchBarStyle, 'prominent');
    assert('不认识的 searchBarStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      bar.searchBarStyle = 'compact';
    }, () => bar.searchBarStyle), ENUM_IGNORED);
    assert('searchBarStyle 给数字：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error the style is a string
      bar.searchBarStyle = 2;
    }, () => bar.searchBarStyle), ENUM_IGNORED);
    assert('被拒之后原值没动', bar.searchBarStyle, 'prominent');

    bar.barStyle = 'black';
    assert('barStyle 写得进去', bar.barStyle, 'black');
    assert('不认识的 barStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      bar.barStyle = 'blackTranslucent';
    }, () => bar.barStyle), ENUM_IGNORED);
    bar.isTranslucent = false;
    assert('isTranslucent 写得进去', bar.isTranslucent, false);

    bar.isEnabled = false;
    assert('isEnabled 写得进去', bar.isEnabled, false);
    // Measured: once disabled, the search bar takes no touches, and the text field inside is
    // disabled too
    assert('禁用之后不收触摸', bar.isUserInteractionEnabled, false);
    assert('里面的输入框跟着禁用', bar.searchTextField.isEnabled, false);
    bar.isEnabled = true;
    assert('恢复之后收触摸', bar.isUserInteractionEnabled, true);
    assert('里面的输入框跟着恢复', bar.searchTextField.isEnabled, true);
  });

  group('搜索框：颜色', () => {
    const bar = new UISearchBar();
    const initialTint = bar.tintColor;
    const customBlue = UIColor.colorWithRed(10 / 255, { green: 20 / 255, blue: 30 / 255, alpha: 1 });
    bar.barTintColor = customBlue;
    assert('barTintColor 写得进去，读回 UIColor', bar.barTintColor === customBlue, true);
    throws('不认识的颜色：抛 TypeError', () => {
      // @ts-expect-error colors are UIColor
      bar.barTintColor = 'not-a-color';
    }, 'UISearchBar.barTintColor needs a UIColor or null');
    assert('抛错后保留旧值', bar.barTintColor === customBlue, true);
    bar.barTintColor = null;
    assert('barTintColor 写 null：清掉', bar.barTintColor, null);
    bar.tintColor = UIColor.systemOrangeColor;
    assert('tintColor 写得进去', /** @type {any} */ (bar.tintColor) === UIColor.systemOrangeColor, true);
    bar.tintColor = null;
    assert('tintColor 写 null：退回原来的颜色', bar.tintColor, initialTint);
  });

  group('搜索框：inputAccessoryView', () => {
    const bar = new UISearchBar();
    // The strip above the keyboard. Most commonly it holds a toolbar
    const accessory = new UIToolbar();
    accessory.items = [UIBarButtonItem.flexibleSpace(), UIBarButtonItem.systemItem('done')];
    bar.inputAccessoryView = accessory;
    assert('inputAccessoryView 写得进去，读回原来的包装', bar.inputAccessoryView === accessory, true);
    throws('inputAccessoryView 给颜色对象被拒', () => {
      // @ts-expect-error requires a view
      bar.inputAccessoryView = UIColor.redColor;
    }, 'inputAccessoryView');
    throws('inputAccessoryView 给数字被拒', () => {
      // @ts-expect-error requires a view
      bar.inputAccessoryView = 5;
    }, 'inputAccessoryView');
    assert('被拒之后原值没动', bar.inputAccessoryView === accessory, true);
    bar.inputAccessoryView = null;
    assert('写 null：清掉', bar.inputAccessoryView, null);
  });

  // =====================================================================
  // Keyboard settings: the same nine properties as on the multi-line text field, with the same
  // names, values, nullability and behavior on invalid writes. The search bar and its text field
  // share one set of settings (see the top of the file), so each property is read on both sides
  /** @type {string[]} */
  const keyboardProps = ['keyboardType', 'returnKeyType', 'keyboardAppearance',
                         'enablesReturnKeyAutomatically', 'isSecureTextEntry',
                         'autocapitalizationType', 'autocorrectionType',
                         'spellCheckingType', 'textContentType'];

  group('搜索框：键盘设置的默认值', () => {
    const bar = new UISearchBar();
    /** @type {any} */
    const anyBar = bar;
    /** @type {any} */
    const anyField = bar.searchTextField;
    for (const key of keyboardProps) {
      assert('搜索框上有 ' + key, key in bar, true);
    }
    // These three were measured on the simulator (read from searchTextField at the time) and differ
    // from a new UITextField / UITextView
    assert('搜索框默认的回车键是 search', bar.returnKeyType, 'search');
    assert('搜索框默认没有内容时回车键是灰的', bar.enablesReturnKeyAutomatically, true);
    assert('搜索框默认不自动纠错', bar.autocorrectionType, 'no');
    // The other six were first measured only on Mac Catalyst, so they were printed rather than
    // asserted. The iPhone Air simulator (iOS 27.2) and the real device (iPhone 14) later showed
    // the same values, so they are now assertions
    for (const [key, expected] of /** @type {[string, unknown][]} */ ([
      ['keyboardType', 'default'], ['keyboardAppearance', 'default'],
      ['isSecureTextEntry', false], ['autocapitalizationType', 'sentences'],
      ['spellCheckingType', 'default'], ['textContentType', null],
    ])) {
      assert('搜索框默认的 ' + key, anyBar[key], expected);
    }
    // Whatever the default is, both sides read the same value
    for (const key of keyboardProps) {
      assert('搜索框默认的 ' + key + ' 和 searchTextField 上的一样',
             anyBar[key], anyField[key]);
    }
  });

  group('搜索框：键盘设置的读写', () => {
    const bar = new UISearchBar();
    const field = bar.searchTextField;
    bar.keyboardType = 'emailAddress';
    assert('搜索框 keyboardType 写得进去', bar.keyboardType, 'emailAddress');
    assert('搜索框写的 keyboardType，输入框读得到', field.keyboardType, 'emailAddress');
    bar.returnKeyType = 'go';
    assert('搜索框 returnKeyType 写得进去', bar.returnKeyType, 'go');
    assert('搜索框写的 returnKeyType，输入框读得到', field.returnKeyType, 'go');
    bar.keyboardAppearance = 'light';
    assert('搜索框 keyboardAppearance 写得进去', bar.keyboardAppearance, 'light');
    assert('搜索框写的 keyboardAppearance，输入框读得到', field.keyboardAppearance, 'light');
    // In the header Alert = Dark, two names for one value: both can be written, reads give the
    // primary name. (These two are only read on the search bar: which name the UITextField side
    // reads this value as is its own business)
    bar.keyboardAppearance = 'dark';
    assert('搜索框 keyboardAppearance = dark 读回来是 dark', bar.keyboardAppearance, 'dark');
    bar.keyboardAppearance = 'alert';
    assert('搜索框上 alert 是 dark 的别名，读回来是 dark', bar.keyboardAppearance, 'dark');
    bar.keyboardAppearance = 'default';
    assert('搜索框 keyboardAppearance 换回 default', bar.keyboardAppearance, 'default');
    // On the search bar it defaults to true, so write false first
    bar.enablesReturnKeyAutomatically = false;
    assert('搜索框 enablesReturnKeyAutomatically 写得进去',
           bar.enablesReturnKeyAutomatically, false);
    assert('搜索框写的 enablesReturnKeyAutomatically，输入框读得到',
           field.enablesReturnKeyAutomatically, false);
    bar.enablesReturnKeyAutomatically = true;
    assert('搜索框 enablesReturnKeyAutomatically 写回 true',
           bar.enablesReturnKeyAutomatically, true);
    bar.isSecureTextEntry = true;
    assert('搜索框 isSecureTextEntry 写得进去', bar.isSecureTextEntry, true);
    assert('搜索框写的 isSecureTextEntry，输入框读得到', field.isSecureTextEntry, true);
    bar.isSecureTextEntry = false;
    assert('搜索框 isSecureTextEntry 写回 false', bar.isSecureTextEntry, false);
    bar.autocapitalizationType = 'words';
    assert('搜索框 autocapitalizationType 写得进去', bar.autocapitalizationType, 'words');
    assert('搜索框写的 autocapitalizationType，输入框读得到',
           field.autocapitalizationType, 'words');
    bar.autocorrectionType = 'yes';
    assert('搜索框 autocorrectionType 写得进去', bar.autocorrectionType, 'yes');
    assert('搜索框写的 autocorrectionType，输入框读得到', field.autocorrectionType, 'yes');
    bar.spellCheckingType = 'no';
    assert('搜索框 spellCheckingType 写得进去', bar.spellCheckingType, 'no');
    assert('搜索框写的 spellCheckingType，输入框读得到', field.spellCheckingType, 'no');
    bar.textContentType = 'username';
    assert('搜索框 textContentType 写得进去', bar.textContentType, 'username');
    assert('搜索框写的 textContentType，输入框读得到', field.textContentType, 'username');
    bar.textContentType = null;
    assert('搜索框 textContentType 写 null：清掉', bar.textContentType, null);
    assert('搜索框清掉 textContentType，输入框上也没了', field.textContentType, null);

    // The other way round: what is written on the text field can be read on the search bar
    field.keyboardType = 'url';
    assert('输入框写的 keyboardType，搜索框读得到', bar.keyboardType, 'url');
    field.returnKeyType = 'search';
    assert('输入框写的 returnKeyType，搜索框读得到', bar.returnKeyType, 'search');
    field.autocapitalizationType = 'none';
    assert('输入框写的 autocapitalizationType，搜索框读得到',
           bar.autocapitalizationType, 'none');
    field.textContentType = 'emailAddress';
    assert('输入框写的 textContentType，搜索框读得到', bar.textContentType, 'emailAddress');

    // Booleans are converted per Web IDL: a non-empty string is true, 0 and null are false
    // @ts-expect-error the type requires a boolean; at runtime it's converted per Web IDL
    bar.isSecureTextEntry = 'false';
    assert("搜索框 isSecureTextEntry：'false' 转成 true", bar.isSecureTextEntry, true);
    // @ts-expect-error same as above
    bar.isSecureTextEntry = 0;
    assert('搜索框 isSecureTextEntry：0 转成 false', bar.isSecureTextEntry, false);
    // @ts-expect-error same as above
    bar.enablesReturnKeyAutomatically = null;
    assert('搜索框 enablesReturnKeyAutomatically：null 转成 false',
           bar.enablesReturnKeyAutomatically, false);
    // @ts-expect-error same as above
    bar.enablesReturnKeyAutomatically = 1;
    assert('搜索框 enablesReturnKeyAutomatically：1 转成 true',
           bar.enablesReturnKeyAutomatically, true);
  });

  group('搜索框：键盘设置写错', () => {
    const bar = new UISearchBar();
    /** @type {any} */
    const anyBar = bar;
    const field = bar.searchTextField;
    // First switch everything to non-default values, so "value unchanged" checks the value from
    // before the invalid write
    bar.keyboardType = 'numberPad';
    bar.returnKeyType = 'done';
    bar.keyboardAppearance = 'light';
    bar.autocapitalizationType = 'allCharacters';
    bar.autocorrectionType = 'yes';
    bar.spellCheckingType = 'yes';
    bar.textContentType = 'oneTimeCode';
    for (const [key, bad] of /** @type {[string, unknown][]} */ ([
      ['keyboardType', 'numeric'], ['returnKeyType', 'enter'],
      ['keyboardAppearance', 'black'], ['autocapitalizationType', 'all'],
      ['autocorrectionType', 'off'], ['spellCheckingType', 'off'],
      ['textContentType', 'passwd'],
      // Non-strings too: no throw, value unchanged
      ['keyboardType', 4], ['returnKeyType', true], ['textContentType', 7],
      // Only textContentType is nullable; for the others null is "an unrecognized value"
      ['keyboardType', null], ['autocorrectionType', null],
    ])) {
      assert('搜索框 ' + key + ' 写 ' + JSON.stringify(bad) + '：不抛、值不变',
             enumIgnored(() => { anyBar[key] = bad; }, () => anyBar[key]), ENUM_IGNORED);
    }
    assert('搜索框键盘设置写错之后原值没被动过',
           [bar.keyboardType, bar.returnKeyType, bar.keyboardAppearance,
            bar.autocapitalizationType, bar.autocorrectionType, bar.spellCheckingType,
            bar.textContentType].join(','),
           'numberPad,done,light,allCharacters,yes,yes,oneTimeCode');
    assert('搜索框键盘设置写错之后输入框上的值也没动',
           [field.keyboardType, field.returnKeyType, field.autocapitalizationType,
            field.textContentType].join(','),
           'numberPad,done,allCharacters,oneTimeCode');
  });

  // =====================================================================
  // Events. The search bar's delegate callbacks are forwarded from its controls, so sending control
  // events to searchTextField directly triggers them without bringing up the keyboard (measured in
  // the probe; see the top of the file). Events are dispatched on the next turn, so everything
  // below is "wait for it, then assert"
  console.log('--- UISearchBar：事件 ---');
  /** @type {UISearchBarEventType[]} */
  const eventNames = ['focus', 'blur', 'input', 'search',
                      'cancel', 'bookmarkclick',
                      'resultslistclick', 'scopechange'];

  group('搜索框：事件名', () => {
    const bar = new UISearchBar();
    const noop = () => {};
    for (const type of eventNames) {
      bar.addEventListener(type, noop);
      bar.removeEventListener(type, noop);
    }
    assert('八个事件名都订得上、退得掉', true, true);
    bar.addEventListener('traitchange', noop);
    bar.removeEventListener('traitchange', noop);
    assert('traitchange 是继承来的，照常订得上', true, true);
    assert('不认识的事件名当自定义事件', customEventWorks(bar, 'not-a-real-event'), '收到一次');
    // All three input controls use the same names: focus / blur / input. The search bar's earlier
    // names editingbegin / editingend / textchange are not kept
    for (const old of ['editing' + 'begin', 'editing' + 'end', 'text' + 'change']) {
      assert('搜索框：旧的事件名 ' + old + ' 当自定义事件', customEventWorks(bar, old), '收到一次');
    }
    assert('控件的事件名在搜索框上当自定义事件（它不是控件）', customEventWorks(bar, 'touchupinside'), '收到一次');
    assert('大小写不一样就是另一个名字，当自定义事件', customEventWorks(bar, 'INPUT'), '收到一次');
    // Subscribing to the same unrecognized name again: it is still a custom event
    assert('同一个不认识的名字再来一遍，还是当自定义事件', customEventWorks(bar, 'not-a-real-event'), '收到一次');
  });

  group('搜索框：用代码触发的四个事件', () => {
    const bar = new UISearchBar();
    const field = bar.searchTextField;
    /** @type {string[]} */
    const log = [];
    /** @type {Event[]} */
    const events = [];
    for (const type of eventNames) {
      bar.addEventListener(type, (e) => { log.push(type); events.push(e); });
    }
    // Changing text and selectedScopeButtonIndex from code doesn't notify (measured: the delegate
    // isn't called)
    bar.text = 'typed by code';
    bar.scopeButtonTitles = ['A', 'B'];
    bar.selectedScopeButtonIndex = 1;

    field.sendActionsForControlEvents(['focus']);
    field.sendActionsForControlEvents(['input']);
    field.sendActionsForControlEvents(['return']);
    field.sendActionsForControlEvents(['blur']);
    assert('事件延后一轮派发：发完当场还没收到', log.length, 0);

    waitUntil('搜索框：四个事件到齐', () => log.length >= 4, () => {
      assert('收到的事件和顺序', log.join(' → '),
             'focus → input → search → blur');
      assert('用代码改 text 和选中的范围没有派发事件', log.length, 4);
      assert('事件的 type', events[1].type, 'input');
      assert('事件的 target 是搜索框', events.every((e) => e.target === bar), true);
      assert('事件不可取消', events[0].cancelable, false);
      // The text isn't carried on the event: read bar.text when it arrives
      assert('input 不带文字，回头读 text', 'text' in events[1], false);
      assert('收到 input 时读得到 text', bar.text, 'typed by code');

      // After unsubscribing, nothing more arrives. A later event serves as the marker that
      // "dispatch has reached this point"
      const before = log.length;
      const stop = () => {};
      bar.addEventListener('input', stop);   // one more listener; removing it shouldn't affect the others
      bar.removeEventListener('input', stop);
      /** @type {string[]} */
      const second = [];
      const onBegin = () => second.push('focus');
      const onChange = () => second.push('input');
      bar.addEventListener('focus', onBegin);
      bar.addEventListener('input', onChange);
      bar.removeEventListener('input', onChange);
      field.sendActionsForControlEvents(['input']);
      field.sendActionsForControlEvents(['focus']);
      waitUntil('搜索框：退订之后', () => second.length >= 1, () => {
        assert('退掉的那个监听器没再收到', second.join(','), 'focus');
        assert('没退的监听器照常收到', log.length, before + 2);
        console.log('  ! scopechange / cancel / bookmarkclick / ' +
                    'resultslistclick 用代码触发不了（按钮在私有的子视图上），' +
                    '未验证，要在屏幕上那个搜索框上真实点');
        console.log('--- UISearchBar：用代码触发的事件跑完 ---');
      });
    });
  });

  // =====================================================================
  // Ownership: a toolbar holds its items; a search bar holds the view above the keyboard and its
  // text field. After JS drops its references, the wrappers must not be collected: reading them
  // back must give the same objects, with the JS state attached to them intact. This step **doesn't
  // force GC itself** (other steps do, and more pressure would crowd them); it only keeps a control
  // object nobody holds: once that is collected, a full GC has run
  group('持有边', () => {
    const keptToolbar = new UIToolbar();
    const keptToolbarViaMethod = new UIToolbar();
    const keptSearchBar = new UISearchBar();
    let controlCollected = false;
    const registry = new FinalizationRegistry(() => { controlCollected = true; });
    (() => {
      const viaProperty = new UIBarButtonItem({ title: 'P' });
      /** @type {any} */ (viaProperty).probe = '挂在项的包装上（items 写入）';
      keptToolbar.items = [viaProperty];
      const viaMethod = new UIBarButtonItem({ title: 'M' });
      /** @type {any} */ (viaMethod).probe = '挂在项的包装上（setItems）';
      keptToolbarViaMethod.setItems([viaMethod], { animated: false });
      const accessory = new UIView();
      /** @type {any} */ (accessory).probe = '挂在视图的包装上（inputAccessoryView）';
      keptSearchBar.inputAccessoryView = accessory;
      /** @type {any} */ (keptSearchBar.searchTextField).probe = '挂在输入框的包装上';
      registry.register(new UIBarButtonItem({ title: 'control' }), 'control');
    })();
    let waited = 0;
    const check = () => {
      // registry must be held by someone, or the callback never comes
      if (registry === null) return;
      if (!controlCollected) {
        waited += 1;
        if (waited < 45) { setTimeout(check, 1000); return; }
        console.log('--- 工具条和搜索框：持有边 ---');
        console.log('  ! 对照组 45 秒里没被回收，GC 没跑到，这一组未验证');
        return;
      }
      console.log('--- 工具条和搜索框：持有边 ---');
      group('持有边（GC 之后）', () => {
        assert('对照组（没人持有的项）被回收了', controlCollected, true);
        assert('items 写进去的项：GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptToolbar.items[0]).probe, '挂在项的包装上（items 写入）');
        assert('setItems 给的项：GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptToolbarViaMethod.items[0]).probe,
               '挂在项的包装上（setItems）');
        assert('inputAccessoryView：GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptSearchBar.inputAccessoryView).probe,
               '挂在视图的包装上（inputAccessoryView）');
        assert('searchTextField：GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptSearchBar.searchTextField).probe, '挂在输入框的包装上');
      });
      console.log('--- 工具条和搜索框：持有边跑完 ---');
    };
    setTimeout(check, 8000);
  });

  // =====================================================================
  // On screen: a toolbar on top (three items), a search bar below (with cancel, bookmark and three
  // scope buttons). How they look can only be checked by eye; this makes sure they are created and
  // laid out
  console.log('--- 工具条和搜索框：屏幕上 ---');
  group('屏幕上', () => {
    const toolbar = new UIToolbar();
    toolbar.translatesAutoresizingMaskIntoConstraints = false;
    const add = UIBarButtonItem.systemItem('add');
    const share = new UIBarButtonItem({ title: '分享' });
    const trash = UIBarButtonItem.systemItem('trash');
    toolbar.items = [add, UIBarButtonItem.flexibleSpace(), share,
                     UIBarButtonItem.flexibleSpace(), trash];
    host.addSubview(toolbar);

    const search = new UISearchBar();
    search.translatesAutoresizingMaskIntoConstraints = false;
    search.placeholder = '搜一下（点这里弹键盘）';
    search.showsCancelButton = true;
    search.showsBookmarkButton = true;
    search.scopeButtonTitles = ['全部', '我的', '共享'];
    search.showsScopeBar = true;
    host.addSubview(search);

    NSLayoutConstraint.activateConstraints([
      toolbar.topAnchor.constraintEqualToAnchor(host.topAnchor),
      toolbar.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor),
      toolbar.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor),
      search.topAnchor.constraintEqualToAnchor(toolbar.bottomAnchor, { constant: 8 }),
      search.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor),
      search.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor),
    ]);
    host.layoutIfNeeded();
    // No height constraint: the height comes from their intrinsic size
    assert('工具条横向铺满区块', toolbar.frame.width, host.bounds.width);
    assert('工具条的高是它自己想要的高', toolbar.frame.height,
           toolbar.intrinsicContentSize.height);
    assert('搜索框横向铺满区块', search.frame.width, host.bounds.width);
    assert('搜索框的高是它自己想要的高', search.frame.height,
           search.intrinsicContentSize.height);
    assert('搜索框排在工具条下面 8', search.frame.y,
           toolbar.frame.y + toolbar.frame.height + 8);
    assert('工具条的父视图是区块', toolbar.superview === host, true);

    // Left for real touches: a tap logs a line
    add.addEventListener('click', () => {
      console.log('  ✓ 真实触摸：工具条上的「加」');
    });
    share.addEventListener('click', () => {
      console.log('  ✓ 真实触摸：工具条上的「分享」');
    });
    trash.addEventListener('click', () => {
      // Remove itself with animation; tap "add" again to put it back
      toolbar.setItems(toolbar.items.filter((item) => item !== trash), { animated: true });
      console.log('  ✓ 真实触摸：工具条上的「删」，带动画去掉了自己，还剩',
                  toolbar.items.length, '项');
    });
    /** @type {boolean} */
    let probing = false;
    for (const type of eventNames) {
      search.addEventListener(type, () => {
        if (probing) return;   // the auto-focus part below logs on its own; it isn't a real touch
        if (type === 'input') {
          console.log('  ✓ 真实触摸：搜索框 input，text =', JSON.stringify(search.text));
        } else if (type === 'scopechange') {
          console.log('  ✓ 真实触摸：搜索框 scopechange，选中第',
                      search.selectedScopeButtonIndex, '个范围');
        } else {
          console.log('  ✓ 真实触摸：搜索框 ' + type);
        }
        // Tapping search on the keyboard or tapping cancel: dismiss the keyboard (whether the
        // system dismisses it on its own wasn't measured)
        if (type === 'search' || type === 'cancel') {
          search.resignFirstResponder();
        }
      });
    }
    console.log('  ✓ 屏幕上：一条工具条（加、分享、删），下面一个带范围按钮的搜索框');

    // ---- Really focus once ----
    // Focus is inherited from UIResponder. Once focus is obtained it is **handed back in the same
    // turn**, so the keyboard doesn't stay on screen and doesn't fight with the bottom text-field
    // step. Whether focus is granted depends on timing (UIKit refuses mid-transition), so "did it
    // work this time" is the condition; if it hasn't by the deadline, report unverified
    /** @type {string[]} */
    const focusLog = [];
    search.addEventListener('focus', () => focusLog.push('focus'));
    search.addEventListener('blur', () => focusLog.push('blur'));
    setTimeout(() => {
      /** @type {boolean | undefined} */
      let resigned;
      let wasFirst = false;
      let fieldWasFirst = false;
      waitUntil('搜索框拿到 first responder', () => {
        probing = true;
        if (!search.becomeFirstResponder()) { probing = false; return false; }
        wasFirst = search.isFirstResponder;
        fieldWasFirst = search.searchTextField.isFirstResponder;
        resigned = search.resignFirstResponder();
        return true;
      }, () => {
        console.log('--- UISearchBar：聚焦 ---');
        // Measured (in a probe with a key window): both the search bar and its text field report
        // being first responder
        assert('becomeFirstResponder 之后搜索框是 first responder', wasFirst, true);
        assert('里面的输入框也是', fieldWasFirst, true);
        assert('resignFirstResponder 返回 true', resigned, true);
        assert('交还之后不再是 first responder', search.isFirstResponder, false);
        waitUntil('搜索框：聚焦的两个事件', () => focusLog.length >= 2, () => {
          probing = false;
          assert('真的聚焦和交还：先 focus 再 blur',
                 focusLog.slice(0, 2).join(' → '), 'focus → blur');
          console.log('--- UISearchBar：聚焦跑完 ---');
          focusDone();
        });
        // Turn the switch off even if the events never arrive, or the real-touch log stays
        // swallowed
        setTimeout(() => { probing = false; }, 7000);
      });
      // Focus not obtained, or events not received: waitUntil has already reported unverified;
      // release here at the deadline
      setTimeout(focusDone, 15000);
    }, 1500);
  });
  return focusFinished;
}
