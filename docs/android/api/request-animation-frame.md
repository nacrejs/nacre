---
type: reference
native: android.view.Choreographer
status: partial
---

# `requestAnimationFrame()`

**`requestAnimationFrame()`** 是一个全局函数，让一个回调在下一帧画出来之前执行一次。**`cancelAnimationFrame()`** 取消一个还没执行的回调。

帧是屏幕的一次刷新。屏幕每秒刷新固定的次数，每次刷新之前系统先处理这一帧要改的东西，再把画面画出来。一次 `requestAnimationFrame()` 只执行一次回调；要每一帧都执行，在回调里再请求下一帧。这样逐帧改视图的属性，改动的次数和屏幕刷新的次数一样。

只是把视图的属性在一段时间里从一个值变到另一个值，用 [`view.animate()`](view/animate.md)；要算一串值、在每一帧读它，用 [`ValueAnimator`](value-animator.md)；要按自己的规则逐帧计算（跟着时间算位置、做物理模拟），用这两个函数。怎么选见指南[让视图动起来](../guides/animation.md)。

## 函数

| 函数 | 说明 |
| --- | --- |
| `requestAnimationFrame(callback)` | 请求在下一帧执行一次 `callback`，返回一个编号 |
| `cancelAnimationFrame(handle)` | 取消编号是 `handle` 的请求 |

## `requestAnimationFrame()`

### 语法

```
requestAnimationFrame(callback)
```

### 参数

**`callback`**

一个函数。下一帧画出来之前调用它，传一个参数 `time`：这一帧的时刻，单位是毫秒，和 [`performance.now()`](performance.md) 用同一个时钟，可以直接相减。

### 返回值

一个正整数，是这次请求的编号。每次调用返回的编号都比上一次大。把它传给 `cancelAnimationFrame()` 取消这次请求。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'requestAnimationFrame': 1 argument required, but only 0 present.`
- `callback` 不是函数：`Failed to execute 'requestAnimationFrame': parameter 1 is not of type 'Function'.`

## `cancelAnimationFrame()`

### 语法

```
cancelAnimationFrame(handle)
```

### 参数

**`handle`**

`requestAnimationFrame()` 返回的编号，按 `Number()` 转换。

### 返回值

无（`undefined`）。

### 异常

无。编号不认识、回调已经执行过、不传参数，都什么也不做。

## 回调什么时候执行

- 不在 `requestAnimationFrame()` 里当场执行，最早在下一帧。
- 同一帧要执行的几个回调按请求的顺序执行，拿到同一个 `time`。
- 回调里再请求的，排到再下一帧，拿到的 `time` 更晚。
- 一个回调抛了异常，同一帧别的回调照样执行。这个异常按没被捕获的异常处理，见[运行时怎么工作](how-it-works.md#写错了会怎样)。
- 一帧正在执行回调时取消一个还没轮到的回调，它就不再执行。
- `time` 不晚于回调真正开始执行的那一刻：在回调里读 `performance.now()`，比 `time` 大。在 Pixel 6（Android 17）上两者相差不到 100 毫秒。
- 两帧之间隔多久由屏幕的刷新率决定。在 Pixel 6（Android 17，屏幕 90 Hz）上，连续 30 帧的平均间隔是 11.07 毫秒。
- 系统的动画时长缩放（[`application.animatorDurationScale`](application/animatordurationscale.md)）不影响它：缩放是 0 时回调照样每一帧执行。
- App 在后台时系统不画帧，回调等到 App 回到前台再执行。

## 示例

### 让文字跟着时间移动

从空白 App 开始，让一行字在 2 秒里向右移动 200 dp。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;
  const dot = new TextView();
  dot.text = '移动的字';
  dot.textSize = 20;
  root.addView(dot);
  e.activity.contentView = root;

  let start = -1;
  /** @param {number} time */
  function step(time) {
    if (start < 0) start = time;
    const progress = Math.min((time - start) / 2000, 1);
    dot.translationX = 200 * progress;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
});
```

**效果**

- 页面出现后，「移动的字」匀速向右移动，2 秒后停在原位置右边 200 dp 处。
- 位置按时间算，不按帧数算：某一帧来晚了，下一帧直接画到该在的位置。

### 停下

```js
let frames = 0;
let handle = 0;
function tick() {
  frames++;
  handle = requestAnimationFrame(tick);
}
handle = requestAnimationFrame(tick);

setTimeout(() => {
  cancelAnimationFrame(handle);
  console.log('一秒里执行了', frames, '次');
}, 1000);
```

**结果**：1 秒后停下，控制台输出这一秒里执行的次数。在 90 Hz 的屏幕上大约是 90。

每次请求的编号都不一样，所以取消时要用最近一次请求返回的编号。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `Choreographer.getInstance().postFrameCallback(callback)` | `requestAnimationFrame(callback)` |
| `Choreographer.getInstance().removeFrameCallback(callback)` | `cancelAnimationFrame(handle)` |
| `doFrame(long frameTimeNanos)` 收到的纳秒 | 回调收到的 `time`，毫秒，和 `performance.now()` 同一个起点 |

取消用 `requestAnimationFrame()` 返回的编号，不用回调本身。

## 参见

- [让视图动起来](../guides/animation.md)：`animate()`、`ValueAnimator` 和逐帧动画怎么选
- [`View.animate()`](view/animate.md)：把视图的属性动到给定的值
- [`ValueAnimator`](value-animator.md)：在一段时间里算出一串值
- [`performance`](performance.md)：`performance.now()`
- [单位](units.md#时间毫秒)
