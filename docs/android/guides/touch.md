# 响应触摸和手势

这一篇讲怎么让视图响应用户的手指：点击和长按，读手指的位置，跟着手指拖动，认出点两下、快速滑动、双指缩放这些手势，算松手时的速度，在能滚动的容器里拖动，以及按系统的阈值判断手势。

## 推荐的做法

- **只要知道「点了」「长按了」，就听 `click`、`longclick`。** 任何视图都能听，不需要是按钮，也不用写 `isClickable`。不要自己从触摸事件里判断点击。
- **认手势用识别器。** 点一下、点两下、拖动、快速滑动用 [`GestureDetector`](../api/gesture-detector.md)，双指缩放用 [`ScaleGestureDetector`](../api/scale-gesture-detector.md)。它们按系统的阈值判断。
- **自己处理触摸事件时，阈值读 `activity.viewConfiguration`。** 手指移动多远算拖动、松手多快算快速滑动，不要写死数字。
- **识别器挂在不动的视图上。** 拖动一个视图时，把识别器挂在它的父视图上，量出来的才是手指在屏幕上走的距离。
- **在能滚动的容器里拖动，写 `disallowsParentIntercept = true`。** 不然容器会在中途把手势拿走、自己滚动。

## 第一个例子

从空白 App 开始，在页面顶上放一张卡片：点它数次数，按住它显示「长按了」。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 24;
  page.paddingEnd = 24;

  const card = new TextView();
  card.text = '点我，或者按住我';
  card.textSize = 18;
  card.paddingTop = 24;
  card.paddingBottom = 24;
  card.paddingStart = 16;
  const background = new GradientDrawable();
  background.color = '#e8eefc';
  background.cornerRadius = 12;
  card.background = background;

  let taps = 0;
  card.addEventListener('click', () => {
    taps++;
    card.text = '点了 ' + taps + ' 次';
  });
  card.addEventListener('longclick', () => {
    card.text = '长按了';
  });

  page.addView(card);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 状态栏下面是一张浅蓝色的圆角卡片。
