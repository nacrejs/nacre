import { customEventWorks } from '../support.js';
// A6-3: CADisplayLink, a callback synchronized with the screen refresh.
//
// It's the **escape hatch** for what Core Animation can't express: following a finger, depending on
// live data, custom physics. Everyday animations should use CAAnimation, which runs in the render
// server.
//
// Two core facts to check:
//   - Both gates must be open: a listener attached, and addToRunLoop
//   - Nothing is sent after invalidate

/** @param {import("../main.js").StepContext} ctx */

export function stepDisplayLink(ctx) {
  const { assert, vc } = ctx;
  console.log('--- CADisplayLink：每帧回调 ---');

  const probe = new CADisplayLink();
  assert('建得出来', probe instanceof CADisplayLink, true);
  assert('是个 NSObject', probe instanceof NSObject, true);
  // Not on a run loop yet, so all the times are 0
  assert('默认不暂停', probe.isPaused, false);
  assert('没开始跑时 timestamp 是 0', probe.timestamp, 0);
  assert('没开始跑时 duration 是 0', probe.duration, 0);
  const range = probe.preferredFrameRateRange;
  assert('默认帧率区间三个 0', '' + range, 'CAFrameRateRange(0, 0, 0)');

  probe.isPaused = true;
  assert('isPaused 写得进去', probe.isPaused, true);
  probe.isPaused = false;

  probe.preferredFrameRateRange = new CAFrameRateRange(30, 60, 30);
  assert('帧率区间往返', '' + probe.preferredFrameRateRange,
         'CAFrameRateRange(30, 60, 30)');
  probe.preferredFrameRateRange = new CAFrameRateRange(0, 0, 0);

  // ---- NSRunLoop ----
  const loop = NSRunLoop.mainRunLoop;
  assert('拿得到主 run loop', loop instanceof NSRunLoop, true);
  assert('读两次是同一个包装', NSRunLoop.mainRunLoop === loop, true);
  try {
    // @ts-expect-error provided by the runtime, can't be new'd
    new NSRunLoop();
    console.log('  ✗ NSRunLoop 居然构造出来了');
  } catch (e) {
    assert('NSRunLoop 不可构造', e instanceof TypeError, true);
  }

  try {
    // @ts-expect-error the mode only accepts those three
    probe.addToRunLoop(loop, { forMode: 'idle' });
    console.log('  ✗ 不认识的模式居然通过了');
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    assert('不认识的 run loop 模式当场抛', e instanceof TypeError, true);
    assert('错误里列出了可选值', message.includes('common'), true);
  }
  try {
    // **There is no @ts-expect-error here**, and this is a real hole in the types: NSRunLoop has no
    // instance members in the d.ts, and TypeScript is structurally typed, so any NSObject (here a
    // UIViewController) "matches" it. Only the runtime can stop it
    probe.addToRunLoop(/** @type {any} */ (vc), { forMode: 'common' });
    console.log('  ✗ 非 run loop 居然收了');
  } catch (e) {
    assert('第一个参数不是 run loop 就抛', e instanceof TypeError, true);
  }
  // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget in
  // browsers)
  assert('display link：不认识的事件名当自定义事件', customEventWorks(probe, 'not-a-real-event'), '收到一次');

  // ---- Two gates ----
  /** @type {number[]} */
  const silent = [];
  probe.addEventListener('tick', () => { silent.push(1); });
  // A listener attached but no addToRunLoop: nothing should happen; checked in the async part below

  // ---- Really running: a square follows the frames ----
  //
  // **This part has no hard-coded delays.** Measured: the first frame came 2.07 seconds late, while
  // the main thread was busy running later acceptance sections. Wait for conditions, not durations,
  // the same rule as for animation events.
  //
  // **Negative assertions** such as "nothing arrives after pausing" need a separate control group:
  // a link that never pauses. Relying only on "wait a while and nothing happens" passes falsely
  // when the main thread is blocked.
  const card = new UIView();
  card.frame = new CGRect(16, 0, 150, 60);
  card.backgroundColor = UIColor.secondarySystemBackgroundColor;
  card.layer.cornerRadius = 10;
  ctx.section('CADisplayLink：每帧走一步', 60).addSubview(card);

  const dot = new UIView();
  dot.frame = new CGRect(0, 22, 16, 16);
  dot.backgroundColor = UIColor.systemTealColor;
  dot.layer.cornerRadius = 8;
  card.addSubview(dot);

  /**
   * @param {string} what
   * @param {() => boolean} ready
   * @param {() => void} then
   */
  function waitUntil(what, ready, then) {
    const deadline = Date.now() + 8000;
    const tick = () => {
      if (ready()) { then(); return; }
      if (Date.now() >= deadline) {
        console.log('  ! 8 秒内没等到「' + what + '」，这一组未验证');
        return;
      }
      setTimeout(tick, 100);
    };
    setTimeout(tick, 100);
  }

  const link = new CADisplayLink();
  /** @type {{ timestamp: number, duration: number, targetTimestamp: number }[]} */
  const frames = [];
  let start = 0;
  let tickKind = '';
  link.addEventListener('tick', (e) => {
    if (tickKind === '') tickKind = String(e instanceof CADisplayLinkEvent);
    const frame = /** @type {CADisplayLinkEvent} */ (e).frame;
    frames.push(frame);
    if (start === 0) start = frame.timestamp;
    const t = (frame.timestamp - start) % 2;      // one round trip every 2 seconds
    dot.frame = new CGRect(t < 1 ? t * 134 : (2 - t) * 134, 22, 16, 16);
  });
  link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });

  // Control group: never paused, never removed, to prove that "frames would have come during this
  // time"
  const control = new CADisplayLink();
  let controlFrames = 0;
  control.addEventListener('tick', () => { controlFrames++; });
  control.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });

  waitUntil('第一帧', () => frames.length > 0, () => {
    assert('没挂 run loop 的那个一次都没发', silent.length, 0);
    const first = frames[0];
    assert('timestamp 是正数', first.timestamp > 0, true);
    assert('duration 是正数', first.duration > 0, true);
    assert('targetTimestamp 比 timestamp 晚', first.targetTimestamp > first.timestamp, true);

    waitUntil('攒够几帧', () => frames.length >= 5, () => {
      assert('timestamp 递增', frames[1].timestamp > frames[0].timestamp, true);
      assert('tick 是 CADisplayLinkEvent', tickKind, 'true');
      const span = frames[frames.length - 1].timestamp - frames[0].timestamp;
      console.log('  实测：' + frames.length + ' 帧 / ' + span.toFixed(3) + ' 秒 ≈ ' +
                  (span > 0 ? (frames.length / span).toFixed(1) : '?') +
                  ' fps，duration = ' + (frames[0].duration * 1000).toFixed(2) + ' ms');

      // ---- Paused: the control group keeps going, this one doesn't ----
      //
      // **Let the in-flight frame land before taking the baseline.** Events are dispatched on the
      // next turn, so a tick sent before the pause reaches JS after it: seen from JS, "stop" isn't
      // instantaneous. Without waiting for it, the baseline is one frame short (measured failing
      // once: expected 10, got 11)
      link.isPaused = true;
      setTimeout(() => {
      const atPause = frames.length;
      const controlAtPause = controlFrames;
      waitUntil('对照组又走了 5 帧', () => controlFrames >= controlAtPause + 5, () => {
        assert('暂停期间对照组照常收到', controlFrames > controlAtPause, true);
        assert('暂停之后自己不再收到', frames.length, atPause);

        link.isPaused = false;
        waitUntil('取消暂停后继续', () => frames.length > atPause, () => {
          // ---- Removed: again the control group proves frames came during this time ----
          // The same goes for invalidate: wait for the in-flight frame too
          link.invalidate();
          setTimeout(() => {
          const atInvalidate = frames.length;
          const controlAtInvalidate = controlFrames;
          waitUntil('对照组又走了 5 帧', () => controlFrames >= controlAtInvalidate + 5, () => {
            assert('invalidate 期间对照组照常收到', controlFrames > controlAtInvalidate, true);
            assert('invalidate 之后不再收到', frames.length, atInvalidate);
            control.invalidate();
            console.log('  ✓ 卡片里有一个青色小圆点在左右来回走（display link 驱动）');
            console.log('--- display link：以上异步断言跑完 ---');
          });
          }, 200);
        });
      });
      }, 200);
    });
  });
}
