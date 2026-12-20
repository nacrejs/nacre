// The members added to text fields later whose checks need focus.
//
//   - inputAccessoryView: whether it's on screen once the keyboard is up; replacing and removing it
//     while editing; one toolbar shared by two text fields follows focus when it moves
//   - insertText() / deleteBackward() / hasText on a single-line text field: behavior while editing
//
// The reads and writes that need no focus are in their own steps (textfield.js, text-view.js). This
// is split out because only one thing can have focus at a time: the single-line text field step
// runs in the earliest batch, and its own chain of focus-waiting assertions is already tight on
// time; adding more would push out the steps queued behind it. This step waits its turn and returns
// "all done" as a Promise (see main.js).
//
// **These cases were written from judgment, without running them on the simulator; none of them has
// been run.** They bet on a few things about UIKit; which assertion bets on what is noted next to
// it:
//   (A) Once a text field becomes first responder, the system puts its inputAccessoryView
//       into a window (the keyboard's window). Also when a hardware keyboard is connected
//       and the software keyboard doesn't come up
//   (B) Writing inputAccessoryView while editing only takes effect after reloadInputViews
//       (so says the header). The runtime adds that call on the native side, so this
//       asserts "replaced right away"
//   (C) When focus moves from one text field to another and both use the same toolbar, it
//       stays on screen
//   (D) On a single-line text field being edited, insertText / deleteBackward change the
//       selectedRange spot, and afterwards the selection collapses to a caret; they
//       dispatch input without going through beforeinput

/**
 * Waits for a condition to hold, checking every 50 ms. true if it held, false if the deadline
 * passed
 * @param {() => boolean} ready
 * @param {number} [limitMs]
 * @returns {Promise<boolean>}
 */
function until(ready, limitMs = 4000) {
  return new Promise((resolve) => {
    const deadline = Date.now() + limitMs;
    const tick = () => {
      let ok = false;
      try { ok = ready(); } catch { ok = false; }
      if (ok) { resolve(true); return; }
      if (Date.now() >= deadline) { resolve(false); return; }
      setTimeout(tick, 50);
    };
    setTimeout(tick, 0);
  });
}

