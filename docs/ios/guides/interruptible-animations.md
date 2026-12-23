# 做一个能打断的动画

这一篇讲怎么用 [`UIViewPropertyAnimator`](../api/ui-view-property-animator.md) 做一段播放中可以控制的动画：跟着手指拖动进度，松手后从当前位置接着播完或者退回去，中途暂停、反向、停下。速度曲线用 [`UICubicTimingParameters`](../api/ui-cubic-timing-parameters.md) 和 [`UISpringTimingParameters`](../api/ui-spring-timing-parameters.md) 描述。各个成员的细节和出错情况在它们的参考页。

## 推荐的做法

- **播放中不需要控制的动画，用 [`UIView.animateWithDuration()`](../api/ui-view/animatewithduration.md)。** 写起来更短，结束时兑现 Promise。要暂停、拖动、反向时才用 `UIViewPropertyAnimator`。
- **跟着手指走：拖动开始时暂停，拖动中改 `fractionComplete`，松手时用 `continueAnimationWithTimingParameters()` 接着走。** 松手的方向决定 `isReversed`。
- **结束后要做的事，写在 `finish` 事件里，按 `position` 区分停在终点还是起点。** 中途要放弃时用 `stopAnimation(false)` 加 `finishAnimationAtPosition()`，这样也会收到 `finish`。
- **一个动画播完就不再有 `animations`。** 要再播一次，先用 `addAnimations()` 加新的，或者新建一个动画。来回切换的界面（展开、收起），每次开始时按当前状态新建一个。

## 第一个例子

