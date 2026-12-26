// Text fields: EditText (extends TextView), and focus on View (focusable, isFocused, focus(),
// blur(), the focus / blur events).
//
// Following the general rules for binding classes: free when created, JS is the source of truth for
// state, read back as written; text and selection, which the user changes, are state the system
// also changes (read from the native side while attached, read back from JS when detached); actions
// throw InvalidStateError while free; listeners can be added while free and are installed on the
// native side only when attached.
//
// Decisions:
// - The selection is one state, selection: { start, end } (UTF-16 indices), not two, selectionStart
//   / selectionEnd
// - The keyboard's action key (and the hardware Enter) is the imeaction event, carrying action;
//   preventDefault() in a listener skips the system's default action
// - beforeinput is dispatched synchronously and is cancelable (not cancelable during IME
//   composition); only user input dispatches it, writing text from code does not
// - Text fields are tappable by default: without default styles Java cannot take focus on touch
//   (measured), so the runtime makes it focusable in touch mode when creating it
//
// The second half attaches to the screen, and the acceptance script uses adb to tap, type (input
// text) and press keys (input keyevent). The keyboard's action keys (done, next) and IME
// composition (pinyin before a character is chosen) cannot be done with adb and need a person to
// try them on the phone.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Runs fn and collects the warnings logged meanwhile (the first argument of console.warn), joined
 * with ' | '; an empty string if there were none
 * @param {() => unknown} fn
 */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds. true if it became true
 * @param {() => boolean} fn @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/** @param {unknown} s */
const sel = (s) => {
  const o = /** @type {{ start: number, end: number } | null} */ (s);
  return o === null ? 'null' : o.start + ',' + o.end;
};

/**
 * How much the keyboard takes (dp, bottom edge); -1 if the insets are unavailable
 * @param {Activity} activity
 */
const imeBottom = (activity) => {
  const insets = activity.windowInsets;
  return insets === null ? -1 : insets.ime.bottom;
};

