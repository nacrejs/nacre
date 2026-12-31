# 响应触摸和手势

这一篇讲怎么让视图响应用户的手指：点击和长按，用 `preventDefault()` 拦截或取消默认触摸，读手指的位置，跟着手指拖动，用多指触控，在父容器里拦截手势，触发震动反馈，以及用代码触发点击。

## 推荐的做法

- **只要知道「点了」「长按了」，就听 `click`、`longclick`。** 任何视图都能听，不需要是按钮。不要自己从触摸事件里判断点击。
- **需要阻止默认点击时，在同步触摸监听器里调 `preventDefault()`。** 在 `touchstart` 等触摸事件里调 `e.preventDefault()` 会抑制该视图自身的按下态、`click` 和 `longclick`。
- **在能滚动的容器里拖动，在触摸事件里调 `requestDisallowInterceptTouchEvent(true)`。** 不然容器会在中途把手势拿走、自己滚动。
- **父容器需要拦截手势时，用 `touchIntercept` 或 `touchintercept` 事件。** 固定方向（纵向、横向、总是拦截）用声明式的 `touchIntercept`，需要按坐标判断时听 `touchintercept`。

## 第一个例子

从空白 App 开始，在页面顶上放一张卡片：点它数次数，按住它显示「长按了」。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(48, 32, 48, 32);

  const card = new TextView(activity);
  card.text = '点我，或者按住我';
  card.setTextSize(0, 48);
  card.setPadding(32, 48, 32, 48);
  const background = new GradientDrawable();
  background.setColor(0xffe8eefc | 0);
  background.setCornerRadius(24);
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
  activity.setContentView(page);

  page.addEventListener('insetschange', (ev) => {
    const top = ev.insets.getInsets(WindowInsetsType.systemBars()).top;
    page.setPadding(48, top + 32, 48, 32);
  });
});
```

**效果**

- 状态栏下面是一张浅蓝色的圆角卡片。
- 点一下，文字变成「点了 1 次」，再点变成「点了 2 次」。
- 按住不放，过一会儿文字变成「长按了」。松手后不算一次点击，次数不变。

单独试下面某一节时，先在 `activitycreate` 里建好页面和卡片，再把那一节的代码接在后面：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  const card = new TextView(activity);
  card.text = '卡片';
  page.addView(card);
  activity.setContentView(page);
  // 接上下面的代码
});
```

下面各节说的效果，都是 `page` 放进页面之后的。

## 点击和长按

```js
card.isClickable = true;
card.isLongClickable = true;
card.addEventListener('click', () => console.log('点了'));
card.addEventListener('longclick', (e) => {
  console.log('长按了');
  e.preventDefault();
});
```

**效果**：点一下 `card`，输出 `点了`。按住不放，手指还按着就输出 `长按了`；之后松手，不再输出 `点了`。

