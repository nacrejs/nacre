---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `ViewGroup`：`touchintercept` 事件

**`touchintercept`** 事件在一次触摸准备发给子视图之前同步派发给容器。监听器调 `event.preventDefault()` 就能拦截后续整段手势，子视图收到 [`touchcancel`](../view/touchcancel-event.md)，后面的触摸改由这个容器接管。

## 语法

```
group.addEventListener('touchintercept', (event) => { })
```

## 事件对象

一个 [`TouchInterceptEvent`](../touch-intercept-event.md)。通过 `event.motionEvent` 读取当前触摸（单位 dp，相对这个容器左上角）。

可以取消：`cancelable` 是 `true`。在监听函数里调用 `event.preventDefault()` 返回拦截结果 `true`。

## 什么时候派发

- 容器正在页面的视图树里，有 `'touchintercept'` 监听器，且这一次触摸之前还没被拦截。
- 因为是同步询问，只有在容器实际挂着 `'touchintercept'` 监听器时才会进入 JS；没有任何监听器时零跨桥开销。
- 如果同时设置了 [`touchIntercept`](touchintercept.md)（非 `'none'`）且当前已经命中声明式拦截条件，原生层直接拦截，不再派发 `touchintercept`。
- 如果当前接手的后代视图开启了 [`disallowsParentIntercept`](../view/disallowsparentintercept.md)，按下之后父容器不再收到 `touchmove` 的 `touchintercept` 询问。
- 容器同时监听 `touchmove`、`touchend` 或挂了 [`GestureDetector`](../gesture-detector.md) 时，拦截之后后续手势才会连续交给这个容器处理。

## 示例

```js
const box = new LinearLayout();
let downY = 0;
box.addEventListener('touchintercept', (e) => {
  const m = e.motionEvent;
  if (m === null) return;
  if (m.type === 'touchstart') downY = m.pointers[0].y;
  else if (m.type === 'touchmove' && downY - m.pointers[0].y > 16) e.preventDefault();
});
box.addEventListener('touchmove', (e) => console.log('上滑接管:', e.pointers[0].y.toFixed(1)));
```

**效果**：按住子视图往上滑超过 16 dp 时，`box` 在移动事件中调用 `preventDefault()` 拦截手势，子视图收到 `touchcancel`，之后的移动进入 `box` 的 `touchmove`。

## 对应的 Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)`。

## 参见

- [`TouchInterceptEvent`](../touch-intercept-event.md)：事件对象类型
- [`ViewGroup`：`touchIntercept` 属性](touchintercept.md)：无需同步回调 JS 的声明式拦截模式
- [`View`：`disallowsParentIntercept`](../view/disallowsparentintercept.md)
