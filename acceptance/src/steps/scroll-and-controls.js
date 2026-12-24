/**
 * Acceptance checks for UIScrollView, UIControl, UIButton, and UISearchBar claims that previously
 * lacked simulator assertions.
 */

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

/**
 * Find the topmost presented view controller from ctx.vc so presenting a temporary modal works even
 * when earlier steps left something up.
 * @param {UIViewController} vc
 */
function topPresenter(vc) {
  let cur = vc;
  while (cur.presentedViewController) cur = cur.presentedViewController;
  return cur;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepScrollAndControls(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UIScrollView / UIControl / UIButton / UISearchBar 补充验收 ---');
  const host = ctx.section('UIScrollView / Control / Button / SearchBar 补充', 120);

  // ===== 1. UIScrollView =====
  {
    const scroller = new UIScrollView();
    console.log('  实测：UIScrollView.contentAlignmentPoint 默认 =', '' + scroller.contentAlignmentPoint);
    assert('UIScrollView.contentAlignmentPoint 默认 (0, 0)',
           scroller.contentAlignmentPoint.x === 0 && scroller.contentAlignmentPoint.y === 0, true);
    scroller.contentAlignmentPoint = new CGPoint(0.5, 0.5);
    assert('UIScrollView.contentAlignmentPoint 写入 (0.5, 0.5)',
           scroller.contentAlignmentPoint.x === 0.5 && scroller.contentAlignmentPoint.y === 0.5, true);

    console.log('  实测：UIScrollView.bouncesHorizontally 默认 =', scroller.bouncesHorizontally);
    console.log('  实测：UIScrollView.bouncesVertically 默认 =', scroller.bouncesVertically);
    console.log('  实测：UIScrollView.bouncesZoom 默认 =', scroller.bouncesZoom);
    console.log('  实测：UIScrollView.allowsKeyboardScrolling 默认 =', scroller.allowsKeyboardScrolling);
    console.log('  实测：UIScrollView.transfersHorizontalScrollingToParent 默认 =',
                scroller.transfersHorizontalScrollingToParent);
    console.log('  实测：UIScrollView.transfersVerticalScrollingToParent 默认 =',
                scroller.transfersVerticalScrollingToParent);
    console.log('  实测：UIScrollView.indexDisplayMode 默认 =', scroller.indexDisplayMode);
    console.log('  实测：UIScrollView.directionalPressGestureRecognizer 默认 =',
                scroller.directionalPressGestureRecognizer);

    assert('UIScrollView.bouncesHorizontally 默认 true', scroller.bouncesHorizontally, true);
    scroller.bouncesHorizontally = false;
    assert('UIScrollView.bouncesHorizontally 写入 false', scroller.bouncesHorizontally, false);

    assert('UIScrollView.bouncesVertically 默认 true', scroller.bouncesVertically, true);
    scroller.bouncesVertically = false;
    assert('UIScrollView.bouncesVertically 写入 false', scroller.bouncesVertically, false);

    assert('UIScrollView.bouncesZoom 默认 true', scroller.bouncesZoom, true);
    scroller.bouncesZoom = false;
    assert('UIScrollView.bouncesZoom 写入 false', scroller.bouncesZoom, false);

    assert('UIScrollView.allowsKeyboardScrolling 默认 false', scroller.allowsKeyboardScrolling, false);
    scroller.allowsKeyboardScrolling = true;
    assert('UIScrollView.allowsKeyboardScrolling 写入 true',
           scroller.allowsKeyboardScrolling, true);

    assert('UIScrollView.transfersHorizontalScrollingToParent 默认 true',
           scroller.transfersHorizontalScrollingToParent, true);
    scroller.transfersHorizontalScrollingToParent = false;
    assert('UIScrollView.transfersHorizontalScrollingToParent 写入 false',
           scroller.transfersHorizontalScrollingToParent, false);

    assert('UIScrollView.transfersVerticalScrollingToParent 默认 true',
           scroller.transfersVerticalScrollingToParent, true);
    scroller.transfersVerticalScrollingToParent = false;
    assert('UIScrollView.transfersVerticalScrollingToParent 写入 false',
           scroller.transfersVerticalScrollingToParent, false);

    assert('UIScrollView.indexDisplayMode 默认 automatic', scroller.indexDisplayMode, 'automatic');
    scroller.indexDisplayMode = 'alwaysHidden';
    assert('UIScrollView.indexDisplayMode 写入 alwaysHidden', scroller.indexDisplayMode, 'alwaysHidden');

    assert('UIScrollView.scrollIndicatorInsets 默认全 0',
           scroller.scrollIndicatorInsets.top === 0 && scroller.scrollIndicatorInsets.bottom === 0, true);
    scroller.scrollIndicatorInsets = new UIEdgeInsets(10, 0, 80, 0);
    assert('UIScrollView.scrollIndicatorInsets 写入 (10,0,80,0)',
           scroller.scrollIndicatorInsets.top === 10 && scroller.scrollIndicatorInsets.bottom === 80, true);

    scroller.horizontalScrollIndicatorInsets = new UIEdgeInsets(0, 12, 80, 12);
    assert('UIScrollView.horizontalScrollIndicatorInsets 写入 bottom=80',
           scroller.horizontalScrollIndicatorInsets.bottom, 80);

    assert('UIScrollView.automaticallyAdjustsScrollIndicatorInsets 默认 true',
           scroller.automaticallyAdjustsScrollIndicatorInsets, true);
    scroller.automaticallyAdjustsScrollIndicatorInsets = false;
    assert('UIScrollView.automaticallyAdjustsScrollIndicatorInsets 写入 false',
           scroller.automaticallyAdjustsScrollIndicatorInsets, false);

    // panGestureRecognizer & directionalPressGestureRecognizer
    assert('UIScrollView.panGestureRecognizer 是 UIPanGestureRecognizer',
           scroller.panGestureRecognizer instanceof UIPanGestureRecognizer, true);
    assert('UIScrollView.directionalPressGestureRecognizer 默认 null',
           scroller.directionalPressGestureRecognizer, null);

    // scrollRectToVisible & contentSize
    const box = new UIScrollView();
    box.frame = new CGRect(0, 0, 400, 800);
    box.contentSize = new CGSize(400, 3000);
    box.contentOffset = new CGPoint(0, 2200);
    assert('UIScrollView.contentSize 3000 可滚到底部 2200', box.contentOffset.y, 2200);

    box.frame = new CGRect(0, 0, 200, 200);
    box.contentSize = new CGSize(200, 1000);
    box.contentOffset = new CGPoint(0, 0);
    box.scrollRectToVisible(new CGRect(0, 450, 200, 50), { animated: false });
    assert('UIScrollView.scrollRectToVisible 最短滚动使区域可见', box.contentOffset.y, 300);
    box.scrollRectToVisible(new CGRect(0, 350, 200, 50), { animated: false });
    assert('UIScrollView.scrollRectToVisible 已在可视区时不滚动', box.contentOffset.y, 300);

    // Full-screen adjustedContentInset + adjustedcontentinsetchange + beforedragend not fired programmatically
    const modal = new UIViewController();
    modal.modalPresentationStyle = 'fullScreen';
    const fullScroller = new UIScrollView();
    fullScroller.translatesAutoresizingMaskIntoConstraints = false;
    fullScroller.backgroundColor = UIColor.systemBackgroundColor;
    modal.view.addSubview(fullScroller);
    NSLayoutConstraint.activateConstraints([
      fullScroller.topAnchor.constraintEqualToAnchor(modal.view.topAnchor),
      fullScroller.bottomAnchor.constraintEqualToAnchor(modal.view.bottomAnchor),
      fullScroller.leadingAnchor.constraintEqualToAnchor(modal.view.leadingAnchor),
      fullScroller.trailingAnchor.constraintEqualToAnchor(modal.view.trailingAnchor),
    ]);
    const bigChild = new UIView();
    bigChild.frame = new CGRect(0, 0, 320, 2000);
    fullScroller.addSubview(bigChild);
    fullScroller.contentSize = new CGSize(320, 2000);

    let insetChanges = 0;
    let beforeDragEndCount = 0;
    fullScroller.addEventListener('adjustedcontentinsetchange', () => { insetChanges += 1; });
    fullScroller.addEventListener('beforedragend', () => { beforeDragEndCount += 1; });

    await topPresenter(vc).presentViewController(modal, { animated: false });
    modal.view.layoutIfNeeded();
    await sleep(100);

    const autoTop = fullScroller.adjustedContentInset.top;
    console.log('  实测：全屏 UIScrollView adjustedContentInset.top =', autoTop,
                'modal safeAreaInsets.top =', modal.view.safeAreaInsets.top,
                '初始 adjustedcontentinsetchange 次数 =', insetChanges);
    assert('全屏 UIScrollView：adjustedContentInset.top > 0', autoTop > 0, true);

    fullScroller.contentOffset = new CGPoint(0, 200);
    fullScroller.setContentOffset(new CGPoint(0, -autoTop), { animated: false });
    assert('setContentOffset 设为 -adjustedContentInset.top 回到顶部',
           fullScroller.contentOffset.y, -autoTop);
    fullScroller.setContentOffset(new CGPoint(0, 100), { animated: true });
    await sleep(450);
    assert('代码改 contentOffset / setContentOffset 不派发 beforedragend', beforeDragEndCount, 0);

    const beforeNever = insetChanges;
    fullScroller.contentInsetAdjustmentBehavior = 'never';
    modal.view.layoutIfNeeded();
    await sleep(80);
    console.log('  实测：改为 contentInsetAdjustmentBehavior=never 后 adjustedContentInset.top =',
                fullScroller.adjustedContentInset.top, 'insetChanges =', insetChanges - beforeNever);
    assert('contentInsetAdjustmentBehavior=never 后 adjustedContentInset.top 为 0',
           fullScroller.adjustedContentInset.top, 0);
    assert('adjustedContentInset 变化后派发 adjustedcontentinsetchange',
           insetChanges > beforeNever, true);

    const beforeManualInset = insetChanges;
    fullScroller.contentInset = new UIEdgeInsets(20, 0, 80, 0);
    modal.view.layoutIfNeeded();
    await sleep(80);
    assert('改 contentInset 后 adjustedContentInset.top=20, bottom=80',
           fullScroller.adjustedContentInset.top === 20 &&
           fullScroller.adjustedContentInset.bottom === 80, true);
    assert('改 contentInset 也派发 adjustedcontentinsetchange',
           insetChanges > beforeManualInset, true);

    await modal.dismissViewController({ animated: false });
    await sleep(50);
  }

  // ===== 2. UIControl =====
  {
    const ctrl = new UIControl();
    assert('UIControl.isTouchInside 默认 false', ctrl.isTouchInside, false);
    assert('UIControl.contentVerticalAlignment 默认 center', ctrl.contentVerticalAlignment, 'center');
    assert('UIControl.contentHorizontalAlignment 默认 center', ctrl.contentHorizontalAlignment, 'center');

    // Multiple events order in sendActionsForControlEvents
    /** @type {string[]} */
    const multiOrder = [];
    ctrl.addEventListener('touchdown', () => multiOrder.push('touchdown'));
    ctrl.addEventListener('touchupinside', () => multiOrder.push('touchupinside'));
    ctrl.sendActionsForControlEvents(['touchdown', 'touchupinside']);
    await sleep(80);
    console.log('  实测：sendActionsForControlEvents(["touchdown", "touchupinside"]) 到达顺序 =',
                multiOrder.join(' → '));
    assert('sendActionsForControlEvents 多事件依次到达', multiOrder.join(','), 'touchdown,touchupinside');

    // dispatchEvent (sync) vs sendActionsForControlEvents (async)
    const seqCtrl = new UIControl();
    /** @type {string[]} */
    const seqLog = [];
    seqCtrl.addEventListener('touchupinside', () => seqLog.push('回调'));
    seqCtrl.dispatchEvent(new Event('touchupinside'));
    seqLog.push('dispatchEvent 之后');
    seqCtrl.sendActionsForControlEvents(['touchupinside']);
    seqLog.push('sendActions 之后');
    await sleep(80);
    assert('dispatchEvent 同步而 sendActionsForControlEvents 异步',
           seqLog.join(' | '), '回调 | dispatchEvent 之后 | sendActions 之后 | 回调');

    // isEnabled = false + sendActionsForControlEvents
    const disCtrl = new UIControl();
    disCtrl.isEnabled = false;
    let disFired = 0;
    disCtrl.addEventListener('touchupinside', () => { disFired += 1; });
    disCtrl.sendActionsForControlEvents(['touchupinside']);
    await sleep(80);
    assert('UIControl isEnabled=false 时 sendActionsForControlEvents 仍触发', disFired, 1);

    // UIButton click vs touchupinside order when sending touchupinside
    const orderBtn = UIButton.buttonWithType('system');
    /** @type {string[]} */
    const btnOrder = [];
    orderBtn.addEventListener('click', () => btnOrder.push('click'));
    orderBtn.addEventListener('touchupinside', () => btnOrder.push('touchupinside'));
    orderBtn.sendActionsForControlEvents(['touchupinside']);
    await sleep(80);
    assert('UIButton sendActions(["touchupinside"]) 先 touchupinside 后 click',
           btnOrder.join(','), 'touchupinside,click');
  }

  // ===== 3. UIButton =====
  {
    const customBtn = new UIButton();
    assert('new UIButton().buttonType 是 custom', customBtn.buttonType, 'custom');
    assert('new UIButton().currentTitle 默认 null', customBtn.currentTitle, null);
    assert('new UIButton().currentImage 默认 null', customBtn.currentImage, null);
    assert('new UIButton().currentBackgroundImage 默认 null', customBtn.currentBackgroundImage, null);
    assert('new UIButton().backgroundImageForState("normal") 默认 null',
           customBtn.backgroundImageForState('normal'), null);
    console.log('  实测：custom 按钮 titleLabel =', customBtn.titleLabel instanceof UILabel,
                'imageView =', customBtn.imageView instanceof UIImageView);
    assert('new UIButton().titleLabel 是 UILabel', customBtn.titleLabel instanceof UILabel, true);
    assert('new UIButton().imageView 是 UIImageView', customBtn.imageView instanceof UIImageView, true);

    for (const btype of /** @type {UIButtonType[]} */ ([
      'close', 'contactAdd', 'detailDisclosure', 'infoLight', 'infoDark',
    ])) {
      const b = UIButton.buttonWithType(btype);
      assert('buttonWithType(' + btype + ').buttonType', b.buttonType, btype);
      if (btype === 'close') {
        assert('close 按钮 titleLabel 是 UILabel', b.titleLabel instanceof UILabel, true);
        assert('close 按钮 imageView 为 null', b.imageView, null);
      } else {
        assert(btype + ' 按钮 titleLabel 为 null', b.titleLabel, null);
        assert(btype + ' 按钮 imageView 为 null', b.imageView, null);
      }
    }

    const img = UIImage.systemImageNamed('heart.fill');
    const bgImg = UIImage.systemImageNamed('square.fill');
    const sysBtn = UIButton.buttonWithType('system');
    assert('system 按钮 currentImage 默认 null', sysBtn.currentImage, null);
    assert('system 按钮 currentBackgroundImage 默认 null', sysBtn.currentBackgroundImage, null);

    sysBtn.setImage(img, { forState: ['normal'] });
    assert('setImage 后 currentImage === img', sysBtn.currentImage, img);
    assert('setImage 后 imageForState("normal") === img', sysBtn.imageForState('normal'), img);
    sysBtn.setImage(null, { forState: ['normal'] });
    assert('setImage(null) 后 currentImage 恢复 null', sysBtn.currentImage, null);

    customBtn.setBackgroundImage(bgImg, { forState: ['normal'] });
    assert('setBackgroundImage 后 currentBackgroundImage === bgImg',
           customBtn.currentBackgroundImage, bgImg);
    assert('setBackgroundImage 后 backgroundImageForState("normal") === bgImg',
           customBtn.backgroundImageForState('normal'), bgImg);
    customBtn.setBackgroundImage(null, { forState: ['normal'] });
    assert('setBackgroundImage(null) 后 currentBackgroundImage 恢复 null',
           customBtn.currentBackgroundImage, null);

    // setTitle(null) / setTitleColor(null) fallback to normal
    sysBtn.setTitle('正常', { forState: ['normal'] });
    sysBtn.setTitle('禁用', { forState: ['disabled'] });
    assert('disabled 状态读到禁用标题', sysBtn.titleForState('disabled'), '禁用');
    sysBtn.setTitle(null, { forState: ['disabled'] });
    assert('setTitle(null, disabled) 后退回 normal 的标题', sysBtn.titleForState('disabled'), '正常');

    sysBtn.setTitleColor(UIColor.systemBlueColor, { forState: ['normal'] });
    sysBtn.setTitleColor(UIColor.systemRedColor, { forState: ['disabled'] });
    assert('disabled 状态读到禁用颜色', sysBtn.titleColorForState('disabled'), UIColor.systemRedColor);
    sysBtn.setTitleColor(null, { forState: ['disabled'] });
    assert('setTitleColor(null, disabled) 后退回 normal 的颜色',
           sysBtn.titleColorForState('disabled'), UIColor.systemBlueColor);

    // role round-trip
    for (const r of /** @type {UIButtonRole[]} */ (['normal', 'primary', 'cancel', 'destructive'])) {
      sysBtn.role = r;
      assert('UIButton.role 写入 ' + r, sysBtn.role, r);
    }

    // setAttributedTitle check
    const attrTitle = new NSAttributedString('提交', {
      font: UIFont.boldSystemFontOfSize(20),
      foregroundColor: UIColor.systemBlueColor,
    });
    sysBtn.setAttributedTitle(attrTitle, { forState: ['normal'] });
    assert('setAttributedTitle 后 currentAttributedTitle 含提交',
           sysBtn.currentAttributedTitle !== null && sysBtn.currentAttributedTitle.string === '提交',
           true);

    // Error assertions check on setImage / setBackgroundImage
    assert('setImage 缺少 forState 抛 TypeError',
           thrown(() => { /** @type {any} */ (sysBtn).setImage(img); }).includes('forState'), true);
    assert('setBackgroundImage 给非 UIImage 抛 TypeError',
           thrown(() => { /** @type {any} */ (customBtn).setBackgroundImage('bad', { forState: ['normal'] }); }).includes('TypeError'),
           true);
  }

  // ===== 4. UISearchBar =====
  {
    const bar = new UISearchBar();
    bar.returnKeyType = 'go';
    let searchFired = 0;
    bar.addEventListener('search', () => { searchFired += 1; });
    bar.searchTextField.sendActionsForControlEvents(['return']);
    await sleep(80);
    assert('UISearchBar returnKeyType=go 时回车仍派发 search', searchFired, 1);
  }

  // Keep a small label inside section so host isn't empty
  const summary = new UILabel();
  summary.translatesAutoresizingMaskIntoConstraints = false;
  summary.text = 'Batch 3 补充验收完成';
  host.addSubview(summary);
  NSLayoutConstraint.activateConstraints([
    summary.centerXAnchor.constraintEqualToAnchor(host.centerXAnchor),
    summary.centerYAnchor.constraintEqualToAnchor(host.centerYAnchor),
  ]);
}