- 订阅了 `click` 监听器后，[`hasOnClickListeners()`](../api/view.md#实例方法) 返回 `true`；订阅了 `longclick` 监听器后，[`hasOnLongClickListeners()`](../api/view.md#实例方法) 返回 `true`。
- `longclick` 是同步可取消的，调 `e.preventDefault()` 会返回已消费（在代码调 `performLongClick()` 时返回 `true`）。`click` 在点击确认后派发，不带手指位置。要位置时听触摸事件，见[读手指的位置](#读手指的位置)。

## 暂时不让点

```js
card.addEventListener('click', () => console.log('提交'));
card.isEnabled = false;
card.alpha = 0.4;
```

**效果**：`card` 半透明，点它不输出 `提交`。写回 `card.isEnabled = true` 之后又能点。

[`isEnabled`](../api/view.md#实例属性) 是 `false` 的视图收不到任何触摸事件，也不派发 `click`。要让用户看出它不可用，同时改外观，比如调低 [`alpha`](../api/view.md#实例属性)。

## 按下时改变外观

手指按着的时候让视图变个颜色，告诉用户「按到了」：

```js
const background = new ColorDrawable(Color.WHITE);
card.background = background;
card.addEventListener('touchstart', () => { background.color = 0xffe0e0e0 | 0; });
card.addEventListener('touchend', () => { background.color = Color.WHITE; });
card.addEventListener('touchcancel', () => { background.color = Color.WHITE; });
card.addEventListener('click', () => console.log('点了'));
```

**效果**：手指按下时 `card` 变成浅灰色，抬起时变回白色；点一下照常输出 `点了`。

- 三个触摸事件都要听：手势被能滚动的父视图拿走时，视图收到的是 `touchcancel`，没有 `touchend`。
- 如果在 `touchstart` 里不调 `e.preventDefault()`，听触摸事件不影响 `click`、`longclick`；调了 `e.preventDefault()`，则该视图自身的按下态和 `click` 会被抑制。
- 手指按着能点的视图时，系统也会把 [`isPressed`](../api/view.md#实例属性) 设成 `true`。它变了时没有事件，所以要跟着按下改外观，听触摸事件。

## 读手指的位置

```js
card.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1));
});
```

**效果**：按一下 `card`，输出手指相对 `card` 的位置，再输出相对屏幕的位置，单位是原生像素（`px`）。

触摸事件有四个，事件对象都是 [`MotionEvent`](../api/motion-event.md)：

| 事件 | 什么时候 |
| --- | --- |
| [`touchstart`](../api/view.md#事件) | 手指按下 |
| [`touchmove`](../api/view.md#事件) | 按着的手指移动 |
| [`touchend`](../api/view.md#事件) | 手指抬起 |
| [`touchcancel`](../api/view.md#事件) | 手势被别的视图中途拿走 |

- [`pointers`](../api/motion-event/pointers.md) 是屏幕上的每根手指：`x`、`y` 相对这个视图，`screenX`、`screenY` 相对屏幕（单位均为 `px`），还有压力、接触面积这些。
- [`downTime`](../api/motion-event/downtime.md)、[`eventTime`](../api/motion-event/eventtime.md) 是按下的时刻、这个事件的时刻，单位毫秒，可以直接相减算出按住的时长。
- 触摸事件同步派发，可以取消：调用 `e.preventDefault()` 会抑制宿主视图对这次手势的默认按压态与 `click`、`longclick`。

### 触摸交给哪个视图

手指按下时，如果视图在 `touchstart` 中调用了 `e.preventDefault()`，或者视图自身按原生规则处理触摸（例如设了 `isClickable = true`、`isLongClickable = true`，或本身是 `Button` 等可点击控件），它会拿下这一次手势：之后的 `touchmove`、`touchend` 都派发给它，父视图收不到。

```js
page.addEventListener('touchstart', () => console.log('外层'));
card.isClickable = true;
const onInner = () => console.log('里层');
card.addEventListener('touchstart', onInner);
```

**效果**：点 `card`，只输出 `里层`。执行 `card.removeEventListener('touchstart', onInner)` 之后再点 `card`，因为 `card` 仍消费点击事件，依然不会传给外层；把 `card.isClickable = false` 且不在 `touchstart` 调 `e.preventDefault()` 时，手势才会沿原生视图树继续向上传递。

- 非可点击视图如果只监听触摸事件而不设 `isClickable = true`、也不在 `touchstart` 调用 `e.preventDefault()`，Android 在 `ACTION_DOWN` 后不会继续把后续 `touchmove` / `touchend` 发给它。
- 父容器可以通过 `touchIntercept` 或 `touchintercept` 在中途拿走手势，见[父容器拦截触摸](#父容器拦截触摸)。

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

- 用 `screenX`、`screenY` 算手指走了多远（`px`）。`x`、`y` 相对视图自己，视图跟着手指移动之后，手指相对它的位置几乎不变。
- [`translationX`](../api/view.md#实例属性)、[`translationY`](../api/view.md#实例属性) 把视图从布局排的位置挪开，单位 `px`，不影响别的视图的位置。
- 手指移动时系统把几个采样攒成一个 `touchmove`，前面的采样在 [`history`](../api/motion-event/history.md) 里。跟着手指挪视图只要最新的位置；画手写轨迹时把 `history` 也用上，线才平滑。

## 父容器拦截触摸

父容器可以通过声明式属性 [`touchIntercept`](../api/view-group.md#实例属性) 自动拦截手势，也可以监听 [`touchintercept`](../api/view-group.md#事件) 在每一帧用代码决定要不要拦截：

```js
page.touchIntercept = 'vertical';
page.addEventListener('touchmove', (e) => {
  console.log('父容器接管移动:', e.pointers[0].y.toFixed(1));
});
```

**效果**：在子视图上轻点时子视图照常收到点击；上下滑动超过系统阈值后，子视图收到 `touchcancel`，后续移动由 `page` 接管。

- `touchIntercept` 可选值：`'none'`（默认）、`'always'`、`'vertical'`、`'horizontal'`、`'drag'`。
- 需要按自定义坐标或条件拦截时，把 `touchIntercept` 保持 `'none'` 并监听 `touchintercept` 事件，在满足条件时调用 `e.preventDefault()`。

### 在能滚动的容器里拖动

[`ScrollView`](../api/scroll-view.md) 里的视图听着触摸事件时，手指往滚动的方向移动一段，`ScrollView` 会把手势拿走、自己滚动：视图收到 `touchcancel`，之后收不到 `touchend`。要在手势进行中阻止父容器拦截，在 `touchstart` 或 `touchmove` 里调用 [`requestDisallowInterceptTouchEvent(true)`](../api/view.md#实例方法)：

```js
card.addEventListener('touchstart', () => {
  card.requestDisallowInterceptTouchEvent(true);
});
card.addEventListener('touchmove', (e) => console.log(e.pointers[0].y.toFixed(1)));
card.addEventListener('touchend', () => {
  card.requestDisallowInterceptTouchEvent(false);
  console.log('松手');
});
```

**效果**：按在 `card` 上拖动时，`ScrollView` 不会中途抢走手势，`card` 一直输出手指的位置直到松手。

只在真的要自己处理拖动的视图上调用，或者在拖到边界时传 `false` 放行给外层容器。

## 多根手指

[`pointers`](../api/motion-event/pointers.md) 里是屏幕上的每一根手指。同一根手指从按下到抬起的 `id` 不变，用 `id` 认手指，不要用它在数组里的位置。

```js
card.addEventListener('touchstart', (e) => {
  const index = e.actionIndex ?? 0;
  const pointer = e.pointers[index];
  if (!pointer) return;
  console.log('按下了第 ' + e.pointers.length + ' 根手指，id 是 ' + pointer.id);
});
```

**效果**：一根手指按下，输出 `按下了第 1 根手指，id 是 0`。

- 又有一根手指按下、或者有一根抬起时，各派发一次 `touchstart`、`touchend`，[`actionIndex`](../api/motion-event/actionindex.md) 指向按下、抬起的那根。

## 震动一下

```js
card.addEventListener('click', () => {
  const vibrated = card.performHapticFeedback('confirm');
  console.log(vibrated);
});
```

**效果**：点 `card`，手机按「确认」的样式震一下，输出 `true` 或 `false`。

- 参数是震动的样式，比如 `'confirm'`、`'reject'`、`'longPress'`，全部取值见 [`performHapticFeedback()`](../api/view.md#实例方法)。
- 视图的 [`isHapticFeedbackEnabled`](../api/view.md#实例属性) 是 `false` 时不震、返回 `false`；传 `{ ignoreViewSetting: true }` 可以忽略该视图设置。
- 视图要在页面上（已挂载到窗口）。

## 用代码触发点击

```js
card.addEventListener('click', () => console.log('点了'));
console.log(card.performClick());
```

**效果**：`card` 监听了 `click` 时，`performClick()` 返回 `true` 并派发 `click`。

- [`performClick()`](../api/view.md#实例方法) 在视图上有 `click` 监听器时返回 `true`。[`performLongClick()`](../api/view.md#实例方法) 同理，派发 `longclick`。

## 参见

- [`MotionEvent`](../api/motion-event.md)：触摸事件的事件对象
- [`TouchInterceptEvent`](../api/touch-intercept-event.md)：容器拦截触摸时的事件对象
- [`View`](../api/view.md)：触摸相关的属性和事件
- [让视图动起来](animation.md)：`animate()`
- [做一个能滚动的页面](scrolling.md)