屏幕下方露出一张卡片。手指向上拖，卡片跟着往上走；松手时往上甩或者已经过了一半，卡片接着走到顶；否则退回原位。

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const card = new UIView();
  card.frame = new CGRect(0, 560, 390, 400);
  card.backgroundColor = UIColor.systemIndigoColor;
  page.view.addSubview(card);

  const distance = 300;   // 卡片要往上走多少 pt
  const animator = new UIViewPropertyAnimator(0.4, {
    curve: 'easeOut',
    animations() {
      card.transform = CGAffineTransform.translation(0, -distance);
    },
  });
  animator.addEventListener('finish', (ev) => {
    console.log(ev.position === 'end' ? '到顶了' : '退回去了');
  });

  const drag = new UIPanGestureRecognizer();
  drag.addEventListener('began', () => {
    animator.pauseAnimation();
  });
  drag.addEventListener('changed', (ev) => {
    const progress = -ev.translation.y / distance;
    animator.fractionComplete = Math.min(1, Math.max(0, progress));
  });
  drag.addEventListener('ended', (ev) => {
    const up = ev.velocity.y < -300 || animator.fractionComplete > 0.5;
    animator.isReversed = !up;
    animator.continueAnimationWithTimingParameters(null, { durationFactor: 0.5 });
  });
  card.addGestureRecognizer(drag);
});
```

**效果**：

- 手指按住卡片向上拖，卡片跟着往上走，最多走 300 pt。
- 松手时如果在往上甩，或者已经走过了一半，卡片接着走到顶，控制台输出 `到顶了`。
- 否则卡片退回原位，控制台输出 `退回去了`。
- 到顶或者退回之后，这个动画就结束了，再拖不会动。要能反复拖，每次拖动开始时按卡片当前的位置新建一个动画，见[同一个动画再播一次](#同一个动画再播一次)。

这段代码没有作为一个整体在模拟器运行过，屏幕上的样子**未在模拟器验证**。其中暂停、写 `fractionComplete`、反向、`continueAnimationWithTimingParameters()`、`finish` 的 `position` 都在验收用例里运行过。

- `pauseAnimation()` 让动画进入暂停：还没开始的动画在这时执行 `animations`，属性读出来已经是终点值，屏幕上停在起点。
- `fractionComplete` 是 0 到 1 的进度，暂停时写它，卡片跳到这个进度。
- `continueAnimationWithTimingParameters(null, …)` 沿用原来的速度曲线接着走，剩下的部分用 `durationFactor × duration` 秒，这里是 0.2 秒。

以下各节沿用第一个例子里的 `page`、`card`、`distance`。单独试某一节时，先写这几行：

```js
const page = new UIViewController();
const card = new UIView();
page.view.addSubview(card);
const distance = 300;
```

## 动画结束后做下一件事

动画结束时派发 [`finish`](../api/ui-view-property-animator/finish-event.md)，事件的 `position` 说明卡片停在哪里：`'end'` 是终点，`'start'` 是起点，`'current'` 是中途。

```js
const fade = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0; },
});
fade.addEventListener('finish', (e) => {
  if (e.position === 'end') card.removeFromSuperview();
});
fade.startAnimation();
```

**效果**：卡片淡出，播完后从视图树里移除。

`finish` 不在让动画结束的那次调用里派发，在下一轮派发。同一个动画每播完一次派发一次，监听器不用重新加。

## 暂停和接着走

```js
const slide = new UIViewPropertyAnimator(1, {
  animations() { card.transform = CGAffineTransform.translation(0, -distance); },
});
slide.startAnimation();
slide.pauseAnimation();
console.log(slide.state, slide.isRunning);
slide.startAnimation();
console.log(slide.isRunning);
```

**结果**：先输出 `active false`，再输出 `true`。卡片停住，又从停住的地方接着走。

暂停时 [`state`](../api/ui-view-property-animator/state.md) 还是 `'active'`，[`isRunning`](../api/ui-view-property-animator/isrunning.md) 是 `false`。

## 拖动进度

暂停时写 [`fractionComplete`](../api/ui-view-property-animator/fractioncomplete.md)，卡片跳到那个进度。动画还没开始时，先调 `pauseAnimation()`。

```js
const scrub = new UIViewPropertyAnimator(1, {
  curve: 'easeIn',
  animations() { card.alpha = 0; },
});
scrub.pauseAnimation();
scrub.fractionComplete = 0.5;
```

**效果**：卡片停在半透明的样子。

[`scrubsLinearly`](../api/ui-view-property-animator/scrubslinearly.md) 默认是 `true`：拖到 0.5，属性正好在起点和终点中间，和速度曲线无关，手指和卡片同步。设成 `false` 时按速度曲线算。

## 倒着播回去

把 [`isReversed`](../api/ui-view-property-animator/isreversed.md) 设成 `true`，动画往起点走。走到起点时结束，`position` 是 `'start'`，属性回到动画开始前的值。

```js
const back = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0.5; },
});
back.addEventListener('finish', (e) => {
  console.log(e.position, card.alpha);
});
back.startAnimation();
back.pauseAnimation();
back.isReversed = true;
back.startAnimation();
```

**结果**：卡片回到不透明，输出 `start 1`。

## 松手后接着手指的速度走

用弹簧接着走时，给它一个初速度，动画就从手指离开时的速度开始，不会顿一下。初速度的单位是「每秒走完全程的几倍」：手指的速度（pt 每秒）除以剩下的距离（pt）。

```js
const lift = new UIViewPropertyAnimator(0.5, {
  animations() { card.transform = CGAffineTransform.translation(0, -distance); },
});
const pull = new UIPanGestureRecognizer();
pull.addEventListener('began', () => {
  lift.pauseAnimation();
});
pull.addEventListener('changed', (ev) => {
  lift.fractionComplete = Math.min(1, Math.max(0, -ev.translation.y / distance));
});
pull.addEventListener('ended', (ev) => {
  const remaining = Math.max(1, (1 - lift.fractionComplete) * distance);
  const spring = new UISpringTimingParameters({
    dampingRatio: 0.8,
    initialVelocity: new CGVector(0, -ev.velocity.y / remaining),
  });
  lift.continueAnimationWithTimingParameters(spring, { durationFactor: 1 });
});
card.addGestureRecognizer(pull);
```

**效果**：松手后卡片带着手指的速度冲到顶，越过一点再回来。**未在模拟器验证。**

- 手指往上移动时 `velocity.y` 是负数，卡片往终点走，所以取反。
- `remaining` 至少取 1，避免已经到顶时除以 0。

## 播到头时停在那里

[`pausesOnCompletion`](../api/ui-view-property-animator/pausesoncompletion.md) 设成 `true`，动画播到头时不结束，停在终点等着：之后还能拖动进度、倒着播回去。这时不派发 `finish`，派发 [`runningchange`](../api/ui-view-property-animator/runningchange-event.md)。

```js
const hold = new UIViewPropertyAnimator(0.3, {
  animations() { card.alpha = 0.5; },
});
hold.pausesOnCompletion = true;
hold.addEventListener('runningchange', () => {
  if (!hold.isRunning && hold.fractionComplete === 1) {
    console.log('停在终点了');
  }
});
hold.startAnimation();
```

**效果**：0.3 秒后输出 `停在终点了`，[`state`](../api/ui-view-property-animator/state.md) 还是 `'active'`。

要结束这样的动画，调 `stopAnimation(false)` 再调 `finishAnimationAtPosition()`。

## 中途停下

[`stopAnimation()`](../api/ui-view-property-animator/stopanimation.md) 有两种停法：

```js
const half = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { card.alpha = 0; },
});
half.addEventListener('finish', (e) => {
  console.log(e.position);
});
half.pauseAnimation();
half.fractionComplete = 0.5;
setTimeout(() => {
  half.stopAnimation(false);
  half.finishAnimationAtPosition('current');
}, 100);
```

**效果**：0.1 秒后卡片停在半透明的样子，输出 `current`。

- `stopAnimation(false)` 之后动画处在 `'stopped'`，必须调 [`finishAnimationAtPosition()`](../api/ui-view-property-animator/finishanimationatposition.md) 决定停在终点（`'end'`）、起点（`'start'`）还是原地（`'current'`），然后派发 `finish`。
- `'current'` 取的是屏幕上画出来的样子，所以例子里等了 0.1 秒再停：设了 `fractionComplete` 之后马上停，屏幕还没画过半透明的样子，卡片回到起点。
- `stopAnimation(true)` 直接结束，视图停在此刻的样子，**不派发 `finish`**。只在这段动画作废、什么都不用做时用。

## 同一个动画再播一次

动画播完后，`animations` 已经执行过，不再保留。用 [`addAnimations()`](../api/ui-view-property-animator/addanimations.md) 加新的，再开始：

```js
const pulse = new UIViewPropertyAnimator(0.15, {
  animations() { card.alpha = 0.5; },
});
pulse.addEventListener('finish', () => {
  console.log('播完一次');
});
pulse.startAnimation();

function again() {
  pulse.addAnimations(() => { card.alpha = 1; });
  pulse.startAnimation();
}
setTimeout(again, 500);
```

**效果**：卡片变淡，0.5 秒后变回来，控制台输出两次 `播完一次`。

## 参见

- [`UIViewPropertyAnimator`](../api/ui-view-property-animator.md)
- [`UICubicTimingParameters`](../api/ui-cubic-timing-parameters.md)、[`UISpringTimingParameters`](../api/ui-spring-timing-parameters.md)：速度曲线
- [让视图动起来](view-animations.md)：不需要中途控制的动画
- [响应手势](gestures.md)：拖动手势和松手时的速度
