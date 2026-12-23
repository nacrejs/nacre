import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// UIControl's control events.

/** @param {import("../main.js").StepContext} ctx */

export function stepControl(ctx) {
  const { assert, vc } = ctx;
  // ===== UIControl: control events =====
  console.log('--- UIControl ---');
  {
    const btn = new UIControl();
    btn.translatesAutoresizingMaskIntoConstraints = false;
    btn.backgroundColor = UIColor.systemGreenColor;
    btn.layer.cornerRadius = 10;
    const host = ctx.section('UIControl：控件事件（点它）', 52);
    host.addSubview(btn);
    NSLayoutConstraint.activateConstraints([
      btn.centerXAnchor.constraintEqualToAnchor(host.centerXAnchor),
      btn.bottomAnchor.constraintEqualToAnchor(host.bottomAnchor),
      btn.widthAnchor.constraintEqualToConstant(220),
      btn.heightAnchor.constraintEqualToConstant(52),
    ]);

    assert('默认 isEnabled', btn.isEnabled, true);
    assert('默认 isSelected', btn.isSelected, false);
    assert('默认 isHighlighted', btn.isHighlighted, false);
    assert('默认 state 是 normal', btn.state.join(','), 'normal');
    assert('默认不在跟踪触摸', btn.isTracking, false);
    assert('默认内容水平居中', btn.contentHorizontalAlignment, 'center');

    // state is a bitmask built from three booleans
    btn.isSelected = true;
    assert('选中后 state', btn.state.join(','), 'selected');
    btn.isEnabled = false;
    assert('再禁用后 state 两个位都在', [...btn.state].sort().join(','), 'disabled,selected');
    btn.isEnabled = true;
    btn.isSelected = false;
    assert('恢复后又是 normal', btn.state.join(','), 'normal');

    btn.contentHorizontalAlignment = 'leading';
    assert('内容对齐能写', btn.contentHorizontalAlignment, 'leading');
    assert('不认识的对齐方式：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error alignment has only those six values
      btn.contentHorizontalAlignment = '靠边';
    }, () => btn.contentHorizontalAlignment), ENUM_IGNORED);
    btn.contentHorizontalAlignment = 'center';

    // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget
    // in browsers)
    assert('控件：不认识的事件名当自定义事件', customEventWorks(btn, 'not-a-real-event'), '收到一次');

    // A failed subscription must not leave half-done state (regression). It used to register the
    // listener first and then subscribe; when subscribing failed, the registration stayed:
    // registering the same callback again was treated as a duplicate and silently returned, and a
    // different callback didn't subscribe either because "this type already has a listener".
    // Unrecognized event names no longer count as failures (they're custom events); what still
    // fails is a reserved name starting with @, so that's what is used to check
    {
      const probe = new UIControl();
      let reached = false;
      const handler = () => { reached = true; };
      /** @param {() => void} callback */
      const tryAdd = (callback) => {
        try {
          probe.addEventListener('@reserved', callback);
          return '没抛';
        } catch (err) {
          return err instanceof TypeError ? 'TypeError' : String(err);
        }
      };
      assert('保留的事件名：第一次注册抛', tryAdd(handler), 'TypeError');
      assert('保留的事件名：同一个回调再注册，照样抛', tryAdd(handler), 'TypeError');
      assert('保留的事件名：换一个回调注册，照样抛', tryAdd(() => {}), 'TypeError');
      probe.dispatchEvent(new Event('@reserved'));
      assert('保留的事件名：没有留下监听器', reached, false);

      // After a failure, valid registration, deduplication, removal and once work as usual
      let ups = 0;
      const onProbeUp = () => { ups++; };
      probe.addEventListener('touchupinside', onProbeUp);
      probe.addEventListener('touchupinside', onProbeUp);
      probe.dispatchEvent(new Event('touchupinside'));
      assert('失败之后：合法事件重复注册只算一次', ups, 1);
      probe.removeEventListener('touchupinside', onProbeUp);
      probe.dispatchEvent(new Event('touchupinside'));
      assert('失败之后：移除了就不再收到', ups, 1);
      let downs = 0;
      probe.addEventListener('touchdown', () => { downs++; }, { once: true });
      probe.dispatchEvent(new Event('touchdown'));
      probe.dispatchEvent(new Event('touchdown'));
      assert('失败之后：once 只收到一次', downs, 1);
    }

    // The control event on text fields for "the user pressed return" is called return (it used to
    // be the only camelCase name in this table). The old name is not kept: subscribing treats it as
    // a custom event, and triggering it manually is refused with a list of the valid names
    {
      const oldName = 'editingDidEnd' + 'OnExit';
      assert('控件：回车事件的旧名字当自定义事件', customEventWorks(btn, oldName), '收到一次');
      let message = '没有抛';
      try {
        /** @type {any} */ (btn).sendActionsForControlEvents([oldName]);
      } catch (err) {
        message = err instanceof TypeError ? err.message : '抛的不是 TypeError：' + String(err);
      }
      assert('控件：主动触发不认回车事件的旧名字，报错里列出 return',
             message.includes('expected one of') && message.includes('return'), true);
      let accepted = '没有抛';
      try { btn.sendActionsForControlEvents(['return']); } catch (err) { accepted = String(err); }
      assert('控件：主动触发认 return', accepted, '没有抛');
    }

    /** @type {string[]} */ const fired = [];
    const onUp = (/** @type {Event} */ e) => {
      fired.push(e.type);
      // The event object's target is this control
      if (e.target !== btn) fired.push('target 不对');
    };
    btn.addEventListener('touchupinside', onUp);
    btn.addEventListener('touchdown', (e) => fired.push(e.type));

    // Manual trigger: two at once. Note this really goes through native
    // sendActionsForControlEvents; it isn't dispatched on the JS side
    btn.sendActionsForControlEvents(['touchdown', 'touchupinside']);
    assert('主动触发是异步的，当场还没到', fired.length, 0);

    try {
      // @ts-expect-error requires an array, not a string
      btn.sendActionsForControlEvents('touchdown');
      console.log('  ✗ 非数组居然通过了');
    } catch (err) {
      console.log('  ✓ 非数组被拒:', err.message.slice(0, 44) + '…');
    }

    // "Which reaches JS first" can't be inferred from "which happened first": control events take
    // one hop through postToJS, and a timer's wake-up may already be in the queue. So poll until
    // the condition holds; don't count turns.
    /** @param {number} want @param {number} left @param {() => void} then */
    function waitFor(want, left, then) {
      if (fired.length >= want || left <= 0) { then(); return; }
      setTimeout(() => waitFor(want, left - 1, then), 10);
    }
    waitFor(2, 50, () => {
      assert('主动触发的两个事件都到了', [...fired].sort().join(','),
             'touchdown,touchupinside');
      // After the listener is removed, nothing more should arrive
      btn.removeEventListener('touchupinside', onUp);
      fired.length = 0;
      btn.sendActionsForControlEvents(['touchupinside']);
      // This one is "should not happen", so all we can do is wait long enough
      setTimeout(() => {
        assert('removeEventListener 之后收不到', fired.length, 0);

        // ---- Touch events carry a position ----
        //
        // Split by event **type**, like the Web: clientX is on MouseEvent, and KeyboardEvent
        // doesn't have the field at all, rather than having it as null.
        /** @type {any[]} */
        const touched = [];
        /** @type {any[]} */
        const plain = [];
        const onTouch = (/** @type {any} */ e) => touched.push(e);
        const onValue = (/** @type {any} */ e) => plain.push(e);
        btn.addEventListener('touchdown', onTouch);
        btn.addEventListener('change', onValue);
        btn.sendActionsForControlEvents(['touchdown', 'change']);
        setTimeout(() => {
          assert('主动触发的 touchdown 到了', touched.length, 1);
          // There is no UIEvent at all on the sendActionsForControlEvents path.
          // Give null, not (0,0): (0,0) is a valid coordinate and can't be told apart from "no
          // touch point"
          assert('没有真实触点时 location 是 null', touched[0].location, null);
          assert('没有真实触点时 tapCount 是 0', touched[0].tapCount, 0);
          assert('touchdown 是 UIControlTouchEvent', touched[0] instanceof UIControlTouchEvent, true);
          assert('touchdown 的 location 不是实例自己的属性',
                 Object.prototype.hasOwnProperty.call(touched[0], 'location'), false);
          assert('change 不是 UIControlTouchEvent', plain[0] instanceof UIControlTouchEvent, false);
          assert('change 上根本没有 location 这个字段',
                 'location' in plain[0], false);
          assert('change 上也没有 tapCount', 'tapCount' in plain[0], false);
          btn.removeEventListener('touchdown', onTouch);
          btn.removeEventListener('change', onValue);

          // Keep one listener for real touches. This can only be checked by eye: the position
          // should fall inside the button
          btn.addEventListener('touchupinside', (/** @type {any} */ e) => {
            console.log('  ✓ 真实触摸：收到 touchupinside，state =',
                        btn.state.join(',') + '，location = ' + e.location +
                        '，tapCount = ' + e.tapCount);
          });
          btn.addEventListener('touchdown', (/** @type {any} */ e) => {
            console.log('  ✓ 真实触摸：收到 touchdown，isHighlighted = ' +
                        btn.isHighlighted + '，location = ' + e.location);
          });
          console.log('  ✓ 绿色按钮已上屏，等着被点（点下去会打出触点位置）');
        }, 200);
      }, 200);
    });
  }
}
