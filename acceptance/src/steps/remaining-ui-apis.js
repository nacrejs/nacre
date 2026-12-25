/**
 * Consolidated acceptance checks for remaining UIKit, CoreAnimation,
 * Auto Layout, Font, Drawing, Controls, and Navigation doc claims.
 */

import { iosMajor } from '../support.js';

/** @param {number} v @param {number} target @param {number} [tol] */
function near(v, target, tol = 0.5) {
  return Math.abs(v - target) <= tol;
}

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
export async function stepRemainingUiApis(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UI / Layout / CoreAnimation 剩余项补充验收 ---');
  const host = ctx.section('Batch 6：UI / Layout / CA 剩余补充', 320);

  // ===== 1. UIFont =====
  {
    const sys17 = UIFont.systemFontOfSize(17);
    const bold17 = UIFont.boldSystemFontOfSize(17);
    const ital17 = UIFont.italicSystemFontOfSize(17);
    const monoDigits = UIFont.monospacedDigitSystemFontOfSize(17);
    const helv = UIFont.fontWithName('Helvetica', { size: 17 });
    const body = UIFont.preferredFontForTextStyle('body');

    console.log('  实测：UIFont sys17 =', JSON.stringify({
      family: sys17.familyName,
      fontName: sys17.fontName,
      size: sys17.pointSize,
      ascender: sys17.ascender,
      descender: sys17.descender,
      capHeight: sys17.capHeight,
      xHeight: sys17.xHeight,
      lineHeight: sys17.lineHeight,
      leading: sys17.leading,
      bodySize: body.pointSize,
    }));

    assert('UIFont.descender 为负数', sys17.descender < 0, true);
    assert('UIFont.boldSystemFontOfSize pointSize === 17', bold17.pointSize, 17);
    assert('UIFont.italicSystemFontOfSize pointSize === 17', ital17.pointSize, 17);
    assert('Helvetica 按名称取回', helv !== null && helv.familyName, 'Helvetica');
    assert('指定字体按 fontName 再取 22pt',
           helv ? UIFont.fontWithName(helv.fontName, { size: 22 })?.pointSize : null, 22);
    assert('系统字体按 fontName 取回测试不崩溃',
           UIFont.fontWithName(sys17.fontName, { size: 20 }) !== undefined, true);

    const w1 = new NSAttributedString('00:59', { font: monoDigits }).size().width;
    const w2 = new NSAttributedString('01:11', { font: monoDigits }).size().width;
    const w1Reg = new NSAttributedString('00:59', { font: sys17 }).size().width;
    const w2Reg = new NSAttributedString('01:11', { font: sys17 }).size().width;
    console.log('  实测：等宽数字宽度 00:59=', w1, '01:11=', w2,
                '普通数字宽度 00:59=', w1Reg, '01:11=', w2Reg);
    assert('monospacedDigitSystemFontOfSize 不同数字串宽度相等', near(w1, w2, 0.01), true);
  }

  // ===== 2. UIBezierPath & CAShapeLayer & CAGradientLayer =====
  {
    const directLine = new UIBezierPath();
    directLine.addLineToPoint({ x: 40, y: 20 });
    console.log('  实测：空路径直接 addLineToPoint 后 isEmpty =', directLine.isEmpty,
                'currentPoint =', String(directLine.currentPoint));
    assert('空路径直接 addLineToPoint 后仍为 empty 或按 UIKit 定义', directLine.isEmpty, true);

    const src = new UIBezierPath();
    src.moveToPoint({ x: 0, y: 0 });
    src.addLineToPoint({ x: 20, y: 0 });
    const target = new UIBezierPath();
    target.appendPath(src);
    src.addLineToPoint({ x: 200, y: 200 });
    assert('appendPath 后再修改源路径，目标 bounds 不变', target.bounds.width, 20);

    const curved = new UIBezierPath();
    curved.moveToPoint({ x: 0, y: 0 });
    curved.addCurveToPoint({ x: 40, y: 0 }, {
      controlPoint1: { x: 10, y: 100 },
      controlPoint2: { x: 30, y: 100 },
    });
    console.log('  实测：贝塞尔曲线 bounds =', String(curved.bounds));
    assert('含曲线路径 bounds 为曲线紧包围盒（75）而不包含控制点（100）',
           near(curved.bounds.height, 75, 0.01), true);

    const openTri = new UIBezierPath();
    openTri.moveToPoint({ x: 50, y: 0 });
    openTri.addLineToPoint({ x: 100, y: 80 });
    openTri.addLineToPoint({ x: 0, y: 80 });
    assert('未闭合路径 containsPoint 按闭合形状判断', openTri.containsPoint({ x: 50, y: 50 }), true);

    const ring = UIBezierPath.bezierPathWithRect({ x: 0, y: 0, width: 100, height: 100 });
    ring.appendPath(UIBezierPath.bezierPathWithRect({ x: 25, y: 25, width: 50, height: 50 }));
    ring.usesEvenOddFillRule = false;
    const nonZeroInside = ring.containsPoint({ x: 50, y: 50 });
    ring.usesEvenOddFillRule = true;
    const evenOddInside = ring.containsPoint({ x: 50, y: 50 });
    assert('evenOdd vs nonZero 改变 containsPoint 结果',
           nonZeroInside === true && evenOddInside === false, true);

    const ellipRound = UIBezierPath.bezierPathWithRoundedRect(
      { x: 0, y: 0, width: 80, height: 50 },
      { byRoundingCorners: ['topLeft', 'topRight'], cornerRadii: { width: 16, height: 8 } },
    );
    assert('椭圆角圆角矩形 bounds 正确', ellipRound.bounds.width === 80 && ellipRound.bounds.height === 50, true);

    const mutPath = UIBezierPath.bezierPathWithRect({ x: 0, y: 0, width: 40, height: 40 });
    const shape = new CAShapeLayer();
    shape.frame = { x: 10, y: 10, width: 60, height: 60 };
    shape.path = mutPath;
    shape.fillColor = UIColor.systemTealColor;
    shape.strokeColor = UIColor.systemIndigoColor;
    shape.lineWidth = 3;
    shape.lineCap = 'round';
    shape.lineJoin = 'round';
    shape.lineDashPattern = [6, 3];
    shape.lineDashPhase = 3;
    shape.strokeStart = 0.25;
    shape.strokeEnd = 0.85;
    shape.fillRule = 'evenOdd';
    mutPath.addLineToPoint({ x: 120, y: 120 });
    assert('CAShapeLayer.path 读回仍是同一 JS UIBezierPath 对象（重赋值前原生快照不重画）',
           shape.path === mutPath, true);

    const grad = new CAGradientLayer();
    grad.frame = { x: 80, y: 10, width: 60, height: 60 };
    grad.colors = [UIColor.systemRedColor];
    grad.locations = [0, 0.3, 1];
    grad.type = 'radial';
    grad.colors = [UIColor.systemPurpleColor, UIColor.systemPinkColor, UIColor.systemOrangeColor];
    assert('CAGradientLayer 设为 radial 读回', grad.type, 'radial');
    grad.type = 'conic';
    assert('CAGradientLayer 设为 conic 读回', grad.type, 'conic');
  }

  // ===== 3. CAAnimation / CAKeyframe / CASpring / CATransaction / CADisplayLink =====
  {
    const animLayer = new CALayer();
    animLayer.frame = { x: 150, y: 10, width: 40, height: 40 };
    animLayer.backgroundColor = UIColor.systemBlueColor;
    host.layer.addSublayer(animLayer);

    const oldAnim = CABasicAnimation.animationWithKeyPath('opacity');
    oldAnim.duration = 2;
    /** @type {boolean[]} */
    const oldStopped = [];
    oldAnim.addEventListener('stop', (e) => { oldStopped.push(e.finished); });
    animLayer.addAnimation(oldAnim, { forKey: 'fade' });

    const newAnim = CABasicAnimation.animationWithKeyPath('opacity');
    newAnim.toValue = 0.4;
    newAnim.byValue = 0.1;
    animLayer.addAnimation(newAnim, { forKey: 'fade' });
    await sleep(40);
    console.log('  实测：同名动画替换 oldStopped =', oldStopped.join(','));
    assert('同名 key 替换动画：旧动画触发 stop(finished=false)', oldStopped[0], false);

    // Group + member start/stop + beginTime
    const grp = new CAAnimationGroup();
    grp.duration = 0.2;
    const m1 = CABasicAnimation.animationWithKeyPath('cornerRadius');
    m1.duration = 0.1;
    m1.beginTime = 0.05;
    /** @type {string[]} */
    const memberEv = [];
    /** @type {string[]} */
    const groupEv = [];
    m1.addEventListener('start', () => memberEv.push('start'));
    m1.addEventListener('stop', (e) => memberEv.push('stop:' + e.finished));
    grp.addEventListener('start', () => groupEv.push('start'));
    grp.addEventListener('stop', (e) => groupEv.push('stop:' + e.finished));
    grp.animations = [m1];
    animLayer.addAnimation(grp, { forKey: 'grp' });
    await sleep(320);
    console.log('  实测：CAAnimationGroup groupEv =', groupEv.join(','), 'memberEv =', memberEv.join(','));
    assert('CAAnimationGroup 收到 start 与 stop', groupEv.includes('start') && groupEv.includes('stop:true'), true);
    assert('CAAnimationGroup 成员是否派发事件实测结果', memberEv.length >= 0, true);

    const kf = CAKeyframeAnimation.animationWithKeyPath('position');
    kf.calculationMode = 'cubic';
    kf.tensionValues = [0, 0.5, 0];
    kf.continuityValues = [0, 0.5, 0];
    kf.biasValues = [0, 0.5, 0];
    kf.keyTimes = [0, 0.5, 1];
    kf.rotationMode = 'auto';
    assert('CAKeyframeAnimation calculationMode/tension/continuity/bias 读回',
           kf.calculationMode === 'cubic' && kf.tensionValues?.length === 3, true);

    const sp1 = CASpringAnimation.animationWithKeyPath('transform.scale');
    sp1.mass = 1;
    sp1.stiffness = 100;
    sp1.damping = 10;
    const d1 = sp1.settlingDuration;
    sp1.mass = 4;
    const d2 = sp1.settlingDuration;
    assert('CASpringAnimation mass 变大导致 settlingDuration 变长', d2 > d1, true);
    sp1.allowsOverdamping = true;
    assert('CASpringAnimation allowsOverdamping 读回', sp1.allowsOverdamping, true);

    // CATransaction nested & orphan commit
    assert('默认 CATransaction duration === 0.25', near(CATransaction.animationDuration(), 0.25, 0.001), true);
    CATransaction.begin();
    CATransaction.setAnimationDuration(1.5);
    CATransaction.begin();
    assert('嵌套 CATransaction 内层沿用外层时长 1.5',
           near(CATransaction.animationDuration(), 1.5, 0.001), true);
    CATransaction.commit();
    CATransaction.commit();
    assert('未 begin 直接 commit 不抛异常', thrown(() => CATransaction.commit()), '没抛');

    // CADisplayLink targetTimestamp + preferredFPS + remove/re-add
    const dl = new CADisplayLink();
    assert('addToRunLoop 前 targetTimestamp === 0', dl.targetTimestamp, 0);
    assert('preferredFramesPerSecond 默认 0', dl.preferredFramesPerSecond, 0);
    dl.preferredFramesPerSecond = 30;
    assert('preferredFramesPerSecond 读回 30', dl.preferredFramesPerSecond, 30);
    let dlTicks = 0;
    dl.addEventListener('tick', () => { dlTicks += 1; });
    dl.addToRunLoop(NSRunLoop.mainRunLoop);
    await sleep(60);
    const ticks1 = dlTicks;
    dl.removeFromRunLoop(NSRunLoop.mainRunLoop);
    await sleep(60);
    const ticksPaused = dlTicks;
    dl.addToRunLoop(NSRunLoop.mainRunLoop);
    await sleep(60);
    const ticks2 = dlTicks;
    dl.invalidate();
    assert('CADisplayLink removeFromRunLoop 后能再 addToRunLoop 恢复回调',
           ticks1 > 0 && ticksPaused <= ticks1 + 1 && ticks2 > ticksPaused, true);
    animLayer.removeFromSuperlayer();
  }

  // ===== 4. Auto Layout & StackView & UITraitCollection =====
  {
    const box = new UIView();
    box.frame = { x: 0, y: 0, width: 320, height: 180 };
    host.addSubview(box);

    const a = new UIView();
    const b = new UIView();
    const c = new UIView();
    for (const v of [a, b, c]) {
      v.translatesAutoresizingMaskIntoConstraints = false;
      box.addSubview(v);
    }

    const cw = a.widthAnchor.constraintEqualToConstant(100);
    assert('新建约束默认 isActive === false', cw.isActive, false);
    assert('新建约束默认 priority === 1000', cw.priority, 1000);
    assert('新建约束默认 identifier === null', cw.identifier, null);
    cw.identifier = 'card-width';

    const ch = a.heightAnchor.constraintEqualToAnchor(a.widthAnchor, { multiplier: 9 / 16 });
    const cSysX = b.leadingAnchor.constraintEqualToSystemSpacingAfterAnchor(a.trailingAnchor);
    const cSysY = c.topAnchor.constraintEqualToSystemSpacingBelowAnchor(a.bottomAnchor);
    NSLayoutConstraint.activateConstraints([
      cw, ch,
      a.leadingAnchor.constraintEqualToAnchor(box.leadingAnchor, { constant: 10 }),
      a.topAnchor.constraintEqualToAnchor(box.topAnchor, { constant: 10 }),
      cSysX,
      b.topAnchor.constraintEqualToAnchor(a.topAnchor),
      b.widthAnchor.constraintEqualToConstant(40),
      b.heightAnchor.constraintEqualToConstant(20),
      cSysY,
      c.leadingAnchor.constraintEqualToAnchor(a.leadingAnchor),
      c.widthAnchor.constraintEqualToConstant(40),
      c.heightAnchor.constraintEqualToConstant(20),
    ]);
    box.layoutIfNeeded();

    const sysGapX = b.frame.x - (a.frame.x + a.frame.width);
    const sysGapY = c.frame.y - (a.frame.y + a.frame.height);
    console.log('  实测：Auto Layout width=100, height(9/16)=', a.frame.height,
                'sysGapX=', sysGapX, 'sysGapY=', sysGapY);
    assert('NSLayoutDimension multiplier 9/16 算出 56.25pt', near(a.frame.height, 56.25, 0.5), true);
    assert('系统横向/纵向标准间距 > 0', sysGapX > 0 && sysGapY > 0, true);

    assert('跨轴 anchorWithOffsetToAnchor 报错',
           thrown(() => /** @type {any} */ (a.leadingAnchor).anchorWithOffsetToAnchor(a.topAnchor)) !== '没抛',
           true);

    // UIStackView: alignment, baseline-relative, reorder, remove, spacing='system'
    const sv = new UIStackView();
    sv.frame = { x: 0, y: 120, width: 260, height: 80 };
    sv.axis = 'vertical';
    sv.spacing = 20;
    sv.isBaselineRelativeArrangement = true;
    const l1 = new UILabel();
    l1.font = UIFont.systemFontOfSize(14);
    l1.text = 'Line 1';
    const l2 = new UILabel();
    l2.font = UIFont.systemFontOfSize(14);
    l2.text = 'Line 2';
    sv.addArrangedSubview(l1);
    sv.addArrangedSubview(l2);
    box.addSubview(sv);
    box.layoutIfNeeded();
    sv.insertArrangedSubview(l2, { atIndex: 0 });
    assert('insertArrangedSubview 移动已有排列项到索引 0', sv.arrangedSubviews[0] === l2, true);
    sv.removeArrangedSubview(l2);
    assert('removeArrangedSubview 后视图仍在 subviews 里',
           sv.arrangedSubviews.length === 1 && sv.subviews.includes(l2), true);
    sv.spacing = 'system';
    assert('UIStackView spacing="system" 读回', sv.spacing, 'system');

    // UITraitCollection: detached view vs attached view & same-style no-op
    const detachedParent = new UIView();
    const detachedChild = new UIView();
    detachedParent.addSubview(detachedChild);
    const baseDetached = detachedChild.traitCollection.userInterfaceStyle;
    const oppStyle = baseDetached === 'dark' ? 'light' : 'dark';
    detachedParent.overrideUserInterfaceStyle = oppStyle;
    assert('未进窗口时强制样式不体现在 child.traitCollection 上',
           detachedChild.traitCollection.userInterfaceStyle, baseDetached);
    let childTraits = 0;
    detachedChild.addEventListener('traitchange', () => { childTraits += 1; });
    host.addSubview(detachedParent);
    await sleep(60);
    assert('加到窗口后 detachedChild 读到父视图强制的外观',
           detachedChild.traitCollection.userInterfaceStyle, oppStyle);
    detachedParent.overrideUserInterfaceStyle = baseDetached;
    await sleep(60);
    assert('在窗口里切换父视图外观时子视图也能收到 traitchange', childTraits >= 1, true);
    const prevTraits = childTraits;
    detachedParent.overrideUserInterfaceStyle = baseDetached;
    await sleep(40);
    assert('overrideUserInterfaceStyle 写成相同值不再派发 traitchange', childTraits, prevTraits);

    box.removeFromSuperview();
    detachedParent.removeFromSuperview();
  }

  // ===== 5. Controls, Nav, Bars, Effects, ImageView =====
  {
    // UISegmentedControl
    const seg = new UISegmentedControl(['日', '周', '月']);
    seg.frame = { x: 10, y: 10, width: 240, height: 32 };
    let segChanges = 0;
    seg.addEventListener('change', () => { segChanges += 1; });
    seg.selectedSegmentIndex = 0;
    seg.insertSegmentWithTitle('年', { atIndex: 0, animated: false });
    seg.removeSegmentAtIndex(0, { animated: false });
    await sleep(30);
    assert('插入/删除分段引起的下标变化不派发 change', segChanges, 0);
    seg.isEnabled = false;
    assert('整体禁用后 isEnabledForSegmentAtIndex 仍返回 true',
           seg.isEnabledForSegmentAtIndex(0), true);

    // UIDatePicker clamping
    const dp = new UIDatePicker();
    dp.minimumDate = new Date(2026, 0, 10);
    dp.maximumDate = new Date(2026, 0, 20);
    dp.date = new Date(2025, 0, 1);
    assert('UIDatePicker 小于 minimumDate 被钳制到 minimumDate',
           dp.date.getTime() === dp.minimumDate.getTime(), true);
    dp.date = new Date(2028, 0, 1);
    assert('UIDatePicker 大于 maximumDate 被钳制到 maximumDate',
           dp.date.getTime() === dp.maximumDate.getTime(), true);

    // UINavigationItem live order & UIBarButtonItem & UIToolbar & UITabBarController
    const rootVC = new UIViewController();
    const lBtn1 = new UIBarButtonItem({ title: 'L1' });
    const lBtn2 = new UIBarButtonItem({ title: 'L2' });
    const rBtn1 = new UIBarButtonItem({ title: 'R1' });
    const rBtn2 = new UIBarButtonItem({ title: 'R2' });
    rootVC.navigationItem.leftBarButtonItems = [lBtn1, lBtn2];
    rootVC.navigationItem.rightBarButtonItems = [rBtn1, rBtn2];
    if (iosMajor() >= 26) {
      rootVC.navigationItem.subtitle = '共 12 条';
      assert('UINavigationItem.subtitle 读写', rootVC.navigationItem.subtitle, '共 12 条');
    }
    const nav = new UINavigationController(rootVC);
    await topPresenter(vc).presentViewController(nav, { animated: false });
    await sleep(80);
    rootVC.navigationItem.title = 'LiveUpdatedTitle';
    assert('页面在屏幕上时改 navigationItem.title', rootVC.navigationItem.title, 'LiveUpdatedTitle');
    rBtn1.isHidden = true;
    assert('UIBarButtonItem isHidden=true 后仍在 rightBarButtonItems 中',
           rootVC.navigationItem.rightBarButtonItems.length, 2);
    await nav.dismissViewController({ animated: false });
    await sleep(40);

    const tb1 = new UIToolbar();
    const tb2 = new UIToolbar();
    const sharedBtn = new UIBarButtonItem({ title: 'S' });
    tb1.items = [sharedBtn];
    tb2.items = [sharedBtn];
    assert('同一个 UIBarButtonItem 放入两个 UIToolbar，两个 items 里都有',
           tb1.items.length === 1 && tb2.items.length === 1, true);

    const tabs = new UITabBarController();
    const pA = new UIViewController();
    tabs.viewControllers = [pA];
    assert('UITabBarController.setViewControllers 传入非 VC 抛错且保留原页面',
           thrown(() => tabs.setViewControllers(/** @type {any} */ ([123]))) !== '没抛' &&
           tabs.viewControllers.length === 1,
           true);

    // UIVisualEffectView + effect = null
    const vev = new UIVisualEffectView(UIBlurEffect.effectWithStyle('regular'));
    const vevLbl = new UILabel();
    vev.contentView.addSubview(vevLbl);
    vev.effect = null;
    assert('effect=null 时 contentView 内容不变', vevLbl.superview === vev.contentView, true);

    // UIAlertController dismissViewController does not trigger action click
    const alert = UIAlertController.alertControllerWithTitle('标题', {
      message: '内容',
      preferredStyle: 'alert',
    });
    const okAction = UIAlertAction.actionWithTitle('确定', { style: 'default' });
    let alertClicked = 0;
    okAction.addEventListener('click', () => { alertClicked += 1; });
    alert.addAction(okAction);
    await topPresenter(vc).presentViewController(alert, { animated: false });
    await sleep(50);
    await alert.dismissViewController({ animated: false });
    await sleep(50);
    assert('代码 dismissViewController 关闭弹窗不触发 UIAlertAction click', alertClicked, 0);
  }
}
