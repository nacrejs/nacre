---
type: reference
native: android.animation.ObjectAnimator
status: partial
---

# `ObjectAnimator`

**`ObjectAnimator`** 表示一个在一段时间里改一个视图的一个属性的动画：每一帧把目标视图（[`target`](object-animator/target.md)）的属性（[`propertyName`](object-animator/propertyname.md)）设成当前的值。

它是 [`ValueAnimator`](value-animator.md) 的子类，时长、延迟、速度曲线、重复、事件都和 `ValueAnimator` 一样。多出来的是三样：改哪个视图、改哪个属性、开始时要不要取消同一个属性上别的 `ObjectAnimator`。

能改的属性只有下面这些，都是视图上的属性，单位和视图上一样：

| 属性 | 单位 |
| --- | --- |
| [`alpha`](view/alpha.md) | 0 到 1 的比例 |
| [`translationX`](view/translationx.md)、[`translationY`](view/translationy.md)、[`translationZ`](view/translationz.md) | dp |
| [`scaleX`](view/scalex.md)、[`scaleY`](view/scaley.md) | 倍数 |
| [`rotation`](view/rotation.md)、[`rotationX`](view/rotationx.md)、[`rotationY`](view/rotationy.md) | 度 |
| [`elevation`](view/elevation.md) | dp |
| [`scrollX`](view/scrollx.md)、[`scrollY`](view/scrolly.md) | dp |

目标视图要在页面上才能开始播放。播放中目标离开页面（从树上拿下来，或者页面被销毁），这一次播放被取消。每次播放结束，目标视图上那个属性在 JS 里读到的值和屏幕上的对上：播到头的是终点的值，被取消的是取消那一刻的值。

只播一次的视图动画，用 [`view.animate()`](view/animate.md) 更简单：它一次能改几个属性，返回一个 `Promise`。要反复播放、无限重复、中途暂停、跳到某一刻，用 `ObjectAnimator`。

**继承关系**：[`EventTarget`](event-target.md) → [`Animator`](animator.md) → [`ValueAnimator`](value-animator.md) → `ObjectAnimator`

## 构造函数

[`ObjectAnimator()`](object-animator/constructor.md)

用一个 options 对象创建，`target`、`propertyName`、`values` 必须给。

## 实例属性

还继承 [`ValueAnimator`](value-animator.md) 的属性：[`duration`](value-animator/duration.md)、[`startDelay`](value-animator/startdelay.md)、[`interpolator`](value-animator/interpolator.md)、[`repeatCount`](value-animator/repeatcount.md)、[`repeatMode`](value-animator/repeatmode.md)、[`animatedFraction`](value-animator/animatedfraction.md)、[`currentPlayTime`](value-animator/currentplaytime.md)、[`isRunning`](value-animator/isrunning.md)、[`isStarted`](value-animator/isstarted.md)、[`isPaused`](value-animator/ispaused.md)。

| 属性 | 说明 |
| --- | --- |
| [`target`](object-animator/target.md) | 改哪个视图 |
| [`propertyName`](object-animator/propertyname.md) | 改它的哪个属性 |
| [`values`](object-animator/values.md) | 依次经过的值，用属性的单位 |
| [`autoCancel`](object-animator/autocancel.md) | 开始时取消同一个视图、同一个属性上别的 `ObjectAnimator` |
| [`animatedValue`](object-animator/animatedvalue.md) <small>只读</small> | 当前的值，用属性的单位 |

## 实例方法

都继承自 [`Animator`](animator.md) 和 [`ValueAnimator`](value-animator.md)：[`start()`](animator/start.md)、[`cancel()`](animator/cancel.md)、[`end()`](animator/end.md)、[`pause()`](animator/pause.md)、[`resume()`](animator/resume.md)、[`reverse()`](value-animator/reverse.md)。

`start()`、`end()`、`reverse()` 和写 `currentPlayTime` 要求目标视图在页面上，目标是自由的视图时抛 `DOMException`（`InvalidStateError`）。

## 事件

都继承自 [`Animator`](animator.md)：[`start`](animator/start-event.md)、[`update`](animator/update-event.md)、[`repeat`](animator/repeat-event.md)、[`end`](animator/end-event.md)、[`cancel`](animator/cancel-event.md)、[`pause`](animator/pause-event.md)、[`resume`](animator/resume-event.md)。

目标视图在播放中离开页面时，派发 `cancel` 和 `end`。

## 示例

### 让一张卡片来回摆动

从空白 App 开始，让一行字左右来回移动，一直重复。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 160;
  root.paddingStart = 24;
  const card = new TextView();
  card.text = '左右摆动';
  card.textSize = 20;
  root.addView(card);
  e.activity.contentView = root;

  const swing = new ObjectAnimator({
    target: card,
    propertyName: 'translationX',
    values: [0, 40],
    duration: 600,
    repeatCount: Infinity,
    repeatMode: 'reverse',
  });
  swing.start();
});
```

**效果**：页面出现后，「左右摆动」在原位置和右边 40 dp 之间来回移动，不停。

### 读到动画中途的值

```js
application.addEventListener('activitycreate', async (e) => {
  const box = new TextView();
  box.text = '移动';
  e.activity.contentView = box;

  const slide = new ObjectAnimator({
    target: box,
    propertyName: 'translationY',
    values: [0, 100],
    duration: 1000,
    interpolator: new LinearInterpolator(),
  });
  slide.start();
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log(box.translationY);
});
```

**结果**：控制台输出 0 到 100 之间的一个数。视图在页面上时，动画改的属性读到的是屏幕上此刻的值。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ObjectAnimator.ofFloat(view, "translationX", 0f, px)` | `new ObjectAnimator({ target: view, propertyName: 'translationX', values: [0, 40] })`，值是 dp |
| `ObjectAnimator.ofFloat(view, View.ALPHA, 0f, 1f)` | `new ObjectAnimator({ target: view, propertyName: 'alpha', values: [0, 1] })` |
| `ObjectAnimator.ofInt(view, "scrollY", px)` | `new ObjectAnimator({ target: view, propertyName: 'scrollY', values: [120] })`，值是 dp |
| `animator.setAutoCancel(true)` | `animator.autoCancel = true` |
| `animator.setTarget(view)` | `animator.target = view` |

Java 能按名字改任何有 setter 的属性；JS 里只能改上面表里的属性。

## 参见

- [`ValueAnimator`](value-animator.md)：时长、速度曲线、重复
- [`View.animate()`](view/animate.md)：只播一次的视图动画
- [让视图动起来](../guides/animation.md)
