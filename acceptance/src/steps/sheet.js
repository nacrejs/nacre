// Sheet presentation: UISheetPresentationController, UISheetPresentationControllerDetent,
// UISheetPresentationControllerDetentResolutionContext, and sheetPresentationController on
// UIViewController.

/** @param {() => void} fn */
function thrown(fn) {
  try { fn(); return '没抛'; } catch (err) { return err instanceof Error ? err.name : String(err); }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepSheet(ctx) {
  const { assert } = ctx;
  console.log('--- 半屏弹层（UISheetPresentationController）---');

  // 1. No public constructors
  assert('UISheetPresentationController 不能 new',
         // @ts-expect-error private constructor
         thrown(() => new UISheetPresentationController()), 'TypeError');
  assert('UISheetPresentationControllerDetent 不能 new',
         // @ts-expect-error private constructor
         thrown(() => new UISheetPresentationControllerDetent()), 'TypeError');
  assert('UISheetPresentationControllerDetentResolutionContext 不能 new',
         // @ts-expect-error private constructor
         thrown(() => new UISheetPresentationControllerDetentResolutionContext()), 'TypeError');

  // 2. Which pages have sheetPresentationController
  const page = new UIViewController();
  const sheet = page.sheetPresentationController;
  assert('默认模态页有 sheetPresentationController', sheet instanceof UISheetPresentationController, true);
  assert('同时是 UIPresentationController', sheet instanceof UIPresentationController, true);
  assert('读两次是同一个对象', page.sheetPresentationController === sheet, true);

  const full = new UIViewController();
  full.modalPresentationStyle = 'fullScreen';
  assert('fullScreen 页 sheetPresentationController 为 null', full.sheetPresentationController, null);

  const pop = new UIViewController();
  pop.modalPresentationStyle = 'popover';
  assert('popover 页 sheetPresentationController 为 null', pop.sheetPresentationController, null);

  if (sheet === null) return;

  // 3. Detents & defaults
  const med = UISheetPresentationControllerDetent.mediumDetent();
  const lrg = UISheetPresentationControllerDetent.largeDetent();
  assert('mediumDetent 是 Detent 实例', med instanceof UISheetPresentationControllerDetent, true);
  assert('mediumDetent 有 identifier', typeof med.identifier === 'string' && med.identifier.length > 0, true);
  assert('largeDetent 有 identifier', typeof lrg.identifier === 'string' && lrg.identifier.length > 0, true);

  assert('detents 默认有 1 项', sheet.detents.length, 1);
  assert('detents 默认是 large', sheet.detents[0].identifier, lrg.identifier);
  assert('prefersGrabberVisible 默认 false', sheet.prefersGrabberVisible, false);
  assert('preferredCornerRadius 默认 null', sheet.preferredCornerRadius, null);
  assert('selectedDetentIdentifier 默认 null', sheet.selectedDetentIdentifier, null);
  assert('largestUndimmedDetentIdentifier 默认 null', sheet.largestUndimmedDetentIdentifier, null);
  assert('prefersScrollingExpandsWhenScrolledToEdge 默认 true',
         sheet.prefersScrollingExpandsWhenScrolledToEdge, true);
  assert('sourceView 默认 null', sheet.sourceView, null);

  // 4. Custom detent validation & fixed height
  assert('customDetent height <= 0 抛 RangeError',
         thrown(() => UISheetPresentationControllerDetent.customDetent({ height: 0 })), 'RangeError');
  assert('customDetent height 为 NaN 抛 RangeError',
         thrown(() => UISheetPresentationControllerDetent.customDetent({ height: NaN })), 'RangeError');
  assert('customDetent 缺 height 和 resolver 抛 TypeError',
         // @ts-expect-error invalid args
         thrown(() => UISheetPresentationControllerDetent.customDetent({})), 'TypeError');
  assert('customDetent resolver 非函数抛 TypeError',
         // @ts-expect-error invalid args
         thrown(() => UISheetPresentationControllerDetent.customDetent({ resolver: 123 })), 'TypeError');

  const fixed = UISheetPresentationControllerDetent.customDetent({ identifier: 'fixedMini', height: 220 });
  assert('customDetent identifier 保真', fixed.identifier, 'fixedMini');

  // Dynamic resolver detent
  let targetHeight = 260;
  let resolveCalls = 0;
  /** @type {UISheetPresentationControllerDetentResolutionContext | null} */
  let lastContext = null;
  const dyn = UISheetPresentationControllerDetent.customDetent({
    identifier: 'dynamicHeight',
    resolver(context) {
      resolveCalls++;
      lastContext = context;
      return targetHeight;
    },
  });
  assert('动态 customDetent identifier 保真', dyn.identifier, 'dynamicHeight');

  // 5. Property read/write & validation
  assert('空 detents 数组抛 RangeError', thrown(() => { sheet.detents = []; }), 'RangeError');
  assert('非数组 detents 抛 TypeError',
         thrown(() => { sheet.detents = /** @type {any} */ (med); }), 'TypeError');
  assert('数组元素非 detent 抛 TypeError',
         thrown(() => { sheet.detents = /** @type {any} */ ([med, page]); }), 'TypeError');
  assert('preferredCornerRadius 负数抛 RangeError',
         thrown(() => { sheet.preferredCornerRadius = -1; }), 'RangeError');
  assert('animateChanges 非函数抛 TypeError',
         thrown(() => sheet.animateChanges(/** @type {any} */ (null))), 'TypeError');

  sheet.detents = [fixed, med, lrg];
  assert('写入 3 个 detents 读回 3 个', sheet.detents.length, 3);
  assert('detents 顺序保真',
         sheet.detents.map((d) => d.identifier).join(','),
         'fixedMini,' + med.identifier + ',' + lrg.identifier);
  sheet.prefersGrabberVisible = true;
  assert('prefersGrabberVisible 写 true', sheet.prefersGrabberVisible, true);
  sheet.preferredCornerRadius = 24;
  assert('preferredCornerRadius 写 24', sheet.preferredCornerRadius, 24);
  sheet.preferredCornerRadius = null;
  assert('preferredCornerRadius 写 null 恢复自动', sheet.preferredCornerRadius, null);
  sheet.prefersScrollingExpandsWhenScrolledToEdge = false;
  assert('prefersScrollingExpandsWhenScrolledToEdge 写 false',
         sheet.prefersScrollingExpandsWhenScrolledToEdge, false);
  sheet.prefersEdgeAttachedInCompactHeight = true;
  assert('prefersEdgeAttachedInCompactHeight 写 true', sheet.prefersEdgeAttachedInCompactHeight, true);
  sheet.widthFollowsPreferredContentSizeWhenEdgeAttached = true;
  assert('widthFollowsPreferredContentSizeWhenEdgeAttached 写 true',
         sheet.widthFollowsPreferredContentSizeWhenEdgeAttached, true);
  sheet.largestUndimmedDetentIdentifier = med.identifier;
  assert('largestUndimmedDetentIdentifier 读写', sheet.largestUndimmedDetentIdentifier, med.identifier);

  // Event subscription
  const noop = () => {};
  assert('detentchange 可订阅和退订', thrown(() => {
    sheet.addEventListener('detentchange', noop);
    sheet.removeEventListener('detentchange', noop);
  }), '没抛');

  // 6. Real presentation with dynamic detent + resolvedValueInContext + animateChanges + invalidateDetents
  let host = ctx.vc;
  while (host.presentedViewController !== null) host = host.presentedViewController;

  page.view.backgroundColor = UIColor.systemBackgroundColor;
  sheet.detents = [dyn, lrg];
  sheet.selectedDetentIdentifier = 'dynamicHeight';

  await host.presentViewController(page, { animated: false });
  page.view.layoutIfNeeded();

  const ctxRead = /** @type {UISheetPresentationControllerDetentResolutionContext | null} */ (lastContext);
  assert('呈现后动态 detent resolver 被调用', resolveCalls > 0, true);
  assert('resolver 收到 ResolutionContext',
         ctxRead instanceof UISheetPresentationControllerDetentResolutionContext, true);
  if (ctxRead !== null) {
    assert('context.maximumDetentValue > 0', ctxRead.maximumDetentValue > 0, true);
    assert('context.containerTraitCollection 是 UITraitCollection',
           ctxRead.containerTraitCollection instanceof UITraitCollection, true);
    assert('resolvedValueInContext 返回自定义高度', dyn.resolvedValueInContext(ctxRead), 260);
    const largeVal = lrg.resolvedValueInContext(ctxRead);
    assert('resolvedValueInContext 对 largeDetent 返回正数',
           largeVal !== null && largeVal > 260, true);
  }

  // Inactive detent returns null
  const inactiveDetent = UISheetPresentationControllerDetent.customDetent({
    identifier: 'off',
    resolver() { return null; },
  });
  if (ctxRead !== null) {
    assert('resolver 返回 null 时 resolvedValueInContext 返回 null',
           inactiveDetent.resolvedValueInContext(ctxRead), null);
  }

  // Verify animateChanges runs synchronously and invalidateDetents re-evaluates resolver
  let ranSync = false;
  const beforeInvalidate = resolveCalls;
  targetHeight = 320;
  sheet.animateChanges(() => {
    ranSync = true;
    sheet.invalidateDetents();
  });
  assert('animateChanges 回调同步执行', ranSync, true);
  assert('invalidateDetents 后重新调用 resolver', resolveCalls > beforeInvalidate, true);

  await host.dismissViewController({ animated: false });
}
