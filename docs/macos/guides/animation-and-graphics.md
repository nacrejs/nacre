# 动画、图层与帧同步

macOS 接入了 CoreAnimation（`CALayer` 家族、`CABasicAnimation`、`CASpringAnimation`、`CAKeyframeAnimation`、`CAAnimationGroup`、`CATransaction`）、AppKit 隐式动画代理（`NSAnimationContext` + `animator()`）以及显示刷新同步（`CADisplayLink`、`requestAnimationFrame`）。

## `NSAnimationContext` 与 `animator()`

修改支持动画的窗口或视图属性（例如 `frame`、`alphaValue`）时，放在 `NSAnimationContext.runAnimationGroup` 中并对 `.animator()` 赋值：

```js
await NSAnimationContext.runAnimationGroup((ctx) => {
  ctx.duration = 0.25;
  ctx.timingFunction = CAMediaTimingFunction.functionWithName('easeInEaseOut');
  ctx.allowsImplicitAnimation = true;
  card.animator().alphaValue = 0.4;
});
```

`runAnimationGroup` 返回 `Promise<void>`，系统完成这组动画后自动 resolve。

## CoreAnimation 显式动画与矢量路径

- **`CAAnimation` 显式关键帧**：配合 `CABasicAnimation`、`CASpringAnimation`、`CAKeyframeAnimation` 与 `layer.addAnimation(anim, { forKey })` 精细控制弹跳、关键帧与动画组；支持监听 `start` 与 `stop`（`CAAnimationEvent.finished`）。
- **矢量路径与渐变**：使用 `NSBezierPath` 创建路径并赋给 `CAShapeLayer.path`，或使用 `CAGradientLayer` / `CATextLayer` 组合自定义视觉组件。

## 逐帧回调

全局提供 `requestAnimationFrame` / `cancelAnimationFrame`（底层桥接屏幕刷新），也可以直接在窗口或视图上调用 `.displayLink()` 获取 `CADisplayLink` 监听每一帧的 `tick` 事件。
