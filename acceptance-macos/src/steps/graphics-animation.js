import { assert, caught } from '../support.js';

export async function stepGraphicsAndAnimation() {
  console.log('--- CALayer, CAShapeLayer, CAGradientLayer, CATextLayer, NSBezierPath, CoreAnimation, CADisplayLink ---');

  /** @param {number} ms */
  const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // ---- Window & host view for real layer / animation / displayLink execution ----
  const win = new NSWindow(
    new CGRect(80, 80, 320, 240),
    { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false }
  );
  const host = new NSView(new CGRect(0, 0, 320, 240));
  host.wantsLayer = true;
  win.contentView = host;
  win.orderFront(null);

  const rootLayer = host.layer;
  assert('host.layer instanceof CALayer', rootLayer instanceof CALayer, true);
  if (!rootLayer) return;

  // ---- CALayer completion ----
  assert('CALayer.prototype owns anchorPoint', Object.getOwnPropertyDescriptor(CALayer.prototype, 'anchorPoint') !== undefined, true);
  const sub1 = new CALayer();
  sub1.frame = new CGRect(10, 10, 80, 80);
  sub1.anchorPoint = new CGPoint(0.25, 0.75);
  assert('CALayer.anchorPoint.x', sub1.anchorPoint.x, 0.25);
  assert('CALayer.anchorPoint.y', sub1.anchorPoint.y, 0.75);
  sub1.anchorPointZ = 10;
  assert('CALayer.anchorPointZ', sub1.anchorPointZ, 10);
  sub1.isDoubleSided = false;
  assert('CALayer.isDoubleSided', sub1.isDoubleSided, false);
  sub1.isGeometryFlipped = true;
  assert('CALayer.isGeometryFlipped', sub1.isGeometryFlipped, true);
  sub1.transform = new CATransform3D(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 12, 24, 0, 1);
  assert('CALayer.transform.m41', sub1.transform.m41, 12);
  sub1.sublayerTransform = CATransform3D.identity;
  assert('CALayer.sublayerTransform.m11', sub1.sublayerTransform.m11, 1);
  sub1.contents = NSImage.imageWithSystemSymbolName('star.fill', { accessibilityDescription: null });
  assert('CALayer.contents is NSImage', sub1.contents instanceof NSImage, true);
  sub1.contents = null;
  assert('CALayer.contents cleared', sub1.contents, null);
  sub1.contentsRect = new CGRect(0.1, 0.1, 0.8, 0.8);
  assert('CALayer.contentsRect.width', sub1.contentsRect.width, 0.8);
  sub1.contentsCenter = new CGRect(0.2, 0.2, 0.6, 0.6);
  assert('CALayer.contentsCenter.x', sub1.contentsCenter.x, 0.2);
  sub1.contentsGravity = 'resizeAspect';
  assert('CALayer.contentsGravity', sub1.contentsGravity, 'resizeAspect');
  sub1.cornerCurve = 'continuous';
  assert('CALayer.cornerCurve', sub1.cornerCurve, 'continuous');
  sub1.maskedCorners = ['minXMinY', 'maxXMaxY'];
  assert('CALayer.maskedCorners.length', sub1.maskedCorners.length, 2);
  sub1.shadowColor = NSColor.redColor;
  assert('CALayer.shadowColor is NSColor', sub1.shadowColor instanceof NSColor, true);
  sub1.shadowOpacity = 0.5;
  assert('CALayer.shadowOpacity', sub1.shadowOpacity, 0.5);
  sub1.shadowOffset = new CGSize(2, -3);
  assert('CALayer.shadowOffset.width', sub1.shadowOffset.width, 2);
  sub1.shadowRadius = 6;
  assert('CALayer.shadowRadius', sub1.shadowRadius, 6);
  sub1.allowsGroupOpacity = false;
  assert('CALayer.allowsGroupOpacity', sub1.allowsGroupOpacity, false);
  sub1.shouldRasterize = true;
  assert('CALayer.shouldRasterize', sub1.shouldRasterize, true);
  sub1.rasterizationScale = 2;
  assert('CALayer.rasterizationScale', sub1.rasterizationScale, 2);
  sub1.needsDisplayOnBoundsChange = true;
  assert('CALayer.needsDisplayOnBoundsChange', sub1.needsDisplayOnBoundsChange, true);
  sub1.isOpaque = true;
  assert('CALayer.isOpaque', sub1.isOpaque, true);
  sub1.name = 'card-layer';
  assert('CALayer.name', sub1.name, 'card-layer');

  const maskLayer = new CALayer();
  maskLayer.frame = new CGRect(0, 0, 40, 40);
  sub1.mask = maskLayer;
  assert('CALayer.mask === maskLayer', sub1.mask, maskLayer);
  sub1.mask = null;
  assert('CALayer.mask cleared', sub1.mask, null);

  // Sublayer hierarchy & coordinate conversion
  const sub2 = new CALayer();
  sub2.frame = new CGRect(20, 20, 40, 40);
  const sub3 = new CALayer();
  rootLayer.addSublayer(sub1);
  rootLayer.insertSublayer(sub2, { atIndex: 0 });
  rootLayer.insertSublayer(sub3, { above: sub1 });
  assert('CALayer.sublayers.length === 3', rootLayer.sublayers.length, 3);
  assert('CALayer.sublayers[0] === sub2', rootLayer.sublayers[0], sub2);
  assert('CALayer.sublayers[2] === sub3', rootLayer.sublayers[2], sub3);
  const sub4 = new CALayer();
  rootLayer.replaceSublayer(sub3, { with: sub4 });
  assert('CALayer.replaceSublayer', rootLayer.sublayers[2], sub4);
  sub4.removeFromSuperlayer();
  assert('CALayer.removeFromSuperlayer', rootLayer.sublayers.length, 2);
  assert('addSublayer rejects non-CALayer', caught(() => rootLayer.addSublayer(/** @type {any} */ ({}))) instanceof TypeError, true);

  sub1.setNeedsDisplay();
  sub1.displayIfNeeded();
  sub1.setNeedsLayout();
  sub1.layoutIfNeeded();
  const convertedPt = rootLayer.convertPoint(new CGPoint(5, 5), { fromLayer: sub1 });
  assert('CALayer.convertPoint fromLayer is CGPoint', convertedPt instanceof CGPoint, true);
  const convertedRect = sub1.convertRect(new CGRect(0, 0, 10, 10), { toLayer: rootLayer });
  assert('CALayer.convertRect toLayer is CGRect', convertedRect instanceof CGRect, true);
  assert('CALayer.modelLayer() returns CALayer', sub1.modelLayer() instanceof CALayer, true);
  const pres = sub1.presentationLayer();
  assert('CALayer.presentationLayer() returns CALayer or null', pres === null || pres instanceof CALayer, true);

  // ---- NSBezierPath ----
  const rectPath = NSBezierPath.bezierPathWithRect(new CGRect(0, 0, 100, 60));
  assert('rectPath instanceof NSBezierPath', rectPath instanceof NSBezierPath, true);
  assert('rectPath.isEmpty === false', rectPath.isEmpty, false);
  assert('rectPath.bounds.width', rectPath.bounds.width, 100);
  assert('rectPath.containsPoint inside', rectPath.containsPoint(new CGPoint(50, 30)), true);
  assert('rectPath.containsPoint outside', rectPath.containsPoint(new CGPoint(150, 30)), false);

  const ovalPath = NSBezierPath.bezierPathWithOvalInRect(new CGRect(0, 0, 40, 40));
  assert('ovalPath instanceof NSBezierPath', ovalPath instanceof NSBezierPath, true);
  const roundedPath = NSBezierPath.bezierPathWithRoundedRect(new CGRect(0, 0, 80, 40), { xRadius: 8, yRadius: 8 });
  assert('roundedPath instanceof NSBezierPath', roundedPath instanceof NSBezierPath, true);

  const p = new NSBezierPath();
  assert('empty path isEmpty', p.isEmpty, true);
  p.lineWidth = 3;
  p.lineCapStyle = 'round';
  p.lineJoinStyle = 'bevel';
  p.windingRule = 'evenOdd';
  p.miterLimit = 5;
  p.flatness = 0.5;
  assert('NSBezierPath.lineWidth', p.lineWidth, 3);
  assert('NSBezierPath.lineCapStyle', p.lineCapStyle, 'round');
  assert('NSBezierPath.lineJoinStyle', p.lineJoinStyle, 'bevel');
  assert('NSBezierPath.windingRule', p.windingRule, 'evenOdd');
  assert('NSBezierPath.miterLimit', p.miterLimit, 5);
  assert('NSBezierPath.flatness', p.flatness, 0.5);

  p.moveToPoint(new CGPoint(0, 0));
  p.lineToPoint(new CGPoint(50, 0));
  p.curveToPoint(new CGPoint(100, 50), { controlPoint1: new CGPoint(60, 10), controlPoint2: new CGPoint(90, 40) });
  p.relativeMoveToPoint(new CGPoint(10, 0));
  p.relativeLineToPoint(new CGPoint(0, 20));
  p.relativeCurveToPoint(new CGPoint(10, 10), { controlPoint1: new CGPoint(2, 5), controlPoint2: new CGPoint(8, 5) });
  p.appendBezierPathWithArcWithCenter(new CGPoint(25, 25), { radius: 10, startAngle: 0, endAngle: 180, clockwise: false });
  p.closePath();
  assert('NSBezierPath.elementCount > 0', p.elementCount > 0, true);
  assert('NSBezierPath.currentPoint instanceof CGPoint', p.currentPoint instanceof CGPoint, true);
  assert('NSBezierPath.controlPointBounds instanceof CGRect', p.controlPointBounds instanceof CGRect, true);
  assert('NSBezierPath.bezierPathByFlatteningPath', p.bezierPathByFlatteningPath instanceof NSBezierPath, true);
  assert('NSBezierPath.bezierPathByReversingPath', p.bezierPathByReversingPath instanceof NSBezierPath, true);

  p.setLineDash([6, 3], { phase: 1.5 });
  const dash = p.getLineDash();
  assert('NSBezierPath.getLineDash().pattern.length', dash.pattern.length, 2);
  assert('NSBezierPath.getLineDash().phase', dash.phase, 1.5);
  p.setLineDash(null);
  assert('NSBezierPath.getLineDash() cleared', p.getLineDash().pattern.length, 0);

  p.appendBezierPath(rectPath);
  p.appendBezierPathWithRect(new CGRect(0, 0, 10, 10));
  p.appendBezierPathWithOvalInRect(new CGRect(0, 0, 10, 10));
  p.appendBezierPathWithRoundedRect(new CGRect(0, 0, 10, 10), { xRadius: 2, yRadius: 2 });
  p.removeAllPoints();
  assert('NSBezierPath.removeAllPoints isEmpty', p.isEmpty, true);

  sub1.shadowPath = rectPath;
  assert('CALayer.shadowPath is NSBezierPath', sub1.shadowPath instanceof NSBezierPath, true);
  sub1.shadowPath = null;
  assert('CALayer.shadowPath cleared', sub1.shadowPath, null);

  // ---- CAShapeLayer, CAGradientLayer, CATextLayer ----
  const shape = new CAShapeLayer();
  assert('CAShapeLayer instanceof CALayer', shape instanceof CALayer, true);
  shape.frame = new CGRect(0, 0, 100, 60);
  shape.path = rectPath;
  assert('CAShapeLayer.path is NSBezierPath', shape.path instanceof NSBezierPath, true);
  shape.fillColor = NSColor.systemBlueColor;
  shape.fillRule = 'evenOdd';
  shape.strokeColor = NSColor.whiteColor;
  shape.strokeStart = 0.1;
  shape.strokeEnd = 0.9;
  shape.lineWidth = 2.5;
  shape.miterLimit = 6;
  shape.lineCap = 'round';
  shape.lineJoin = 'bevel';
  shape.lineDashPhase = 1;
  shape.lineDashPattern = [4, 2];
  assert('CAShapeLayer.fillRule', shape.fillRule, 'evenOdd');
  assert('CAShapeLayer.strokeStart', Math.abs(shape.strokeStart - 0.1) < 1e-6, true);
  assert('CAShapeLayer.strokeEnd', Math.abs(shape.strokeEnd - 0.9) < 1e-6, true);
  assert('CAShapeLayer.lineWidth', shape.lineWidth, 2.5);
  assert('CAShapeLayer.lineCap', shape.lineCap, 'round');
  assert('CAShapeLayer.lineJoin', shape.lineJoin, 'bevel');
  assert('CAShapeLayer.lineDashPattern.length', shape.lineDashPattern?.length, 2);
  shape.lineDashPattern = null;
  assert('CAShapeLayer.lineDashPattern cleared', shape.lineDashPattern, null);
  rootLayer.addSublayer(shape);
  assert('rootLayer.sublayers contains CAShapeLayer instance', rootLayer.sublayers[rootLayer.sublayers.length - 1] instanceof CAShapeLayer, true);

  const grad = new CAGradientLayer();
  assert('CAGradientLayer instanceof CALayer', grad instanceof CALayer, true);
  grad.frame = new CGRect(10, 10, 80, 80);
  grad.colors = [NSColor.redColor, NSColor.blueColor];
  grad.locations = [0, 1];
  grad.startPoint = new CGPoint(0, 0);
  grad.endPoint = new CGPoint(1, 1);
  grad.type = 'radial';
  assert('CAGradientLayer.colors.length', grad.colors?.length, 2);
  assert('CAGradientLayer.locations.length', grad.locations?.length, 2);
  assert('CAGradientLayer.endPoint.x', grad.endPoint.x, 1);
  assert('CAGradientLayer.type', grad.type, 'radial');
  rootLayer.addSublayer(grad);
  assert('rootLayer.sublayers contains CAGradientLayer instance', rootLayer.sublayers[rootLayer.sublayers.length - 1] instanceof CAGradientLayer, true);

  const textLayer = new CATextLayer();
  assert('CATextLayer instanceof CALayer', textLayer instanceof CALayer, true);
  textLayer.frame = new CGRect(0, 0, 120, 30);
  textLayer.string = 'Quartz';
  assert('CATextLayer.string', textLayer.string, 'Quartz');
  const attrText = new NSAttributedString('Attributed');
  textLayer.string = attrText;
  assert('CATextLayer.string accepts NSAttributedString', textLayer.string instanceof NSAttributedString, true);
  textLayer.font = NSFont.systemFontOfSize(14);
  assert('CATextLayer.font is NSFont or null', textLayer.font === null || textLayer.font instanceof NSFont, true);
  textLayer.fontSize = 16;
  textLayer.foregroundColor = NSColor.labelColor;
  textLayer.isWrapped = true;
  textLayer.truncationMode = 'end';
  textLayer.alignmentMode = 'center';
  textLayer.allowsFontSubpixelQuantization = true;
  assert('CATextLayer.fontSize', textLayer.fontSize, 16);
  assert('CATextLayer.isWrapped', textLayer.isWrapped, true);
  assert('CATextLayer.truncationMode', textLayer.truncationMode, 'end');
  assert('CATextLayer.alignmentMode', textLayer.alignmentMode, 'center');
  assert('CATextLayer.allowsFontSubpixelQuantization', textLayer.allowsFontSubpixelQuantization, true);
  rootLayer.addSublayer(textLayer);
  assert('rootLayer.sublayers contains CATextLayer instance', rootLayer.sublayers[rootLayer.sublayers.length - 1] instanceof CATextLayer, true);

  // ---- CAMediaTimingFunction & CAAnimation family ----
  assert('new CAMediaTimingFunction() throws TypeError', caught(() => new (/** @type {any} */ (CAMediaTimingFunction))()) instanceof TypeError, true);
  assert('new CAAnimation() throws TypeError', caught(() => new (/** @type {any} */ (CAAnimation))()) instanceof TypeError, true);
  assert('new CAPropertyAnimation() throws TypeError', caught(() => new (/** @type {any} */ (CAPropertyAnimation))()) instanceof TypeError, true);
  assert('new CATransaction() throws TypeError', caught(() => new (/** @type {any} */ (CATransaction))()) instanceof TypeError, true);

  const timing = CAMediaTimingFunction.functionWithControlPoints(0.2, 0.1, 0.8, 0.9);
  assert('CAMediaTimingFunction.functionWithName', CAMediaTimingFunction.functionWithName('easeInEaseOut') instanceof CAMediaTimingFunction, true);
  const cp1 = timing.controlPointAtIndex(1);
  assert('controlPointAtIndex(1)[0] ~ 0.2', Math.abs(cp1[0] - 0.2) < 1e-4, true);
  assert('controlPointAtIndex(99) throws RangeError', caught(() => timing.controlPointAtIndex(99)) instanceof RangeError, true);

  const range = new CAFrameRateRange(30, 120, 60);
  assert('CAFrameRateRange.preferred', range.preferred, 60);
  assert('CAFrameRateRange.default', CAFrameRateRange.default instanceof CAFrameRateRange, true);

  const basic = CABasicAnimation.animationWithKeyPath('opacity');
  assert('basic instanceof CABasicAnimation', basic instanceof CABasicAnimation, true);
  assert('basic instanceof CAPropertyAnimation', basic instanceof CAPropertyAnimation, true);
  assert('basic instanceof CAAnimation', basic instanceof CAAnimation, true);
  basic.fromValue = 1;
  basic.toValue = 0.2;
  basic.duration = 0.04;
  basic.timingFunction = timing;
  basic.fillMode = 'forwards';
  basic.isRemovedOnCompletion = false;
  basic.isAdditive = false;
  basic.isCumulative = false;
  basic.preferredFrameRateRange = range;
  assert('CABasicAnimation.keyPath', basic.keyPath, 'opacity');
  assert('CABasicAnimation.fromValue', basic.fromValue, 1);
  assert('CABasicAnimation.toValue', basic.toValue, 0.2);
  assert('CABasicAnimation.fillMode', basic.fillMode, 'forwards');
  assert('CABasicAnimation.isRemovedOnCompletion', basic.isRemovedOnCompletion, false);

  let started = 0;
  let stoppedFinished = null;
  basic.addEventListener('start', () => { started++; });
  basic.addEventListener('stop', (ev) => { stoppedFinished = ev.finished; });
  sub1.addAnimation(basic, { forKey: 'fade' });
  assert('CALayer.animationKeys includes fade', sub1.animationKeys().includes('fade'), true);
  assert('CALayer.animationForKey returns CABasicAnimation', sub1.animationForKey('fade') instanceof CABasicAnimation, true);

  const spring = CASpringAnimation.animationWithPerceptualDuration(0.25, { bounce: 0.2 });
  assert('CASpringAnimation instanceof CABasicAnimation', spring instanceof CABasicAnimation, true);
  assert('CASpringAnimation.perceptualDuration ~ 0.25', Math.abs(spring.perceptualDuration - 0.25) < 1e-4, true);
  assert('CASpringAnimation.bounce ~ 0.2', Math.abs(spring.bounce - 0.2) < 1e-4, true);
  spring.keyPath = 'transform.scale';
  spring.fromValue = 1;
  spring.toValue = 1.1;
  spring.mass = 1;
  spring.stiffness = 180;
  spring.damping = 14;
  spring.initialVelocity = 0.5;
  spring.allowsOverdamping = true;
  assert('CASpringAnimation.settlingDuration > 0', spring.settlingDuration > 0, true);
  assert('new CASpringAnimation() instanceof CASpringAnimation', new CASpringAnimation('opacity') instanceof CASpringAnimation, true);

  const kf = new CAKeyframeAnimation('position');
  kf.values = [new CGPoint(0, 0), new CGPoint(50, 50)];
  kf.keyTimes = [0, 1];
  kf.timingFunctions = [timing];
  kf.calculationMode = 'cubic';
  kf.rotationMode = 'auto';
  assert('CAKeyframeAnimation.calculationMode', kf.calculationMode, 'cubic');
  assert('CAKeyframeAnimation.rotationMode', kf.rotationMode, 'auto');

  const group = new CAAnimationGroup();
  group.animations = [basic, kf];
  group.duration = 0.05;
  assert('CAAnimationGroup.animations.length', group.animations?.length, 2);

  // CATransaction
  let txCompleted = false;
  CATransaction.begin();
  CATransaction.setDisableActions(true);
  assert('CATransaction.disableActions()', CATransaction.disableActions(), true);
  CATransaction.setAnimationDuration(0.1);
  assert('CATransaction.animationDuration()', Math.abs(CATransaction.animationDuration() - 0.1) < 1e-4, true);
  CATransaction.setAnimationTimingFunction(timing);
  assert('CATransaction.animationTimingFunction() instanceof CAMediaTimingFunction', CATransaction.animationTimingFunction() instanceof CAMediaTimingFunction, true);
  CATransaction.setCompletionBlock(() => { txCompleted = true; });
  sub2.opacity = 0.5;
  CATransaction.commit();
  CATransaction.flush();

  await waitMs(120);
  assert('CAAnimation start event fired', started >= 1, true);
  assert('CAAnimation stop event finished === true', stoppedFinished, true);
  assert('CATransaction completionBlock fired', txCompleted, true);
  sub1.removeAnimationForKey('fade');
  sub1.removeAllAnimations();
  assert('CALayer.animationKeys empty after removeAllAnimations', sub1.animationKeys().length, 0);

  // ---- NSAnimationContext & animator() ----
  assert('new NSAnimationContext() throws TypeError', caught(() => new (/** @type {any} */ (NSAnimationContext))()) instanceof TypeError, true);
  const animView = new NSView(new CGRect(10, 10, 60, 40));
  animView.translatesAutoresizingMaskIntoConstraints = false;
  host.addSubview(animView);
  const widthC = animView.widthAnchor.constraintEqualToConstant(60);
  widthC.isActive = true;

  assert('view.animator() instanceof NSView', animView.animator() instanceof NSView, true);
  assert('win.animator() instanceof NSWindow', win.animator() instanceof NSWindow, true);
  assert('constraint.animator() instanceof NSLayoutConstraint', widthC.animator() instanceof NSLayoutConstraint, true);

  NSAnimationContext.beginGrouping();
  NSAnimationContext.currentContext.duration = 0.05;
  NSAnimationContext.currentContext.allowsImplicitAnimation = true;
  assert('NSAnimationContext.currentContext.duration', Math.abs(NSAnimationContext.currentContext.duration - 0.05) < 1e-4, true);
  assert('NSAnimationContext.currentContext.allowsImplicitAnimation', NSAnimationContext.currentContext.allowsImplicitAnimation, true);
  NSAnimationContext.endGrouping();

  let groupVisited = false;
  await NSAnimationContext.runAnimationGroup((ctx) => {
    groupVisited = true;
    ctx.duration = 0.04;
    ctx.timingFunction = timing;
    animView.animator().alphaValue = 0.25;
    widthC.animator().constant = 110;
  });
  assert('NSAnimationContext.runAnimationGroup visited', groupVisited, true);
  assert('animView.alphaValue updated via animator()', Math.abs(animView.alphaValue - 0.25) < 1e-4, true);
  assert('constraint.constant updated via animator()', Math.abs(widthC.constant - 110) < 1e-4, true);

  // ---- NSRunLoop, CADisplayLink, requestAnimationFrame ----
  assert('new NSRunLoop() throws TypeError', caught(() => new (/** @type {any} */ (NSRunLoop))()) instanceof TypeError, true);
  assert('NSRunLoop.mainRunLoop instanceof NSRunLoop', NSRunLoop.mainRunLoop instanceof NSRunLoop, true);
  assert('NSRunLoop.currentRunLoop instanceof NSRunLoop', NSRunLoop.currentRunLoop instanceof NSRunLoop, true);
  assert('new CADisplayLink() throws TypeError', caught(() => new (/** @type {any} */ (CADisplayLink))()) instanceof TypeError, true);

  const screenLink = NSScreen.mainScreen?.displayLink();
  if (screenLink) {
    assert('NSScreen.displayLink() instanceof CADisplayLink', screenLink instanceof CADisplayLink, true);
    screenLink.invalidate();
  }
  const winLink = win.displayLink();
  assert('NSWindow.displayLink() instanceof CADisplayLink', winLink instanceof CADisplayLink, true);
  winLink.invalidate();

  const link = host.displayLink();
  assert('NSView.displayLink() instanceof CADisplayLink', link instanceof CADisplayLink, true);
  link.preferredFrameRateRange = range;
  assert('CADisplayLink.preferredFrameRateRange.maximum', link.preferredFrameRateRange.maximum, 120);
  link.isPaused = true;
  assert('CADisplayLink.isPaused = true', link.isPaused, true);
  link.isPaused = false;

  let ticks = 0;
  /** @type {(CADisplayLinkFrame | null)[]} */
  const frames = [];
  link.addEventListener('tick', (ev) => {
    ticks++;
    frames.push(ev.frame);
  });
  link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });

  let rafTime = 0;
  /** @type {string[]} */
  const rafOrder = [];
  const rafFired = await new Promise((resolve) => {
    const cancelledId = requestAnimationFrame(() => {
      rafTime = -1;
    });
    cancelAnimationFrame(cancelledId);
    let sameFrameCancelTarget = 0;
    requestAnimationFrame((t) => {
      if (rafTime !== -1) rafTime = t;
      rafOrder.push('A');
      cancelAnimationFrame(sameFrameCancelTarget);
      requestAnimationFrame(() => {
        rafOrder.push('D-next');
        resolve(true);
      });
    });
    sameFrameCancelTarget = requestAnimationFrame(() => {
      rafOrder.push('B-cancelled');
    });
    requestAnimationFrame(() => {
      rafOrder.push('C');
    });
    setTimeout(() => resolve(false), 600);
  });
  await waitMs(100);

  link.removeFromRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
  link.invalidate();

  assert('requestAnimationFrame fired and cancelled callback stayed skipped', rafFired === true && rafTime > 0, true);
  assert('requestAnimationFrame same-frame cancel skipped B and deferred D to next frame', rafOrder.join(','), 'A,C,D-next');
  assert('CADisplayLink tick fired at least once', ticks >= 1, true);
  const lastFrame = frames[frames.length - 1] ?? null;
  assert('CADisplayLinkEvent.frame has finite timestamp', lastFrame !== null && Number.isFinite(lastFrame.timestamp), true);

  win.close();
}
