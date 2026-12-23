---
type: reference
native: UIViewPropertyAnimator
status: partial
---

# `UIViewPropertyAnimator`

**`UIViewPropertyAnimator`** 表示一段视图属性的动画，并且在动画进行中可以控制它：暂停、拖到任意进度、反向、换一条速度曲线接着走。

要改的属性写在 `animations` 函数里，和 [`UIView.animateWithDuration()`](ui-view/animatewithduration.md) 一样：能带动画的属性有 `alpha`、`frame`、`bounds`、`center`、`transform`、`backgroundColor`。区别在于 `animateWithDuration()` 一调就开始、结束之前不能再管它；`UIViewPropertyAnimator` 是一个对象，先建好，什么时候开始、停在哪、往哪个方向走，都由代码随时决定。常见的用法是跟着手指走的动画：手指拖动时改 [`fractionComplete`](ui-view-property-animator/fractioncomplete.md)，松手后让它从当前位置接着播完，或者反向播回去。

同一个 `UIViewPropertyAnimator` 可以反复用：播完之后加新的 `animations`，再开始一次。

**继承关系**：`EventTarget` → `NSObject` → `UIViewPropertyAnimator`

怎么做一个跟着手指走、松手后接着播完的动画，见指南[做一个能打断的动画](../guides/interruptible-animations.md)。

## 构造函数

[`UIViewPropertyAnimator()`](ui-view-property-animator/constructor.md)

用时长和速度曲线创建一个还没开始的动画。

## 静态方法

[`runningPropertyAnimatorWithDuration()`](ui-view-property-animator/runningpropertyanimatorwithduration.md)

创建一个动画并马上开始。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`state`](ui-view-property-animator/state.md) <small>只读</small> | 动画处在哪个阶段：`'inactive'`、`'active'`、`'stopped'` |
| [`isRunning`](ui-view-property-animator/isrunning.md) <small>只读</small> | 动画此刻是不是在走 |
| [`fractionComplete`](ui-view-property-animator/fractioncomplete.md) | 进度，0 到 1。暂停时写它，视图跳到那个进度 |
| [`isReversed`](ui-view-property-animator/isreversed.md) | 是否倒着走，往起点的方向 |
| [`duration`](ui-view-property-animator/duration.md) <small>只读</small> | 时长，秒 |
| [`delay`](ui-view-property-animator/delay.md) <small>只读</small> | 开始之前等的时间，秒 |
| [`timingParameters`](ui-view-property-animator/timingparameters.md) <small>只读</small> | 速度曲线 |
| [`isInterruptible`](ui-view-property-animator/isinterruptible.md) | 能不能暂停、拖动、反向 |
| [`isUserInteractionEnabled`](ui-view-property-animator/isuserinteractionenabled.md) | 动画中的视图响不响应触摸 |
| [`isManualHitTestingEnabled`](ui-view-property-animator/ismanualhittestingenabled.md) | 触摸按视图在屏幕上此刻的位置判断 |
| [`scrubsLinearly`](ui-view-property-animator/scrubslinearly.md) | 拖动进度时视图匀速移动，还是按速度曲线移动 |
| [`pausesOnCompletion`](ui-view-property-animator/pausesoncompletion.md) | 播完时停在终点等着，不结束 |
| [`flushUpdates`](ui-view-property-animator/flushupdates.md) | 动画开始和结束时，先把还没生效的布局改动生效（iOS 26 起） |

## 实例方法

控制动画的进行：

| 方法 | 说明 |
| --- | --- |
| [`startAnimation()`](ui-view-property-animator/startanimation.md) | 开始，或者从暂停处接着走 |
| [`startAnimationAfterDelay()`](ui-view-property-animator/startanimationafterdelay.md) | 等一段时间再开始 |
| [`pauseAnimation()`](ui-view-property-animator/pauseanimation.md) | 暂停 |
| [`stopAnimation()`](ui-view-property-animator/stopanimation.md) | 停下 |
| [`finishAnimationAtPosition()`](ui-view-property-animator/finishanimationatposition.md) | 停下之后，决定视图停在终点、起点还是原地 |
| [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md) | 暂停之后，换一条速度曲线接着走 |

加要改的属性：

