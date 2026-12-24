/**
 * Acceptance checks for UIWindow, UISlider, NSMutableParagraphStyle, and UIViewPropertyAnimator
 * claims that previously lacked simulator assertions.
 */

import { iosMajor } from '../support.js';

/** @param {() => void} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {number} ms */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepWindowSliderParagraphAnimator(ctx) {
  const { assert, scene, win, vc } = ctx;
  console.log('--- UIWindow / UISlider / NSMutableParagraphStyle / UIViewPropertyAnimator 补充验收 ---');
  const host = ctx.section('Batch 5：Window / Slider / Paragraph / Animator 补充', 100);

  // ===== 1. UIWindow =====
  {
    const secWin = new UIWindow(scene);
    assert('未调用 makeKeyAndVisible 时 rootViewController 默认 null', secWin.rootViewController, null);
    assert('未调用 makeKeyAndVisible 时 isHidden 默认 true', secWin.isHidden, true);
    assert('未调用 makeKeyAndVisible 时 isKeyWindow 默认 false', secWin.isKeyWindow, false);
    console.log('  实测：secWin.canBecomeKeyWindow =', secWin.canBecomeKeyWindow);
    assert('UIWindow.canBecomeKeyWindow 为 true', secWin.canBecomeKeyWindow, true);

    /** @type {string[]} */
    const winLog = [];
    for (const ev of /** @type {const} */ (['becomevisible', 'becomehidden', 'becomekey', 'resignkey'])) {
      secWin.addEventListener(ev, () => winLog.push(ev));
    }

    // Main window resignkey log
    /** @type {string[]} */
    const mainWinLog = [];
    const onMainResign = () => mainWinLog.push('resignkey');
    const onMainKey = () => mainWinLog.push('becomekey');
    win.addEventListener('resignkey', onMainResign);
    win.addEventListener('becomekey', onMainKey);

    const secVC = new UIViewController();
    secVC.view.backgroundColor = UIColor.clearColor;
    secWin.rootViewController = secVC;
    secWin.windowLevel = 10;

    // makeKeyAndVisible: becomevisible then becomekey
    secWin.makeKeyAndVisible();
    await sleep(80);
    console.log('  实测：secWin.makeKeyAndVisible() 事件 =', winLog.join(' → '),
                '| mainWin =', mainWinLog.join(' → '));
    assert('makeKeyAndVisible 后 isHidden=false, isKeyWindow=true',
           !secWin.isHidden && secWin.isKeyWindow, true);
    assert('makeKeyAndVisible 依次派发 becomevisible 和 becomekey',
           winLog.includes('becomevisible') && winLog.includes('becomekey') &&
           winLog.indexOf('becomevisible') < winLog.indexOf('becomekey'), true);
    assert('主窗口此时失去 key，派发 resignkey', mainWinLog.includes('resignkey'), true);

    // Calling makeKeyAndVisible again when already key & visible
    winLog.length = 0;
    secWin.makeKeyAndVisible();
    await sleep(60);
    assert('已显示且为 key 时再调 makeKeyAndVisible 不再派发事件', winLog.length, 0);

    // Toggle isHidden -> becomehidden & becomevisible
    winLog.length = 0;
    secWin.isHidden = true;
    await sleep(60);
    assert('isHidden = true 派发 becomehidden', winLog.includes('becomehidden'), true);
    winLog.length = 0;
    secWin.isHidden = false;
    await sleep(60);
    assert('isHidden = false 派发 becomevisible', winLog.includes('becomevisible'), true);

    // makeKeyWindow on visible non-key window
    win.makeKeyAndVisible();
    await sleep(60);
    assert('主窗口恢复 key window', win.isKeyWindow, true);
    winLog.length = 0;
    secWin.makeKeyWindow();
    await sleep(60);
    assert('secWin.makeKeyWindow() 使其成为 key 并派发 becomekey',
           secWin.isKeyWindow && winLog.includes('becomekey'), true);

    // Restore main window as key and clear secWin
    win.makeKeyAndVisible();
    await sleep(60);
    secWin.isHidden = true;
    secWin.rootViewController = null;
    assert('rootViewController 写入 null 清空', secWin.rootViewController, null);
    secWin.windowScene = null;
    assert('secondary window 写入 windowScene = null', secWin.windowScene, null);

    win.removeEventListener('resignkey', onMainResign);
    win.removeEventListener('becomekey', onMainKey);

    // Swapping makeKeyAndVisible before rootViewController
    const earlyWin = new UIWindow(scene);
    earlyWin.makeKeyAndVisible();
    const earlyVC = new UIViewController();
    earlyWin.rootViewController = earlyVC;
    await sleep(40);
    assert('先 makeKeyAndVisible 再设 rootViewController 正常工作',
           !earlyWin.isHidden && earlyWin.rootViewController === earlyVC, true);
    earlyWin.isHidden = true;
    earlyWin.rootViewController = null;
    win.makeKeyAndVisible();
    await sleep(40);
  }

  // ===== 2. UISlider =====
  {
    const slider = new UISlider();
    slider.frame = new CGRect(0, 0, 300, 34);
    host.addSubview(slider);
    host.layoutIfNeeded();

    const bounds = new CGRect(0, 0, 300, 34);
    const plainTrack = slider.trackRectForBounds(bounds);

    const minIcon = UIImage.systemImageNamed('speaker.fill');
    const maxIcon = UIImage.systemImageNamed('speaker.wave.3.fill');
    slider.minimumValueImage = minIcon;
    slider.maximumValueImage = maxIcon;
    const minRect = slider.minimumValueImageRectForBounds(bounds);
    const maxRect = slider.maximumValueImageRectForBounds(bounds);
    const iconTrack = slider.trackRectForBounds(bounds);
    console.log('  实测：UISlider 无图轨道宽 =', plainTrack.width, '有两端图轨道宽 =', iconTrack.width,
                'minRect.w =', minRect.width, 'maxRect.w =', maxRect.width);
    assert('设了 minimumValueImage/maximumValueImage 后图区域宽 > 0',
           minRect.width > 0 && maxRect.width > 0, true);
    assert('设了两端图标后轨道宽度变短', iconTrack.width < plainTrack.width, true);

    const star = UIImage.systemImageNamed('star.fill');
    slider.setThumbImage(star, { forState: ['normal'] });
    slider.layoutIfNeeded();
    await sleep(40);
    assert('上屏后 setThumbImage 后 thumbImageForState 读回 star',
           slider.thumbImageForState('normal') === star, true);
    assert('上屏后 currentThumbImage 在 iOS 27 仍读回 null',
           slider.currentThumbImage, null);
    slider.removeFromSuperview();
  }

  // ===== 3. NSMutableParagraphStyle =====
  {
    const p = new NSMutableParagraphStyle();
    assert('allowsDefaultTighteningForTruncation 默认 false',
           p.allowsDefaultTighteningForTruncation, false);
  }

  // ===== 4. UIViewPropertyAnimator =====
  {
    // Invalid dampingRatio negative does not throw (clamped/accepted by UIKit)
    const negDamp = thrown(() => new UIViewPropertyAnimator(0.3, { dampingRatio: -0.5 }));
    assert('dampingRatio = -0.5 构造不抛异常', negDamp, '没抛');

    // Setting fractionComplete while inactive -> moves to active and runs animations synchronously
    const boxIdle = new UIView();
    boxIdle.alpha = 1;
    host.addSubview(boxIdle);
    let ranInFraction = 0;
    const animIdle = new UIViewPropertyAnimator(0.4, {
      curve: 'linear',
      animations() {
        ranInFraction += 1;
        boxIdle.alpha = 0;
      },
    });
    assert('开始前 state === inactive', animIdle.state, 'inactive');
    animIdle.fractionComplete = 0.5;
    await sleep(20);
    console.log('  实测：in-window boxIdle inactive 写 fractionComplete=0.5 后 alpha =', boxIdle.alpha,
                'fractionComplete =', animIdle.fractionComplete);
    assert('inactive 时写 fractionComplete 立刻执行 animations', ranInFraction, 1);
    assert('inactive 时写 fractionComplete 后 state 变为 active', animIdle.state, 'active');
    assert('inactive 时写 fractionComplete 读回 0.5', animIdle.fractionComplete, 0.5);
    animIdle.stopAnimation(true);
    boxIdle.removeFromSuperview();

    // Non-interruptible (isInterruptible = false) refuses pause/isReversed/stop while running,
    // while writing fractionComplete does not throw
    const boxBusy = new UIView();
    boxBusy.alpha = 1;
    host.addSubview(boxBusy);
    const animBusy = new UIViewPropertyAnimator(0.5, {
      curve: 'linear',
      animations() { boxBusy.alpha = 0.2; },
    });
    animBusy.isInterruptible = false;
    animBusy.startAnimation();

    const pauseErr = thrown(() => animBusy.pauseAnimation());
    assert('isInterruptible=false 时 pauseAnimation 抛 InvalidStateError',
           pauseErr.startsWith('InvalidStateError:'), true);

    const fracErr = thrown(() => { animBusy.fractionComplete = 0.5; });
    console.log('  实测：isInterruptible=false 时写 fractionComplete=0.5 结果 =', fracErr,
                '读回 fractionComplete =', animBusy.fractionComplete);
    assert('isInterruptible=false 时写 fractionComplete 不抛异常', fracErr, '没抛');

    const revErr = thrown(() => { animBusy.isReversed = true; });
    assert('isInterruptible=false 时写 isReversed 抛 InvalidStateError',
           revErr.startsWith('InvalidStateError:'), true);

    const stopErr = thrown(() => animBusy.stopAnimation(true));
    assert('isInterruptible=false 时 stopAnimation 抛 InvalidStateError',
           stopErr.startsWith('InvalidStateError:'), true);

    // continueAnimationWithTimingParameters on an inactive animator (never started)
    const unstarted = new UIViewPropertyAnimator(0.3);
    const contErr = thrown(() => unstarted.continueAnimationWithTimingParameters(null, { durationFactor: 1 }));
    assert('inactive 时调 continueAnimationWithTimingParameters 抛 InvalidStateError',
           contErr.startsWith('InvalidStateError:'), true);

    await sleep(600);
    boxBusy.removeFromSuperview();
    assert('不可打断动画自然跑完后 state === inactive', animBusy.state, 'inactive');
  }
}
