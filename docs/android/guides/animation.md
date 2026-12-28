# 让视图动起来

这一篇讲怎么让视图动起来：淡入淡出、移动、缩放、旋转，动画结束后接着做下一件事，改速度曲线，反复播放，动文字和颜色这类不是视图属性的值，以及逐帧计算的动画。

动画有三种写法，按要做的事选：

| 要做的事 | 用什么 |
| --- | --- |
| 把视图的几个属性动到给定的值，只动一次 | [`view.animate()`](../api/view.md#实例方法)，返回一个 `Promise` |
| 让视图的一个属性反复播放、暂停、跳到某一刻 | [`ObjectAnimator`](../api/object-animator.md) |
| 动的不是视图属性：一个数字、一种颜色，或者用同一个值改几样东西 | [`ValueAnimator`](../api/value-animator.md) |
| 按自己的规则逐帧计算：跟着时间算位置、物理模拟 | [`requestAnimationFrame()`](../api/request-animation-frame.md) |

## 推荐的做法

- **只动一次的，用 `view.animate()`，`await` 它的结果。** 跑完兑现 `true`，被打断兑现 `false`，结束后要做的事写在 `await` 后面。
- **视图放进页面并挂载到窗口之后再开始动画。** 视图未挂载时，`animate()` 返回的 `Promise` 被拒绝（`InvalidStateError`），`ObjectAnimator` 的 `start()` 抛 `InvalidStateError`。界面在 `activitycreate` 里建，建好、放进页面之后再开始。
- **起点先设好，再动到终点。** `animate()` 从属性现在的值动到给定的值，要淡入，先把 `alpha` 设成 0。
- **用户关掉了动画时，逐帧计算的动画要自己处理。** `animate()`、`ValueAnimator`、`ObjectAnimator` 会自动直接到终点；`requestAnimationFrame()` 照样每一帧执行，要自己读 [`application.animatorDurationScale`](../api/application.md#实例属性)。

## 第一个例子

从空白 App 开始：页面出现后，标题从下面淡入，标题到位之后，说明文字再淡入。

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.setPadding(48, 240, 48, 48);

  const title = new TextView(activity);
  title.text = '欢迎回来';
  title.setTextSize(0, 72);
  // 起点：透明，在终点下面 48 px
  title.alpha = 0;
  title.translationY = 48;

  const note = new TextView(activity);
  note.text = '上次看到第 12 页';
  note.setTextSize(0, 42);
  note.alpha = 0;

  root.addView(title);
  root.addView(note);
  activity.setContentView(root);

  // 放进页面之后再开始动画
  const finished = await title.animate({ alpha: 1, translationY: 0 }, { duration: 400 });
  if (finished) {
    await note.animate({ alpha: 1 }, { duration: 300 });
  }
});
```

**效果**

- 页面出现后，「欢迎回来」从下面 48 px 处一边上移一边淡入，用 0.4 秒。
- 标题到位后，「上次看到第 12 页」用 0.3 秒淡入。

`translationY` 是视图在排版位置上的平移，单位是 `px`，不影响别的视图的位置。能用 `animate()` 动的属性有 `alpha`、`elevation`、`translationX`、`translationY`、`translationZ`、`scaleX`、`scaleY`、`rotation`、`rotationX`、`rotationY`，见 [`animate()`](../api/view.md#实例方法)。

单独试下面某一节时，先在 `activitycreate` 里建好 `card` 并放进页面，再把那一节的代码接在后面：

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const card = new TextView(activity);
  card.text = '一张卡片';
  card.setTextSize(0, 52);
  activity.setContentView(card);
  // 接上下面的代码
});
```

## 动画结束后做下一件事

`await` `animate()` 返回的 `Promise`，拿到一个布尔值：`true` 是跑完了，`false` 是被打断了。

```js
const finished = await card.animate({ alpha: 0 }, { duration: 200 });
if (finished) {
  card.visibility = 'gone';
}
```

**效果**：`card` 用 0.2 秒淡出，淡出完之后不再占位置。被打断时（比如又有一次 `animate()` 接走了 `alpha`），`card` 留在原处。

跑完时，属性读到的正好是给的终点：上面跑完后 `card.alpha` 是 `0`。

## 几个属性一起动

一次 `animate()` 写几个属性，它们用同一个时长、同一条速度曲线一起动：

```js
await card.animate({ scaleX: 1.2, scaleY: 1.2, rotation: 15 }, { duration: 250 });
```

**效果**：`card` 在 0.25 秒里放大到 1.2 倍，同时顺时针转 15 度。

几个视图一起动，各调各的 `animate()`，用 `Promise.all()` 等它们都结束：

