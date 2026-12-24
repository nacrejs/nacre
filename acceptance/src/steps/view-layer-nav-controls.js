/**
 * Acceptance checks for UIViewController, CALayer, UIPageControl, and UINavigationController claims
 * that previously lacked simulator assertions.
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

/** @param {UIViewController} vc */
function topPresenter(vc) {
  let cur = vc;
  while (cur.presentedViewController) cur = cur.presentedViewController;
  return cur;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepViewLayerNavControls(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UIViewController / CALayer / UIPageControl / UINavigationController 补充验收 ---');
  const host = ctx.section('Batch 4：VC / CALayer / PageControl / Nav 补充', 100);

  // ===== 1. UIViewController =====
  {
    const standalone = new UIViewController();
    assert('UIViewController.title 默认 null', standalone.title, null);
    assert('UIViewController.tabBarController 默认 null', standalone.tabBarController, null);
    console.log('  实测：未上屏 VC.traitCollection.userInterfaceStyle =',
                standalone.traitCollection.userInterfaceStyle);
    assert('未上屏 VC.traitCollection.userInterfaceStyle 是 light 或 dark',
           ['light', 'dark'].includes(standalone.traitCollection.userInterfaceStyle), true);

    const tabs = new UITabBarController();
    const tabChild = new UIViewController();
    tabs.viewControllers = [tabChild];
    assert('放进 UITabBarController 后 child.tabBarController === tabs',
           tabChild.tabBarController === tabs, true);

    // Child view added without addChildViewController
    const bareParent = new UIViewController();
    const orphanChild = new UIViewController();
    bareParent.view.addSubview(orphanChild.view);
    assert('只 addSubview 不 addChildViewController：parentViewController 为 null',
           orphanChild.parentViewController, null);
    assert('只 addSubview 不 addChildViewController：childViewControllers 为空',
           bareParent.childViewControllers.length, 0);

    // dismissViewController when neither presenting nor presented
    let orphanDismissThrew = false;
    try {
      await new UIViewController().dismissViewController({ animated: false });
    } catch {
      orphanDismissThrew = true;
    }
    assert('游离页面调 dismissViewController 不抛异常', orphanDismissThrew, false);

    // Presenting from standalone modal, calling dismiss on presenter, stacked modal, and traitchange
    const modalA = new UIViewController();
    modalA.modalPresentationStyle = 'fullScreen';
    modalA.view.backgroundColor = UIColor.systemBackgroundColor;
    modalA.overrideUserInterfaceStyle = 'light';
    let vcTraitChanges = 0;
    /** @type {string[]} */
    const vcTraitStyles = [];
    modalA.addEventListener('traitchange', () => {
      vcTraitChanges += 1;
      vcTraitStyles.push(modalA.traitCollection.userInterfaceStyle);
    });

    await topPresenter(vc).presentViewController(modalA, { animated: false });
    await sleep(80);
    vcTraitChanges = 0;
    vcTraitStyles.length = 0;
    modalA.overrideUserInterfaceStyle = 'dark';
    await sleep(100);
    console.log('  实测：modalA 从 light 切 dark 后 traitchange 次数 =', vcTraitChanges,
                'style =', vcTraitStyles.join(','));
    assert('上屏 VC 改 overrideUserInterfaceStyle 后派发 traitchange', vcTraitChanges >= 1, true);
    assert('traitchange 回调里读到新的 userInterfaceStyle = dark',
           vcTraitStyles.includes('dark'), true);

    const modalB = new UIViewController();
    modalB.view.backgroundColor = UIColor.secondarySystemBackgroundColor;
    await modalA.presentViewController(modalB, { animated: false });
    await sleep(60);
    assert('无容器页面 modalA 弹出 modalB：presentingViewController === modalA',
           modalB.presentingViewController === modalA, true);
    assert('modalA.presentedViewController === modalB',
           modalA.presentedViewController === modalB, true);

    const modalC = new UIViewController();
    modalC.view.backgroundColor = UIColor.tertiarySystemBackgroundColor;
    await modalB.presentViewController(modalC, { animated: false });
    await sleep(60);
    assert('弹窗上再弹窗：modalC.presentingViewController === modalB',
           modalC.presentingViewController === modalB, true);

    // Dismiss from presenter modalA closes both / chain or B->C: dismiss modalB first via modalB, then modalB via modalA
    await modalB.dismissViewController({ animated: false });
    await sleep(60);
    assert('从发起方 modalB 调 dismiss 关闭 modalC', modalB.presentedViewController, null);
    await modalA.dismissViewController({ animated: false });
    await sleep(60);
    assert('从发起方 modalA 调 dismiss 关闭 modalB', modalA.presentedViewController, null);
    assert('关闭后 modalB.presentingViewController 回到 null', modalB.presentingViewController, null);

    // modalPresentationStyle = 'none'
    const modalNone = new UIViewController();
    modalNone.modalPresentationStyle = 'none';
    let noneOutcome = 'presented';
    try {
      await modalA.presentViewController(modalNone, { animated: false });
      await sleep(60);
      await modalA.dismissViewController({ animated: false });
      await sleep(40);
    } catch (err) {
      noneOutcome = err instanceof Error ? err.name + ': ' + err.message : String(err);
    }
    assert('modalPresentationStyle="none" 调 presentViewController 抛 NSInternalInconsistencyException',
           noneOutcome.includes('NSInternalInconsistencyException'), true);

    await modalA.dismissViewController({ animated: false });
    await sleep(60);
  }

  // ===== 2. CALayer =====
  {
    // sublayers includes subviews' layers; layoutIfNeeded overwrites direct layer.frame edit
    const container = new UIView();
    container.translatesAutoresizingMaskIntoConstraints = false;
    const child = new UIView();
    child.translatesAutoresizingMaskIntoConstraints = false;
    container.addSubview(child);
    NSLayoutConstraint.activateConstraints([
      container.widthAnchor.constraintEqualToConstant(200),
      container.heightAnchor.constraintEqualToConstant(80),
      child.topAnchor.constraintEqualToAnchor(container.topAnchor, { constant: 10 }),
      child.leadingAnchor.constraintEqualToAnchor(container.leadingAnchor, { constant: 20 }),
      child.widthAnchor.constraintEqualToConstant(60),
      child.heightAnchor.constraintEqualToConstant(30),
    ]);
    host.addSubview(container);
    host.layoutIfNeeded();

    assert('UIView.layer.sublayers 包含子视图的 layer',
           container.layer.sublayers.includes(child.layer), true);
    child.layer.frame = new CGRect(99, 99, 99, 99);
    assert('直接写 child.layer.frame 当场可读到 99', child.layer.frame.x, 99);
    container.setNeedsLayout();
    container.layoutIfNeeded();
    console.log('  实测：重新布局后 child.layer.frame =', '' + child.layer.frame);
    assert('重新布局后 Auto Layout 覆盖回约束位置 (20, 10, 60, 30)',
           child.layer.frame.x === 20 && child.layer.frame.y === 10 &&
           child.layer.frame.width === 60 && child.layer.frame.height === 30, true);
    container.removeFromSuperview();

    // Moving a sublayer via addSublayer removes from old superlayer
    const p1 = new CALayer();
    const p2 = new CALayer();
    const mover = new CALayer();
    p1.addSublayer(mover);
    assert('mover 先在 p1 下', p1.sublayers.length === 1 && mover.superlayer === p1, true);
    p2.addSublayer(mover);
    assert('p2.addSublayer(mover) 后自动从 p1 移除',
           p1.sublayers.length === 0 && p2.sublayers.length === 1 && mover.superlayer === p2, true);

    // Same key replaces animation
    const animLayer = new CALayer();
    const a1 = CABasicAnimation.animationWithKeyPath('opacity');
    a1.toValue = 0.2;
    const a2 = CABasicAnimation.animationWithKeyPath('opacity');
    a2.toValue = 0.8;
    animLayer.addAnimation(a1, { forKey: 'fade' });
    animLayer.addAnimation(a2, { forKey: 'fade' });
    assert('相同 key 再加动画只保留一个', animLayer.animationKeys().length, 1);

    // sublayerTransform default identity & transform float precision
    const tLayer = new CALayer();
    assert('CALayer.sublayerTransform 默认是单位矩阵', tLayer.sublayerTransform.isIdentity, true);
    tLayer.transform = new CATransform3D(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / 500, 0, 0, 0, 1);
    console.log('  实测：m34 写入 -0.002 后读回 =', tLayer.transform.m34, '逐位相等 =', tLayer.transform.m34 === -1 / 500);
    assert('transform.m34 读回在 1e-9 内相等', Math.abs(tLayer.transform.m34 - (-1 / 500)) < 1e-9, true);

    if (iosMajor() >= 26) {
      const hdr = new CALayer();
      assert('CALayer.contentsHeadroom 默认 0', hdr.contentsHeadroom, 0);
      hdr.contentsHeadroom = 2;
      assert('CALayer.contentsHeadroom 写入 2 读回 2', hdr.contentsHeadroom, 2);
    }
  }

  // ===== 3. UIPageControl =====
  {
    const pages = new UIPageControl();
    pages.numberOfPages = 5;
    pages.direction = 'natural';
    const horiz = pages.sizeForNumberOfPages(5);
    pages.direction = 'topToBottom';
    const vert = pages.sizeForNumberOfPages(5);
    console.log('  实测：sizeForNumberOfPages(5) natural =', '' + horiz, 'topToBottom =', '' + vert);
    assert('direction=topToBottom 时 sizeForNumberOfPages 变成窄而高 (height > width)',
           vert.height > vert.width && horiz.width > horiz.height, true);

    const star = UIImage.systemImageNamed('star.fill');
    pages.direction = 'natural';
    pages.setIndicatorImage(star, { forPage: 4 });
    assert('第 4 页设了图标读得回来', pages.indicatorImageForPage(4) === star, true);
    pages.numberOfPages = 3;
    pages.numberOfPages = 5;
    assert('numberOfPages 改小再改大后第 4 页自定义图标已清除', pages.indicatorImageForPage(4), null);
  }

  // ===== 4. UINavigationController =====
  {
    const rootVC = new UIViewController();
    rootVC.title = 'Root';
    rootVC.view.backgroundColor = UIColor.systemBackgroundColor;
    const nav = new UINavigationController(rootVC);
    nav.modalPresentationStyle = 'fullScreen';

    /** @type {string[]} */
    const navLog = [];
    nav.addEventListener('beforeshow', (e) => {
      const vcTitle = /** @type {UINavigationControllerEvent} */ (e).viewController?.title ?? null;
      navLog.push('beforeshow:' + vcTitle);
    });
    nav.addEventListener('show', (e) => {
      const vcTitle = /** @type {UINavigationControllerEvent} */ (e).viewController?.title ?? null;
      navLog.push('show:' + vcTitle);
    });

    await topPresenter(vc).presentViewController(nav, { animated: false });
    await sleep(100);
    assert('UINavigationController 首次呈现派发 Root 的 beforeshow 与 show',
           navLog.join(','), 'beforeshow:Root,show:Root');

    const p2 = new UIViewController();
    p2.title = 'P2';
    p2.view.backgroundColor = UIColor.secondarySystemBackgroundColor;
    navLog.length = 0;
    nav.pushViewController(p2, { animated: false });
    await sleep(100);
    assert('push 派发 beforeshow 与 show',
           navLog.join(','), 'beforeshow:P2,show:P2');

    // visibleViewController when topVC presents a modal
    const innerModal = new UIViewController();
    innerModal.view.backgroundColor = UIColor.systemBlueColor;
    await p2.presentViewController(innerModal, { animated: false });
    await sleep(80);
    assert('栈顶页模态呈现页面时 nav.topViewController 仍是 p2', nav.topViewController === p2, true);
    assert('栈顶页模态呈现页面时 nav.visibleViewController === innerModal',
           nav.visibleViewController === innerModal, true);
    await p2.dismissViewController({ animated: false });
    await sleep(80);

    // popViewController events
    navLog.length = 0;
    nav.popViewController({ animated: false });
    await sleep(100);
    assert('popViewController 也派发返回页面的 beforeshow 与 show',
           navLog.join(','), 'beforeshow:Root,show:Root');

    // popToViewController with VC not in stack
    const outsider = new UIViewController();
    const popOut = nav.popToViewController(outsider, { animated: false });
    assert('popToViewController(不在栈里的页面) 返回空数组', popOut.length, 0);

    // pushViewController with rootVC already in stack
    const pushDupErr = thrown(() => nav.pushViewController(rootVC, { animated: false }));
    assert('pushViewController(已在栈里的页面) 抛 TypeError',
           pushDupErr.startsWith('TypeError:'), true);

    await nav.dismissViewController({ animated: false });
    await sleep(60);
  }
}