/** @param {string} title */
function makeToolbar(title) {
  const bar = new UIToolbar();
  bar.items = [UIBarButtonItem.flexibleSpace(), new UIBarButtonItem({ title })];
  // A new toolbar is 0 × 0; it needs one measuring pass to get a height
  bar.sizeToFit();
  return bar;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepInputEditing(ctx) {
  const { assert } = ctx;
  const host = ctx.section('输入框：键盘上方的工具条（点输入框，键盘上面有一排按钮）', 164);
  console.log('--- 输入框：键盘上方的工具条（要焦点的部分） ---');

  const field = new UITextField();
  field.borderStyle = 'roundedRect';
  field.placeholder = '单行，键盘上方有「完成」';
  const other = new UITextField();
  other.borderStyle = 'roundedRect';
  other.placeholder = '另一个单行，共用同一个工具条';
  const area = new UITextView();
  area.font = UIFont.systemFontOfSize(15);
  area.backgroundColor = UIColor.secondarySystemBackgroundColor;
  area.layer.cornerRadius = 8;
  area.text = '多行，键盘上方有「收起」';

  // The two single-line fields each get their own row: side by side, each would only be half the
  // screen wide, and on a real device the placeholder text wouldn't fit
  const column = new UIStackView([field, other, area]);
  column.translatesAutoresizingMaskIntoConstraints = false;
  column.axis = 'vertical';
  column.spacing = 8;
  host.addSubview(column);
  const safe = host.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    column.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    column.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
    column.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    field.heightAnchor.constraintEqualToConstant(36),
    other.heightAnchor.constraintEqualToConstant(36),
  ]);
  host.layoutIfNeeded();

  // For real touches: all three text fields keep a toolbar that can dismiss the keyboard
  const done = makeToolbar('完成');
  const doneItem = done.items[1];
  doneItem.addEventListener('click', () => { host.endEditing(true); });
  const hide = makeToolbar('收起');
  hide.items[1].addEventListener('click', () => { area.resignFirstResponder(); });

  // Everything that took focus in this step hands it back here. Every path must go through it: the
  // later steps are waiting to use focus
  const release = () => {
    try {
      if (field.isFirstResponder) field.resignFirstResponder();
      if (other.isFirstResponder) other.resignFirstResponder();
      if (area.isFirstResponder) area.resignFirstResponder();
    } catch { /* even if focus can't be handed back, this step's Promise must not be left hanging */ }
  };

  try {
    await accessoryWhileEditing();
  } catch (err) {
    console.log('  ✗ 输入框：键盘上方的工具条这一组中断了 = ' +
                (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
  }
  release();
  try {
    await insertWhileEditing();
  } catch (err) {
    console.log('  ✗ 输入框：正在编辑时 insertText 这一组中断了 = ' +
                (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
  }
  release();
  // The look left for real touches
  field.inputAccessoryView = done;
  other.inputAccessoryView = done;
  area.inputAccessoryView = hide;
  console.log('  ✓ 屏幕上：两个单行输入框和一块多行输入，点任意一个，键盘上面有一条工具条，' +
              '右端的按钮能收键盘（肉眼看）');
  console.log('--- 输入框：键盘上方的工具条（要焦点的部分）跑完 ---');

  // ---- Ownership: a text field holds its toolbar ----
  // JS keeps no reference; after GC, reading it back must give the same wrapper. This step doesn't
  // force GC itself (other steps do); it only keeps a view nobody holds as a control. Not part of
  // this step's Promise: it doesn't take focus, so the later steps don't need to wait for it
  ownership();

  async function accessoryWhileEditing() {
    // ---- Single-line text field ----
    const first = makeToolbar('甲');
    const second = makeToolbar('乙');
    field.inputAccessoryView = first;
    assert('键盘上方：还没聚焦时工具条不在任何窗口里', first.window, null);

    // Mid-transition UIKit refuses to give up first responder, so "did it work this time" is the
    // condition (see the cases noted in textfield.js). If this never happens, the window hadn't
    // settled; report unverified
    if (!await until(() => field.becomeFirstResponder(), 8000)) {
      console.log('  ! 8 秒内没拿到 first responder，「键盘上方的工具条」要焦点的部分未验证');
      return;
    }
    // This bets on (A)
    assert('键盘上方：单行输入框聚焦之后，工具条进了窗口',
           await until(() => first.window !== null), true);
    assert('键盘上方：聚焦之后读回来还是写进去的那个', field.inputAccessoryView === first, true);

    // Replace it while editing. This bets on (B)
    field.inputAccessoryView = second;
    assert('键盘上方：正在编辑时换工具条，读回来是新的', field.inputAccessoryView === second, true);
    assert('键盘上方：正在编辑时换工具条，新的当场进了窗口',
           await until(() => second.window !== null), true);
    assert('键盘上方：正在编辑时换工具条，旧的离开了窗口',
           await until(() => first.window === null), true);
    assert('键盘上方：换工具条不会让输入框丢掉焦点', field.isFirstResponder, true);

    // Writing the same one: does nothing
    field.inputAccessoryView = second;
    assert('键盘上方：写同一个工具条，它还在窗口里', second.window !== null, true);

    // Remove it while editing
    field.inputAccessoryView = null;
    assert('键盘上方：正在编辑时写 null，读回来是 null', field.inputAccessoryView, null);
    assert('键盘上方：正在编辑时写 null，工具条离开了窗口',
           await until(() => second.window === null), true);
    assert('键盘上方：去掉工具条不会让输入框丢掉焦点', field.isFirstResponder, true);

    // An invalid write while editing: throws as before, and the original stays
    field.inputAccessoryView = first;
    let rejected = '没有抛';
    try {
      // @ts-expect-error requires a view
      field.inputAccessoryView = UIColor.redColor;
    } catch (err) {
      rejected = err instanceof TypeError ? err.message : '抛的不是 TypeError：' + String(err);
    }
    assert('键盘上方：正在编辑时写了不是视图的对象，照旧抛', rejected,
           'UITextField.inputAccessoryView needs a UIView or null, got UIColor');
    assert('键盘上方：被拒之后还是原来那个', field.inputAccessoryView === first, true);
    assert('键盘上方：正在编辑时从没有到有，也当场进了窗口',
           await until(() => first.window !== null), true);

    // ---- One toolbar for two text fields ----
    // This bets on (C): focus moves to the other text field, both use the same toolbar, and it
    // stays on screen
    other.inputAccessoryView = first;
    if (await until(() => other.becomeFirstResponder(), 4000)) {
      assert('键盘上方：焦点换到另一个输入框', other.isFirstResponder && !field.isFirstResponder, true);
      assert('键盘上方：两个输入框共用的工具条，焦点换过去之后还在窗口里',
             await until(() => first.window !== null), true);
      assert('键盘上方：两个输入框读到的都还是它',
             field.inputAccessoryView === first && other.inputAccessoryView === first, true);
      other.resignFirstResponder();
    } else {
      console.log('  ! 另一个输入框没拿到 first responder，「共用工具条」这一段未验证');
      field.resignFirstResponder();
    }
    assert('键盘上方：结束输入之后工具条离开了窗口',
           await until(() => first.window === null), true);
    assert('键盘上方：结束输入之后属性还在', field.inputAccessoryView === first, true);

    // ---- Multi-line input ----
    const third = makeToolbar('丙');
    const fourth = makeToolbar('丁');
    area.inputAccessoryView = third;
    if (!await until(() => area.becomeFirstResponder(), 4000)) {
      console.log('  ! 多行输入没拿到 first responder，它的工具条要焦点的部分未验证');
      return;
    }
    assert('键盘上方：多行输入聚焦之后，工具条进了窗口',
           await until(() => third.window !== null), true);
    area.inputAccessoryView = fourth;
    assert('键盘上方：多行输入正在编辑时换工具条，新的当场进了窗口',
           await until(() => fourth.window !== null), true);
    assert('键盘上方：多行输入正在编辑时换工具条，旧的离开了窗口',
           await until(() => third.window === null), true);
    area.inputAccessoryView = null;
    assert('键盘上方：多行输入正在编辑时写 null，工具条离开了窗口',
           await until(() => fourth.window === null), true);
    assert('键盘上方：多行输入换工具条、去掉工具条都不丢焦点', area.isFirstResponder, true);
    area.resignFirstResponder();
    await until(() => !area.isFirstResponder);
  }

  // insertText / deleteBackward / hasText while a single-line text field is being edited. This bets
  // on (D).
  // The not-editing half is in textfield.js
  async function insertWhileEditing() {
    /** @param {NSRange} r */
    const show = (r) => '(' + r.location + ', ' + r.length + ')';
    field.inputAccessoryView = null;
    if (!await until(() => field.becomeFirstResponder(), 4000)) {
      console.log('  ! 没拿到 first responder，「正在编辑时 insertText」这一组未验证');
      return;
    }
    console.log('--- 输入框：insertText / deleteBackward / hasText（正在编辑时） ---');
    let inputs = 0;
    let asks = 0;
    const onInput = () => { inputs++; };
    const onAsk = () => { asks++; };
    try {
      // Set up the content before subscribing: text written by code shouldn't dispatch, but this
      // doesn't rely on that
      field.text = '0123456789';
      field.addEventListener('input', onInput);
      // beforeinput subscribed (delegate installed): see whether inserts and deletes from code ask
      // it
      field.addEventListener('beforeinput', onAsk);

      field.selectedRange = new NSRange(3, 0);
      field.insertText('X');
      assert('编辑中插入：insertText 插在光标处', field.text, '012X3456789');
      assert('编辑中插入：插完光标在插入的内容后面', show(field.selectedRange), '(4, 0)');
      field.selectedRange = new NSRange(0, 3);
      field.insertText('ab');
      assert('编辑中插入：选中一段时 insertText 是替换', field.text, 'abX3456789');
      assert('编辑中插入：换完选区收成光标', show(field.selectedRange), '(2, 0)');
      field.deleteBackward();
      assert('编辑中插入：deleteBackward 删光标前面那一个', field.text, 'aX3456789');
      field.selectedRange = new NSRange(0, 0);
      field.deleteBackward();
      assert('编辑中插入：光标在开头时 deleteBackward 什么都不删', field.text, 'aX3456789');
      field.selectedRange = new NSRange(1, 3);
      field.deleteBackward();
      // The selection is the three characters 'X34'
      assert('编辑中插入：有选区时 deleteBackward 删掉选中的', field.text, 'a56789');
      assert('编辑中插入：有内容时 hasText 为真', field.hasText, true);
      assert('编辑中插入：改内容不会让输入框丢掉焦点', field.isFirstResponder, true);

      // Above, the content changed four times in all (the first delete deleted nothing). input is
      // dispatched on the next turn.
      // Only "it arrived" is asserted: whether the first deleteBackward, which deleted nothing,
      // dispatches wasn't measured (on UITextView it was measured not to); the count is printed to
      // look at
      assert('编辑中插入：insertText / deleteBackward 派发 input',
             await until(() => inputs >= 1), true);
      await until(() => inputs >= 5, 500);
      console.log('  · 四次改了内容、一次什么都没删，收到 ' + inputs + ' 次 input' +
                  '（UITextView 上什么都没删的那次不派发；单行的没有量过，这里只打印）');
      assert('编辑中插入：代码的插入和删除不经过 beforeinput', asks, 0);

      // Delete until empty
      field.text = 'z';
      field.selectedRange = new NSRange(1, 0);
      field.deleteBackward();
      assert('编辑中插入：删空之后 hasText 为假',
             field.hasText + ' / ' + JSON.stringify(field.text), 'false / ""');
    } finally {
      field.removeEventListener('input', onInput);
      field.removeEventListener('beforeinput', onAsk);
      field.text = '';
    }
    field.resignFirstResponder();
    await until(() => !field.isFirstResponder);
    console.log('--- 输入框：insertText / deleteBackward / hasText（正在编辑时）跑完 ---');
  }

  function ownership() {
    const keptField = new UITextField();
    const keptArea = new UITextView();
    let controlCollected = false;
    const registry = new FinalizationRegistry(() => { controlCollected = true; });
    (() => {
      const forField = new UIView();
      /** @type {any} */ (forField).probe = '挂在视图的包装上（单行）';
      keptField.inputAccessoryView = forField;
      const forArea = new UIView();
      /** @type {any} */ (forArea).probe = '挂在视图的包装上（多行）';
      keptArea.inputAccessoryView = forArea;
      registry.register(new UIView(), 'control');
    })();
    let waited = 0;
    const check = () => {
      // registry must be held by someone, or the callback never comes
      if (registry === null) return;
      if (!controlCollected) {
        waited += 1;
        if (waited < 45) { setTimeout(check, 1000); return; }
        console.log('--- 输入框：工具条的持有边 ---');
        console.log('  ! 对照组 45 秒里没被回收，GC 没跑到，这一组未验证');
        return;
      }
      console.log('--- 输入框：工具条的持有边 ---');
      try {
        assert('键盘上方：对照组（没人持有的视图）被回收了', controlCollected, true);
        assert('键盘上方：单行输入框的工具条，GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptField.inputAccessoryView).probe, '挂在视图的包装上（单行）');
        assert('键盘上方：多行输入的工具条，GC 后读回来还是原来那个包装',
               /** @type {any} */ (keptArea.inputAccessoryView).probe, '挂在视图的包装上（多行）');
      } catch (err) {
        console.log('  ✗ 输入框：工具条的持有边这一组中断了 = ' +
                    (err instanceof Error ? err.message : String(err)) + '（期望跑完）');
      }
      console.log('--- 输入框：工具条的持有边跑完 ---');
    };
    setTimeout(check, 8000);
  }
}
