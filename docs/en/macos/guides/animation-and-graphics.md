# Animation, Layers, and Display Link

macOS exposes CoreAnimation (`CALayer` subclasses, `CABasicAnimation`, `CASpringAnimation`, `CAKeyframeAnimation`, `CAAnimationGroup`, `CATransaction`), AppKit implicit animations (`NSAnimationContext` + `animator()`), and frame-synchronized callbacks (`CADisplayLink`, `requestAnimationFrame`).

## `NSAnimationContext` and `animator()`

Animate supported `NSView` or `NSWindow` properties such as `frame` and `alphaValue` inside `NSAnimationContext.runAnimationGroup` via `.animator()`:

```js
await NSAnimationContext.runAnimationGroup((ctx) => {
  ctx.duration = 0.25;
  ctx.timingFunction = CAMediaTimingFunction.functionWithName('easeInEaseOut');
  ctx.allowsImplicitAnimation = true;
  card.animator().alphaValue = 0.4;
});
```

`runAnimationGroup` returns a `Promise<void>` that settles when the animation group completes.

## CoreAnimation and Vector Paths

- **Explicit animations**: configure `CABasicAnimation`, `CASpringAnimation`, or `CAKeyframeAnimation` with `layer.addAnimation(anim, { forKey })`, and observe completion via `start` and `stop` (`CAAnimationEvent.finished`).
- **Shapes, gradients, and text layers**: construct vector contours with `NSBezierPath` for `CAShapeLayer.path`, or compose visuals using `CAGradientLayer` and `CATextLayer`.

## Per-Frame Callbacks

Standard `requestAnimationFrame` / `cancelAnimationFrame` are available globally, and you can also create a `CADisplayLink` directly from a window or view via `.displayLink()` and listen for `tick`.