```js
const other = new TextView(activity);
other.text = '另一张卡片';
// 假设 card 和 other 都已加入页面里的父容器
const results = await Promise.all([
  card.animate({ translationX: -80 }, { duration: 300 }),
  other.animate({ translationX: 80 }, { duration: 300 }),
]);
console.log(results);
```

**结果**：两个视图都在页面上时，两个动画同时开始；都跑完后控制台输出 `[true, true]`。`other` 不在页面上时，`Promise.all()` 被拒绝，错误的 `name` 是 `InvalidStateError`。

## 先等一会儿再开始

`delay` 是开始之前等多久，毫秒。等待期间属性不变。给一组视图依次加大 `delay`，它们一个接一个地出现：

```js
const rows = [new TextView(activity), new TextView(activity), new TextView(activity)];
rows.forEach((row, i) => {
  row.text = '第 ' + (i + 1) + ' 行';
  row.alpha = 0;
});
// rows 放进页面之后：
await Promise.all(rows.map((row, i) =>
  row.animate({ alpha: 1 }, { duration: 200, delay: i * 80 })));
```

**效果**：三行字依次淡入，每行比上一行晚 80 毫秒开始。

## 改变速度曲线

速度曲线决定动画在时间里怎么分配变化：匀速、先快后慢、冲过头再回来。它是一个插值器，写在 `interpolator` 里。不写时是先加速后减速。

```js
await card.animate({ translationY: 200 }, {
  duration: 600,
  interpolator: new BounceInterpolator(),
});
```

**效果**：`card` 往下移动 200 px，到底时弹几下才停住。

能用的插值器：

| 插值器 | 曲线 |
| --- | --- |
| [`LinearInterpolator`](../api/linear-interpolator.md) | 匀速 |
| [`AccelerateInterpolator`](../api/accelerate-interpolator.md) | 越来越快 |
| [`DecelerateInterpolator`](../api/decelerate-interpolator.md) | 越来越慢 |
| [`AccelerateDecelerateInterpolator`](../api/accelerate-decelerate-interpolator.md) | 先加速后减速 |
| [`AnticipateInterpolator`](../api/anticipate-interpolator.md) | 先往回退一点，再往前 |
| [`OvershootInterpolator`](../api/overshoot-interpolator.md) | 冲过终点，再回来 |
| [`AnticipateOvershootInterpolator`](../api/anticipate-overshoot-interpolator.md) | 先往回退，冲过终点，再回来 |
| [`BounceInterpolator`](../api/bounce-interpolator.md) | 到终点时弹几下 |
| [`CycleInterpolator`](../api/cycle-interpolator.md) | 按正弦来回几次 |
| [`PathInterpolator`](../api/path-interpolator.md) | 一条三次贝塞尔曲线，和 CSS 的 `cubic-bezier()` 一样 |

设计稿给的是 CSS 的 `cubic-bezier(x1, y1, x2, y2)` 时，照抄成 `PathInterpolator`：

```js
const standard = new PathInterpolator({ x1: 0.2, y1: 0, x2: 0, y2: 1 });
await card.animate({ translationX: 120 }, { duration: 300, interpolator: standard });
```

**效果**：`card` 按 `cubic-bezier(0.2, 0, 0, 1)` 这条曲线向右移动 120 px：开始得快，最后慢慢停住。

## 中途停下

给 `animate()` 一个 `signal`，中止它时动画停在当时的位置，`Promise` 兑现 `false`：

```js
const controller = new AbortController();
const moving = card.animate({ translationX: 300 }, { duration: 2000, signal: controller.signal });
// 用户点了「停」：
controller.abort();
console.log(await moving);
```

**结果**：控制台输出 `false`，`card` 停在中止那一刻的位置。

在同一个属性上再调一次 `animate()`，新的一次从当前位置接着动，旧的一次兑现 `false`。用户来回切换状态时直接调新的 `animate()`，不用先停旧的：

```js
// 展开
void card.animate({ scaleY: 1 }, { duration: 300 });
// 还没展开完，用户又点了收起
void card.animate({ scaleY: 0.5 }, { duration: 300 });
```

**效果**：`card` 从被打断时的大小直接缩到 0.5 倍，不会先跳回去。

视图离开页面时（从树上拿下来、页面被销毁），它上面还在跑的 `animate()` 也兑现 `false`。

## 反复播放

要一直重复、暂停、继续，用 [`ObjectAnimator`](../api/object-animator.md)。它改一个视图的一个属性，用 options 创建，可以反复 `start()`：

```js
const pulse = new ObjectAnimator({
  target: card,
  propertyName: 'alpha',
  values: [1, 0.4],
  duration: 600,
  repeatCount: Infinity,
  repeatMode: 'reverse',
});
pulse.start();
```

