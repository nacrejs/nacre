---
type: reference
---

# `TouchInterceptEvent()` 构造函数

**`TouchInterceptEvent()`** 构造函数创建一个 [`TouchInterceptEvent`](../touch-intercept-event.md)。

容器询问拦截时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new TouchInterceptEvent(type)
new TouchInterceptEvent(type, { motionEvent, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.motionEvent`**

可选，对应 [`motionEvent`](motionevent.md)：一个 [`MotionEvent`](../motion-event.md)，或者 `null`。原样保存，不复制。不传是 `null`。

**`options.cancelable`**

布尔值，可选，默认 `false`。运行时派发 [`touchintercept`](../view-group.md#事件) 时设成 `true`。

### 返回值

新建的 `TouchInterceptEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'TouchInterceptEvent': 1 argument required, but only 0 present.`
- `motionEvent` 不是 `MotionEvent` 也不是 `null`，比如传字符串：`TouchInterceptEvent: init.motionEvent must be null or a MotionEvent, got "bad"`。
- 不带 `new`，当成函数调用。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const box = new LinearLayout(e.activity);
  const touch = new MotionEvent('touchstart', { pointers: [{ x: 10, y: 10 }], actionIndex: 0 });
  box.addEventListener('touchintercept', (ev) => {
    console.log(ev.motionEvent === touch, ev.cancelable);
  });
  box.dispatchEvent(new TouchInterceptEvent('touchintercept', { motionEvent: touch, cancelable: true }));
});
```

**结果**：控制台输出 `true true`。`dispatchEvent()` 只调用 JS 里的监听器，不会让原生容器拦截手势。

## 对应的 Android API

没有对应的系统 API。`ViewGroup.onInterceptTouchEvent()` 回调到来时，运行时把系统传来的 `MotionEvent` 放进事件对象。

## 参见

- [`TouchInterceptEvent`](../touch-intercept-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
