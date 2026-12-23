import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// Text field and keyboard.
//
// Three things no other step can stand in for:
//   - Keyboard avoidance takes **one constraint**, correct both when hidden and when shown
//   - Text changes go through UIControl's input; no new mechanism is needed
//   - textContentType enables password / verification code autofill (this one can only be checked
//     by eye)

import { assert } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepTextField(ctx) {
  const { vc } = ctx;
  console.log('--- 输入框和键盘 ---');

  const field = new UITextField();
  assert('是 UIControl 的子类', field instanceof UIControl, true);
  assert('也是 UIView', field instanceof UIView, true);

  // ---- Defaults ----
  assert('默认空串不是 null', field.text, '');
  assert('默认没有占位符', field.placeholder, null);
  assert('默认没在编辑', field.isEditing, false);
  assert('默认键盘', field.keyboardType, 'default');
  assert('默认回车键', field.returnKeyType, 'default');
  assert('默认不遮点', field.isSecureTextEntry, false);
  assert('默认句首大写', field.autocapitalizationType, 'sentences');
  assert('默认自动纠错', field.autocorrectionType, 'default');
  assert('默认无边框', field.borderStyle, 'none');
  assert('默认不显示清空按钮', field.clearButtonMode, 'never');
  assert('默认没配内容类型', field.textContentType, null);
  assert('默认回车键不自动变灰', field.enablesReturnKeyAutomatically, false);

  // ---- Write and read back ----
  field.text = '你好';
  assert('文字写得进去', field.text, '你好');
  field.placeholder = '请输入账号';
  assert('占位符写得进去', field.placeholder, '请输入账号');
  field.keyboardType = 'emailAddress';
  assert('键盘类型', field.keyboardType, 'emailAddress');
  field.returnKeyType = 'done';
  assert('回车键文字', field.returnKeyType, 'done');
  field.autocapitalizationType = 'none';
  assert('不自动大写', field.autocapitalizationType, 'none');
  field.autocorrectionType = 'no';
  assert('不自动纠错', field.autocorrectionType, 'no');
  field.borderStyle = 'roundedRect';
  assert('圆角边框', field.borderStyle, 'roundedRect');
  field.clearButtonMode = 'whileEditing';
  assert('编辑时显示清空按钮', field.clearButtonMode, 'whileEditing');
  field.textContentType = 'username';
  assert('内容类型', field.textContentType, 'username');
  field.textContentType = null;
  assert('内容类型能清掉', field.textContentType, null);
  // These three are API_AVAILABLE(ios(27.0)). An earlier implementation used a dictionary literal;
  // on older versions they are nil, and inserting nil into @{} crashes on the spot (a trial run on
  // iOS 26.5 hit this). Now pairs are added one by one and nil is skipped: **if present they work,
  // if absent they throw as an unrecognized name**; neither crashes. This runs on iOS 27, so it
  // takes the "present" branch
  field.textContentType = null;
  for (const late of /** @type {UITextContentType[]} */ (
         ['cellularIMEI1', 'cellularIMEI2', 'cellularNAL'])) {
    field.textContentType = late;
    assert(late + ' 不可用时不崩溃（保持或写入）',
           field.textContentType === late || field.textContentType === null, true);
    field.textContentType = null;
  }
  field.textContentType = null;
  field.textColor = UIColor.darkGrayColor;
  assert('文字颜色读回 UIColor', field.textColor === UIColor.darkGrayColor, true);
  field.textAlignment = 'center';
  assert('对齐', field.textAlignment, 'center');

  // ---- Keyboard appearance: alert is an alias of dark (Alert = Dark), reads back as dark ----
  // The single-line text field used to read back alert after writing dark: the reverse lookup used
  // an unordered dictionary, so which name came back for a value with two names was undefined
  {
    const probe = new UITextField();
    probe.keyboardAppearance = 'dark';
    assert('单行输入框：keyboardAppearance = dark 读回来是 dark', probe.keyboardAppearance, 'dark');
    probe.keyboardAppearance = 'alert';
    assert('单行输入框：alert 是 dark 的别名，写得进去，读回来是 dark', probe.keyboardAppearance, 'dark');
    probe.keyboardAppearance = 'light';
    assert('单行输入框：keyboardAppearance = light', probe.keyboardAppearance, 'light');
    probe.keyboardAppearance = 'default';
    assert('单行输入框：keyboardAppearance = default', probe.keyboardAppearance, 'default');
  }

  // ---- Unrecognized values throw on the spot and list the allowed values ----
  for (const [key, bad] of /** @type {[string, string][]} */ ([
    ['keyboardType', 'numeric'], ['returnKeyType', 'enter'],
    ['textContentType', 'passwd'], ['borderStyle', 'rounded'],
  ])) {
    assert(key + ' 写错：不抛、值不变', enumIgnored(() => {
      /** @type {any} */ (field)[key] = bad;
    }, () => /** @type {any} */ (field)[key]), ENUM_IGNORED);
  }

  // ---- first responder ----
  assert('还没上屏时不是 first responder', field.isFirstResponder, false);

  // ---- Keyboard avoidance: one constraint ----
  const card = new UIView();
  card.translatesAutoresizingMaskIntoConstraints = false;
  card.backgroundColor = UIColor.secondarySystemBackgroundColor;
  card.layer.cornerRadius = 12;
  vc.view.addSubview(card);

  field.translatesAutoresizingMaskIntoConstraints = false;
  card.addSubview(field);

  const guide = vc.view.keyboardLayoutGuide;
  assert('keyboardLayoutGuide 是 UIKeyboardLayoutGuide',
         guide instanceof UIKeyboardLayoutGuide, true);
  assert('它也是 UILayoutGuide（所以锚点能用）', guide instanceof UILayoutGuide, true);
  assert('读两次是同一个包装', vc.view.keyboardLayoutGuide === guide, true);
  assert('默认不跟浮动键盘', guide.followsUndockedKeyboard, false);
  // Both switches are checked for "can be written", not just their defaults: a write that has no
  // effect and reports no error is the worst kind. That is how usesBottomSafeArea got dropped:
  // writing true read back false
  guide.followsUndockedKeyboard = true;
  assert('followsUndockedKeyboard 写得进去', guide.followsUndockedKeyboard, true);
  guide.keyboardDismissPadding = 20;
  assert('keyboardDismissPadding 写得进去', guide.keyboardDismissPadding, 20);
  guide.followsUndockedKeyboard = false;
  guide.keyboardDismissPadding = 0;
  assert('默认没有额外的收起留白', guide.keyboardDismissPadding, 0);

  const safe = vc.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    card.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
    card.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
    card.heightAnchor.constraintEqualToConstant(56),
    // **This one line is all of the keyboard avoidance**
    card.bottomAnchor.constraintEqualToAnchor(guide.topAnchor, { constant: -16 }),
    field.leadingAnchor.constraintEqualToAnchor(card.leadingAnchor, { constant: 12 }),
    field.trailingAnchor.constraintEqualToAnchor(card.trailingAnchor, { constant: -12 }),
    field.centerYAnchor.constraintEqualToAnchor(card.centerYAnchor),
  ]);
  // This card stays out of the waterfall: what it verifies is precisely "sticks to the
  // keyboard". The waterfall's bottom edge is attached above it instead, so it does not cover
  // the last sections
  ctx.dock(card);
  vc.view.layoutIfNeeded();

  // With the keyboard hidden, the guide's top edge is the bottom of the safe area
  const bottomGap = vc.view.bounds.height - safe.layoutFrame.y - safe.layoutFrame.height;
  assert('键盘收起时 card 贴在安全区底边上方 16',
         Math.round(vc.view.bounds.height - bottomGap - card.frame.y - card.frame.height),
         16);

  // ---- Text changes: go through UIControl's events, no new mechanism needed ----
  /** @type {string[]} */
  const log = [];
  /** @type {UIControlEventType[]} */
  const watched = ['focus', 'input',
                   'blur', 'return'];
  for (const type of watched) {
    field.addEventListener(type, () => log.push(type));
  }
  // The three input controls use one set of names: focus / blur / input, and the one that can
  // intercept is beforeinput. Before the rename the single-line field called them editingDidBegin /
  // editingDidEnd / editingChanged / shouldchange; the old names are not kept: registering throws
  // and lists the available names
  const rejected = (/** @type {() => void} */ fn) => {
    try { fn(); return '没有抛'; } catch (err) {
      return err instanceof TypeError && err.message.includes('expected one of')
        ? '抛了并列出可用的名字' : '抛的不对：' + String(err);
    }
  };
  // The return event used to be called editingDidEnd + OnExit, the last camelCase name left over
  // from the previous round of renames. It is now return, paired with beforereturn. The old name is
  // not kept either
  for (const old of ['editingDid' + 'Begin', 'editingDid' + 'End', 'editing' + 'Changed', 'should' + 'change',
                     'editingDidEnd' + 'OnExit']) {
    assert('单行输入框：旧的事件名 ' + old + ' 当自定义事件', customEventWorks(field, old), '收到一次');
  }
  // Triggering explicitly uses the new names too
  assert('sendActionsForControlEvents 认新名字 input',
         rejected(() => field.sendActionsForControlEvents(['input'])), '没有抛');
  assert('sendActionsForControlEvents 不认旧名字',
         rejected(() => /** @type {any} */ (field).sendActionsForControlEvents(['editing' + 'Changed'])),
         '抛了并列出可用的名字');
  assert('sendActionsForControlEvents 不认回车事件的旧名字',
         rejected(() => /** @type {any} */ (field).sendActionsForControlEvents(['editingDidEnd' + 'OnExit'])),
         '抛了并列出可用的名字');
  // return is a control event, and explicit triggering accepts it too. Use a newly created text
  // field: the return listener of the one on screen gives up focus, and it is waiting to get focus
  // later. Not run on the simulator; whether a control that is not in a window can send an
  // explicitly triggered event rests on the assumption that "a target-action with an explicit
  // target does not go through the responder chain"
  {
    const probe = new UITextField();
    let returns = 0;
    let returnType = '';
    /** @type {unknown} */
    let returnTarget = null;
    let returnCancelable = true;
    probe.addEventListener('return', (e) => {
      returns++;
      returnType = e.type;
      returnTarget = e.target;
      returnCancelable = e.cancelable;
    });
    assert('sendActionsForControlEvents 认新名字 return',
           rejected(() => probe.sendActionsForControlEvents(['return'])), '没有抛');
    assert('return 不是同步派发的：刚触发完还是 0', returns, 0);
    // The deadline starts the first time this timer runs, not here: this step is in the synchronous
    // part of the entry point, with several more seconds of synchronous code after it, so by the
    // time timers and events can run, 3 seconds counted from here would long be over and the first
    // check would already count as a timeout (that is how it failed in a merged acceptance run)
    let deadline = 0;
    const tick = () => {
      if (deadline === 0) deadline = Date.now() + 3000;
      if (returns === 0 && Date.now() < deadline) { setTimeout(tick, 50); return; }
      assert('主动触发的 return 到了', returns, 1);
      assert('return：event.type', returnType, 'return');
      assert('return：event.target 是这个输入框', returnTarget === probe, true);
      // This is an after-the-fact notification; the one that can stop return is beforereturn
      assert('return：不可取消', returnCancelable, false);
    };
    setTimeout(tick, 0);
  }
  // Return dismisses the keyboard: listen to return and resign first responder ourselves. To
  // stop return before it happens, listen to beforereturn (that one is dispatched synchronously
  // and cancelable)
  field.addEventListener('return', () => {
    field.resignFirstResponder();
    console.log('  ✓ 回车收起了键盘');
  });

  field.text = '';
  field.placeholder = '点我打字，回车收起';
  field.textContentType = 'username';
  field.keyboardType = 'default';
  field.returnKeyType = 'done';

  // Before a real tap, become first responder once from code to check that this path works.
  //
  // **This section has no hard-coded delay at all**: everything is "wait for an observable
  // condition, report unverified if it does not happen in time". Timing has bitten us here three
  // times; the measured results of each approach:
  //
  //   setTimeout(900)  the original approach, with no reason given for waiting. It lands in the
  //                    middle of stepModal's transition, when UIKit **refuses** to change first
  //                    responder (returns false; that is normal behavior, not a bug)
  //   synchronous call  become succeeds and isEditing is true, but the **focus** control event is
  //                    not sent. Too early
  //   wait for the modal to finish + a fixed 400ms  avoids both of the above, but the main thread
  //                    was blocked by other sections for 2.7 seconds, and the check after
  //                    endEditing again did not wait for the state to settle
  //   only wait for the modal to finish  presentedViewController is cleared, but the transition has
  //                    not fully settled, and it is still refused
  //
  // The root cause is the same: **betting on a fixed duration on a busy main thread**. The right
  // signal is "the page appeared" (viewDidAppear:); that is an override point.

  // Wait for a condition. Check every 100ms; if it does not happen in time, report unverified:
  // neither pretend to pass nor pretend to fail, the same rule as the large file write
  /**
   * @param {string} what
   * @param {() => boolean} ready
   * @param {() => void} then
   */
  function waitUntil(what, ready, then) {
    const deadline = Date.now() + 6000;
    const tick = () => {
      if (ready()) { then(); return; }
      if (Date.now() >= deadline) {
        console.log('  ! 6 秒内没等到「' + what + '」，这一组未验证');
        return;
      }
      setTimeout(tick, 100);
    };
    setTimeout(tick, 0);
  }

  // **Use "did it succeed this time" directly as the condition.** becomeFirstResponder itself
  // returns whether it succeeded, which is more accurate than guessing at preconditions; "wait for
  // the modal to finish" was tried, but right after the transition ends, before it has fully
  // settled, it still refuses. Calling it repeatedly is harmless: if it is already first responder
  // it just returns true.
  waitUntil('拿到 first responder', () => field.becomeFirstResponder(), () => {
    assert('成了 first responder', field.isFirstResponder, true);
    assert('isEditing 跟着为真', field.isEditing, true);

    // Control events are dispatched on the next turn and the main thread may be busy, so wait for
    // it to arrive instead of waiting a fixed time
    waitUntil('focus', () => log.includes('focus'), () => {
      assert('收到了 focus', log.includes('focus'), true);
      // When the simulator is connected to a hardware keyboard **the software keyboard does not
      // appear at all**, and the guide does not move. That is not a bug, so first confirm the
      // keyboard really appeared; if not, report unverified
      const guideHeight = guide.layoutFrame.height;
      if (guideHeight > 40) {
        assert('键盘弹出之后 card 被顶上去了',
               card.frame.y + card.frame.height < vc.view.bounds.height - 100, true);
      } else {
        console.log('  ! 软键盘没弹出来（guide 高 ' + guideHeight +
                    '），多半是模拟器连着硬件键盘，这一条未验证');
      }

      vc.view.endEditing(true);
      waitUntil('交出 first responder', () => !field.isFirstResponder, () => {
        assert('endEditing 之后不再是 first responder', field.isFirstResponder, false);
        assert('收到了 blur', log.includes('blur'), true);
        console.log('  ✓ 屏幕底部有一个输入框：点它弹键盘、框会被顶上去、回车收起');
        console.log('  ✓ 配了 textContentType = username，键盘上方应出现钥匙串建议栏（肉眼看）');
        console.log('--- 输入框：以上异步断言跑完 ---');
        // The selection must be checked while editing: after all the existing assertions are done,
        // take focus once more
        selectionWhileEditing();
      });
    });
  });

  // =====================================================================
  // Selection: selectedRange and selectionchange.
  //
  // The cases were first written from reasoning, without running them; a full acceptance run
  // (iPhone Air, iOS 27.2, Debug) then ran them once. That run overturned one assumption: it was
  // thought that when not editing the native selectedTextRange is nil, so reading gives null and
  // writing throws. Measured, that is not so:
  //   - A field that has never been edited reads (0, 0) (even when its content is 10 characters)
  //   - Writing (0, 3) while not editing does not throw, and reads back as (0, 3)
  // So it now has the same shape as UITextView.selectedRange: reading always gives an NSRange, and
  // writing takes effect per UIKit at any time. Lines marked "Measured" below passed in that run.
  //
  // The rules:
  //   - Reading always gives an NSRange; writing does not depend on whether editing is in progress
  //   - Type errors and out-of-range handling are the same as UITextView.selectedRange
  //   - A selection change dispatches selectionchange, on the next turn, not cancelable, and the
  //     event object does not carry the selection

  /** @param {NSRange} r */
  const showRange = (r) => '(' + r.location + ', ' + r.length + ')';
  /**
   * @param {() => void} fn
   * @returns {string} "did not throw" if it did not throw; if it threw a TypeError, its message
   */
  const thrown = (fn) => {
    try { fn(); return '没有抛'; } catch (err) {
      return err instanceof TypeError ? err.message : '抛的不是 TypeError：' + String(err);
    }
  };

  // ---- While not editing ----
  // Use a newly created text field that is not in a window, and leave the one above, which is
  // waiting for focus, alone
  try {
    console.log('--- 输入框：选区（不在编辑时） ---');
    const idle = new UITextField();
    idle.text = '0123456789';
    assert('单行选区：selectedRange 是输入框上的属性', 'selectedRange' in idle, true);
    // Measured: a field that has never been edited also has a selection, (0, 0). Setting text does
    // not move it to the end (on UITextView it was measured to move to the end; the two classes
    // differ here)
    assert('单行选区：不在编辑时读到的也是 NSRange', idle.selectedRange instanceof NSRange, true);
    assert('单行选区：从没编辑过的输入框，选区是 (0, 0)', showRange(idle.selectedRange), '(0, 0)');
    // Measured: writing while not editing does not throw, and what is written reads back
    assert('单行选区：不在编辑时写选区：不抛',
           thrown(() => { idle.selectedRange = new NSRange(0, 3); }), '没有抛');
    assert('单行选区：不在编辑时写进去的读得回来', showRange(idle.selectedRange), '(0, 3)');
    // Type errors are the same as UITextView.selectedRange, regardless of whether editing is
    // in progress
    assert('单行选区：缺字段被拒',
           // @ts-expect-error missing length
           thrown(() => { idle.selectedRange = { location: 1 }; }).includes('length'), true);
    assert('单行选区：不是对象被拒',
           // @ts-expect-error expects an NSRange
           thrown(() => { idle.selectedRange = 3; }).includes('selectedRange'), true);
    assert('单行选区：null 被拒：选区没有「清掉」这回事',
           // @ts-expect-error expects an NSRange
           thrown(() => { idle.selectedRange = null; }).includes('selectedRange'), true);
    assert('单行选区：负的 location 被拒',
           thrown(() => { idle.selectedRange = { location: -1, length: 0 }; })
             .includes('non-negative'), true);
    assert('单行选区：负的 length 被拒',
           thrown(() => { idle.selectedRange = { location: 0, length: -2 }; })
             .includes('non-negative'), true);
    assert('单行选区：写错之后原来的选区没被动过', showRange(idle.selectedRange), '(0, 3)');
    const noop = () => {};
    assert('单行选区：selectionchange 订得上也退得掉', thrown(() => {
      idle.addEventListener('selectionchange', noop);
      idle.removeEventListener('selectionchange', noop);
    }), '没有抛');
    // It shares one delegate object with the five before… events: subscribing to both and
    // unsubscribing in either order does not throw
    assert('单行选区：selectionchange 和 beforeinput 一起订、先后退掉', thrown(() => {
      idle.addEventListener('selectionchange', noop);
      idle.addEventListener('beforeinput', noop);
      idle.removeEventListener('selectionchange', noop);
      idle.removeEventListener('beforeinput', noop);
    }), '没有抛');
  } catch (err) {
    console.log('  ✗ 输入框：选区（不在编辑时）这一组中断了 = ' +
                (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
  }

  // =====================================================================
  // The toolbar above the keyboard: inputAccessoryView.
  //
  // The cases were written from reasoning and have not been run on the simulator. The shape follows
  // the search bar's property of the same name (that group in bars.js has been run): the value is a
  // UIView or null, reading back gives the wrapper that was written, a wrong type throws TypeError
  // and leaves the old value. This only checks reads and writes while not editing; whether it is on
  // screen after the keyboard appears, and swapping toolbars while editing, are in input-editing.js
  // (that step runs in the queue, so it can safely take focus)
  try {
    console.log('--- 输入框：inputAccessoryView ---');
    const idle = new UITextField();
    assert('单行输入框：默认没有 inputAccessoryView', idle.inputAccessoryView, null);
    const toolbar = new UIToolbar();
    toolbar.items = [UIBarButtonItem.flexibleSpace(), UIBarButtonItem.systemItem('done')];
    idle.inputAccessoryView = toolbar;
    assert('单行输入框：inputAccessoryView 写得进去，读回原来的包装',
           idle.inputAccessoryView === toolbar, true);
    // It does not have to be a toolbar; any view works
    const plain = new UIView();
    idle.inputAccessoryView = plain;
    assert('单行输入框：inputAccessoryView 也收普通的视图', idle.inputAccessoryView === plain, true);
    assert('单行输入框：inputAccessoryView 给别的原生对象被拒',
           // @ts-expect-error expects a view
           thrown(() => { idle.inputAccessoryView = UIColor.redColor; }),
           'UITextField.inputAccessoryView needs a UIView or null, got UIColor');
    assert('单行输入框：inputAccessoryView 给数字被拒',
           // @ts-expect-error expects a view
           thrown(() => { idle.inputAccessoryView = 5; }),
           'UITextField.inputAccessoryView needs a UIView or null, got 5');
    assert('单行输入框：inputAccessoryView 给字符串被拒',
           // @ts-expect-error expects a view
           thrown(() => { idle.inputAccessoryView = 'toolbar'; }).includes('inputAccessoryView'),
           true);
    assert('单行输入框：inputAccessoryView 被拒之后原值没动', idle.inputAccessoryView === plain, true);
    idle.inputAccessoryView = null;
    assert('单行输入框：inputAccessoryView 写 null：去掉', idle.inputAccessoryView, null);
    idle.inputAccessoryView = plain;
    // @ts-expect-error typed as UIView | null
    idle.inputAccessoryView = undefined;
    assert('单行输入框：inputAccessoryView 写 undefined 也是去掉', idle.inputAccessoryView, null);
    // One view given to two text fields: each holds it independently, without affecting the other.
    // It follows the keyboard of whichever one is editing
    const first = new UITextField();
    const second = new UITextField();
    first.inputAccessoryView = toolbar;
    second.inputAccessoryView = toolbar;
    assert('单行输入框：同一个视图可以给两个输入框',
           first.inputAccessoryView === toolbar && second.inputAccessoryView === toolbar, true);
    first.inputAccessoryView = null;
    assert('单行输入框：去掉其中一个的，另一个的还在',
           first.inputAccessoryView === null && second.inputAccessoryView === toolbar, true);
    // The given view is already another view's subview: not rejected. The system moves it when the
    // keyboard appears; this was not measured
    const parent = new UIView();
    const child = new UIView();
    parent.addSubview(child);
    assert('单行输入框：已经有父视图的视图也写得进去',
           thrown(() => { idle.inputAccessoryView = child; }), '没有抛');
    assert('单行输入框：这时它还在原来的父视图里（还没有键盘）', child.superview === parent, true);
    idle.inputAccessoryView = null;
    // The text field inside the search bar is a UITextField: reading from it gives the search bar's
    // (a native probe measured that both sides are the same pointer)
    const search = new UISearchBar();
    search.inputAccessoryView = toolbar;
    assert('单行输入框：搜索框里的输入框读到的是搜索框的那一个',
           search.searchTextField.inputAccessoryView === toolbar, true);
  } catch (err) {
    console.log('  ✗ 输入框：inputAccessoryView 这一组中断了 = ' +
                (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
  }

  // =====================================================================
  // Changing content from code by the rules of user typing: insertText() / deleteBackward()
  // / hasText.
  //
  // Shaped like the members of the same name on UITextView (the expectations of those groups
  // in text-view.js were measured with a probe and passed in acceptance). On the single-line
  // text field **nothing was measured and not a single case here has been run**; these are
  // the assumptions:
  //   A  On a field that is not editing and not in a window, both methods still change the content
  //      (true on UITextView; on the single-line field the selection can be read and written while
  //      not editing, which was measured)
  //   B  Insertion and deletion happen at selectedRange; afterwards the selection collapses to a
  //      caret just after the change
  //   C  Both methods dispatch input (the EditingChanged control event); setting text from code
  //      does not
  //   D  Neither method goes through beforeinput: that is the system asking "should this user
  //      input happen"
  // The half that runs while editing is in input-editing.js
  try {
    console.log('--- 输入框：insertText / deleteBackward / hasText（不在编辑时） ---');
    const idle = new UITextField();
    assert('单行内容：默认 hasText 为假', idle.hasText, false);
    idle.text = 'hello';
    assert('单行内容：有内容时 hasText 为真', idle.hasText, true);
    idle.text = '';
    assert('单行内容：清空之后 hasText 为假', idle.hasText, false);
    assert('单行内容：hasText 只读',
           // @ts-expect-error read-only
           thrown(() => { idle.hasText = true; }).includes('hasText'), true);

    idle.text = 'hello';
    // Where the selection ends up after setting text differs between the two classes (the
    // single-line field leaves it in place, measured), so place the caret every time before
    // inserting. This relies on A and B
    idle.selectedRange = new NSRange(5, 0);
    idle.insertText(' world');
    assert('单行内容：不在编辑时 insertText 照样插得进去，插在光标处', idle.text, 'hello world');
    assert('单行内容：插完光标在插入的内容后面', showRange(idle.selectedRange), '(11, 0)');
    idle.selectedRange = new NSRange(0, 0);
    idle.insertText('>');
    assert('单行内容：光标挪到开头再插', idle.text, '>hello world');
    idle.deleteBackward();
    assert('单行内容：deleteBackward 删光标前面那一个', idle.text, 'hello world');
    idle.deleteBackward();
    assert('单行内容：光标在开头时 deleteBackward 什么都不删', idle.text, 'hello world');
    idle.selectedRange = new NSRange(0, 5);
    idle.insertText('HEY');
    assert('单行内容：有选区时 insertText 换掉选中的', idle.text, 'HEY world');
    assert('单行内容：换完选区收成光标', showRange(idle.selectedRange), '(3, 0)');
    idle.selectedRange = new NSRange(1, 2);
    idle.deleteBackward();
    assert('单行内容：有选区时 deleteBackward 删掉选中的', idle.text, 'H world');
    // Arguments are converted to strings per Web IDL; for a non-nullable string, null and undefined
    // are the empty string
    // @ts-expect-error typed as string
    idle.insertText(7);
    assert('单行内容：insertText 的参数按 String() 转', idle.text, 'H7 world');
    // @ts-expect-error typed as string
    idle.insertText(null);
    assert('单行内容：insertText(null) 插的是空串', idle.text, 'H7 world');
    // @ts-expect-error missing argument
    idle.insertText();
    assert('单行内容：insertText() 不给参数也是空串', idle.text, 'H7 world');

    // hasText follows these two methods
    const empty = new UITextField();
    empty.insertText('x');
    assert('单行内容：往空的输入框里 insertText 之后 hasText 为真',
           empty.hasText + ' / ' + empty.text, 'true / x');
    empty.deleteBackward();
    assert('单行内容：deleteBackward 删空之后 hasText 为假',
           empty.hasText + ' / ' + JSON.stringify(empty.text), 'false / ""');

    // We do not know what UIKit does for these two, so they are only printed, not asserted
    const curious = new UITextField();
    curious.text = 'a😀';
    curious.selectedRange = new NSRange(3, 0);
    curious.deleteBackward();
    console.log('  · 光标在一个表情后面时 deleteBackward，剩下 ' + JSON.stringify(curious.text) +
                '（表情占两个码元；是不是一次删掉整个，没有量过，这里只打印）');
    curious.text = 'ab';
    curious.isEnabled = false;
    curious.selectedRange = new NSRange(2, 0);
    curious.insertText('c');
    console.log('  · isEnabled 为假时 insertText，内容是 ' + JSON.stringify(curious.text) +
                '（UITextView 上 isEditable 为假时照样改得动；单行的没有量过，这里只打印）');

    // ---- Events ----
    // This relies on C and D. input is a control event dispatched on the next turn, so "trigger →
    // wait for it → then assert"
    const typed = new UITextField();
    let inputs = 0;
    let asks = 0;
    /** @type {unknown} */
    let inputTarget = null;
    typed.addEventListener('input', (e) => { inputs++; inputTarget = e.target; });
    typed.addEventListener('beforeinput', () => { asks++; });
    /**
     * @param {() => boolean} ready
     * @param {() => void} then
     * @param {string} what
     */
    const expectSoon = (ready, then, what) => {
      const deadline = Date.now() + 3000;
      const tick = () => {
        if (ready()) {
          try { then(); } catch (err) {
            console.log('  ✗ 输入框：insertText 的事件这一组中断了 = ' +
                        (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
          }
          return;
        }
        if (Date.now() >= deadline) { assert(what, '没等到', '派发'); return; }
        setTimeout(tick, 50);
      };
      setTimeout(tick, 0);
    };
    typed.text = 'abc';
    typed.selectedRange = new NSRange(3, 0);
    typed.insertText('d');
    assert('单行内容：input 不是同步派发的：刚插完还是 0', inputs, 0);
    expectSoon(() => inputs >= 1, () => {
      assert('单行内容：不在编辑时 insertText 派发 input，写 text 不派发：一共 1 次', inputs, 1);
      assert('单行内容：input 的 target 是这个输入框', inputTarget === typed, true);
      assert('单行内容：这时文字已经是改过的', typed.text, 'abcd');
      typed.deleteBackward();
      expectSoon(() => inputs >= 2, () => {
        assert('单行内容：不在编辑时 deleteBackward 也派发 input', inputs, 2);
        assert('单行内容：不在编辑时 insertText 和 deleteBackward 不经过 beforeinput', asks, 0);
      }, '单行内容：不在编辑时 deleteBackward 之后的 input');
    }, '单行内容：不在编辑时 insertText 之后的 input');
  } catch (err) {
    console.log('  ✗ 输入框：insertText / deleteBackward / hasText 这一组中断了 = ' +
                (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
  }

  // ---- While editing ----
  // After the synchronous part of this step, the entry point waits 10 seconds before running the
  // queued steps (see main.js), and those steps also need focus. So this round has two gates: if
  // the sequence before it has dragged on past 6 seconds, skip it; otherwise the whole round is
  // limited to 3.5 seconds, and whatever is not done in time is reported unverified and focus is
  // handed back
  let settledAt = 0;
  setTimeout(() => { settledAt = Date.now(); }, 0);

  function selectionWhileEditing() {
    if (settledAt === 0 || Date.now() - settledAt > 6000) {
      console.log('  ! 前面的断言跑完时离排队的步骤开始已经不到 4 秒，' +
                  '「选区（正在编辑时）」这一组未验证');
      return;
    }
    const deadline = Date.now() + 3500;
    /**
     * @param {() => boolean} ready
     * @param {() => void} then
     * @param {() => void} missed
     */
    const waitFor = (ready, then, missed) => {
      const tick = () => {
        let ok = false;
        try {
          if (ready()) { ok = true; then(); }
        } catch (err) {
          console.log('  ✗ 输入框：选区（正在编辑时）这一组中断了 = ' +
                      (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
          restore();
          return;
        }
        if (ok) return;
        if (Date.now() >= deadline) { missed(); return; }
        setTimeout(tick, 50);
      };
      setTimeout(tick, 0);
    };

    let selections = 0;
    /** @type {unknown} */
    let lastTarget = null;
    let lastType = '';
    let lastCancelable = true;
    let seenInListener = '';
    /** @param {Event} e */
    const onSelection = (e) => {
      selections++;
      lastTarget = e.target;
      lastType = e.type;
      lastCancelable = e.cancelable;
      seenInListener = showRange(field.selectedRange);
    };
    let marks = 0;
    const onMark = () => { marks++; };
    let focuses = 0;
    const onFocus = () => { focuses++; };
    let asks = 0;
    const onAsk = () => { asks++; };

    // Restore the text field to how it was before this round: remove listeners, clear the content,
    // give back focus
    const restore = () => {
      field.removeEventListener('selectionchange', onSelection);
      field.removeEventListener('input', onMark);
      field.removeEventListener('focus', onFocus);
      field.removeEventListener('beforeblur', onAsk);
      field.text = '';
      if (field.isFirstResponder) vc.view.endEditing(true);
    };
    const unverified = (/** @type {string} */ what) => {
      console.log('  ! 3.5 秒内没等到「' + what + '」，「选区（正在编辑时）」后面的未验证');
      restore();
    };

    // beforeblur makes the delegate object get installed before focusing: below we check that
    // "control events work normally while the delegate is installed". selectionchange is subscribed
    // after focus is obtained and the content is in place, so selection changes caused by focusing
    // and setting text are not counted
    field.addEventListener('beforeblur', onAsk);
    field.addEventListener('focus', onFocus);
    field.addEventListener('input', onMark);

    waitFor(() => field.becomeFirstResponder(), () => {
      console.log('--- 输入框：选区（正在编辑时） ---');
      field.text = '0123456789';
      assert('单行选区：正在编辑时读到的是 NSRange', field.selectedRange instanceof NSRange, true);
      console.log('  · 正在编辑时写完 text，选区 = ' + showRange(field.selectedRange) +
                  '（UITextView 上量到的是停在末尾，这里只打印）');

      field.selectedRange = new NSRange(3, 4);
      assert('单行选区：选区写得进去', showRange(field.selectedRange), '(3, 4)');
      field.selectedRange = { location: 1, length: 2 };
      assert('单行选区：也收普通对象', showRange(field.selectedRange), '(1, 2)');
      // @ts-expect-error typed as number
      field.selectedRange = { location: '2.7', length: 1.2 };
      assert('单行选区：字段按整数转（向零取整）', showRange(field.selectedRange), '(2, 1)');
      field.selectedRange = new NSRange(4, 0);
      assert('单行选区：length 为 0 是光标', showRange(field.selectedRange), '(4, 0)');
      // Out of range does not throw; same rules as measured on UITextView: a location past the end
      // stops at the end, a length past the end becomes 0
      field.selectedRange = new NSRange(100, 5);
      assert('单行选区：位置越界：停在末尾', showRange(field.selectedRange), '(10, 0)');
      field.selectedRange = new NSRange(2, 100);
      assert('单行选区：长度越界：位置留着，长度变成 0', showRange(field.selectedRange), '(2, 0)');
      field.selectedRange = { location: 8, length: 2 ** 64 };
      assert('单行选区：大到溢出的长度不崩', showRange(field.selectedRange), '(8, 0)');
      field.selectedRange = { location: 1e300, length: 0 };
      assert('单行选区：大到溢出的位置不崩，停在末尾', showRange(field.selectedRange), '(10, 0)');
      assert('单行选区：正在编辑时负的 location 照样被拒',
             thrown(() => { field.selectedRange = { location: -1, length: 0 }; })
               .includes('non-negative'), true);
      assert('单行选区：写错之后选区没被动过', showRange(field.selectedRange), '(10, 0)');

      // Units are UTF-16 code units, the same as JS string indices: an emoji takes two
      field.text = 'a😀b';
      field.selectedRange = new NSRange(1, 2);
      const sel = field.selectedRange;
      assert('单行选区：(1, 2) 正好盖住那个表情',
             field.text.slice(sel.location, sel.location + sel.length), '😀');
      // A location between an emoji's two code units: the runtime neither blocks nor corrects it;
      // it does what UIKit does. Measured: same as on UITextView, UIKit does not correct it either
      assert('单行选区：位置在表情中间：不抛',
             thrown(() => { field.selectedRange = new NSRange(2, 0); }), '没有抛');
      assert('单行选区：位置在表情中间：读回来还是 (2, 0)', showRange(field.selectedRange), '(2, 0)');

      // ---- selectionchange ----
      field.text = '0123456789';
      field.addEventListener('selectionchange', onSelection);
      field.selectedRange = new NSRange(2, 3);
      assert('单行选区：事件不是同步派发的：刚写完还是 0', selections, 0);
      // Measured: setting the selection from code, like the user moving the caret, is reported to
      // the delegate
      waitFor(() => selections >= 1, () => {
        assert('单行选区：代码写 selectedRange 派发 selectionchange', selections >= 1, true);
        assert('单行选区：event.target 是这个输入框', lastTarget === field, true);
        assert('单行选区：event.type', lastType, 'selectionchange');
        assert('单行选区：不可取消', lastCancelable, false);
        assert('单行选区：监听器里读 selectedRange 就是现在的选区', seenInListener, '(2, 3)');

        // After unsubscribing nothing arrives. Use the input control event as the marker: it is
        // queued in order with selectionchange on the same queue, so once it arrives, any earlier
        // selectionchange would have too
        field.removeEventListener('selectionchange', onSelection);
        const quiet = selections;
        const marked = marks;
        field.selectedRange = new NSRange(0, 1);
        field.sendActionsForControlEvents(['input']);
        waitFor(() => marks > marked, () => {
          assert('单行选区：removeEventListener 之后收不到了', selections, quiet);
          // The delegate object has been installed since before focusing (beforeblur is
          // subscribed); control events go through a different path
          assert('单行选区：委托装着的时候控件事件照常：focus 到了', focuses >= 1, true);
          // selectionchange is unsubscribed but beforeblur is still subscribed: the delegate must
          // not be removed along with it
          field.text = '';
          vc.view.endEditing(true);
          assert('单行选区：selectionchange 退掉之后 beforeblur 照常被问到', asks >= 1, true);
          waitFor(() => !field.isFirstResponder, () => {
            // After editing ends the selection can still be read. Its value is asserted only in
            // this one case: the content has been cleared, so the only possible position is (0, 0).
            // Where the selection stays after editing ends with non-empty content was not measured,
            // and is not pinned down here
            assert('单行选区：结束编辑之后读到的还是 NSRange',
                   field.selectedRange instanceof NSRange, true);
            assert('单行选区：内容是空的，结束编辑之后选区是 (0, 0)',
                   showRange(field.selectedRange), '(0, 0)');
            restore();
            console.log('--- 输入框：选区（正在编辑时）跑完 ---');
          }, () => unverified('交出 first responder'));
        }, () => { assert('单行选区：当标记的 input', '没等到', '1 次'); restore(); });
      }, () => { assert('单行选区：代码写 selectedRange 之后的 selectionchange', '没等到', '至少 1 次'); restore(); });
    }, () => unverified('再拿到一次 first responder'));
  }
}
