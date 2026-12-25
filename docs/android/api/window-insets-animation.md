---
type: reference
native: android.view.WindowInsetsAnimation
status: partial
---

# `WindowInsetsAnimation`

**`WindowInsetsAnimation`** 表示一次窗口边衬的动画，比如软键盘弹出或收起。动画期间，键盘占的边衬每一帧都在变，页面在每一帧派发事件，界面可以跟着键盘一起移动。

一次动画由系统创建，JS 从页面的四个事件里拿到它：

| 事件 | 什么时候 | 事件对象 |
| --- | --- | --- |
| [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md) | 动画要开始了 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| [`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md) | 动画开始了，上下界有了 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) | 每一帧 | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) |
| [`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) | 动画结束了 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |

同一次动画在这四个事件里是同一个对象，可以用 `===` 比较。

- [`types`](window-insets-animation/types.md)、[`duration`](window-insets-animation/duration.md) 从头到尾不变。
- [`lowerBound`](window-insets-animation/lowerbound.md)、[`upperBound`](window-insets-animation/upperbound.md) 在 `windowinsetsanimationstart` 时定下，之前是 `null`。
- [`fraction`](window-insets-animation/fraction.md)、[`interpolatedFraction`](window-insets-animation/interpolatedfraction.md)、[`alpha`](window-insets-animation/alpha.md) 在每个事件派发之前更新成那一刻的值。

**继承关系**：`WindowInsetsAnimation` 不继承别的类。

