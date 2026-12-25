import { iosMajor } from '../support.js';

/**
 * Capture error signature for assertions and diagnostics.
 * @param {() => void} fn
 * @returns {string}
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export function stepViewBehaviors(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UIView 行为与布局补充验证 ---');

  // ===== 1. Defaults documented in ui-view/*.md =====
  {
    const v = new UIView();
    assert('UIView.clearsContextBeforeDrawing 默认 true', v.clearsContextBeforeDrawing, true);
    assert('UIView.isMultipleTouchEnabled 默认 false', v.isMultipleTouchEnabled, false);
    assert('UIView.isExclusiveTouch 默认 false', v.isExclusiveTouch, false);
    assert('UIView.accessibilityIgnoresInvertColors 默认 false', v.accessibilityIgnoresInvertColors, false);
    assert('UIView.autoresizesSubviews 默认 true', v.autoresizesSubviews, true);
    assert('UIView.autoresizingMask 默认空数组',
           Array.isArray(v.autoresizingMask) && v.autoresizingMask.length === 0, true);
    assert('UIView.anchorPoint 默认 (0.5, 0.5)', '' + v.anchorPoint, 'CGPoint(0.5, 0.5)');
    console.log('  实测：new UIView().contentScaleFactor 默认 =', v.contentScaleFactor,
                'UILabel().contentScaleFactor =', new UILabel().contentScaleFactor,
                '屏幕倍数 =', ctx.scene.screen.scale);
    assert('新建 UIView.contentScaleFactor 默认是 1', v.contentScaleFactor, 1);
    assert('UILabel.contentScaleFactor 默认等于屏幕倍数',
           new UILabel().contentScaleFactor, ctx.scene.screen.scale);
    v.contentScaleFactor = 2;
    assert('UIView.contentScaleFactor 写入 2 读回 2', v.contentScaleFactor, 2);

    assert('UIView.focusGroupIdentifier 默认 null', v.focusGroupIdentifier, null);
    assert('UIView.isFocused 默认 false', v.isFocused, false);
    assert('UIView.canBecomeFocused 在 UIView 上是 false', v.canBecomeFocused, false);
    assert('UIView.restorationIdentifier 默认 null', v.restorationIdentifier, null);
    assert('UIView.semanticContentAttribute 默认 unspecified',
           v.semanticContentAttribute, 'unspecified');
    assert('UIView.effectiveUserInterfaceLayoutDirection 是 leftToRight',
           v.effectiveUserInterfaceLayoutDirection, 'leftToRight');
    assert('UIView.tintAdjustmentMode 默认 normal', v.tintAdjustmentMode, 'normal');
    console.log('  实测：新建 UIView.tintColor 默认 =',
                v.tintColor instanceof UIColor ? 'UIColor' : String(v.tintColor));
    console.log('  实测：UIView.showsLargeContentViewer 默认 =', v.showsLargeContentViewer);
    console.log('  实测：UIView.largeContentTitle 默认 =', v.largeContentTitle);
    console.log('  实测：UIView.largeContentImage 默认 =', v.largeContentImage);
    console.log('  实测：UIView.largeContentImageInsets 默认 =', '' + v.largeContentImageInsets);
    console.log('  实测：UIView.scalesLargeContentImage 默认 =', v.scalesLargeContentImage);
    console.log('  实测：UIView.appliedContentSizeCategoryLimitsDescription =',
                JSON.stringify(v.appliedContentSizeCategoryLimitsDescription));

    assert('UIView.alignmentRectInsets 默认为 0',
           '' + v.alignmentRectInsets, 'UIEdgeInsets(0, 0, 0, 0)');
    assert('alignmentRectForFrame 对普通视图原样返回',
           '' + v.alignmentRectForFrame(new CGRect(10, 20, 100, 50)),
           'CGRect(10, 20, 100, 50)');
    assert('frameForAlignmentRect 对普通视图原样返回',
           '' + v.frameForAlignmentRect(new CGRect(10, 20, 100, 50)),
           'CGRect(10, 20, 100, 50)');
    assert('viewForFirstBaselineLayout 普通视图返回自己',
           v.viewForFirstBaselineLayout === v, true);
    assert('viewForLastBaselineLayout 普通视图返回自己',
           v.viewForLastBaselineLayout === v, true);

    v.alpha = -0.5;
    assert('alpha 写 -0.5 后读回 -0.5（不截断 getter）', v.alpha, -0.5);
    v.alpha = 2.5;
    assert('alpha 写 2.5 后读回 2.5（不截断 getter）', v.alpha, 2.5);
    v.alpha = 1;
  }

  // ===== 2. Subview hierarchy & errors =====
  {
    const p1 = new UIView();
    const p2 = new UIView();
    const c1 = new UIView();
    const c2 = new UIView();

    p1.addSubview(c1);
    assert('addSubview：加入 p1', c1.superview === p1 && p1.subviews.length === 1, true);
    p2.addSubview(c1);
    assert('addSubview：已有父视图时自动从 p1 移到 p2',
           c1.superview === p2 && p1.subviews.length === 0 && p2.subviews.length === 1, true);

    p2.addSubview(c2);
    assert('addSubview 前顺序：[c1, c2]',
           p2.subviews[0] === c1 && p2.subviews[1] === c2, true);
    p2.addSubview(c1);
    assert('addSubview 已是子视图时再加：数量不变且移到最上层',
           p2.subviews.length === 2 && p2.subviews[0] === c2 && p2.subviews[1] === c1, true);

    p2.exchangeSubviewAtIndex(0, { withSubviewAtIndex: 1 });
    assert('exchangeSubviewAtIndex 交换两个子视图',
           p2.subviews[0] === c1 && p2.subviews[1] === c2, true);
    const oobExchange = thrown(() => p2.exchangeSubviewAtIndex(0, { withSubviewAtIndex: 99 }));
    assert('exchangeSubviewAtIndex 越界不抛且不改顺序',
           oobExchange === '没抛' && p2.subviews[0] === c1 && p2.subviews[1] === c2, true);

    // Note: UIKit's addSubview cycle check (dot.addSubview(card)) throws CALayerInvalid, AND if
    // caught leaves a corrupted layer cycle that hangs the Main RunLoop on commit; so we do NOT
    // keep a cycle in automated acceptance, only verify isDescendantOfView guard works.
    assert('isDescendantOfView 可用于在 addSubview 前防环',
           c1.isDescendantOfView(p2) && !p2.isDescendantOfView(c1), true);

    const orphan = new UIView();
    assert('removeFromSuperview 对无父视图的视图不抛',
           thrown(() => orphan.removeFromSuperview()), '没抛');

    p1.insertSubview(c1, { atIndex: 0 });
    assert('insertSubview：已有父视图时从 p2 移到 p1',
           c1.superview === p1 && p2.subviews.length === 1 && p1.subviews.length === 1, true);

    // bringSubviewToFront / sendSubviewToBack with non-child
    const stranger = new UIView();
    assert('bringSubviewToFront / sendSubviewToBack 传入非子视图静默忽略不报错',
           thrown(() => p2.bringSubviewToFront(stranger)) === '没抛' &&
           thrown(() => p2.sendSubviewToBack(stranger)) === '没抛' &&
           p2.subviews.length === 1, true);

    // removeFromSuperview + add back preserves properties & removes constraints
    c1.tag = 77;
    c1.backgroundColor = UIColor.systemOrangeColor;
    c1.translatesAutoresizingMaskIntoConstraints = false;
    const widthC = c1.widthAnchor.constraintEqualToConstant(50);
    const linkC = c1.leadingAnchor.constraintEqualToAnchor(p1.leadingAnchor);
    NSLayoutConstraint.activateConstraints([widthC, linkC]);
    assert('removeFromSuperview 前父视图约束激活',
           linkC.isActive && p1.constraints.includes(linkC), true);
    c1.removeFromSuperview();
    assert('removeFromSuperview 后关联到父视图的约束停用并移除',
           !linkC.isActive && !p1.constraints.includes(linkC), true);
    p1.addSubview(c1);
    assert('removeFromSuperview 后保留变量可加回且属性保留',
           c1.superview === p1 && c1.tag === 77 && c1.backgroundColor === UIColor.systemOrangeColor,
           true);

    // Error messages
    const badTagErr = thrown(() => p1.viewWithTag(NaN));
    console.log('  实测：viewWithTag(NaN) 报错 =', badTagErr);
    assert('viewWithTag 非有限数抛 TypeError 且以 viewWithTag must be a finite number 开头',
           badTagErr.startsWith('TypeError: viewWithTag must be a finite number, got'), true);

    const badRecErr = thrown(() => p1.removeGestureRecognizer(/** @type {any} */ ('bad')));
    console.log('  实测：removeGestureRecognizer 非法参数报错 =', badRecErr);
    assert('removeGestureRecognizer 非识别器报错文案',
           badRecErr, 'TypeError: removeGestureRecognizer needs a UIGestureRecognizer');
  }

  // ===== 3. Geometry, center, convertRect, hitTest, autoresizing, anchorPoint =====
  {
    const parent = new UIView();
    parent.frame = new CGRect(0, 0, 390, 844);
    const card = new UIView();
    card.frame = new CGRect(0, 0, 200, 120);
    card.center = new CGPoint(195, 422);
    assert('center 精确改变 frame.origin 且尺寸不变',
           '' + card.frame, 'CGRect(95, 362, 200, 120)');

    // convertRect doc example
    const page = new UIView();
    page.frame = new CGRect(0, 0, 390, 844);
    const c = new UIView();
    c.frame = new CGRect(40, 120, 200, 120);
    const dot = new UIView();
    dot.frame = new CGRect(16, 16, 40, 40);
    page.addSubview(c);
    c.addSubview(dot);
    assert('convertRect 精确换算到 page 坐标系',
           '' + dot.convertRect(dot.bounds, { toView: page }), 'CGRect(56, 136, 40, 40)');

    // hitTest rules
    assert('hitTest 命中可见的子视图 card', page.hitTest(new CGPoint(50, 130)) === dot ||
           page.hitTest(new CGPoint(50, 130)) === c, true);
    c.frame = new CGRect(40, 120, 200, 120);
    dot.removeFromSuperview();
    assert('hitTest(50, 130) 命中 card', page.hitTest(new CGPoint(50, 130)) === c, true);

    c.isHidden = true;
    assert('hitTest：isHidden=true 不被命中', page.hitTest(new CGPoint(50, 130)) === page, true);
    c.isHidden = false;

    c.isUserInteractionEnabled = false;
    assert('hitTest：isUserInteractionEnabled=false 不被命中',
           page.hitTest(new CGPoint(50, 130)) === page, true);
    c.isUserInteractionEnabled = true;

    c.alpha = 0.005;
    assert('hitTest：alpha < 0.01 不被命中', page.hitTest(new CGPoint(50, 130)) === page, true);
    c.alpha = 1;
    const prevBg = c.backgroundColor;
    c.backgroundColor = null;
    assert('hitTest：alpha=1 且 backgroundColor=null 仍可被命中',
           page.hitTest(new CGPoint(50, 130)) === c, true);
    c.backgroundColor = prevBg;
    c.alpha = 2.5;
    assert('hitTest：alpha > 1 仍可被命中', page.hitTest(new CGPoint(50, 130)) === c, true);
    c.alpha = 1;

    // clipsToBounds + hitTest outside parent
    c.frame = new CGRect(0, 0, 100, 100);
    const outsideChild = new UIView();
    outsideChild.frame = new CGRect(110, 10, 40, 40);
    c.addSubview(outsideChild);
    c.clipsToBounds = false;
    assert('clipsToBounds=false 时超出父视图边界的部分 hitTest 仍为 null',
           c.hitTest(new CGPoint(120, 20)), null);
    c.clipsToBounds = true;
    assert('clipsToBounds=true 时超出父视图边界的部分 hitTest 为 null',
           c.hitTest(new CGPoint(120, 20)), null);

    // autoresizesSubviews + autoresizingMask
    const container = new UIView();
    container.frame = new CGRect(0, 0, 100, 100);
    const overlay = new UIView();
    overlay.frame = new CGRect(10, 10, 80, 80);
    overlay.autoresizingMask = ['flexibleWidth', 'flexibleHeight'];
    container.addSubview(overlay);
    container.frame = new CGRect(0, 0, 200, 150);
    assert('autoresizingMask：父视图放大后子视图跟着放大',
           '' + overlay.frame, 'CGRect(10, 10, 180, 130)');
    container.autoresizesSubviews = false;
    container.frame = new CGRect(0, 0, 300, 200);
    assert('autoresizesSubviews=false：父视图再变大子视图不跟着变',
           '' + overlay.frame, 'CGRect(10, 10, 180, 130)');

    // anchorPoint effect on frame
    const hand = new UIView();
    hand.frame = new CGRect(100, 100, 20, 60);
    hand.anchorPoint = new CGPoint(0.5, 1);
    console.log('  实测：anchorPoint 改为 (0.5, 1) 后 frame =', '' + hand.frame);
    assert('anchorPoint 改为 (0.5, 1) 时 frame.y 向下移动半个高度', hand.frame.y, 70);
  }

  // ===== 4. Live hierarchy: Auto Layout, margins, guides, tint, snapshots, traits =====
  {
    const host = ctx.section('UIView 布局 / Tint / 快照验收', 260);
    vc.view.layoutIfNeeded();
    const hostWidth = host.bounds.width;

    // 4a. frame overwritten by layoutIfNeeded when translatesAutoresizingMaskIntoConstraints=false
    const constrained = new UIView();
    constrained.translatesAutoresizingMaskIntoConstraints = false;
    host.addSubview(constrained);
    NSLayoutConstraint.activateConstraints([
      constrained.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      constrained.topAnchor.constraintEqualToAnchor(host.topAnchor, { constant: 8 }),
      constrained.widthAnchor.constraintEqualToConstant(120),
      constrained.heightAnchor.constraintEqualToConstant(40),
    ]);
    host.layoutIfNeeded();
    assert('约束视图初始布局 width=120', constrained.frame.width, 120);
    constrained.frame = new CGRect(0, 0, 10, 10);
    host.layoutIfNeeded();
    assert('约束视图写入 frame 后下次布局被覆盖回来',
           '' + constrained.frame, 'CGRect(16, 8, 120, 40)');

    // 4b. heightAnchor aspect ratio + constraintsAffectingLayoutForAxis
    const ratioBox = new UIView();
    ratioBox.translatesAutoresizingMaskIntoConstraints = false;
    host.addSubview(ratioBox);
    const wC = ratioBox.widthAnchor.constraintEqualToConstant(160);
    const hC = ratioBox.heightAnchor.constraintEqualToAnchor(ratioBox.widthAnchor, { multiplier: 9 / 16 });
    hC.identifier = 'ratio-height';
    NSLayoutConstraint.activateConstraints([
      ratioBox.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      ratioBox.topAnchor.constraintEqualToAnchor(constrained.bottomAnchor, { constant: 8 }),
      wC,
      hC,
    ]);
    host.layoutIfNeeded();
    assert('heightAnchor 宽高比 9/16 算出高 90', ratioBox.frame.height, 90);
    const vConstraints = ratioBox.constraintsAffectingLayoutForAxis('vertical');
    assert('constraintsAffectingLayoutForAxis(vertical) 包含命名约束',
           vConstraints.some((c) => c.identifier === 'ratio-height' && c.relation === 'equal'), true);

    // 4c. directionalLayoutMargins on root vc.view vs preservesSuperviewLayoutMargins
    const prevMargins = vc.view.directionalLayoutMargins;
    vc.view.directionalLayoutMargins = { top: 0, leading: 0, bottom: 0, trailing: 0 };
    const clampedMargins = vc.view.directionalLayoutMargins;
    console.log('  实测：页面根视图 directionalLayoutMargins 写 0 后读回 =', '' + clampedMargins);
    assert('页面根视图有系统最小横向内边距', clampedMargins.leading > 0, true);
    vc.view.directionalLayoutMargins = prevMargins;

    const marginCard = new UIView();
    marginCard.frame = new CGRect(16, 160, 260, 80);
    marginCard.insetsLayoutMarginsFromSafeArea = false;
    marginCard.directionalLayoutMargins = { top: 12, leading: 20, bottom: 12, trailing: 20 };
    host.addSubview(marginCard);

    const preserved = new UIView();
    preserved.translatesAutoresizingMaskIntoConstraints = false;
    preserved.preservesSuperviewLayoutMargins = true;
    marginCard.addSubview(preserved);
    NSLayoutConstraint.activateConstraints([
      preserved.leadingAnchor.constraintEqualToAnchor(marginCard.leadingAnchor),
      preserved.trailingAnchor.constraintEqualToAnchor(marginCard.trailingAnchor),
      preserved.topAnchor.constraintEqualToAnchor(marginCard.topAnchor),
      preserved.heightAnchor.constraintEqualToConstant(40),
    ]);
    const marginInner = new UILabel();
    marginInner.text = '说明';
    marginInner.translatesAutoresizingMaskIntoConstraints = false;
    marginCard.addSubview(marginInner);
    NSLayoutConstraint.activateConstraints([
      marginInner.topAnchor.constraintEqualToAnchor(marginCard.layoutMarginsGuide.topAnchor),
      marginInner.leadingAnchor.constraintEqualToAnchor(marginCard.layoutMarginsGuide.leadingAnchor),
    ]);
    marginCard.layoutIfNeeded();
    assert('layoutMarginsGuide 对齐位置 (20, 12)',
           marginInner.frame.x === 20 && Math.abs(marginInner.frame.y - 12) < 0.01, true);
    assert('preservesSuperviewLayoutMargins=true 继承父视图更大内边距',
           preserved.directionalLayoutMargins.leading, 20);

    // 4d. readableContentGuide
    const readable = vc.view.readableContentGuide.layoutFrame;
    assert('readableContentGuide 宽度小于等于页面宽且为正',
           readable.width > 0 && readable.width <= vc.view.bounds.width, true);

    // 4e. safeAreaInsets offscreen vs onscreen
    assert('未入窗口视图 safeAreaInsets.top 为 0', new UIView().safeAreaInsets.top, 0);
    assert('页面显示时 safeAreaInsets.top > 0', vc.view.safeAreaInsets.top > 0, true);

    // 4f. firstBaselineAnchor / lastBaselineAnchor
    const baseParent = new UIView();
    baseParent.frame = new CGRect(0, 0, 200, 100);
    const baseLabel = new UILabel();
    baseLabel.text = 'Line 1\nLine 2';
    baseLabel.numberOfLines = 0;
    baseLabel.translatesAutoresizingMaskIntoConstraints = false;
    baseParent.addSubview(baseLabel);
    NSLayoutConstraint.activateConstraints([
      baseLabel.leadingAnchor.constraintEqualToAnchor(baseParent.leadingAnchor),
      baseLabel.firstBaselineAnchor.constraintEqualToAnchor(baseParent.topAnchor, { constant: 30 }),
    ]);
    baseParent.layoutIfNeeded();
    assert('firstBaselineAnchor 约束定位后 y > 0 且 < 30',
           baseLabel.frame.y > 0 && baseLabel.frame.y < 30, true);
    const lastLabel = new UILabel();
    lastLabel.text = 'Line 1\nLine 2';
    lastLabel.numberOfLines = 0;
    lastLabel.translatesAutoresizingMaskIntoConstraints = false;
    baseParent.addSubview(lastLabel);
    NSLayoutConstraint.activateConstraints([
      lastLabel.leadingAnchor.constraintEqualToAnchor(baseParent.leadingAnchor),
      lastLabel.lastBaselineAnchor.constraintEqualToAnchor(baseParent.bottomAnchor, { constant: -20 }),
    ]);
    baseParent.layoutIfNeeded();
    assert('lastBaselineAnchor 约束定位后 bottom > 80 且 y < 80',
           lastLabel.frame.y < 80 && (lastLabel.frame.y + lastLabel.frame.height) > 80, true);

    // 4g. semanticContentAttribute='forceRightToLeft' flips leadingAnchor
    const rtlParent = new UIView();
    rtlParent.frame = new CGRect(0, 0, 200, 40);
    rtlParent.semanticContentAttribute = 'forceRightToLeft';
    const rtlChild = new UIView();
    rtlChild.translatesAutoresizingMaskIntoConstraints = false;
    rtlParent.addSubview(rtlChild);
    NSLayoutConstraint.activateConstraints([
      rtlChild.leadingAnchor.constraintEqualToAnchor(rtlParent.leadingAnchor, { constant: 16 }),
      rtlChild.topAnchor.constraintEqualToAnchor(rtlParent.topAnchor),
      rtlChild.widthAnchor.constraintEqualToConstant(40),
      rtlChild.heightAnchor.constraintEqualToConstant(20),
    ]);
    rtlParent.layoutIfNeeded();
    assert('forceRightToLeft 时 effectiveUserInterfaceLayoutDirection 为 rightToLeft',
           rtlParent.effectiveUserInterfaceLayoutDirection, 'rightToLeft');
    assert('forceRightToLeft 时 leadingAnchor 在右边 (x = 200 - 16 - 40 = 144)',
           rtlChild.frame.x, 144);

    // 4h. hasAmbiguousLayout + exerciseAmbiguityInLayout
    const ambig = new UIView();
    ambig.translatesAutoresizingMaskIntoConstraints = false;
    host.addSubview(ambig);
    NSLayoutConstraint.activateConstraints([
      ambig.topAnchor.constraintEqualToAnchor(host.topAnchor),
      ambig.heightAnchor.constraintEqualToConstant(20),
      ambig.widthAnchor.constraintEqualToConstant(40),
      ambig.leadingAnchor.constraintGreaterThanOrEqualToAnchor(host.leadingAnchor, { constant: 10 }),
      ambig.trailingAnchor.constraintLessThanOrEqualToAnchor(host.trailingAnchor, { constant: -10 }),
    ]);
    host.layoutIfNeeded();
    assert('约束不唯一时 hasAmbiguousLayout 为 true', ambig.hasAmbiguousLayout, true);
    const beforeAmbig = '' + ambig.frame;
    ambig.exerciseAmbiguityInLayout();
    host.layoutIfNeeded();
    console.log('  实测：exerciseAmbiguityInLayout 前后 =', beforeAmbig, '->', '' + ambig.frame);
    assert('exerciseAmbiguityInLayout 改变模糊视图的位置或尺寸',
           '' + ambig.frame !== beforeAmbig, true);
    ambig.removeFromSuperview();

    // 4i. systemLayoutSizeFittingSize with priority options
    const fitBox = new UIView();
    const fitChild = new UILabel();
    fitChild.text = '需要计算高度的一行较长提示文字';
    fitChild.numberOfLines = 0;
    fitChild.translatesAutoresizingMaskIntoConstraints = false;
    fitBox.addSubview(fitChild);
    NSLayoutConstraint.activateConstraints([
      fitChild.leadingAnchor.constraintEqualToAnchor(fitBox.leadingAnchor),
      fitChild.trailingAnchor.constraintEqualToAnchor(fitBox.trailingAnchor),
      fitChild.topAnchor.constraintEqualToAnchor(fitBox.topAnchor),
      fitChild.bottomAnchor.constraintEqualToAnchor(fitBox.bottomAnchor),
    ]);
    const fitNarrow = fitBox.systemLayoutSizeFittingSize(new CGSize(80, 0), {
      withHorizontalFittingPriority: 'required',
      verticalFittingPriority: 'fittingSizeLevel',
    });
    const fitWide = fitBox.systemLayoutSizeFittingSize(new CGSize(320, 0), {
      withHorizontalFittingPriority: 'required',
      verticalFittingPriority: 'fittingSizeLevel',
    });
    assert('systemLayoutSizeFittingSize 传优先级：窄宽比宽宽更高',
           fitNarrow.width === 80 && fitWide.width === 320 && fitNarrow.height > fitWide.height,
           true);

    // 4j. hugging & compression resistance priorities
    const row = new UIStackView();
    row.axis = 'horizontal';
    row.frame = new CGRect(0, 0, 260, 40);
    const l1 = new UILabel();
    l1.text = '账户余额';
    const l2 = new UILabel();
    l2.text = '128.00';
    l2.setContentHuggingPriority('defaultHigh', { forAxis: 'horizontal' });
    row.addArrangedSubview(l1);
    row.addArrangedSubview(l2);
    row.layoutIfNeeded();
    assert('内容抱紧优先级较低的 l1 拉大占满多余宽度',
           l1.frame.width > l2.frame.width && l2.frame.x > l1.frame.x, true);

    const tightRow = new UIStackView();
    tightRow.axis = 'horizontal';
    tightRow.frame = new CGRect(0, 0, 90, 40);
    const t1 = new UILabel();
    t1.text = '标题非常长非常长';
    const t2 = new UILabel();
    t2.text = '128.00';
    t2.setContentCompressionResistancePriority('required', { forAxis: 'horizontal' });
    tightRow.addArrangedSubview(t1);
    tightRow.addArrangedSubview(t2);
    tightRow.layoutIfNeeded();
    assert('抗压缩优先级较高的 t2 保持固有宽度，空间不足只压缩 t1',
           t2.frame.width >= t2.intrinsicContentSize.width && t1.frame.width < 90 - t2.frame.width + 1,
           true);

    // 4k. needsUpdateConstraints / setNeedsUpdateConstraints / updateConstraintsIfNeeded / invalidation
    const up = new UIView();
    console.log('  实测：new UIView().needsUpdateConstraints() =', up.needsUpdateConstraints());
    up.updateConstraintsIfNeeded();
    assert('updateConstraintsIfNeeded 后 needsUpdateConstraints 为 false',
           up.needsUpdateConstraints(), false);
    up.setNeedsUpdateConstraints();
    assert('setNeedsUpdateConstraints 后 needsUpdateConstraints 为 true',
           up.needsUpdateConstraints(), true);
    up.updateConstraintsIfNeeded();
    assert('再次 updateConstraintsIfNeeded 后 needsUpdateConstraints 变回 false',
           up.needsUpdateConstraints(), false);
    assert('setNeedsDisplay / setNeedsDisplayInRect / updateTraitsIfNeeded / invalidateIntrinsicContentSize 不抛',
           thrown(() => {
             up.setNeedsDisplay();
             up.setNeedsDisplayInRect(new CGRect(0, 0, 20, 20));
             up.updateTraitsIfNeeded();
             up.invalidateIntrinsicContentSize();
             up.setNeedsUpdateProperties?.();
             up.updatePropertiesIfNeeded?.();
           }), '没抛');

    // removeLayoutGuide
    const lg = new UILayoutGuide();
    up.addLayoutGuide(lg);
    assert('addLayoutGuide 后 layoutGuides 包含它', up.layoutGuides.includes(lg), true);
    up.removeLayoutGuide(lg);
    assert('removeLayoutGuide 后不再包含且 owningView 为 null',
           !up.layoutGuides.includes(lg) && lg.owningView === null, true);

    // effectiveRadiusForCorner
    constrained.layer.cornerRadius = 12;
    if (iosMajor() >= 26) {
      assert('effectiveRadiusForCorner 在仅设 layer.cornerRadius 时返回 0',
             constrained.effectiveRadiusForCorner(['topLeft']), 0);
      assert('effectiveRadiusForCorner 传非数组抛 TypeError',
             thrown(() => up.effectiveRadiusForCorner(/** @type {any} */ ('topLeft'))),
             'TypeError: effectiveRadiusForCorner needs an array of names; expected any of: topLeft / topRight / bottomLeft / bottomRight');
      assert('effectiveRadiusForCorner 传非法角名抛 TypeError',
             thrown(() => up.effectiveRadiusForCorner(/** @type {any} */ (['bad']))),
             'TypeError: effectiveRadiusForCorner has no value "bad"; expected one of: topLeft / topRight / bottomLeft / bottomRight');
    } else {
      console.log('  · iOS < 26，跳过 effectiveRadiusForCorner 26+ 检查');
    }

    // snapshotViewAfterScreenUpdates & resizableSnapshotViewFromRect
    host.layoutIfNeeded();
    const offscreen = new UIView();
    offscreen.frame = new CGRect(0, 0, 60, 40);
    offscreen.backgroundColor = UIColor.systemPinkColor;
    assert('未入窗口视图 snapshotViewAfterScreenUpdates(false) 返回 null',
           offscreen.snapshotViewAfterScreenUpdates(false), null);
    const onSnap = constrained.snapshotViewAfterScreenUpdates(true);
    assert('已在屏幕视图 snapshotViewAfterScreenUpdates(true) 返回 UIView 且同尺寸',
           onSnap instanceof UIView && onSnap.bounds.width === 120 && onSnap.bounds.height === 40,
           true);
    const resSnap = constrained.resizableSnapshotViewFromRect(new CGRect(0, 0, 120, 40), {
      afterScreenUpdates: true,
      withCapInsets: new UIEdgeInsets(10, 10, 10, 10),
    });
    assert('resizableSnapshotViewFromRect 返回 UIView 且同尺寸',
           resSnap instanceof UIView && resSnap.bounds.width === 120 && resSnap.bounds.height === 40,
           true);

    // tintColor & tintAdjustmentMode inheritance
    const tintParent = new UIView();
    const tintChild = new UILabel();
    tintParent.addSubview(tintChild);
    tintParent.tintColor = UIColor.systemRedColor;
    assert('子视图未单独设置 tintColor 时继承父视图的 tintColor',
           tintChild.tintColor === UIColor.systemRedColor, true);
    tintParent.tintAdjustmentMode = 'dimmed';
    assert('父视图设 tintAdjustmentMode=dimmed 后子视图读到 dimmed',
           tintChild.tintAdjustmentMode, 'dimmed');

    // hostWidth reference keeps linter happy if needed
    assert('验收 section 宽度为正', hostWidth > 0, true);

    // 4l. traitchange edge cases: writing same effective style & child listener
    return /** @type {Promise<void>} */ (new Promise((resolve) => {
      const tParent = new UIView();
      const tChild = new UIView();
      tParent.addSubview(tChild);
      host.addSubview(tParent);
      let sameCount = 0;
      let childCount = 0;
      tParent.addEventListener('traitchange', () => { sameCount++; });
      tChild.addEventListener('traitchange', () => { childCount++; });
      setTimeout(() => {
        const currentStyle = tParent.traitCollection.userInterfaceStyle;
        const flippedStyle = currentStyle === 'dark' ? 'light' : 'dark';
        tParent.overrideUserInterfaceStyle = currentStyle;
        setTimeout(() => {
          assert('写入与当前实际外观相同的 overrideUserInterfaceStyle 不派发 traitchange', sameCount, 0);
          tParent.overrideUserInterfaceStyle = flippedStyle;
          setTimeout(() => {
            assert('父视图外观改变时子视图自身的 traitchange 收到通知', childCount, 1);
            resolve(undefined);
          }, 300);
        }, 200);
      }, 150);
    }));
  }
}