/** @param {import("../main.js").StepContext} ctx */
export async function stepInput(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 输入框 ---');

  // ===== Focus on View: a free view =====
  /** @type {any} */
  const plainView = new View();
  /** @type {any} */
  const plainText = new TextView();
  assert('View 的 focusable 默认 auto', plainView.focusable, 'auto');
  assert('TextView 的 focusable 默认 auto', plainText.focusable, 'auto');
  assert('自由的 View：isFocused 是 null', plainView.isFocused, null);
  assert('自由的 View：findFocus() 是 null', /** @type {any} */ (plainView).findFocus(), null);
  assert('自由的视图 focus() 抛 InvalidStateError', thrown(() => plainView.focus()), 'InvalidStateError');
  assert('自由的视图 blur() 抛 InvalidStateError', thrown(() => plainView.blur()), 'InvalidStateError');

  assert('有 EditText 这个类', typeof (/** @type {any} */ (globalThis)).EditText, 'function');
  if (typeof (/** @type {any} */ (globalThis)).EditText !== 'function') return;
  const EditTextClass = /** @type {any} */ (globalThis).EditText;

  // ===== A free text field: defaults =====
  /** @type {any} */
  const field = new EditTextClass();
  assert('EditText 是 TextView', field instanceof TextView, true);
  assert('EditText 是 View', field instanceof View, true);
  assert('建出来是自由的', field.activity, null);
  assert('text 默认是空串', field.text, '');
  assert('selection 默认是 0,0', sel(field.selection), '0,0');
  assert('selection 读出来是冻结的', Object.isFrozen(field.selection), true);
  assert('hint 默认是 null', field.hint, null);
  assert('hintTextColor 默认 #00000099（实测）', field.hintTextColor, '#00000099');
  assert('inputType 默认 text', field.inputType, 'text');
  assert('isMultiline 默认 true（实测：Java 默认是多行）', field.isMultiline, true);
  assert('autoCapitalize 默认 none', field.autoCapitalize, 'none');
  assert('isAutoCorrectEnabled 默认 false', field.isAutoCorrectEnabled, false);
  assert('isSuggestionsEnabled 默认 true', field.isSuggestionsEnabled, true);
  assert('imeAction 默认 unspecified', field.imeAction, 'unspecified');
  assert('maxLength 默认 null（不限）', field.maxLength, null);
  assert('showSoftInputOnFocus 默认 true', field.showSoftInputOnFocus, true);
  assert('isCursorVisible 默认 true', field.isCursorVisible, true);
  assert('输入框的 focusable 默认 focusableInTouchMode（默认能点）', field.focusable, 'focusableInTouchMode');
  assert('输入框默认可点（实测）', field.isClickable, true);
  assert('输入框默认可长按（实测）', field.isLongClickable, true);
  assert('自由时 isFocused 是 null', field.isFocused, null);
  assert('继承 TextView 的 textSize（默认 14）', field.textSize, 14);

  assert('自由的输入框 focus() 抛 InvalidStateError', thrown(() => field.focus()), 'InvalidStateError');

  // ===== Written while free, read back as written =====
  field.hint = '提示';
  assert('hint 读回写进去的', field.hint, '提示');
  field.hint = null;
  assert('hint 写 null 是 null', field.hint, null);
  field.hint = undefined;
  assert('hint 写 undefined 是 null', field.hint, null);
  field.hint = 5;
  assert("hint 写 5 是 '5'", field.hint, '5');
  field.hintTextColor = '#FF0000';
  assert('hintTextColor 原样读回', field.hintTextColor, '#FF0000');
  assert('hintTextColor 写错：打警告、值不变',
         warnings(() => { field.hintTextColor = 'nope'; }) !== '' && field.hintTextColor === '#FF0000', true);
  for (const name of ['uri', 'email', 'password', 'visiblePassword', 'number', 'signedNumber', 'decimal',
                      'signedDecimal', 'numberPassword', 'phone', 'datetime', 'date', 'time', 'none', 'text']) {
    field.inputType = name;
    assert('inputType 写 ' + name + ' 读回 ' + name, field.inputType, name);
  }
  assert("inputType 写错名字：打警告、值不变",
         warnings(() => { field.inputType = 'numeric'; }) !== '' && field.inputType === 'text', true);
  assert('inputType 写错名字的警告列出全部可选值',
         warnings(() => { field.inputType = 'numeric'; }).includes('signedDecimal'), true);
  field.isMultiline = false;
  assert('isMultiline 读回 false', field.isMultiline, false);
  field.isMultiline = 'yes';
  assert("isMultiline 写 'yes' 是 true（照 Web IDL 转布尔）", field.isMultiline, true);
  for (const name of ['characters', 'words', 'sentences', 'none']) {
    field.autoCapitalize = name;
    assert('autoCapitalize 写 ' + name + ' 读回 ' + name, field.autoCapitalize, name);
  }
  assert('autoCapitalize 写错：打警告、值不变',
         warnings(() => { field.autoCapitalize = 'all'; }) !== '' && field.autoCapitalize === 'none', true);
  field.isAutoCorrectEnabled = true;
  assert('isAutoCorrectEnabled 读回 true', field.isAutoCorrectEnabled, true);
  field.isAutoCorrectEnabled = false;
  field.isSuggestionsEnabled = false;
  assert('isSuggestionsEnabled 读回 false', field.isSuggestionsEnabled, false);
  field.isSuggestionsEnabled = true;
  for (const name of ['none', 'go', 'search', 'send', 'next', 'done', 'previous', 'unspecified']) {
    field.imeAction = name;
    assert('imeAction 写 ' + name + ' 读回 ' + name, field.imeAction, name);
  }
  assert('imeAction 写错：打警告、值不变',
         warnings(() => { field.imeAction = 'enter'; }) !== '' && field.imeAction === 'unspecified', true);
  field.maxLength = 8;
  assert('maxLength 读回 8', field.maxLength, 8);
  field.maxLength = 3.9;
  assert('maxLength 写 3.9 是 3（向零取整）', field.maxLength, 3);
  field.maxLength = '6';
  assert("maxLength 写 '6' 是 6", field.maxLength, 6);
  assert('maxLength 写负数抛 RangeError', thrown(() => { field.maxLength = -1; }), 'RangeError');
  assert("maxLength 写 'abc' 抛 TypeError", thrown(() => { field.maxLength = 'abc'; }), 'TypeError');
  assert('maxLength 写错时值不变', field.maxLength, 6);
  field.maxLength = null;
  assert('maxLength 写 null 是不限', field.maxLength, null);
  field.showSoftInputOnFocus = false;
  assert('showSoftInputOnFocus 读回 false', field.showSoftInputOnFocus, false);
  field.showSoftInputOnFocus = true;
  field.isCursorVisible = false;
  assert('isCursorVisible 读回 false', field.isCursorVisible, false);
  field.isCursorVisible = true;
  for (const name of ['auto', 'notFocusable', 'focusable', 'focusableInTouchMode']) {
    plainView.focusable = name;
    assert('focusable 写 ' + name + ' 读回 ' + name, plainView.focusable, name);
  }
  assert('focusable 写错：打警告、值不变',
         warnings(() => { plainView.focusable = 'yes'; }) !== '' && plainView.focusable === 'focusableInTouchMode', true);
  plainView.focusable = 'auto';

  // Selection: UTF-16 indices, checked even while free and clamped to the length of the content;
  // after writing text the cursor goes back to 0 (measured, Java does the same)
  field.text = 'hello';
  assert('写 text 之后 selection 回到 0,0', sel(field.selection), '0,0');
  field.selection = { start: 1, end: 3 };
  assert('selection 读回 1,3', sel(field.selection), '1,3');
  field.selection = { start: 2, end: 2 };
  assert('selection 写成光标 2,2', sel(field.selection), '2,2');
  field.selection = { start: '1', end: 4.7 };
  assert("selection 的值照整数转换（'1'、4.7 → 1、4）", sel(field.selection), '1,4');
  field.selection = { start: 3, end: 99 };
  assert('selection 超出内容的长度夹到长度上', sel(field.selection), '3,5');
  assert('selection 写负数抛 RangeError', thrown(() => { field.selection = { start: -1, end: 2 }; }), 'RangeError');
  assert('selection 的 start 比 end 大抛 RangeError', thrown(() => { field.selection = { start: 3, end: 1 }; }), 'RangeError');
  assert('selection 少了 end 抛 TypeError', thrown(() => { field.selection = { start: 1 }; }), 'TypeError');
  assert('selection 写数抛 TypeError', thrown(() => { field.selection = 3; }), 'TypeError');
  assert('selection 写 null 抛 TypeError', thrown(() => { field.selection = null; }), 'TypeError');
  assert('selection 写错时值不变', sel(field.selection), '3,5');
  field.text = '';

  // ===== Explicitly not bound: the Java way of writing it =====
  for (const name of ['setSelection', 'getSelectionStart', 'getSelectionEnd', 'selectionStart', 'selectionEnd',
                      'selectAll', 'extendSelection', 'setInputType', 'setRawInputType', 'setImeOptions',
                      'imeOptions', 'setImeActionLabel', 'setFilters', 'filters', 'addTextChangedListener',
                      'setOnEditorActionListener', 'setHint', 'setKeyListener', 'keyListener']) {
    assert('EditText 上没有 ' + name, name in field, false);
  }
  for (const name of ['requestFocus', 'clearFocus', 'setFocusable', 'isFocusable', 'setFocusableInTouchMode',
                      'isFocusableInTouchMode', 'setOnFocusChangeListener']) {
    assert('View 上没有 ' + name, name in plainView, false);
  }

  // ===== Event classes =====
  const any = /** @type {any} */ (globalThis);
  assert('有 BeforeInputEvent 这个类', typeof any.BeforeInputEvent, 'function');
  assert('有 ImeActionEvent 这个类', typeof any.ImeActionEvent, 'function');
  if (typeof any.BeforeInputEvent === 'function') {
    const made = new any.BeforeInputEvent('beforeinput', { start: 1, end: 3, data: 'x', isComposing: true, cancelable: true });
    assert('new BeforeInputEvent 的字段', [made.start, made.end, made.data, made.isComposing].join(','), '1,3,x,true');
    assert('BeforeInputEvent 的字段只读', thrown(() => { made.data = 'y'; }), 'TypeError');
    assert('BeforeInputEvent 是 Event', made instanceof Event, true);
  }
  if (typeof any.ImeActionEvent === 'function') {
    const made = new any.ImeActionEvent('imeaction', { action: 'done' });
    assert('new ImeActionEvent 的 action', made.action, 'done');
  }

  // ===== Attach to the screen =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const insets = activity.windowInsets;
  screen.paddingTop = insets === null ? 60 : insets.systemBars.top + 16;
  screen.paddingStart = 16;
  screen.paddingEnd = 16;
  const label = new TextView();
  label.text = '输入框这一步';
  label.textSize = 18;
  field.hint = '在这里输入';
  field.textSize = 20;
  field.layout.width = 'matchParent';
  field.layout.height = 56;
  field.background = new ColorDrawable('#eef0f6');
  plainText.text = '不能得焦点的字';
  screen.addView(label);
  screen.addView(field);
  screen.addView(plainText);

  // Listeners added before attaching: installed on the native side only when attached
  /** @type {any[]} */
  const before = [];
  let inputs = 0;
  let selectionChanges = 0;
  /** @type {string[]} */
  const focusLog = [];
  field.addEventListener('beforeinput', (/** @type {any} */ e) => {
    before.push({ start: e.start, end: e.end, data: e.data, isComposing: e.isComposing, cancelable: e.cancelable,
                  isClass: typeof any.BeforeInputEvent === 'function' && e instanceof any.BeforeInputEvent,
                  textThen: field.text });
  });
  field.addEventListener('input', () => { inputs++; });
  field.addEventListener('selectionchange', () => { selectionChanges++; });
  field.addEventListener('focus', () => { focusLog.push('focus'); });
  field.addEventListener('blur', () => { focusLog.push('blur'); });

  activity.contentView = screen;
  await sleep(400);
  assert('挂上之后 isFocused 是 false', field.isFocused, false);
  assert('挂上之后还没聚焦时 activity.currentFocus 是 null', /** @type {any} */ (activity).currentFocus, null);
  assert('挂上之后还没聚焦时 screen.findFocus() 是 null', /** @type {any} */ (screen).findFocus(), null);
  assert('activity.currentFocus 只读，写抛 TypeError',
         thrown(() => { /** @type {any} */ (activity).currentFocus = field; }), 'TypeError');
  assert('挂上之后 text 还是空串', field.text, '');
  assert('不能得焦点的 TextView：focus() 是 false', plainText.focus(), false);
  assert('不能得焦点的 TextView：isFocused 是 false', plainText.isFocused, false);

  // ---- focus(): takes focus, brings up the keyboard ----
  assert('focus() 是 true', field.focus(), true);
  assert('focus() 之后 isFocused 是 true', field.isFocused, true);
  assert('focus() 之后 activity.currentFocus 是 field', /** @type {any} */ (activity).currentFocus === field, true);
  assert('focus() 之后 screen.findFocus() 是 field', /** @type {any} */ (screen).findFocus() === field, true);
  assert('focus() 之后 field.findFocus() 是 field', /** @type {any} */ (field).findFocus() === field, true);
  assert('focus() 之后别的子树 plainText.findFocus() 是 null', /** @type {any} */ (plainText).findFocus(), null);
  assert('focus 事件来了', await waitFor(() => focusLog.includes('focus'), 2000), true);
  assert('键盘弹出来了（windowInsets.ime 的底边大于 0）', await waitFor(() => imeBottom(activity) > 0, 4000), true);

  // ---- Typing: one beforeinput per character, followed by input and selectionchange ----
  request('type hello');
  assert('打字之后内容是 hello', await waitFor(() => field.text === 'hello', 5000), true);
  assert('光标在最后 5,5', sel(field.selection), '5,5');
  assert('beforeinput 来了 5 次', before.length, 5);
  assert('beforeinput 的 data 一个字一个', before.map((e) => e.data).join(''), 'hello');
  assert('beforeinput 的 start、end 是要换掉的那一段', before.map((e) => e.start + '-' + e.end).join(' '), '0-0 1-1 2-2 3-3 4-4');
  assert('beforeinput 是 BeforeInputEvent', before.every((e) => e.isClass), true);
  assert('beforeinput 不是组字，可以取消', before.every((e) => e.isComposing === false && e.cancelable === true), true);
  assert('beforeinput 派发时内容还没改（当场派发）', before.map((e) => e.textThen.length).join(','), '0,1,2,3,4');
  assert('input 来了', await waitFor(() => inputs > 0, 2000), true);
  assert('selectionchange 来了', await waitFor(() => selectionChanges > 0, 2000), true);

  // ---- preventDefault() in beforeinput: this change is not made ----
  /** @param {any} e */
  const noDigits = (e) => { if (/\d/.test(e.data)) e.preventDefault(); };
  field.addEventListener('beforeinput', noDigits);
  request('type a1b2');
  assert('拦下数字之后内容是 helloab', await waitFor(() => field.text === 'helloab', 5000), true);
  await sleep(300);
  assert('拦下的那两次不改内容', field.text, 'helloab');
  field.removeEventListener('beforeinput', noDigits);

  // ---- maxLength: limits only user input ----
  field.maxLength = 9;
  request('type xyz123');
  assert('maxLength 9：多打的被截掉，内容是 helloabxy', await waitFor(() => field.text === 'helloabxy', 5000), true);
  await sleep(300);
  assert('maxLength 9：再等一会儿还是 9 个字', field.text, 'helloabxy');
  field.maxLength = 2;
  field.text = 'abcdef';
  assert('用代码写的不受 maxLength 限制（和 Web 一样）', field.text, 'abcdef');
  field.maxLength = null;

  // ---- Writing text from code: no beforeinput, no input ----
  const beforeCount = before.length;
  const inputCount = inputs;
  await sleep(300);
  field.text = 'abcdef';
  assert('用代码写 text 读回写进去的', field.text, 'abcdef');
  assert('用代码写 text 之后光标在 0（实测）', sel(field.selection), '0,0');
  await sleep(400);
  assert('用代码写 text 不派发 beforeinput', before.length, beforeCount);
  assert('用代码写 text 不派发 input', inputs, inputCount);

  // ---- Writing the selection: the native side follows, selectionchange comes ----
  const selBefore = selectionChanges;
  field.selection = { start: 1, end: 3 };
  assert('挂着时写 selection 读回 1,3（读原生）', sel(field.selection), '1,3');
  assert('写选区之后来了 selectionchange', await waitFor(() => selectionChanges > selBefore, 2000), true);
  field.selection = { start: 0, end: 99 };
  assert('挂着时写超出长度的 selection 夹到 0,6', sel(field.selection), '0,6');

  // ---- The delete key: deletes the selected range; beforeinput's data is an empty string ----
  field.selection = { start: 1, end: 3 };
  before.length = 0;
  request('key del');
  assert('按删除键删掉选中的 bc，内容是 adef', await waitFor(() => field.text === 'adef', 5000), true);
  assert('删除的 beforeinput：start 1、end 3、data 是空串',
         before.length === 1 ? before[0].start + ',' + before[0].end + ',' + JSON.stringify(before[0].data) : '来了 ' + before.length + ' 次',
         '1,3,""');

  // ---- Numeric keyboard: the keyboard only sends digits (Java's key filter), and beforeinput only
  // comes for digits ----
  field.inputType = 'number';
  field.text = '';
  before.length = 0;
  request('type a1b2');
  assert('inputType number：打 a1b2 只进来 12', await waitFor(() => field.text === '12', 5000), true);
  await sleep(300);
  assert('inputType number：再等一会儿还是 12', field.text, '12');
  field.inputType = 'text';

  // ---- Enter: a newline when multiline; imeaction comes first, and preventDefault() prevents the
  // newline ----
  /** @type {any[]} */
  const actions = [];
  /** @param {any} e */
  const onAction = (e) => {
    actions.push({ action: e.action, cancelable: e.cancelable,
                   isClass: typeof any.ImeActionEvent === 'function' && e instanceof any.ImeActionEvent });
  };
  field.addEventListener('imeaction', onAction);
  field.text = 'ab';
  field.selection = { start: 2, end: 2 };
  request('key enter');
  assert('多行时按回车：内容里多了一个换行', await waitFor(() => field.text === 'ab\n', 5000), true);
  assert('按回车来了一次 imeaction', actions.length, 1);
  assert('硬件回车的 imeaction：action 是 unspecified（系统报的就是这个）', actions[0] && actions[0].action, 'unspecified');
  assert('imeaction 是 ImeActionEvent、可以取消', actions[0] && actions[0].isClass && actions[0].cancelable, true);
  /** @param {any} e */
  const swallow = (e) => { e.preventDefault(); };
  field.addEventListener('imeaction', swallow);
  actions.length = 0;
  request('key enter');
  await waitFor(() => actions.length > 0, 3000);
  await sleep(500);
  assert('imeaction 里 preventDefault()：不换行', field.text, 'ab\n');
  assert('拦下的回车只来一次 imeaction（按下、抬起不重复派发）', actions.length, 1);
  field.removeEventListener('imeaction', swallow);

  // Single line: Enter does not insert a newline
  field.isMultiline = false;
  field.imeAction = 'done';
  field.text = 'one';
  field.selection = { start: 3, end: 3 };
  actions.length = 0;
  request('key enter');
  assert('单行时按回车也来 imeaction', await waitFor(() => actions.length > 0, 3000), true);
  await sleep(300);
  assert('单行时按回车不换行', field.text, 'one');
  field.removeEventListener('imeaction', onAction);
  field.isMultiline = true;
  field.imeAction = 'unspecified';

  // ---- blur(): loses focus, hides the keyboard ----
  // The adb key presses took the window out of touch mode. Outside touch mode (with a hardware
  // keyboard, using the arrow keys), after blur() the system gives focus to the first focusable
  // view from the top, which here is the field itself (Android's behavior). Tap elsewhere first to
  // return to touch mode
  let labelTaps = 0;
  label.addEventListener('click', () => { labelTaps++; });
  request('tap 输入框这一步');
  assert('点了一下上面的字（回到触屏模式）', await waitFor(() => labelTaps > 0, 15000), true);
  if (!field.isFocused) field.focus();
  focusLog.length = 0;
  field.blur();
  assert('blur() 之后 isFocused 是 false', field.isFocused, false);
  assert('blur() 之后 activity.currentFocus 回到 null', /** @type {any} */ (activity).currentFocus, null);
  assert('blur() 之后 screen.findFocus() 回到 null', /** @type {any} */ (screen).findFocus(), null);
  assert('blur 事件来了', await waitFor(() => focusLog.includes('blur'), 2000), true);
  assert('键盘收起来了（ime 的底边回到 0）', await waitFor(() => imeBottom(activity) === 0, 4000), true);

  // ---- Tap to take focus (tappable by default) ----
  field.text = '点这个输入框';
  focusLog.length = 0;
  request('tap 点这个输入框');
  assert('点一下输入框：来了 focus', await waitFor(() => focusLog.includes('focus'), 15000), true);
  assert('点一下输入框：isFocused 是 true', field.isFocused, true);
  assert('点一下输入框：activity.currentFocus 是 field', /** @type {any} */ (activity).currentFocus === field, true);
  assert('点一下输入框：screen.findFocus() 是 field', /** @type {any} */ (screen).findFocus() === field, true);
  field.blur();
  await waitFor(() => imeBottom(activity) === 0, 4000);

  // ---- showSoftInputOnFocus = false: taking focus does not bring up the keyboard ----
  field.showSoftInputOnFocus = false;
  assert('showSoftInputOnFocus false：focus() 还是 true', field.focus(), true);
  await sleep(1200);
  assert('showSoftInputOnFocus false：键盘没弹出来', imeBottom(activity), 0);
  field.blur();
  field.showSoftInputOnFocus = true;

  // ---- focusable: a view that cannot take focus does not get it ----
  field.focusable = 'notFocusable';
  assert("focusable 'notFocusable'：focus() 是 false", field.focus(), false);
  field.focusable = 'focusableInTouchMode';
  plainText.focusable = 'focusableInTouchMode';
  assert("TextView 设成 'focusableInTouchMode'：focus() 是 true", plainText.focus(), true);
  plainText.blur();

  // ---- Detach: what the user typed and the selection are read back into JS, and are still there
  // when put back ----
  field.focus();
  await waitFor(() => imeBottom(activity) > 0, 4000);
  field.text = '';
  request('type kept');
  assert('拿下来之前打了 kept', await waitFor(() => field.text === 'kept', 5000), true);
  field.blur();
  await waitFor(() => imeBottom(activity) === 0, 4000);
  screen.removeView(field);
  assert('拿下来之后 text 是打的那几个字（读回 JS）', field.text, 'kept');
  assert('拿下来之后 selection 读回 JS', sel(field.selection), '4,4');
  assert('拿下来之后 isFocused 是 null', field.isFocused, null);
  assert('拿下来之后 field.findFocus() 是 null', /** @type {any} */ (field).findFocus(), null);
  screen.addView(field, { index: 1 });
  await sleep(300);
  assert('放回去 text 还是 kept', field.text, 'kept');

  if (ctx.destroyedActivity !== undefined) {
    assert('已销毁的 activity.currentFocus 是 null',
           /** @type {any} */ (ctx.destroyedActivity).currentFocus, null);
  }

  activity.contentView = null;
  await sleep(200);
}