怎么让输入栏跟着键盘一帧一帧移动，见指南[跟着键盘移动界面](../guides/keyboard.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsetsAnimation()` 抛 `TypeError: Illegal constructor: WindowInsetsAnimation is given by the system`。从上面四个事件里拿到。

## 实例属性

下面的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`types`](window-insets-animation/types.md) <small>只读</small> | 哪几类边衬在动，比如 `['ime']` |
| [`duration`](window-insets-animation/duration.md) <small>只读</small> | 动画的时长，毫秒。跟着手指走、没有固定时长的是 `null` |
| [`lowerBound`](window-insets-animation/lowerbound.md) <small>只读</small> | 动画里边衬最小到多少。键盘是底边 0 |
| [`upperBound`](window-insets-animation/upperbound.md) <small>只读</small> | 动画里边衬最大到多少。键盘是底边等于键盘的高 |
| [`fraction`](window-insets-animation/fraction.md) <small>只读</small> | 按时间走了多少，0 到 1 |
| [`interpolatedFraction`](window-insets-animation/interpolatedfraction.md) <small>只读</small> | 按系统的速度曲线走了多少，0 到 1 |
| [`alpha`](window-insets-animation/alpha.md) <small>只读</small> | 这几类边衬上的东西（比如键盘）的不透明度，0 到 1 |

## 一次动画的事件顺序

在 Pixel 6（Android 17，Gboard）上，键盘弹出和收起都是这个顺序：

1. `windowinsetsanimationprepare`。这时读 `activity.windowInsets` 还是起点的值：弹出时 `ime` 是 0。
2. [`windowinsetschange`](activity/windowinsetschange-event.md)。带来的已经是终点的值：弹出时 `ime` 已经是键盘的高。
3. `windowinsetsanimationstart`。从这时起到结束，读 `activity.windowInsets` 一直是终点的值。
4. `windowinsetsanimationprogress`，每一帧一次。这一帧的边衬在事件的 `windowInsets` 里。
5. `windowinsetsanimationend`。

所以动画期间每一帧的值要从 `windowinsetsanimationprogress` 的事件里拿，不能读 `activity.windowInsets`。收到 `windowinsetsanimationprepare` 就知道这一次的边衬由动画带着走，第 2 步的 `windowinsetschange` 先不照着挪，等 `windowinsetsanimationend` 之后再照常处理。

这几个事件都在系统做这一帧的时候当场派发，不能取消。监听器里改的视图属性，和键盘的这一帧画在同一帧上。

## 键盘的实测

在 Pixel 6（Android 17，420 dpi，动画时长缩放是 1，Gboard）上：

| | 弹出 | 收起 |
| --- | --- | --- |
| `types` | `['ime']` | `['ime']` |
| `duration` | 285 毫秒 | 285 毫秒 |
| `lowerBound.bottom` | 0 | 0 |
| `upperBound.bottom` | 346.29 dp | 346.29 dp |
| `windowinsetsanimationprogress` 的次数 | 26 次 | 28 次 |

- 收起时上下界和弹出时一样，不是反过来的。
- 弹出时，每一帧 `ime.bottom` 等于 `lowerBound.bottom + (upperBound.bottom − lowerBound.bottom) × interpolatedFraction`，差不到 1 dp（系统按整像素取整）。
- `prepare`、`start` 时 `fraction` 和 `interpolatedFraction` 是 0、`alpha` 是 1；`end` 时 `fraction` 是 1。
- 相邻两帧隔 11 到 18 毫秒。

下面几种情况是手动试的：

- **用返回手势收起键盘**：动画跟着手指走，`duration` 是 `null`，有 56 到 84 帧。手势划到一半放弃时，照样派发 `windowinsetsanimationend`，`fraction` 也是 1；紧接着来一次 `windowinsetschange`，`ime` 回到键盘的高（键盘弹回来时没有动画）。所以收到 `end` 不等于键盘收起了，`end` 之后要读一次 `activity.windowInsets`。
- **切到表情面板、换回字母键盘**：系统不放动画，四个事件都不派发，只派发 `windowinsetschange`（`ime` 从 346.3 跳到 470.1）。
- **同一个键盘里切换中英文布局**：键盘的高没变，不派发任何边衬的事件。
- **键盘弹着时转屏**：横过来时 Gboard 铺满全屏，不占边衬：照样有一次动画，`duration` 200 毫秒，`upperBound.bottom` 是 0。竖回来时 100 毫秒里来了三次 `windowinsetschange`，`ime` 依次是 482.3、0、346.3，然后键盘照常弹出。

## 示例

### 输入栏跟着键盘移动

从空白 App 开始。页面底下一个输入框，键盘弹出、收起时一帧一帧跟着键盘移动。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // 系统不推窗口，由 JS 自己挪
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout();
  root.orientation = 'vertical';
  const spacer = new View();
  spacer.layout.height = 0;
  spacer.layout.weight = 1;
  const field = new EditText();
  field.hint = '说点什么';
  field.layout.width = 'matchParent';
  root.addView(spacer);
  root.addView(field);
  activity.contentView = root;

  /** @param {WindowInsets} insets */
  const follow = (insets) => {
    // 输入框已经在导航条上面了，只需再往上挪键盘比导航条高出的那一截
    field.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
  };

  /** @type {Set<WindowInsetsAnimation>} */
  const running = new Set();
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    if (running.size === 0) follow(insets);
  });
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    if (ev.animation !== null) running.add(ev.animation);
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) follow(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    if (ev.animation !== null) running.delete(ev.animation);
    const insets = activity.windowInsets;
    if (running.size === 0 && insets !== null) follow(insets);
  });
});
```

**效果**

- 点输入框，键盘弹出，输入框跟着键盘一帧一帧往上移，停在键盘上面。
- 键盘收起时，输入框跟着往下回到底部。
- 切到表情面板这类不放动画的变化，输入框按 `windowinsetschange` 一次挪到位。

在 Pixel 6 上录屏测量时，键盘弹出、收起的每一帧，输入栏的下沿和键盘的上沿相差不到 1 像素。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `view.setWindowInsetsAnimationCallback(callback)` | 在页面上监听四个 `windowinsetsanimation…` 事件 |
| `Callback.onPrepare(animation)` | `windowinsetsanimationprepare` |
| `Callback.onStart(animation, bounds)` | `windowinsetsanimationstart`，上下界在 `animation.lowerBound` / `upperBound` 上 |
| `Callback.onProgress(insets, runningAnimations)` | `windowinsetsanimationprogress`，`e.windowInsets`、`e.animations` |
| `Callback.onEnd(animation)` | `windowinsetsanimationend` |
| `animation.getTypeMask()` | `animation.types`，名字的数组 |
| `animation.getDurationMillis()` | `animation.duration`，Java 给 -1 的是 `null` |
| `animation.getFraction()` | `animation.fraction` |
| `animation.getInterpolatedFraction()` | `animation.interpolatedFraction` |
| `animation.getAlpha()` | `animation.alpha` |
| `bounds.getLowerBound()`、`bounds.getUpperBound()` | `animation.lowerBound`、`animation.upperBound` |

回调不装在视图上，事件只在页面上派发。系统的分发照常往子视图传，`onStart`、`onProgress` 的返回值原样交还系统，JS 不改边衬。边衬的单位是 dp。

## 参见

- [跟着键盘移动界面](../guides/keyboard.md)：输入栏跟着键盘走
- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)、[`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)：带着它的事件对象
- [`softInputAdjust`](activity/softinputadjust.md)：键盘弹出时系统推不推窗口
- [`WindowInsets`](window-insets.md)：每一帧的边衬