| 方法 | 说明 |
| --- | --- |
| [`addAnimations()`](ui-view-property-animator/addanimations.md) | 再加一个 `animations` 函数 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`finish`](ui-view-property-animator/finish-event.md) | 动画结束，`state` 回到 `'inactive'`。每播完一次派发一次 |
| [`runningchange`](ui-view-property-animator/runningchange-event.md) | `isRunning` 变了 |

## 概念

### 三个阶段

[`state`](ui-view-property-animator/state.md) 是下面三个之一。每个方法能在哪个阶段调，见各自的页面。

| 阶段 | 含义 | 怎么进入 |
| --- | --- | --- |
| `'inactive'` | 没在做动画 | 刚建好；动画结束（派发 `finish`）；`stopAnimation(true)` |
| `'active'` | 在做动画，走着或者暂停着 | `startAnimation()`、`pauseAnimation()`、写 `fractionComplete` |
| `'stopped'` | 停下了，等着决定视图停在哪 | `stopAnimation(false)` |

`'stopped'` 之后必须调 [`finishAnimationAtPosition()`](ui-view-property-animator/finishanimationatposition.md)，动画才结束。

### `animations` 什么时候执行

构造函数的 `animations` 和 [`addAnimations()`](ui-view-property-animator/addanimations.md) 加的函数**先存着，不执行**。动画第一次进入 `'active'` 时，在让它进入的那次调用里当场执行：`startAnimation()`、`pauseAnimation()`，或者写 `fractionComplete`。调用返回时，写进去的属性已经读得回终点值，屏幕上的变化在之后发生。

函数里抛出的异常原样抛给这次调用的调用方。

动画结束之后，执行过的函数不再保留。要再播一次，先用 `addAnimations()` 加新的函数。

### 在做动画时不会被回收

动画不在 `'inactive'` 时，代码里不保存它，它也不会被回收：监听器和挂在它上面的数据都在，`finish` 照常派发。动画结束之后，没人引用的它才会被回收。

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const box = new UIView();
  box.frame = new CGRect(40, 200, 80, 80);
  box.backgroundColor = UIColor.systemOrangeColor;
  page.view.addSubview(box);

  const animator = new UIViewPropertyAnimator(1, {
    curve: 'easeInOut',
    animations() {
      box.center = new CGPoint(280, 240);
      box.alpha = 0.3;
    },
  });
  animator.addEventListener('finish', (ev) => {
    console.log('结束在', ev.position);
  });
  animator.startAnimation();
});
```

**效果**：

- 橙色方块在 1 秒里向右移动并变淡。**屏幕上的样子未在模拟器验证。**
- 动画结束后，控制台输出 `结束在 end`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 curve:UIViewAnimationCurveEaseInOut animations:^{ … }]` | `new UIViewPropertyAnimator(1, { curve: 'easeInOut', animations() { … } })` |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 dampingRatio:0.7 animations:nil]` | `new UIViewPropertyAnimator(1, { dampingRatio: 0.7 })` |
| `[[UIViewPropertyAnimator alloc] initWithDuration:1 timingParameters:spring]` | `new UIViewPropertyAnimator(1, { timingParameters: spring })` |
| `[animator addCompletion:^(UIViewAnimatingPosition p) { … }]` | `animator.addEventListener('finish', (e) => { … e.position … })` |
| `animator.fractionComplete = 0.5` | `animator.fractionComplete = 0.5` |
| `animator.reversed = YES` | `animator.isReversed = true` |
| `[animator continueAnimationWithTimingParameters:nil durationFactor:0.5]` | `animator.continueAnimationWithTimingParameters(null, { durationFactor: 0.5 })` |

ObjC 的完成回调（`addCompletion:`）在 JS 里是 `finish` 事件：它在每次播完时派发，不用每次重新加。

## 参见

- [做一个能打断的动画](../guides/interruptible-animations.md)
- [`UICubicTimingParameters`](ui-cubic-timing-parameters.md)、[`UISpringTimingParameters`](ui-spring-timing-parameters.md)：速度曲线
- [`UIView.animateWithDuration()`](ui-view/animatewithduration.md)：不需要中途控制的动画，写起来更短
- [`UIPanGestureRecognizer`](ui-pan-gesture-recognizer.md)：拖动手势，跟着手指走的动画从它拿手指的位置