- 点一下，文字变成「点了 1 次」，再点变成「点了 2 次」。
- 按住不放，过一会儿文字变成「长按了」。松手后不算一次点击，次数不变。在 Pixel 6（Android 17）上，按住 400 毫秒算长按。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const page = new LinearLayout();
const card = new TextView();
page.addView(card);
```

下面各节说的效果，都是 `page` 放进页面之后的。

## 点击和长按

```js
card.addEventListener('click', () => console.log('点了'));
card.addEventListener('longclick', () => console.log('长按了'));
```

**效果**：点一下 `card`，输出 `点了`。按住不放，手指还按着就输出 `长按了`；之后松手，不再输出 `点了`。

- 视图上有 `click` 监听器就能点，有 `longclick` 监听器就能长按。[`isClickable`](../api/view/isclickable.md)、[`isLongClickable`](../api/view/islongclickable.md) 不用写，写了 `false` 也照样点得到。
- 两个事件都在系统认出点击、长按之后的下一轮派发，不能取消，也不带手指的位置。要位置时听触摸事件，见[读手指的位置](#读手指的位置)。
- 长按的时限是 [`ViewConfiguration.longPressTimeout`](../api/view-configuration/longpresstimeout.md)。用户可以在系统的无障碍设置里改它。

## 暂时不让点

```js
card.addEventListener('click', () => console.log('提交'));
card.isEnabled = false;
card.alpha = 0.4;
```

**效果**：`card` 半透明，点它不输出 `提交`。写回 `card.isEnabled = true` 之后又能点。

[`isEnabled`](../api/view/isenabled.md) 是 `false` 的视图收不到任何触摸事件，也不派发 `click`。要让用户看出它不可用，同时改外观，比如调低 [`alpha`](../api/view/alpha.md)。

## 按下时改变外观

手指按着的时候让视图变个颜色，告诉用户「按到了」：

```js
const background = new GradientDrawable();
background.color = '#ffffff';
card.background = background;
card.addEventListener('touchstart', () => { background.color = '#e0e0e0'; });
card.addEventListener('touchend', () => { background.color = '#ffffff'; });
card.addEventListener('touchcancel', () => { background.color = '#ffffff'; });
card.addEventListener('click', () => console.log('点了'));
```

**效果**：手指按下时 `card` 变成浅灰色，抬起时变回白色；点一下照常输出 `点了`。

- 三个触摸事件都要听：手势被能滚动的父视图拿走时，视图收到的是 `touchcancel`，没有 `touchend`。
- 听触摸事件不影响 `click`、`longclick`。
- 手指按着能点的视图时，系统也会把 [`isPressed`](../api/view/ispressed.md) 设成 `true`。它变了时没有事件，所以要跟着按下改外观，听触摸事件。

## 读手指的位置

```js
card.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1));
});
```

**效果**：按一下 `card`，输出手指相对 `card` 的位置，再输出相对屏幕的位置，单位是 [dp](../api/units.md)。在 Pixel 6（Android 17）上，按在一个 411.4 × 44.6 dp 的视图正中，`x`、`y` 读到 205.7、22.1。

触摸事件有四个，事件对象都是 [`MotionEvent`](../api/motion-event.md)：

| 事件 | 什么时候 |
| --- | --- |
| [`touchstart`](../api/view/touchstart-event.md) | 手指按下 |
| [`touchmove`](../api/view/touchmove-event.md) | 按着的手指移动 |
| [`touchend`](../api/view/touchend-event.md) | 手指抬起 |
| [`touchcancel`](../api/view/touchcancel-event.md) | 手势被别的视图中途拿走 |

- [`pointers`](../api/motion-event/pointers.md) 是屏幕上的每根手指：`x`、`y` 相对这个视图，`screenX`、`screenY` 相对屏幕，还有压力、接触面积这些。
- [`downTime`](../api/motion-event/downtime.md)、[`eventTime`](../api/motion-event/eventtime.md) 是按下的时刻、这个事件的时刻，毫秒，和 `performance.now()` 是同一个钟，可以直接相减。
- 触摸事件当场派发，可以取消：调用 `e.preventDefault()` 会取消宿主视图对这次手势的默认按压态与 `click`、`longclick`。

### 触摸交给哪个视图

视图上有任何一种触摸事件的监听器，手指按下时它就拿下这一次手势：之后的 `touchmove`、`touchend` 都给它，它的父视图收不到。触摸事件不往上传。

```js
page.addEventListener('touchstart', () => console.log('外层'));
const onInner = () => console.log('里层');
card.addEventListener('touchstart', onInner);
```

**效果**：点 `card`，只输出 `里层`。执行 `card.removeEventListener('touchstart', onInner)` 之后再点 `card`，输出 `外层`：`card` 不听了，手势交给父视图。

- 视图不必能点：只听触摸事件的视图也拿下整段手势。
- 挂着有监听器的识别器（下面几节）也一样拿下整段手势。
- 能滚动的父视图可以在中途拿走手势，见[在能滚动的容器里拖动](#在能滚动的容器里拖动)。

## 跟着手指移动视图

```js
let lastX = 0;
let lastY = 0;
card.addEventListener('touchstart', (e) => {
  lastX = e.pointers[0].screenX;
  lastY = e.pointers[0].screenY;
});
card.addEventListener('touchmove', (e) => {
  const p = e.pointers[0];
  card.translationX += p.screenX - lastX;
  card.translationY += p.screenY - lastY;
  lastX = p.screenX;
  lastY = p.screenY;
});
card.addEventListener('touchend', () => {
  card.animate({ translationX: 0, translationY: 0 }, { duration: 200 });
});
```

**效果**：按住 `card` 拖动，它跟着手指移动；松手后在 200 毫秒里回到原来的位置。

- 用 `screenX`、`screenY` 算手指走了多远。`x`、`y` 相对视图自己，视图跟着手指移动之后，手指相对它的位置几乎不变。
- [`translationX`](../api/view/translationx.md)、[`translationY`](../api/view/translationy.md) 把视图从布局排的位置挪开，单位 dp，不影响别的视图的位置。
- 手指移动时系统把几个采样攒成一个 `touchmove`，前面的采样在 [`history`](../api/motion-event/history.md) 里。跟着手指挪视图只要最新的位置；画手写轨迹时把 `history` 也用上，线才平滑。

## 松手时的速度

用 [`VelocityTracker`](../api/velocity-tracker.md) 算手指松开那一刻有多快：

```js
const tracker = new VelocityTracker();
card.addEventListener('touchstart', (e) => tracker.addMovement(e));
card.addEventListener('touchmove', (e) => tracker.addMovement(e));
card.addEventListener('touchend', (e) => {
  tracker.addMovement(e);
  const v = tracker.getVelocity();
  if (v === null) return;
  console.log(v.x.toFixed(0), v.y.toFixed(0));
});
```

**效果**：在 `card` 上往右划一下再松手，输出松手时的速度，单位 dp/秒，往右、往下是正数。在 Pixel 6（Android 17）上，305 毫秒划过 300 像素，读到约 381 dp/秒。

- 三个事件都交给它：`touchstart` 让它忘掉上一次手势，`touchend` 让它算进松手的那一刻。`touchmove` 的 `history` 里的采样它自己会用上。
- 速度的单位是 dp/秒，见[单位](../api/units.md#速度dp-每秒)。
- 不想要太大的速度时，给 [`getVelocity()`](../api/velocity-tracker/getvelocity.md) 一个上限：`tracker.getVelocity({ maxVelocity: 4000 })`。

## 区分单击和双击

```js
const detector = new GestureDetector();
detector.addEventListener('singletapconfirmed', () => console.log('点了一下'));
detector.addEventListener('doubletap', () => console.log('点了两下'));
detector.view = card;
```

**效果**：点一下 `card`，过约 300 毫秒输出 `点了一下`。很快地点两下，只输出 `点了两下`。

- 写 [`view`](../api/gesture-detector/view.md) 把识别器挂到视图上。视图在页面上时，运行时把它的触摸交给识别器；不用自己喂事件。
- `singletapconfirmed` 要等 [`ViewConfiguration.doubleTapTimeout`](../api/view-configuration/doubletaptimeout.md)（在 Pixel 6 上是 300 毫秒）确定后面没有第二下，所以晚一点。不区分双击时，用 `click`，抬手就到。
- 点一下时，识别器依次派发 `down`、`singletapup`，过 300 毫秒派发 `singletapconfirmed`。点两下时依次是 `down`、`singletapup`、`doubletap`、`doubletapevent`、`down`、`doubletapevent`。
- 按住不放时依次是 `down`、`showpress`、`longpress`。不要长按时写 [`isLongpressEnabled`](../api/gesture-detector/islongpressenabled.md) 为 `false`，就只有 `showpress`。

## 拖动和快速滑动

拖动用识别器的 [`pan`](../api/gesture-detector/pan-event.md)，松手时快速滑动用 [`fling`](../api/gesture-detector/fling-event.md)。识别器挂在不动的 `page` 上：

```js
const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
  card.translationY += e.deltaY;
});
detector.addEventListener('fling', (e) => {
  card.animate({
    translationX: card.translationX + e.velocityX * 0.2,
    translationY: card.translationY + e.velocityY * 0.2,
  }, { duration: 300 });
});
detector.view = page;
```

**效果**：在 `page` 上拖动，`card` 跟着手指移动；快速划一下松手，`card` 顺着划的方向再滑出一段。

- `pan` 的 [`deltaX`](../api/gesture-detector-pan-event/deltax.md)、[`deltaY`](../api/gesture-detector-pan-event/deltay.md) 是这一次比上一次又走了多少 dp，往右、往下是正数。
- `fling` 的 [`velocityX`](../api/gesture-detector-fling-event/velocityx.md)、[`velocityY`](../api/gesture-detector-fling-event/velocityy.md) 是松手时的速度，dp/秒。在 Pixel 6（Android 17）上，305 毫秒往右划过 300 像素，收到 `down`、26 个 `pan`、一个 `fling`，`velocityX` 约 380.9。
- 松手时不够快就没有 `fling`。多快算快，是 [`minimumFlingVelocity`](../api/view-configuration/minimumflingvelocity.md)。
- 识别器挂在 `card` 自己身上的话，`card` 一动，量出来的距离就不是手指在屏幕上走的距离了。
- 手指按在一个听着触摸事件的子视图上时，子视图拿下手势，`page` 上的识别器收不到。

## 双指缩放

```js
const zoom = new ScaleGestureDetector();
zoom.addEventListener('scale', (e) => {
  const scale = Math.max(0.5, Math.min(3, card.scaleX * e.scaleFactor));
  card.scaleX = scale;
  card.scaleY = scale;
});
zoom.view = page;
```

**效果**：两根手指在 `page` 上张开，`card` 放大；捏拢，`card` 缩小，限制在 0.5 到 3 倍之间。

- [`scaleFactor`](../api/scale-gesture-event/scalefactor.md) 是这一次比上一次的缩放比例，所以要乘到当前的比例上。
- [`focusX`](../api/scale-gesture-event/focusx.md)、[`focusY`](../api/scale-gesture-event/focusy.md) 是两根手指的中点，相对挂着识别器的视图，单位 dp。要以手指中间为中心缩放时用它。
- 一根手指也能缩放：点一下，第二下按住不放上下拖。在 Pixel 6（Android 17）上，第二下往下拖 300 像素，收到 `scalebegin`、33 个 `scale`、`scaleend`。不要这种缩放时写 [`isQuickScaleEnabled`](../api/scale-gesture-detector/isquickscaleenabled.md) 为 `false`。
- 两根手指至少要分开 [`minimumScalingSpan`](../api/view-configuration/minimumscalingspan.md) 才开始缩放。

## 在能滚动的容器里拖动

[`ScrollView`](../api/scroll-view.md) 里的视图听着触摸事件时，手指往滚动的方向移动一段，`ScrollView` 会把手势拿走、自己滚动：视图收到 `touchcancel`，之后收不到 `touchend`。要让拖动归这个视图，写 [`disallowsParentIntercept`](../api/view/disallowsparentintercept.md)：

```js
const scroller = new ScrollView();
scroller.contentView = page;
card.disallowsParentIntercept = true;
card.addEventListener('touchmove', (e) => console.log(e.pointers[0].y.toFixed(1)));
card.addEventListener('touchend', () => console.log('松手'));
```

**效果**：`scroller` 放进页面后，按在 `card` 上往上拖，一直输出手指的位置，松手输出 `松手`，`scroller` 不滚动。在 Pixel 6（Android 17）上，往上划 400 像素：没写 `disallowsParentIntercept` 时 `ScrollView` 滚了 521 像素、`card` 收到 `touchcancel`；写了之后没滚，`card` 收到 `touchend`。

它在手指按下的那一刻起作用，手势进行中改它，从下一次按下开始生效。要在当前这一次手势进行中动态决定要不要放行（比如拖到边缘时再放给外层容器），在 `touchstart` / `touchmove` 里调用 [`requestDisallowInterceptTouchEvent()`](../api/view/requestdisallowintercepttouchevent.md)。只在真的要自己处理拖动的视图上用，不然用户按在这个视图上就滚不动列表了。

## 多根手指

[`pointers`](../api/motion-event/pointers.md) 里是屏幕上的每一根手指。同一根手指从按下到抬起的 `id` 不变，用 `id` 认手指，不要用它在数组里的位置。

```js
card.addEventListener('touchstart', (e) => {
  const index = e.actionIndex ?? 0;
  console.log('按下了第 ' + e.pointers.length + ' 根手指，id 是 ' + e.pointers[index].id);
});
```

**效果**：一根手指按下，输出 `按下了第 1 根手指，id 是 0`。

- 又有一根手指按下、或者有一根抬起时，各派发一次 `touchstart`、`touchend`，[`actionIndex`](../api/motion-event/actionindex.md) 指向按下、抬起的那根。
- `VelocityTracker` 读某一根手指的速度：`tracker.getVelocity({ pointerId: 1 })`。

## 用系统的阈值

自己从触摸事件里判断手势时，阈值从页面读：

```js
card.addEventListener('touchstart', () => {
  const activity = card.activity;
  if (activity === null) return;
  const config = activity.viewConfiguration;
  console.log(config.touchSlop, config.minimumFlingVelocity.toFixed(1), ViewConfiguration.longPressTimeout);
});
```

**效果**：按一下 `card`，在 Pixel 6（Android 17）上输出 `8 49.9 400`：手指移动超过 8 dp 算拖动，松手时快于约 50 dp/秒算快速滑动，按住 400 毫秒算长按。

| 判断什么 | 用哪个 |
| --- | --- |
| 移动多远算拖动 | [`touchSlop`](../api/view-configuration/touchslop.md)，dp |
| 两下算不算双击 | [`doubleTapSlop`](../api/view-configuration/doubletapslop.md)（dp）和 [`ViewConfiguration.doubleTapTimeout`](../api/view-configuration/doubletaptimeout.md)（毫秒） |
| 按住多久算长按 | [`ViewConfiguration.longPressTimeout`](../api/view-configuration/longpresstimeout.md)，毫秒 |
| 松手多快算快速滑动 | [`minimumFlingVelocity`](../api/view-configuration/minimumflingvelocity.md)，dp/秒；最快 [`maximumFlingVelocity`](../api/view-configuration/maximumflingvelocity.md) |
| 两根手指多远开始缩放 | [`minimumScalingSpan`](../api/view-configuration/minimumscalingspan.md)，dp |

- 距离和速度在 [`activity.viewConfiguration`](../api/activity/viewconfiguration.md) 上，每次读是一份新的快照；时限是 [`ViewConfiguration`](../api/view-configuration.md) 类上的静态属性，每次读都问系统。
- 这些值变了时没有事件。用的时候再读，不要在启动时读一次一直存着。

## 震动一下

```js
card.addEventListener('click', () => {
  const vibrated = card.performHapticFeedback('confirm');
  console.log(vibrated);
});
```

**效果**：点 `card`，手机按「确认」的样式震一下，输出 `true` 或 `false`。

- 参数是震动的样式，比如 `'confirm'`、`'reject'`、`'longPress'`，全部取值见 [`performHapticFeedback()`](../api/view/performhapticfeedback.md)。
- 视图的 [`isHapticFeedbackEnabled`](../api/view/ishapticfeedbackenabled.md) 是 `false` 时不震、返回 `false`。
- 视图要在页面上，不在时抛 `InvalidStateError`。

## 用代码触发点击

```js
card.addEventListener('click', () => console.log('点了'));
const refresh = () => {
  if (card.activity === null) return;
  console.log(card.performClick());
};
```

**效果**：`card` 在页面上时调 `refresh()`，先输出 `true`，接着输出 `点了`：和用户点了一样派发 `click`，在下一轮派发。

- [`performClick()`](../api/view/performclick.md) 在视图上有 `click` 监听器时返回 `true`。[`performLongClick()`](../api/view/performlongclick.md) 同理，派发 `longclick`。
- 视图不在页面上时，两个都抛 `InvalidStateError`。

## 参见

- [`MotionEvent`](../api/motion-event.md)：触摸事件的事件对象
- [`GestureDetector`](../api/gesture-detector.md)、[`ScaleGestureDetector`](../api/scale-gesture-detector.md)：手势识别器
- [`VelocityTracker`](../api/velocity-tracker.md)：算速度
- [`ViewConfiguration`](../api/view-configuration.md)：系统的阈值
- [`View`](../api/view.md)：触摸相关的属性和事件
- [单位](../api/units.md)：dp 和 dp/秒
- [让视图动起来](animation.md)：`animate()`
- [做一个能滚动的页面](scrolling.md)