**效果**：`card` 在不透明和 0.4 之间来回变化，一直重复。`repeatMode: 'reverse'` 让每一遍倒着播回来，不是跳回起点。

停下用 `cancel()`：属性停在当时的值。用 `end()`：属性直接到终点。`pause()`、`resume()` 暂停和继续。结束时派发 [`end`](../api/animator/end-event.md) 事件，被取消时先派发 [`cancel`](../api/animator/cancel-event.md) 再派发 `end`：

```js
const blink = new ObjectAnimator({
  target: card,
  propertyName: 'alpha',
  values: [1, 0.4],
  duration: 600,
  repeatCount: Infinity,
  repeatMode: 'reverse',
});
blink.addEventListener('end', () => {
  console.log('停了，alpha 是', card.alpha);
});
blink.start();
setTimeout(() => { blink.cancel(); }, 3000);
```

**结果**：`card` 闪烁 3 秒后停下，控制台输出 `停了，alpha 是` 和取消那一刻的不透明度。

页面被销毁时，还在播的 `ObjectAnimator` 被取消，派发 `cancel` 和 `end`。

## 动别的值

[`ValueAnimator`](../api/value-animator.md) 只算值，不改任何东西：每一帧派发一次 [`update`](../api/animator/update-event.md)，在监听器里读 [`animatedValue`](../api/value-animator/animatedvalue.md)，自己拿它改文字、颜色或者几个视图。

```js
const total = new TextView(activity);
total.setTextSize(0, 80);
const count = new ValueAnimator({ values: [0, 1280], duration: 1000 });
count.addEventListener('update', () => {
  const value = count.animatedValue;
  if (typeof value === 'number') total.text = '¥' + Math.round(value);
});
count.start();
```

**效果**：`total` 放进页面后，金额在 1 秒里从 ¥0 涨到 ¥1280。

`values` 写成颜色，算出来的就是两种颜色之间的颜色：

```js
const tint = new ValueAnimator({ values: ['#3366cc', '#cc3366'], duration: 800 });
tint.addEventListener('update', () => {
  const color = tint.animatedValue;
  if (typeof color === 'string') card.setTextColor(Color.parseColor(color));
});
tint.start();
```

**效果**：`card` 的文字颜色在 0.8 秒里从蓝色渐变到洋红色。

`ValueAnimator` 不需要放进页面，建出来就能播。

## 每一帧执行一次代码

[`requestAnimationFrame()`](../api/request-animation-frame.md) 让一个回调在下一帧画出来之前执行一次。要每一帧都执行，在回调里再请求下一帧。按回调收到的时刻算进度，不按帧数算：

```js
let start = -1;
let handle = 0;
/** @param {number} time */
function step(time) {
  if (start < 0) start = time;
  const t = (time - start) / 1000;
  // 每秒转半圈，一直转
  card.rotation = (t * 180) % 360;
  handle = requestAnimationFrame(step);
}
handle = requestAnimationFrame(step);

// 不要了的时候：
setTimeout(() => cancelAnimationFrame(handle), 5000);
```

**效果**：`card` 匀速旋转，每秒转半圈，5 秒后停下。

回调收到的 `time` 是毫秒，和 [`performance.now()`](../api/performance.md) 用同一个时钟。取消时用最近一次请求返回的编号。

## 用户关掉了动画

用户在无障碍设置里打开「移除动画」时，[`application.animatorDurationScale`](../api/application.md#实例属性) 是 0：

- `animate()` 马上到终点，兑现 `true`。
- `ValueAnimator`、`ObjectAnimator` 一开始就结束，派发 `end`。
- `requestAnimationFrame()` 不受影响，照样每一帧执行。

所以逐帧计算的动画要自己判断：

```js
if (application.animatorDurationScale === 0) {
  card.rotation = 0;
} else {
  requestAnimationFrame(() => { card.rotation = 10; });
}

application.addEventListener('animatordurationscalechange', () => {
  console.log('动画时长缩放变成了', application.animatorDurationScale);
});
```

**效果**：关着动画时直接设到最后的样子；用户改了设置时，控制台输出新的缩放。

## 参见

- [`View.animate()`](../api/view.md#实例方法)：全部参数和被打断的情况
- [`ObjectAnimator`](../api/object-animator.md)、[`ValueAnimator`](../api/value-animator.md)、[`Animator`](../api/animator.md)：能反复播放的动画和它们的事件
- [`BaseInterpolator`](../api/base-interpolator.md)：速度曲线，和自己写一条
- [`requestAnimationFrame()`](../api/request-animation-frame.md)
- [单位](../api/units.md)：`px`、毫秒、度
